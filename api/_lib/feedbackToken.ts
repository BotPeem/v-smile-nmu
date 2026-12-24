import crypto from 'node:crypto';
import { getLineChannelSecret } from './lineClient.js';
import { getSupabaseServiceKey } from './supabaseAdmin.js';

function getSigningSecret(): string {
  return (
    process.env.FEEDBACK_TOKEN_SECRET?.trim() ||
    getLineChannelSecret() ||
    getSupabaseServiceKey() ||
    'nmu-smile-anonymous-card-invite-v1'
  );
}

/**
 * Creates a signed, 100% anonymous invite token embedded ONLY inside the LINE Post-Visit Rating Reply Card.
 * Contains ZERO PII (only random nonce + expiry timestamp + HMAC signature).
 */
export function createFeedbackCardToken(ttlDays = 30): string {
  const nonce = crypto.randomBytes(8).toString('hex');
  const exp = Date.now() + ttlDays * 24 * 60 * 60 * 1000;
  const payload = `${nonce}.${exp}`;
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload, 'utf8')
    .digest('base64url')
    .slice(0, 24);
  return `${payload}.${sig}`;
}

/**
 * Verifies that a feedback token genuinely came from the LINE Post-Visit Rating Reply Card
 * and has not been forged or expired.
 */
export function verifyFeedbackCardToken(rawToken: string | null | undefined): boolean {
  if (!rawToken) return false;
  const parts = rawToken.trim().split('.');
  if (parts.length !== 3) return false;

  const [nonce, expStr, providedSig] = parts;
  if (!nonce || !expStr || !providedSig) return false;
  if (!/^[0-9a-f]{12,32}$/i.test(nonce)) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  const payload = `${nonce}.${expStr}`;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload, 'utf8')
    .digest('base64url')
    .slice(0, 24);

  const a = Buffer.from(expectedSig, 'utf8');
  const b = Buffer.from(providedSig, 'utf8');
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}
