import { metric } from '@vercel/functions';
import { getSupabaseAdmin, verifyStaffJwt } from '../_lib/supabaseAdmin.js';
import {
  pushLineMessages,
  resolveLiffBaseUrl,
  resolvePublicBaseUrl,
} from '../_lib/lineClient.js';
import { buildReminderFlex } from '../_lib/lineFlex.js';

interface SendReminderBody {
  appointmentId: string;
}

/**
 * POST /api/line/send-reminder (Staff-Authenticated)
 * Allows staff to manually trigger Card 2 (Appointment Day Reminder with Confirm/Reschedule/Cancel buttons)
 * for any pending/confirmed booking linked to a LINE User ID.
 */
export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();

  try {
    const staff = await verifyStaffJwt(request);
    if (!staff) {
      return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as SendReminderBody;
    const appointmentId = body.appointmentId?.trim();
    if (!appointmentId) {
      return Response.json({ ok: false, error: 'Missing appointmentId' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: appt, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', appointmentId)
      .single();

    if (error || !appt) {
      return Response.json({ ok: false, error: 'ไม่พบรายการนัดหมาย' }, { status: 404 });
    }

    if (!appt.line_user_id) {
      return Response.json(
        {
          ok: false,
          error: 'รายการนี้ไม่มี LINE User ID (ผู้จองไม่ได้เปิดผ่าน LINE LIFF)',
        },
        { status: 400 }
      );
    }

    const assetBaseUrl = resolvePublicBaseUrl(request);
    const liffBaseUrl = resolveLiffBaseUrl(request);
    const flexMsg = buildReminderFlex(
      {
        id: appt.id,
        refCode: appt.ref_code,
        appointmentDate: appt.appointment_date,
        timeSlot: appt.time_slot,
        nickname: appt.nickname,
      },
      assetBaseUrl,
      liffBaseUrl
    );

    const pushRes = await pushLineMessages(appt.line_user_id, [flexMsg]);
    if (!pushRes.sent) {
      metric('line.push', 1, { flow: 'manual_reminder', outcome: 'failed' });
      return Response.json(
        { ok: false, error: pushRes.reason || 'ส่งข้อความ LINE ไม่สำเร็จ' },
        { status: 502 }
      );
    }

    await supabase
      .from('appointments')
      .update({ is_reminded: true })
      .eq('id', appointmentId);

    metric('line.push', 1, { flow: 'manual_reminder', outcome: 'success' });
    return Response.json({ ok: true, lineSent: true });
  } catch (err) {
    console.error('[line/send-reminder] Error:', err);
    return Response.json({ ok: false, error: 'Server error' }, { status: 500 });
  } finally {
    metric('line.reminder_manual_duration_ms', performance.now() - startedAt);
  }
}
