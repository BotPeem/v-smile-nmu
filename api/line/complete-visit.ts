import { metric } from '@vercel/functions';
import { getSupabaseAdmin, verifyStaffJwt } from '../_lib/supabaseAdmin.js';
import {
  pushLineMessages,
  resolvePublicBaseUrl,
} from '../_lib/lineClient.js';
import {
  buildPostVisitEvaluationFlex,
  FlexNextBookingSummary,
} from '../_lib/lineFlex.js';

interface CompleteVisitBody {
  appointmentId: string;
  noteDetail?: string;
  nextAppointment?: {
    appointmentDate: string;
    appointmentDateIso?: string;
    timeSlot: string;
  } | null;
}

/**
 * POST /api/line/complete-visit (Staff-Authenticated)
 * Flow 3: Saves confidential visit note, creates optional follow-up appointment, marks visit completed,
 * and pushes Card 3 (Next Appointment + 5-Level Nong Fuku In-Chat Evaluation) to LINE.
 */
export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();

  try {
    const staff = await verifyStaffJwt(request);
    if (!staff) {
      metric('visit.completed', 1, { outcome: 'unauthorized' });
      return Response.json({ ok: false, error: 'Unauthorized (Staff login required)' }, { status: 401 });
    }

    const body = (await request.json()) as CompleteVisitBody;
    const appointmentId = body.appointmentId?.trim();
    const noteDetail = body.noteDetail?.trim() || '';
    const nextApptInput = body.nextAppointment || null;

    if (!appointmentId) {
      return Response.json({ ok: false, error: 'Missing appointmentId' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: currentAppt, error: fetchErr } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', appointmentId)
      .single();

    if (fetchErr || !currentAppt) {
      return Response.json({ ok: false, error: 'ไม่พบรายการนัดหมายนี้' }, { status: 404 });
    }

    // 1. Optional: Create next follow-up appointment automatically
    let createdNextBooking: Record<string, unknown> | null = null;
    let nextSummary: FlexNextBookingSummary | null = null;

    if (
      nextApptInput &&
      nextApptInput.appointmentDate?.trim() &&
      nextApptInput.timeSlot?.trim()
    ) {
      const nextIso = nextApptInput.appointmentDateIso?.trim() || null;
      if (nextIso) {
        const parts = nextIso.split('-').map(Number);
        if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
          const dow = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
          if (dow !== 1 && dow !== 2 && dow !== 3) {
            return Response.json(
              {
                ok: false,
                error:
                  'ศูนย์ศุภรเปิดให้บริการเฉพาะวันจันทร์ / อังคาร / พุธ เท่านั้นครับ กรุณาเลือกวันนัดครั้งถัดไปใหม่',
              },
              { status: 400 }
            );
          }
        }
      }

      const nextRefCode = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
      const nextBaseRow = {
        ref_code: nextRefCode,
        channel: currentAppt.channel || 'onsite',
        appointment_date: nextApptInput.appointmentDate.trim(),
        appointment_date_iso: nextIso,
        time_slot: nextApptInput.timeSlot.trim(),
        nickname: currentAppt.nickname,
        contact: currentAppt.contact,
        affiliation: currentAppt.affiliation || '',
        year_level: currentAppt.year_level || '',
        preferred_language: currentAppt.preferred_language || 'th',
        note: `[นัดต่อเนื่องจาก ${currentAppt.ref_code}]`,
        is_high_risk: Boolean(currentAppt.is_high_risk),
        line_user_id: currentAppt.line_user_id || null,
        is_reminded: false,
        is_evaluated: false,
        status: 'pending',
      };

      let { data: nextRow, error: nextErr } = await supabase
        .from('appointments')
        .insert([{ ...nextBaseRow, user_role: currentAppt.user_role || 'student' }])
        .select()
        .single();

      if (nextErr && nextErr.message.toLowerCase().includes('column')) {
        const retry = await supabase
          .from('appointments')
          .insert([nextBaseRow])
          .select()
          .single();
        nextRow = retry.data;
        nextErr = retry.error;
      }

      if (nextErr) {
        console.error('[line/complete-visit] Failed creating follow-up booking:', nextErr);
        metric('visit.completed', 1, { outcome: 'next_booking_error' });
        return Response.json(
          { ok: false, error: `ไม่สามารถสร้างนัดครั้งถัดไปได้: ${nextErr.message}` },
          { status: 500 }
        );
      }

      createdNextBooking = nextRow as Record<string, unknown>;
      nextSummary = {
        appointmentDate: nextApptInput.appointmentDate.trim(),
        timeSlot: nextApptInput.timeSlot.trim(),
        refCode: nextRefCode,
      };
    }

    // 2. Save confidential clinical/visit note into visit_notes (never sent to LINE)
    const nextSummaryText = nextSummary
      ? `${nextSummary.appointmentDate} เวลา ${nextSummary.timeSlot} น.`
      : '';

    if (noteDetail || nextSummaryText) {
      const { error: noteErr } = await supabase.from('visit_notes').insert([
        {
          appointment_id: appointmentId,
          staff_email: staff.email,
          note_detail: noteDetail || '(ไม่มีบันทึกเพิ่มเติม)',
          next_appointment_summary: nextSummaryText,
        },
      ]);
      if (noteErr) {
        console.error('[line/complete-visit] Visit note insert warning:', noteErr);
      }
    }

    // 3. Mark current appointment completed + link next_booking_id
    const { data: updatedAppt, error: updErr } = await supabase
      .from('appointments')
      .update({
        status: 'completed',
        ...(createdNextBooking?.id ? { next_booking_id: createdNextBooking.id } : {}),
      })
      .eq('id', appointmentId)
      .select()
      .single();

    if (updErr) {
      console.error('[line/complete-visit] Update status failed:', updErr);
      metric('visit.completed', 1, { outcome: 'db_error' });
      return Response.json({ ok: false, error: updErr.message }, { status: 500 });
    }

    // 4. Flow 3: Push LINE Post-Visit + Next Appointment + 5-Level Evaluation Flex Card
    let lineSent = false;
    let lineReason: string | undefined;

    if (currentAppt.line_user_id) {
      const assetBaseUrl = resolvePublicBaseUrl(request);
      const flexMsg = buildPostVisitEvaluationFlex(
        {
          id: currentAppt.id,
          refCode: currentAppt.ref_code,
          appointmentDate: currentAppt.appointment_date,
          timeSlot: currentAppt.time_slot,
          nickname: currentAppt.nickname,
        },
        assetBaseUrl,
        nextSummary
      );
      const pushRes = await pushLineMessages(currentAppt.line_user_id, [flexMsg]);
      lineSent = pushRes.sent;
      lineReason = pushRes.reason;
      metric('line.push', 1, {
        flow: 'post_visit_evaluation',
        outcome: pushRes.sent ? 'success' : 'failed',
      });
    } else {
      lineReason = 'นัดหมายนี้ไม่ได้จองผ่าน LINE LIFF จึงไม่มี LINE User ID';
    }

    metric('visit.completed', 1, {
      outcome: 'success',
      has_next_booking: nextSummary ? 'true' : 'false',
    });

    return Response.json({
      ok: true,
      appointment: updatedAppt,
      nextBooking: createdNextBooking,
      lineSent,
      lineReason,
    });
  } catch (err) {
    console.error('[line/complete-visit] Unexpected error:', err);
    metric('visit.completed', 1, { outcome: 'error' });
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  } finally {
    metric('visit.complete_duration_ms', performance.now() - startedAt);
  }
}
