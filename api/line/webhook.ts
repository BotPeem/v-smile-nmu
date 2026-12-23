import { metric } from '@vercel/functions';
import {
  getSupabaseAdmin,
  getSupabaseServiceKey,
  getSupabaseUrl,
} from '../_lib/supabaseAdmin.js';
import {
  getLineChannelAccessToken,
  getLineChannelSecret,
  replyLineMessages,
  resolveLiffBaseUrl,
  resolvePublicBaseUrl,
  verifyLineSignature,
} from '../_lib/lineClient.js';
import { buildCompactStatusFlex } from '../_lib/lineFlex.js';

interface LineWebhookEvent {
  type: string;
  replyToken?: string;
  source?: {
    type?: string;
    userId?: string;
  };
  postback?: {
    data?: string;
  };
}

interface LineWebhookPayload {
  events?: LineWebhookEvent[];
}

/**
 * GET /api/line/webhook — Health & safe env-readiness check (no secrets exposed).
 */
export async function GET(request: Request): Promise<Response> {
  return Response.json({
    ok: true,
    service: 'nmu-smile-line-webhook',
    config: {
      hasSupabaseUrl: Boolean(getSupabaseUrl()),
      hasSupabaseServiceKey: Boolean(getSupabaseServiceKey()),
      hasLineAccessToken: Boolean(getLineChannelAccessToken()),
      hasLineChannelSecret: Boolean(getLineChannelSecret()),
      publicAppUrl: resolvePublicBaseUrl(request),
      liffBaseUrl: resolveLiffBaseUrl(request),
    },
  });
}

/**
 * POST /api/line/webhook
 * Handles Postback actions (confirm / cancel / rate 1..5) and Follow events using LINE Reply API (free quota).
 */
export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();

  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-line-signature');

    if (!verifyLineSignature(rawBody, signature)) {
      console.error('[line/webhook] Invalid X-Line-Signature');
      metric('line.webhook', 1, { outcome: 'invalid_signature' });
      return new Response('Unauthorized', { status: 401 });
    }

    const payload = JSON.parse(rawBody || '{}') as LineWebhookPayload;
    const events = Array.isArray(payload.events) ? payload.events : [];
    const liffBaseUrl = resolveLiffBaseUrl(request);

    if (events.length === 0) {
      return Response.json({ ok: true });
    }

    const supabase = getSupabaseAdmin();

    for (const ev of events) {
      const replyToken = ev.replyToken;
      if (!replyToken) continue;

      // Welcome card when a user adds the LINE OA as friend
      if (ev.type === 'follow') {
        await replyLineMessages(replyToken, [
          buildCompactStatusFlex({
            badge: 'ยินดีต้อนรับสู่ NMU-Smile',
            badgeBg: '#E6FAF3',
            badgeColor: '#118C62',
            title: 'สวัสดีครับ น้องฟุกุยินดีที่ได้ดูแลใจคุณนะ',
            body: 'คุณสามารถเช็กสุขภาพใจแบบไม่ระบุตัวตน ฝึกหายใจในมุมพักใจ หรือจองคิวศูนย์ศุภระได้จากปุ่มด้านล่าง พร้อมรับแจ้งเตือนนัดหมายในแชทนี้ได้เลยครับ',
            altText: 'ยินดีต้อนรับสู่ NMU-Smile ศูนย์ศุภระ ม.นวมินทราธิราช',
            ctaLabel: 'เปิดแอป NMU-Smile',
            ctaUri: liffBaseUrl,
          }),
        ]);
        metric('line.webhook.event', 1, { type: 'follow', outcome: 'success' });
        continue;
      }

      if (ev.type !== 'postback' || !ev.postback?.data) continue;

      const params = new URLSearchParams(ev.postback.data);
      const action = params.get('action');
      const bookingId = params.get('booking_id')?.trim();
      const lineUserId = ev.source?.userId || null;

      if (!action || !bookingId) continue;

      // Fetch target appointment
      const { data: appt, error: fetchErr } = await supabase
        .from('appointments')
        .select('*')
        .eq('id', bookingId)
        .single();

      if (fetchErr || !appt) {
        await replyLineMessages(replyToken, [
          buildCompactStatusFlex({
            badge: 'ไม่พบข้อมูลนัดหมาย',
            badgeBg: '#FAF3E3',
            badgeColor: '#6E7480',
            title: 'ไม่พบรายการนัดหมายนี้ในระบบครับ',
            body: 'รายการอาจถูกลบหรือหมดอายุไปแล้ว หากต้องการนัดหมายใหม่สามารถกดด้านล่างได้เลยครับ',
            altText: 'NMU-Smile: ไม่พบรายการนัดหมาย',
            ctaLabel: 'จองนัดหมายใหม่',
            ctaUri: `${liffBaseUrl}?tab=booking`,
          }),
        ]);
        metric('line.webhook.postback', 1, { action, outcome: 'not_found' });
        continue;
      }

      // ---- ACTION 1: CONFIRM APPOINTMENT ----
      if (action === 'confirm') {
        if (appt.status !== 'pending') {
          const alreadyMsg =
            appt.status === 'confirmed'
              ? `นัดหมายรหัส ${appt.ref_code} ได้รับการยืนยันไว้เรียบร้อยแล้วครับ แล้วพบกันเวลา ${appt.time_slot} น. นะครับ`
              : 'ระบบได้บันทึกสถานะของรายการนัดหมายนี้ไว้เรียบร้อยแล้วครับ';

          await replyLineMessages(replyToken, [
            buildCompactStatusFlex({
              badge: 'บันทึกแล้ว',
              badgeBg: '#FAF3E3',
              badgeColor: '#5A6170',
              title: 'รายการนี้ถูกดำเนินการไปแล้วครับ',
              body: alreadyMsg,
              altText: 'NMU-Smile: ระบบบันทึกสถานะรายการนี้ไว้แล้ว',
            }),
          ]);
          metric('line.webhook.postback', 1, { action: 'confirm', outcome: 'idempotent' });
          continue;
        }

        const { error: updErr } = await supabase
          .from('appointments')
          .update({ status: 'confirmed' })
          .eq('id', bookingId);

        if (updErr) {
          console.error('[line/webhook] Confirm update failed:', updErr);
          metric('line.webhook.postback', 1, { action: 'confirm', outcome: 'db_error' });
          continue;
        }

        await replyLineMessages(replyToken, [
          buildCompactStatusFlex({
            badge: 'ยืนยันนัดหมายแล้ว',
            badgeBg: '#E6FAF3',
            badgeColor: '#118C62',
            title: 'ยืนยันนัดหมายเรียบร้อยครับ!',
            body: `แล้วพบกันวันนี้เวลา ${appt.time_slot} น. ณ ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ นะครับ (รหัสอ้างอิง ${appt.ref_code})`,
            altText: 'NMU-Smile: ยืนยันนัดหมายเรียบร้อยครับ',
          }),
        ]);
        metric('line.webhook.postback', 1, { action: 'confirm', outcome: 'success' });
        continue;
      }

      // ---- ACTION 2: CANCEL APPOINTMENT ----
      if (action === 'cancel') {
        if (appt.status === 'cancelled' || appt.status === 'completed') {
          await replyLineMessages(replyToken, [
            buildCompactStatusFlex({
              badge: 'บันทึกแล้ว',
              badgeBg: '#FAF3E3',
              badgeColor: '#5A6170',
              title: 'รายการนี้ถูกดำเนินการไปแล้วครับ',
              body: 'ระบบได้บันทึกข้อมูลของรายการนัดหมายนี้ไว้เรียบร้อยแล้วครับ',
              altText: 'NMU-Smile: ระบบบันทึกข้อมูลรายการนี้ไว้แล้ว',
            }),
          ]);
          metric('line.webhook.postback', 1, { action: 'cancel', outcome: 'idempotent' });
          continue;
        }

        const { error: cancelErr } = await supabase
          .from('appointments')
          .update({ status: 'cancelled' })
          .eq('id', bookingId);

        if (cancelErr) {
          console.error('[line/webhook] Cancel update failed:', cancelErr);
          metric('line.webhook.postback', 1, { action: 'cancel', outcome: 'db_error' });
          continue;
        }

        await replyLineMessages(replyToken, [
          buildCompactStatusFlex({
            badge: 'ยกเลิกนัดหมายแล้ว',
            badgeBg: '#FFE8EE',
            badgeColor: '#D94662',
            title: 'ยกเลิกนัดหมายเรียบร้อยแล้วครับ',
            body: `น้องฟุกุคืนคิวช่วงเวลา ${appt.time_slot} น. ให้เรียบร้อยแล้ว หากวันไหนพร้อมสามารถกดจองนัดหมายใหม่ได้ตลอดเลยนะครับ`,
            altText: 'NMU-Smile: ยกเลิกนัดหมายเรียบร้อยแล้ว',
            ctaLabel: 'จองนัดหมายใหม่เมื่อพร้อม',
            ctaUri: `${liffBaseUrl}?tab=booking`,
          }),
        ]);
        metric('line.webhook.postback', 1, { action: 'cancel', outcome: 'success' });
        continue;
      }

      // ---- ACTION 3: 5-LEVEL IN-CHAT EVALUATION ----
      if (action === 'rate') {
        const score = Number(params.get('score'));
        if (!Number.isInteger(score) || score < 1 || score > 5) {
          continue;
        }

        if (appt.is_evaluated) {
          await replyLineMessages(replyToken, [
            buildCompactStatusFlex({
              badge: 'บันทึกคะแนนแล้ว',
              badgeBg: '#FAF3E3',
              badgeColor: '#5A6170',
              title: 'คุณได้ประเมินรอบนี้ไว้เรียบร้อยแล้วครับ',
              body: 'ขอบคุณที่สละเวลานะครับ น้องฟุกุเก็บบันทึกคะแนนของคุณไว้เรียบร้อยแล้ว',
              altText: 'NMU-Smile: ระบบบันทึกคะแนนของรอบนี้ไว้แล้ว',
            }),
          ]);
          metric('line.webhook.postback', 1, { action: 'rate', outcome: 'idempotent' });
          continue;
        }

        const { error: evalErr } = await supabase.from('evaluations').insert([
          {
            appointment_id: bookingId,
            line_user_id: lineUserId || appt.line_user_id || null,
            score,
          },
        ]);

        if (evalErr) {
          // 23505 = unique_violation (user double-tapped quickly)
          if (evalErr.code === '23505') {
            await replyLineMessages(replyToken, [
              buildCompactStatusFlex({
                badge: 'บันทึกคะแนนแล้ว',
                badgeBg: '#FAF3E3',
                badgeColor: '#5A6170',
                title: 'ระบบบันทึกคะแนนของรอบนี้ไว้เรียบร้อยแล้วครับ',
                body: 'ขอบคุณมากนะครับ น้องฟุกุได้รับคะแนนของคุณเรียบร้อยแล้ว',
                altText: 'NMU-Smile: ระบบบันทึกคะแนนไว้เรียบร้อยแล้ว',
              }),
            ]);
            metric('line.webhook.postback', 1, { action: 'rate', outcome: 'idempotent' });
            continue;
          }
          console.error('[line/webhook] Evaluation insert failed:', evalErr);
          metric('line.webhook.postback', 1, { action: 'rate', outcome: 'db_error' });
          continue;
        }

        await supabase
          .from('appointments')
          .update({ is_evaluated: true })
          .eq('id', bookingId);

        const praiseText =
          score >= 4
            ? `ขอบคุณสำหรับคะแนน ${score}/5 นะครับ! น้องฟุกุดีใจมากเลยที่วันนี้ช่วยให้คุณสบายใจขึ้นได้บ้าง`
            : `ขอบคุณสำหรับคะแนน ${score}/5 นะครับ น้องฟุกุและทีมศูนย์ศุภระรับทราบแล้วและจะนำไปดูแลและพัฒนาบริการให้ดียิ่งขึ้นนะครับ`;

        await replyLineMessages(replyToken, [
          buildCompactStatusFlex({
            badge: `ให้คะแนน ${score} / 5`,
            badgeBg: '#E6FAF3',
            badgeColor: '#118C62',
            title: 'ขอบคุณสำหรับผลประเมินนะครับ!',
            body: praiseText,
            altText: `NMU-Smile: ขอบคุณสำหรับคะแนน ${score}/5 นะครับ`,
          }),
        ]);
        metric('line.webhook.postback', 1, {
          action: 'rate',
          score: String(score),
          outcome: 'success',
        });
      }
    }

    return Response.json({ ok: true });
  } catch (err) {
    console.error('[line/webhook] Unexpected error:', err);
    metric('line.webhook', 1, { outcome: 'error' });
    return Response.json({ ok: false, error: 'Webhook error' }, { status: 500 });
  } finally {
    metric('line.webhook_duration_ms', performance.now() - startedAt);
  }
}
