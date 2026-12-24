import { metric } from '@vercel/functions';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  pushLineMessages,
  resolveLiffBaseUrl,
  resolvePublicBaseUrl,
} from '../_lib/lineClient.js';
import { buildBookingConfirmFlex } from '../_lib/lineFlex.js';
import { getClosedDateReason, getFullSlotsForDate } from '../_lib/slotQuota.js';

interface RescheduleBody {
  bookingId: string;
  appointmentDate: string;
  appointmentDateIso?: string;
  timeSlot: string;
  lineUserId?: string | null;
}

function isServiceDayMonToWed(isoDate?: string | null): boolean {
  if (!isoDate) return true;
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return true;
  const dayOfWeek = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
  return dayOfWeek === 1 || dayOfWeek === 2 || dayOfWeek === 3;
}

/**
 * GET /api/bookings/reschedule?id=<uuid>
 * Returns safe non-clinical summary fields so the LIFF reschedule screen can display the current booking.
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id')?.trim();
    if (!id) {
      return Response.json({ ok: false, error: 'Missing booking id' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('appointments')
      .select(
        'id, ref_code, appointment_date, appointment_date_iso, time_slot, nickname, affiliation, year_level, preferred_language, status'
      )
      .eq('id', id)
      .single();

    if (error || !data) {
      return Response.json({ ok: false, error: 'ไม่พบนัดหมายนี้ในระบบ' }, { status: 404 });
    }

    return Response.json({ ok: true, appointment: data });
  } catch (err) {
    console.error('[bookings/reschedule GET] Error:', err);
    return Response.json({ ok: false, error: 'ไม่สามารถโหลดข้อมูลนัดหมายได้' }, { status: 500 });
  }
}

/**
 * POST /api/bookings/reschedule
 * Updates the appointment's date/time, resets is_reminded = false, and pushes an updated LINE Flex card.
 */
export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();

  try {
    const body = (await request.json()) as RescheduleBody;
    const bookingId = body.bookingId?.trim();
    const appointmentDate = body.appointmentDate?.trim();
    const appointmentDateIso = body.appointmentDateIso?.trim() || null;
    const timeSlot = body.timeSlot?.trim();

    if (!bookingId || !appointmentDate || !timeSlot) {
      return Response.json(
        { ok: false, error: 'กรุณาเลือกวันและเวลาที่ต้องการเลื่อนนัดใหม่ครับ' },
        { status: 400 }
      );
    }

    if (!isServiceDayMonToWed(appointmentDateIso)) {
      return Response.json(
        {
          ok: false,
          error:
            'ศูนย์ศุภรเปิดให้บริการเฉพาะวันจันทร์ / อังคาร / พุธ เท่านั้นครับ กรุณาเลือกวันทำการใหม่',
        },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const closedReason = await getClosedDateReason(supabase, appointmentDateIso);
    if (closedReason) {
      return Response.json(
        {
          ok: false,
          code: 'CLOSED_DATE',
          error: `วันที่เลือกศูนย์ศุภรปิดให้บริการ (${closedReason}) กรุณาเลือกวันอื่นครับ`,
        },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchErr } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', bookingId)
      .single();

    if (fetchErr || !existing) {
      return Response.json({ ok: false, error: 'ไม่พบรายการนัดหมายเดิม' }, { status: 404 });
    }

    if (existing.status === 'completed' || existing.status === 'cancelled') {
      return Response.json(
        { ok: false, error: 'นัดหมายนี้เสร็จสิ้นหรือถูกยกเลิกไปแล้ว ไม่สามารถเลื่อนนัดได้ครับ' },
        { status: 400 }
      );
    }

    // Check target slot availability against dynamic quota (excluding this booking itself)
    const isSameSlot =
      existing.appointment_date === appointmentDate && existing.time_slot === timeSlot;
    if (!isSameSlot) {
      const fullSlots = await getFullSlotsForDate(
        supabase,
        appointmentDate,
        appointmentDateIso,
        existing.channel || 'onsite',
        bookingId
      );
      if (fullSlots.includes(timeSlot)) {
        return Response.json(
          { ok: false, error: 'ช่วงเวลาใหม่คิวเต็มแล้ว กรุณาเลือกเวลาอื่นครับ' },
          { status: 409 }
        );
      }
    }

    const targetLineUserId = body.lineUserId?.trim() || existing.line_user_id || null;

    const basePatch = {
      appointment_date: appointmentDate,
      appointment_date_iso: appointmentDateIso,
      time_slot: timeSlot,
      is_reminded: false,
      status: 'pending',
      ...(targetLineUserId ? { line_user_id: targetLineUserId } : {}),
    };

    let { data: updated, error: updateErr } = await supabase
      .from('appointments')
      .update({
        ...basePatch,
        confirmed_via: null,
        confirmed_at: null,
      })
      .eq('id', bookingId)
      .select()
      .single();

    if (updateErr && updateErr.message.toLowerCase().includes('column')) {
      const retry = await supabase
        .from('appointments')
        .update(basePatch)
        .eq('id', bookingId)
        .select()
        .single();
      updated = retry.data;
      updateErr = retry.error;
    }

    if (updateErr || !updated) {
      console.error('[bookings/reschedule POST] Update error:', updateErr);
      metric('booking.rescheduled', 1, { outcome: 'db_error' });
      return Response.json(
        { ok: false, error: updateErr?.message || 'ไม่สามารถเลื่อนนัดได้' },
        { status: 500 }
      );
    }

    let lineSent = false;
    if (targetLineUserId) {
      const assetBaseUrl = resolvePublicBaseUrl(request);
      const liffBaseUrl = resolveLiffBaseUrl(request);
      const flexMsg = buildBookingConfirmFlex(
        {
          id: updated.id,
          refCode: updated.ref_code,
          appointmentDate: updated.appointment_date,
          timeSlot: updated.time_slot,
          nickname: updated.nickname,
          affiliation: updated.affiliation,
          yearLevel: updated.year_level,
          preferredLanguage: updated.preferred_language,
        },
        assetBaseUrl,
        liffBaseUrl,
        true
      );
      const pushRes = await pushLineMessages(targetLineUserId, [flexMsg]);
      lineSent = pushRes.sent;
      metric('line.push', 1, {
        flow: 'reschedule_confirm',
        outcome: pushRes.sent ? 'success' : 'failed',
      });
    }

    metric('booking.rescheduled', 1, { outcome: 'success' });
    return Response.json({
      ok: true,
      appointment: updated,
      lineSent,
    });
  } catch (err) {
    console.error('[bookings/reschedule POST] Unexpected error:', err);
    metric('booking.rescheduled', 1, { outcome: 'error' });
    return Response.json({ ok: false, error: 'เกิดข้อผิดพลาดในการเลื่อนนัด' }, { status: 500 });
  } finally {
    metric('booking.reschedule_duration_ms', performance.now() - startedAt);
  }
}
