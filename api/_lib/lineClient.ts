import crypto from 'node:crypto';

export interface LineMessagePayload {
  type: string;
  [key: string]: unknown;
}

export interface LineSendResult {
  sent: boolean;
  reason?: string;
  statusCode?: number;
}

const LINE_PUSH_URL = 'https://api.line.me/v2/bot/message/push';
const LINE_REPLY_URL = 'https://api.line.me/v2/bot/message/reply';

export function getLineChannelAccessToken(): string | null {
  return process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim() || null;
}

export function getLineChannelSecret(): string | null {
  return process.env.LINE_CHANNEL_SECRET?.trim() || null;
}

/**
 * Resolves public HTTPS base URL for images hosted under /public (required by LINE Flex Message).
 */
export function resolvePublicBaseUrl(request?: Request): string {
  const configured =
    process.env.PUBLIC_APP_URL?.trim() ||
    process.env.VITE_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }

  const vercelUrl =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const withScheme = vercelUrl.startsWith('http')
      ? vercelUrl
      : `https://${vercelUrl}`;
    return withScheme.replace(/\/+$/, '');
  }

  if (request) {
    try {
      const origin = new URL(request.url).origin;
      if (origin.startsWith('https://')) return origin;
    } catch {
      // ignore
    }
  }

  return 'https://v-smile-nmu.vercel.app';
}

/**
 * Resolves LIFF deep-link URL so clicking buttons on LINE cards opens inside LINE seamlessly.
 */
export function resolveLiffBaseUrl(request?: Request): string {
  const liffId =
    process.env.LINE_LIFF_ID?.trim() ||
    process.env.VITE_LINE_LIFF_ID?.trim() ||
    '2012858878-lC2glvF8';
  if (liffId) {
    return `https://liff.line.me/${liffId}`;
  }
  return resolvePublicBaseUrl(request);
}

/**
 * Verifies LINE Webhook X-Line-Signature header using HMAC-SHA256.
 */
export function verifyLineSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = getLineChannelSecret();
  if (!secret || !signatureHeader) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody, 'utf8')
    .digest('base64');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(signatureHeader.trim(), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Sends a LINE Push Message (used for Flow 1 Booking Confirmation, Flow 2 08:30 Reminder, Flow 3 Post-Visit).
 */
export async function pushLineMessages(
  toUserId: string,
  messages: LineMessagePayload[]
): Promise<LineSendResult> {
  const token = getLineChannelAccessToken();
  if (!token) {
    return { sent: false, reason: 'LINE_CHANNEL_ACCESS_TOKEN not configured' };
  }
  if (!toUserId || !toUserId.trim()) {
    return { sent: false, reason: 'No line_user_id attached to booking' };
  }

  const res = await fetch(LINE_PUSH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      to: toUserId.trim(),
      messages,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('[LINE Push Error]', res.status, errText);
    return {
      sent: false,
      statusCode: res.status,
      reason: `LINE API ${res.status}: ${errText.slice(0, 200)}`,
    };
  }

  return { sent: true, statusCode: res.status };
}

/**
 * Sends a LINE Reply Message (free quota, used inside Webhook postback/follow handlers).
 */
export async function replyLineMessages(
  replyToken: string,
  messages: LineMessagePayload[]
): Promise<LineSendResult> {
  const token = getLineChannelAccessToken();
  if (!token || !replyToken) {
    return { sent: false, reason: 'Missing token or replyToken' };
  }

  const res = await fetch(LINE_REPLY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      replyToken,
      messages,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('[LINE Reply Error]', res.status, errText);
    return {
      sent: false,
      statusCode: res.status,
      reason: `LINE Reply ${res.status}: ${errText.slice(0, 200)}`,
    };
  }

  return { sent: true, statusCode: res.status };
}
