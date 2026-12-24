import { metric } from '@vercel/functions';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  pushLineMessages,
  resolveLiffBaseUrl,
  resolvePublicBaseUrl,
} from '../_lib/lineClient.js';
import { buildBookingConfirmFlex } from '../_lib/lineFlex.js';
import { getClosedDateReason, getFullSlotsForDate } from '../_lib/slotQuota.js';

interface CreateBookingBody {
  channel?: 'onsite' | 'online';
  appointmentDate: string;
  appointmentDateIso?: string;
  timeSlot: string;
  nickname: string;
  contact: string;
  userRole?: 'student' | 'staff';
  affiliation?: string;
  yearLevel?: string;
  preferredLanguage?: 'th' | 'en';
  visitHistory?: 'first_time' | 'returning' | '';
  note?: string;
  isHighRisk?: boolean;
  lineUserId?: string | null;
}

function isServiceDayMonToWed(isoDate?: string | null): boolean {
  if (!isoDate) return true;
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return true;
  const dayOfWeek = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
  return dayOfWeek === 1 || dayOfWeek === 2 || dayOfWeek === 3;
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();

  try {
    const body = (await request.json()) as CreateBookingBody;

    const appointmentDate = body.appointmentDate?.trim();
    const appointmentDateIso = body.appointmentDateIso?.trim() || null;
    const timeSlot = body.timeSlot?.trim();
    const nickname = body.nickname?.trim();
    const contact = body.contact?.trim();
    const affiliation = body.affiliation?.trim() || '';
    const userRole: 'student' | 'staff' =
      body.userRole === 'staff' || affiliation === 'บุคลากร' ? 'staff' : 'student';
    const yearLevel = body.yearLevel?.trim() || '';
    const preferredLanguage = body.preferredLanguage === 'en' ? 'en' : 'th';
    const visitHistory =
      body.visitHistory === 'first_time' || body.visitHistory === 'returning'
        ? body.visitHistory
        : '';
    const note = body.note?.trim() || '';
    const channel = body.channel === 'online' ? 'online' : 'onsite';
    const isHighRisk = Boolean(body.isHighRisk);
    const lineUserId = body.lineUserId?.trim() || null;

    if (!appointmentDate || !timeSlot || !nickname || !contact) {
      metric('booking.created', 1, { outcome: 'validation_error' });
      return Response.json(
        { ok: false, error: 'กรุณากรอกข้อมูลนัดหมายให้ครบถ้วนครับ' },
        { status: 400 }
      );
    }

    if (!isServiceDayMonToWed(appointmentDateIso)) {
      metric('booking.created', 1, { outcome: 'invalid_service_day' });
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

    // Enforce Admin closed-date / public holiday calendar
    const closedReason = await getClosedDateReason(supabase, appointmentDateIso);
    if (closedReason) {
      metric('booking.created', 1, { outcome: 'closed_date' });
      return Response.json(
        {
          ok: false,
          code: 'CLOSED_DATE',
          error: `วันที่เลือกศูนย์ศุภรปิดให้บริการ (${closedReason}) กรุณาเลือกวันอื่นครับ`,
        },
        { status: 400 }
      );
    }

    // Enforce dynamic hidden slot quota (default 2/hr + per-date/per-slot Admin overrides)
    const fullSlots = await getFullSlotsForDate(
      supabase,
      appointmentDate,
      appointmentDateIso,
      channel
    );
    if (fullSlots.includes(timeSlot)) {
      metric('booking.created', 1, { outcome: 'slot_taken' });
      return Response.json(
        {
          ok: false,
          code: 'SLOT_TAKEN',
          error: 'ช่วงเวลานี้คิวเต็มแล้ว กรุณาเลือกช่วงเวลาอื่นครับ',
        },
        { status: 409 }
      );
    }

    const refCode = `BK-${Math.floor(1000 + Math.random() * 9000)}`;

    // Try full insert with extended LINE OA + user_role + visit_history columns; gracefully fall back if DB hasn't been migrated yet
    const fullRow = {
      ref_code: refCode,
      channel,
      appointment_date: appointmentDate,
      appointment_date_iso: appointmentDateIso,
      time_slot: timeSlot,
      nickname,
      contact,
      user_role: userRole,
      affiliation,
      year_level: yearLevel,
      preferred_language: preferredLanguage,
      visit_history: visitHistory,
      note,
      is_high_risk: isHighRisk,
      line_user_id: lineUserId,
      is_reminded: false,
      is_evaluated: false,
      status: 'pending',
    };

    let insertedRow: Record<string, unknown> | null = null;
    const { data: fullData, error: fullErr } = await supabase
      .from('appointments')
      .insert([fullRow])
      .select()
      .single();

    if (fullErr) {
      // Fallback 1: without visit_history / user_role (pre-migration safety)
      if (fullErr.message.toLowerCase().includes('column')) {
        const { user_role: _omitRole, visit_history: _omitVh, ...midRow } = fullRow;
        const { data: midData, error: midErr } = await supabase
          .from('appointments')
          .insert([midRow])
          .select()
          .single();

        if (!midErr && midData) {
          insertedRow = midData as Record<string, unknown>;
        } else {
          // Fallback 2: base legacy columns
          const { data: legacyData, error: legacyErr } = await supabase
            .from('appointments')
            .insert([
              {
                ref_code: refCode,
                channel,
                appointment_date: appointmentDate,
                time_slot: timeSlot,
                nickname,
                contact,
                note,
                is_high_risk: isHighRisk,
                status: 'pending',
              },
            ])
            .select()
            .single();

          if (legacyErr) {
            console.error('[bookings/create] Legacy insert error:', legacyErr);
            metric('booking.created', 1, { outcome: 'db_error' });
            return Response.json(
              { ok: false, error: legacyErr.message },
              { status: 500 }
            );
          }
          insertedRow = legacyData as Record<string, unknown>;
        }
      } else {
        console.error('[bookings/create] Insert error:', fullErr);
        metric('booking.created', 1, { outcome: 'db_error' });
        return Response.json(
          { ok: false, error: fullErr.message },
          { status: 500 }
        );
      }
    } else {
      insertedRow = fullData as Record<string, unknown>;
    }

    // Flow 1: Send LINE Flex Booking Confirmation Card immediately
    let lineSent = false;
    let lineReason: string | undefined;

    if (lineUserId && insertedRow?.id) {
      const assetBaseUrl = resolvePublicBaseUrl(request);
      const liffBaseUrl = resolveLiffBaseUrl(request);
      const flexMsg = buildBookingConfirmFlex(
        {
          id: String(insertedRow.id),
          refCode,
          appointmentDate,
          timeSlot,
          nickname,
          affiliation,
          yearLevel,
          preferredLanguage,
        },
        assetBaseUrl,
        liffBaseUrl,
        false
      );

      const pushResult = await pushLineMessages(lineUserId, [flexMsg]);
      lineSent = pushResult.sent;
      lineReason = pushResult.reason;
      metric('line.push', 1, {
        flow: 'booking_confirm',
        outcome: pushResult.sent ? 'success' : 'failed',
      });
    } else if (!lineUserId) {
      lineReason = 'ยังไม่ได้เชื่อมบัญชี LINE ก่อนกดจอง (ไม่พบ LINE User ID)';
    }

    metric('booking.created', 1, { outcome: 'success' });
    return Response.json({
      ok: true,
      appointment: insertedRow,
      refCode,
      lineSent,
      lineReason,
    });
  } catch (err) {
    console.error('[bookings/create] Unexpected error:', err);
    metric('booking.created', 1, { outcome: 'error' });
    return Response.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Server error while creating booking',
      },
      { status: 500 }
    );
  } finally {
    metric('booking.create_duration_ms', performance.now() - startedAt);
  }
}
