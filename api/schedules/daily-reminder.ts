import { handleSchedule } from '@vercel/schedules';
import { metric } from '@vercel/functions';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import {
  pushLineMessages,
  resolveLiffBaseUrl,
  resolvePublicBaseUrl,
} from '../_lib/lineClient.js';
import { buildReminderFlex } from '../_lib/lineFlex.js';

function getTodayBangkokIso(): string {
  // 'en-CA' formats deterministically as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Flow 2: Private Vercel Schedule Function — Runs daily at 08:30 Asia/Bangkok (UTC+7).
 * Queries today's pending appointments with is_reminded = false & line_user_id present,
 * pushes Card 2 (Confirm / Reschedule / Cancel), and marks is_reminded = true (idempotent).
 */
export const POST = handleSchedule(async (metadata) => {
  const startedAt = performance.now();
  const todayIso = getTodayBangkokIso();

  try {
    console.log(
      `[daily-reminder] Schedule ${metadata.name} (${metadata.executionId}) running for Bangkok date ${todayIso}`
    );

    const supabase = getSupabaseAdmin();
    const { data: rows, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('appointment_date_iso', todayIso)
      .eq('status', 'pending')
      .eq('is_reminded', false)
      .not('line_user_id', 'is', null);

    if (error) {
      console.error('[daily-reminder] Supabase query error:', error);
      metric('line.reminder.batch', 1, { outcome: 'db_error' });
      throw new Error(error.message);
    }

    const targets = rows || [];
    const assetBaseUrl = resolvePublicBaseUrl();
    const liffBaseUrl = resolveLiffBaseUrl();

    let sentCount = 0;
    let failedCount = 0;

    for (const appt of targets) {
      if (!appt.line_user_id) continue;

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
      if (pushRes.sent) {
        sentCount += 1;
        await supabase
          .from('appointments')
          .update({ is_reminded: true })
          .eq('id', appt.id);
      } else {
        failedCount += 1;
        console.error(`[daily-reminder] Failed push for ${appt.ref_code}:`, pushRes.reason);
      }
    }

    metric('line.reminder.batch', 1, { outcome: 'success' });
    metric('line.reminder.sent_count', sentCount);
    if (failedCount > 0) {
      metric('line.reminder.failed_count', failedCount);
    }

    // PDPA auto-cleanup: prune LINE AI chat history older than 14 days
    try {
      const cutoffIso = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
      const { error: pruneErr } = await supabase
        .from('chat_messages')
        .delete()
        .lt('created_at', cutoffIso);
      if (pruneErr) {
        console.warn('[daily-reminder] chat_messages PDPA cleanup skipped:', pruneErr.message);
        metric('line.chat_cleanup', 1, { outcome: 'skipped' });
      } else {
        metric('line.chat_cleanup', 1, { outcome: 'success' });
      }
    } catch {
      metric('line.chat_cleanup', 1, { outcome: 'skipped' });
    }

    console.log(
      `[daily-reminder] Completed for ${todayIso}: targets=${targets.length}, sent=${sentCount}, failed=${failedCount}`
    );
  } catch (err) {
    console.error('[daily-reminder] Unexpected error:', err);
    metric('line.reminder.batch', 1, { outcome: 'error' });
    throw err;
  } finally {
    metric('line.reminder.duration_ms', performance.now() - startedAt);
  }
});
