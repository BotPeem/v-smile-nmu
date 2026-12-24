import { metric } from '@vercel/functions';
import { GoogleGenAI } from '@google/genai';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  getSupabaseAdmin,
  getSupabaseServiceKey,
  getSupabaseUrl,
} from '../_lib/supabaseAdmin.js';
import {
  getLineChannelAccessToken,
  getLineChannelSecret,
  pushLineMessages,
  replyLineMessages,
  resolveLiffBaseUrl,
  resolvePublicBaseUrl,
  verifyLineSignature,
} from '../_lib/lineClient.js';
import {
  buildCancelledReplyFlex,
  buildCompactStatusFlex,
  buildConfirmedReplyFlex,
  buildCrisisEmergencyFlex,
  buildRatedReplyFlex,
} from '../_lib/lineFlex.js';
import { createFeedbackCardToken } from '../_lib/feedbackToken.js';
import { detectCrisisMessage } from '../_lib/crisisGuardrail.js';
import { buildFukuSystemInstruction } from '../_lib/fukuPrompts.js';

interface LineWebhookEvent {
  type: string;
  replyToken?: string;
  source?: {
    type?: string;
    userId?: string;
  };
  message?: {
    id?: string;
    type?: string;
    text?: string;
  };
  postback?: {
    data?: string;
  };
}

interface LineWebhookPayload {
  events?: LineWebhookEvent[];
}

interface ChatHistoryTurn {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';
const FALLBACK_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash-lite',
  'gemini-flash-latest',
];

/**
 * Strips accidental whitespace or surrounding quotes copied from .env files.
 */
function readCleanGeminiApiKey(): string {
  const raw = process.env.GEMINI_API_KEY || '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

/**
 * Prevents Gemini AI from replying to LINE Postback `displayText` echo messages
 * (when a user taps Confirm / Cancel / Rate 1-5 on Flex cards, LINE sends BOTH a postback AND a text echo).
 */
function isPostbackDisplayTextEcho(text: string): boolean {
  const trimmed = text.trim();
  if (
    trimmed === 'ยืนยันนัดหมายวันนี้ครับ' ||
    trimmed === 'ขอยกเลิกนัดหมายครับ'
  ) {
    return true;
  }
  return /^ให้คะแนนความพึงพอใจ [1-5]\/5 ครับ$/.test(trimmed);
}

/**
 * Fetches the last 8 conversation turns for a LINE user so Nong Fuku keeps context without wasting tokens.
 * Gracefully degrades to empty history if `chat_messages` table has not been created yet.
 */
async function fetchChatHistory(
  supabase: SupabaseClient,
  lineUserId: string | null,
  limit = 8
): Promise<ChatHistoryTurn[]> {
  if (!lineUserId) return [];
  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('role, content')
      .eq('line_user_id', lineUserId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error || !Array.isArray(data) || data.length === 0) return [];

    const rawTurns: ChatHistoryTurn[] = data
      .reverse()
      .filter(
        (row) =>
          (row.role === 'user' || row.role === 'model') &&
          typeof row.content === 'string' &&
          row.content.trim().length > 0
      )
      .map((row) => ({
        role: row.role as 'user' | 'model',
        parts: [{ text: String(row.content).slice(0, 1200) }],
      }));

    // Sanitize so Gemini strictly receives alternating turns starting with 'user' and ending with 'model'
    const sanitized: ChatHistoryTurn[] = [];
    for (const turn of rawTurns) {
      if (sanitized.length === 0 && turn.role !== 'user') continue;
      const last = sanitized[sanitized.length - 1];
      if (last && last.role === turn.role) {
        // Merge consecutive same-role turns cleanly
        last.parts[0].text = `${last.parts[0].text}\n${turn.parts[0].text}`.slice(0, 1500);
      } else {
        sanitized.push(turn);
      }
    }
    if (sanitized.length > 0 && sanitized[sanitized.length - 1].role === 'user') {
      sanitized.pop();
    }
    return sanitized;
  } catch {
    return [];
  }
}

async function persistChatMessages(
  supabase: SupabaseClient,
  rows: Array<{ line_user_id: string; role: 'user' | 'model'; content: string; is_crisis?: boolean }>
): Promise<void> {
  if (rows.length === 0) return;
  try {
    await supabase.from('chat_messages').insert(rows);
  } catch {
    // Non-fatal: table may not exist yet before SQL migration is run
  }
}

/**
 * Calls Google Gemini API via `@google/genai` with automatic model fallback if a configured model ID is unavailable.
 */
async function generateFukuAiReply(
  apiKey: string,
  userText: string,
  history: ChatHistoryTurn[]
): Promise<{ text: string; modelUsed: string; attempts: string[] }> {
  const ai = new GoogleGenAI({ apiKey });
  const configuredModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const candidateModels = Array.from(
    new Set([configuredModel, DEFAULT_GEMINI_MODEL, ...FALLBACK_GEMINI_MODELS])
  );

  const contents: ChatHistoryTurn[] = [
    ...history,
    { role: 'user', parts: [{ text: userText.slice(0, 1500) }] },
  ];

  const systemInstruction = buildFukuSystemInstruction();
  let lastError: unknown = null;
  const attempts: string[] = [];

  for (const modelName of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
          maxOutputTokens: 512,
        },
      });
      const replyText = (response.text || '').trim();
      if (replyText) {
        return { text: replyText, modelUsed: modelName, attempts };
      }
      attempts.push(`${modelName}: empty_response`);
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const shortErr = errMsg.slice(0, 220);
      attempts.push(`${modelName}: ${shortErr}`);
      console.warn(`[line/webhook] Gemini model "${modelName}" failed:`, shortErr);

      const lower = errMsg.toLowerCase();
      const isAuthError =
        lower.includes('api_key_invalid') ||
        lower.includes('api key not valid') ||
        lower.includes('permission_denied') ||
        lower.includes('unauthenticated');
      if (isAuthError) {
        break;
      }
    }
  }

  const finalMessage =
    lastError instanceof Error
      ? `${lastError.message} | attempts: ${attempts.join(' || ')}`
      : `All models failed (${attempts.join(' | ')})`;
  throw new Error(finalMessage);
}

/**
 * Updates an appointment row and VERIFIES via `.select('id, status')` that a row was genuinely modified.
 * Automatically falls back to base columns if the latest SQL migration columns (`confirmed_via`, etc.)
 * have not been added yet, so LINE -> Admin synchronization never fails silently.
 */
async function verifiedAppointmentUpdate(
  supabase: SupabaseClient,
  bookingId: string,
  primaryPatch: Record<string, unknown>,
  fallbackPatch: Record<string, unknown>
): Promise<{ ok: boolean; error?: string; row?: Record<string, unknown> | null }> {
  let { data, error } = await supabase
    .from('appointments')
    .update(primaryPatch)
    .eq('id', bookingId)
    .select('id, status')
    .maybeSingle();

  if (error && error.message.toLowerCase().includes('column')) {
    const retry = await supabase
      .from('appointments')
      .update(fallbackPatch)
      .eq('id', bookingId)
      .select('id, status')
      .maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    return { ok: false, error: error.message, row: null };
  }
  if (!data || !data.id) {
    return {
      ok: false,
      error:
        'Update matched 0 rows (verify SUPABASE_SERVICE_ROLE_KEY uses Secret/Service-Role key, not Publishable key)',
      row: null,
    };
  }
  return { ok: true, row: data as Record<string, unknown> };
}

/**
 * Sends a Flex Reply message via LINE Reply API (free quota), logging any LINE API rejection
 * and falling back to a plain-text reply / push so the user NEVER sees silence.
 */
async function sendReplyWithFallback(
  replyToken: string,
  lineUserId: string | null,
  flexMessage: ReturnType<typeof buildCompactStatusFlex>,
  fallbackPlainText: string,
  contextLabel: string
): Promise<boolean> {
  const res = await replyLineMessages(replyToken, [flexMessage]);
  if (res.sent) {
    return true;
  }

  console.error(
    `[line/webhook] Flex reply failed (${contextLabel}): status=${res.statusCode} reason=${res.reason}`
  );
  metric('line.reply_fallback', 1, { context: contextLabel });

  // Attempt plain-text reply first (works when Flex failed with 400 and replyToken is still unused)
  const textReply = await replyLineMessages(replyToken, [
    { type: 'text', text: fallbackPlainText },
  ]);
  if (textReply.sent) return true;

  // Final safety net: push plain text if replyToken expired or was consumed
  if (lineUserId) {
    const pushRes = await pushLineMessages(lineUserId, [
      { type: 'text', text: fallbackPlainText },
    ]);
    return pushRes.sent;
  }
  return false;
}

/**
 * GET /api/line/webhook — Health & safe env-readiness check (no secrets exposed).
 */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const serviceKey = getSupabaseServiceKey();
  const geminiKey = readCleanGeminiApiKey();

  // Safe live diagnostic probe (?diag=gemini) — exposes zero secrets
  if (url.searchParams.get('diag') === 'gemini') {
    if (!geminiKey) {
      return Response.json({
        ok: false,
        error: 'GEMINI_API_KEY is empty or missing',
      });
    }
    try {
      const testRes = await generateFukuAiReply(geminiKey, 'สวัสดีครับน้องฟุกุ', []);
      return Response.json({
        ok: true,
        modelUsed: testRes.modelUsed,
        replyPreview: testRes.text.slice(0, 180),
        attempts: testRes.attempts,
      });
    } catch (err) {
      return Response.json({
        ok: false,
        error: err instanceof Error ? err.message.slice(0, 400) : String(err),
      });
    }
  }

  return Response.json({
    ok: true,
    service: 'nmu-smile-line-webhook',
    config: {
      hasSupabaseUrl: Boolean(getSupabaseUrl()),
      hasSupabaseServiceKey: Boolean(serviceKey),
      usesPublishableKeyByMistake: Boolean(serviceKey && serviceKey.startsWith('sb_publishable_')),
      hasLineAccessToken: Boolean(getLineChannelAccessToken()),
      hasLineChannelSecret: Boolean(getLineChannelSecret()),
      hasGeminiApiKey: Boolean(geminiKey),
      geminiModel: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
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
    const assetBaseUrl = resolvePublicBaseUrl(request);

    if (events.length === 0) {
      return Response.json({ ok: true });
    }

    console.log(
      '[line/webhook] Incoming events:',
      events.map((e) => `${e.type}${e.postback?.data ? `(${e.postback.data})` : ''}`).join(', ')
    );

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
            body: 'คุณสามารถเช็กสุขภาพใจแบบไม่ระบุตัวตน ฝึกหายใจในมุมพักใจ หรือจองคิวศูนย์ศุภรได้จากเมนูด้านล่าง พร้อมรับแจ้งเตือนนัดหมายในแชทนี้ได้เลยครับ',
            altText: 'ยินดีต้อนรับสู่ NMU-Smile ศูนย์ศุภร ม.นวมินทราธิราช',
            heroImageUrl: `${assetBaseUrl}/images/line/card-reply-confirmed.jpg`,
            ctaLabel: 'เปิดแอป NMU-Smile',
            ctaUri: liffBaseUrl,
          }),
        ]);
        metric('line.webhook.event', 1, { type: 'follow', outcome: 'success' });
        continue;
      }

      // ---- TEXT MESSAGE: NONG FUKU AI CHATBOT (Crisis Guardrail -> Gemini + RAG + History) ----
      if (ev.type === 'message' && ev.message?.type === 'text') {
        const userText = (ev.message.text || '').trim();
        const lineUserId = ev.source?.userId || null;

        if (!userText || isPostbackDisplayTextEcho(userText)) {
          continue;
        }

        // Layer 1: Deterministic Crisis Guardrail BEFORE calling Gemini AI
        const crisisCheck = detectCrisisMessage(userText);
        if (crisisCheck.isCrisis) {
          console.warn(
            `[line/webhook] Crisis guardrail triggered (${crisisCheck.matchedCategory})`
          );
          const gentleOpening =
            'น้องฟุกุรับรู้ได้ว่าตอนนี้คุณกำลังเผชิญเรื่องที่หนักหนามาก ๆ นะครับ คุณไม่ได้อยู่คนเดียว อยากให้ลองคุยกับผู้เชี่ยวชาญที่พร้อมรับฟังคุณได้ทันทีตอนนี้เลยนะ 🤍';
          const emergencyCard = buildCrisisEmergencyFlex(assetBaseUrl, liffBaseUrl);

          const crisisRes = await replyLineMessages(replyToken, [
            { type: 'text', text: gentleOpening },
            emergencyCard,
          ]);
          if (!crisisRes.sent) {
            await replyLineMessages(replyToken, [
              {
                type: 'text',
                text: `${gentleOpening}\n\nสายด่วนสุขภาพจิต 1323 (ฟรี 24 ชม.)\nศูนย์ศุภร ม.นวมินทราธิราช โทร. 063-946-7477 / 063-946-7988`,
              },
            ]);
          }

          if (lineUserId) {
            await persistChatMessages(supabase, [
              {
                line_user_id: lineUserId,
                role: 'user',
                content: userText.slice(0, 1500),
                is_crisis: true,
              },
              {
                line_user_id: lineUserId,
                role: 'model',
                content: gentleOpening,
                is_crisis: true,
              },
            ]);
          }
          metric('line.chatbot.crisis_guardrail', 1, {
            category: crisisCheck.matchedCategory || 'matched',
          });
          continue;
        }

        // Layer 2: Google Gemini AI Empathetic Listener + NMU-Smile RAG + Memory
        const geminiApiKey = readCleanGeminiApiKey();
        if (!geminiApiKey) {
          console.warn('[line/webhook] GEMINI_API_KEY not configured — sending gentle fallback');
          await replyLineMessages(replyToken, [
            {
              type: 'text',
              text: 'สวัสดีครับ น้องฟุกุพร้อมดูแลใจคุณเสมอนะครับ 🦉 ตอนนี้ระบบสนทนาอัตโนมัติอยู่ระหว่างเชื่อมต่อ คุณสามารถกดใช้เมนูด้านล่างเพื่อเช็กสุขภาพใจ แวะมุมพักใจ หรือจองนัดหมายศูนย์ศุภรได้เลยครับ 🤍',
            },
          ]);
          metric('line.chatbot.reply', 1, { outcome: 'unconfigured' });
          continue;
        }

        const aiStart = performance.now();
        try {
          const history = await fetchChatHistory(supabase, lineUserId, 8);
          const { text: botReply, modelUsed } = await generateFukuAiReply(
            geminiApiKey,
            userText,
            history
          );

          await replyLineMessages(replyToken, [{ type: 'text', text: botReply }]);

          if (lineUserId) {
            await persistChatMessages(supabase, [
              {
                line_user_id: lineUserId,
                role: 'user',
                content: userText.slice(0, 1500),
                is_crisis: false,
              },
              {
                line_user_id: lineUserId,
                role: 'model',
                content: botReply.slice(0, 1500),
                is_crisis: false,
              },
            ]);
          }

          metric('line.chatbot.reply', 1, { outcome: 'success', model: modelUsed });
        } catch (aiErr) {
          console.error('[line/webhook] Gemini API Error:', aiErr);
          await replyLineMessages(replyToken, [
            {
              type: 'text',
              text: 'ตอนนี้น้องฟุกุกำลังพักสายตาแป๊บหนึ่งครับ ลองทักมาใหม่อีกทีในอีกสักครู่นะ หรือเลือกเช็กสุขภาพใจและมุมพักใจจากเมนูด้านล่างได้เลยครับ 🦉🤍',
            },
          ]);
          metric('line.chatbot.reply', 1, { outcome: 'error' });
        } finally {
          metric('line.chatbot.duration_ms', performance.now() - aiStart);
        }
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
        console.error('[line/webhook] Appointment not found:', bookingId, fetchErr?.message);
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

      const bookingSummary = {
        id: String(appt.id),
        refCode: String(appt.ref_code || ''),
        appointmentDate: String(appt.appointment_date || ''),
        timeSlot: String(appt.time_slot || ''),
        nickname: String(appt.nickname || ''),
        affiliation: appt.affiliation || '',
        yearLevel: appt.year_level || '',
        preferredLanguage: appt.preferred_language || 'th',
      };

      const normalizedStatus = String(appt.status || '').trim().toLowerCase();

      // ---- ACTION 1: CONFIRM APPOINTMENT (08:30 Reminder Card) ----
      if (action === 'confirm') {
        if (normalizedStatus === 'confirmed') {
          await sendReplyWithFallback(
            replyToken,
            lineUserId || appt.line_user_id || null,
            buildConfirmedReplyFlex(bookingSummary, assetBaseUrl, true),
            `นัดหมายรหัส ${bookingSummary.refCode} ยืนยันไว้เรียบร้อยแล้วครับ แล้วพบกันเวลา ${bookingSummary.timeSlot} น. ณ ศูนย์ศุภร ชั้น B3 นะครับ`,
            'confirm_already'
          );
          metric('line.webhook.postback', 1, { action: 'confirm', outcome: 'idempotent' });
          continue;
        }

        if (normalizedStatus !== 'pending' && normalizedStatus !== 'rescheduled') {
          await sendReplyWithFallback(
            replyToken,
            lineUserId || appt.line_user_id || null,
            buildCompactStatusFlex({
              badge: 'บันทึกสถานะแล้ว',
              badgeBg: '#FAF3E3',
              badgeColor: '#5A6170',
              title: 'รายการนี้ถูกดำเนินการไปแล้วครับ',
              body: `ระบบได้บันทึกสถานะปัจจุบันของนัดหมายรหัส ${bookingSummary.refCode} ไว้เรียบร้อยแล้วครับ`,
              altText: 'NMU-Smile: ระบบบันทึกสถานะรายการนี้ไว้แล้ว',
            }),
            `ระบบบันทึกสถานะปัจจุบันของนัดหมายรหัส ${bookingSummary.refCode} ไว้เรียบร้อยแล้วครับ`,
            'confirm_non_pending'
          );
          metric('line.webhook.postback', 1, { action: 'confirm', outcome: 'idempotent' });
          continue;
        }

        const nowIso = new Date().toISOString();
        const upd = await verifiedAppointmentUpdate(
          supabase,
          bookingId,
          {
            status: 'confirmed',
            confirmed_via: 'line',
            confirmed_at: nowIso,
            ...(lineUserId && !appt.line_user_id ? { line_user_id: lineUserId } : {}),
          },
          {
            status: 'confirmed',
          }
        );

        if (!upd.ok) {
          console.error('[line/webhook] Confirm sync failed for', bookingId, upd.error);
          metric('line.webhook.postback', 1, { action: 'confirm', outcome: 'db_error' });
          await sendReplyWithFallback(
            replyToken,
            lineUserId || appt.line_user_id || null,
            buildCompactStatusFlex({
              badge: 'ระบบขัดข้องชั่วคราว',
              badgeBg: '#FFE8EE',
              badgeColor: '#D94662',
              title: 'ไม่สามารถอัปเดตสถานะในระบบได้ชั่วคราวครับ',
              body: 'กรุณาลองกดปุ่มยืนยันนัดใหม่อีกครั้ง หรือโทรแจ้งศูนย์ศุภรที่ 063-946-7477 / 063-946-7988 ได้เลยครับ',
              altText: 'NMU-Smile: ไม่สามารถอัปเดตสถานะได้ชั่วคราว',
            }),
            'ไม่สามารถอัปเดตสถานะในระบบได้ชั่วคราว กรุณาลองกดยืนยันนัดใหม่อีกครั้ง หรือโทร 063-946-7477 / 063-946-7988 ครับ',
            'confirm_db_error'
          );
          continue;
        }

        console.log(
          `[line/webhook] Synced LINE confirm -> Admin DB for ${bookingSummary.refCode} (${bookingId})`
        );
        await sendReplyWithFallback(
          replyToken,
          lineUserId || appt.line_user_id || null,
          buildConfirmedReplyFlex(bookingSummary, assetBaseUrl, false),
          `ยืนยันนัดหมายเรียบร้อยครับ! แล้วพบกันวันนี้เวลา ${bookingSummary.timeSlot} น. ณ ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ (รหัส ${bookingSummary.refCode})`,
          'confirm_success'
        );
        metric('line.webhook.postback', 1, { action: 'confirm', outcome: 'success' });
        continue;
      }

      // ---- ACTION 2: CANCEL APPOINTMENT (08:30 Reminder Card) ----
      if (action === 'cancel') {
        if (normalizedStatus === 'cancelled') {
          await sendReplyWithFallback(
            replyToken,
            lineUserId || appt.line_user_id || null,
            buildCancelledReplyFlex(bookingSummary, assetBaseUrl, liffBaseUrl),
            `นัดหมายรหัส ${bookingSummary.refCode} ถูกยกเลิกไว้เรียบร้อยแล้วครับ หากพร้อมสามารถจองใหม่ได้เสมอนะครับ`,
            'cancel_already'
          );
          metric('line.webhook.postback', 1, { action: 'cancel', outcome: 'idempotent' });
          continue;
        }

        if (normalizedStatus === 'completed') {
          await sendReplyWithFallback(
            replyToken,
            lineUserId || appt.line_user_id || null,
            buildCompactStatusFlex({
              badge: 'เสร็จสิ้นแล้ว',
              badgeBg: '#FAF3E3',
              badgeColor: '#5A6170',
              title: 'นัดหมายนี้เสร็จสิ้นการรับบริการแล้วครับ',
              body: 'รายการนี้ถูกบันทึกว่าเสร็จสิ้นแล้ว จึงไม่สามารถยกเลิกย้อนหลังได้ครับ',
              altText: 'NMU-Smile: นัดหมายนี้เสร็จสิ้นการรับบริการแล้ว',
            }),
            'นัดหมายนี้เสร็จสิ้นการรับบริการแล้ว จึงไม่สามารถยกเลิกย้อนหลังได้ครับ',
            'cancel_completed'
          );
          metric('line.webhook.postback', 1, { action: 'cancel', outcome: 'idempotent' });
          continue;
        }

        const nowIso = new Date().toISOString();
        const cancelUpd = await verifiedAppointmentUpdate(
          supabase,
          bookingId,
          {
            status: 'cancelled',
            cancelled_via: 'line',
            cancelled_at: nowIso,
          },
          {
            status: 'cancelled',
          }
        );

        if (!cancelUpd.ok) {
          console.error('[line/webhook] Cancel sync failed for', bookingId, cancelUpd.error);
          metric('line.webhook.postback', 1, { action: 'cancel', outcome: 'db_error' });
          await sendReplyWithFallback(
            replyToken,
            lineUserId || appt.line_user_id || null,
            buildCompactStatusFlex({
              badge: 'ระบบขัดข้องชั่วคราว',
              badgeBg: '#FFE8EE',
              badgeColor: '#D94662',
              title: 'ไม่สามารถยกเลิกนัดในระบบได้ชั่วคราวครับ',
              body: 'กรุณาลองกดใหม่อีกครั้ง หรือโทรแจ้งศูนย์ศุภรที่ 063-946-7477 / 063-946-7988 ได้เลยครับ',
              altText: 'NMU-Smile: ไม่สามารถยกเลิกนัดได้ชั่วคราว',
            }),
            'ไม่สามารถยกเลิกนัดในระบบได้ชั่วคราว กรุณาลองใหม่อีกครั้ง หรือโทร 063-946-7477 / 063-946-7988 ครับ',
            'cancel_db_error'
          );
          continue;
        }

        console.log(
          `[line/webhook] Synced LINE cancel -> Admin DB for ${bookingSummary.refCode} (${bookingId})`
        );
        await sendReplyWithFallback(
          replyToken,
          lineUserId || appt.line_user_id || null,
          buildCancelledReplyFlex(bookingSummary, assetBaseUrl, liffBaseUrl),
          `ยกเลิกนัดหมายรหัส ${bookingSummary.refCode} เรียบร้อยแล้วครับ หากวันไหนพร้อมสามารถจองนัดหมายใหม่ได้เสมอนะครับ`,
          'cancel_success'
        );
        metric('line.webhook.postback', 1, { action: 'cancel', outcome: 'success' });
        continue;
      }

      // ---- ACTION 3: 5-LEVEL IN-CHAT EVALUATION ----
      if (action === 'rate') {
        const score = Number(params.get('score'));
        if (!Number.isInteger(score) || score < 1 || score > 5) {
          continue;
        }

        const feedbackToken = createFeedbackCardToken();
        const targetUid = lineUserId || appt.line_user_id || null;

        if (appt.is_evaluated) {
          const { data: prevEval } = await supabase
            .from('evaluations')
            .select('score')
            .eq('appointment_id', bookingId)
            .maybeSingle();
          const savedScore = Number(prevEval?.score || score);

          await sendReplyWithFallback(
            replyToken,
            targetUid,
            buildRatedReplyFlex(
              savedScore,
              bookingSummary,
              assetBaseUrl,
              liffBaseUrl,
              true,
              feedbackToken
            ),
            `ระบบบันทึกคะแนนประเมิน ${savedScore}/5 ของคุณไว้เรียบร้อยแล้วครับ ขอบคุณมากนะครับ!`,
            'rate_already'
          );
          metric('line.webhook.postback', 1, { action: 'rate', outcome: 'idempotent' });
          continue;
        }

        const { error: evalErr } = await supabase.from('evaluations').insert([
          {
            appointment_id: bookingId,
            line_user_id: targetUid,
            score,
          },
        ]);

        if (evalErr) {
          // 23505 = unique_violation (user double-tapped quickly)
          if (evalErr.code === '23505') {
            await sendReplyWithFallback(
              replyToken,
              targetUid,
              buildRatedReplyFlex(
                score,
                bookingSummary,
                assetBaseUrl,
                liffBaseUrl,
                true,
                feedbackToken
              ),
              `ระบบบันทึกคะแนนประเมิน ${score}/5 ของคุณไว้เรียบร้อยแล้วครับ ขอบคุณมากนะครับ!`,
              'rate_duplicate'
            );
            metric('line.webhook.postback', 1, { action: 'rate', outcome: 'idempotent' });
            continue;
          }
          console.error('[line/webhook] Evaluation insert failed:', evalErr);
          metric('line.webhook.postback', 1, { action: 'rate', outcome: 'db_error' });
          // Still reply warmly so the user never experiences silence, while logging DB error clearly
          await sendReplyWithFallback(
            replyToken,
            targetUid,
            buildRatedReplyFlex(
              score,
              bookingSummary,
              assetBaseUrl,
              liffBaseUrl,
              false,
              feedbackToken
            ),
            `ขอบคุณสำหรับคะแนนประเมิน ${score}/5 นะครับ! น้องฟุกุและพี่ ๆ ศูนย์ศุภรขอขอบคุณทุกเสียงสะท้อนครับ`,
            'rate_db_error_reply'
          );
          continue;
        }

        await verifiedAppointmentUpdate(
          supabase,
          bookingId,
          { is_evaluated: true },
          { is_evaluated: true }
        );

        console.log(
          `[line/webhook] Recorded LINE rating ${score}/5 for ${bookingSummary.refCode} (${bookingId})`
        );
        await sendReplyWithFallback(
          replyToken,
          targetUid,
          buildRatedReplyFlex(
            score,
            bookingSummary,
            assetBaseUrl,
            liffBaseUrl,
            false,
            feedbackToken
          ),
          `ขอบคุณสำหรับคะแนนประเมิน ${score}/5 นะครับ! น้องฟุกุและพี่ ๆ ศูนย์ศุภรดีใจมากที่ได้ดูแลคุณครับ`,
          'rate_success'
        );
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
