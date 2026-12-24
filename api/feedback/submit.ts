import { metric } from '@vercel/functions';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import { verifyFeedbackCardToken } from '../_lib/feedbackToken.js';

interface SubmitFeedbackBody {
  token?: string;
  category?: string;
  message?: string;
}

const ALLOWED_CATEGORIES = new Set([
  'general',
  'counselor',
  'facility',
  'booking',
  'praise',
]);

/**
 * GET /api/feedback/submit?token=...
 * Validates whether the signed card invite token is authentic (contains zero PII).
 */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const token = url.searchParams.get('token');
  const valid = verifyFeedbackCardToken(token);
  return Response.json({ ok: true, valid });
}

/**
 * POST /api/feedback/submit
 * Accepts 100% anonymous feedback ONLY from visitors holding a valid signed token
 * generated on the LINE Post-Visit Review Reply Card.
 * Stores ZERO personal identifiers (no name, no phone, no LINE ID, no booking ID).
 */
export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();

  try {
    const body = (await request.json()) as SubmitFeedbackBody;
    const token = body.token?.trim();
    const rawCategory = body.category?.trim() || 'general';
    const category = ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : 'general';
    const message = body.message?.trim() || '';

    if (!verifyFeedbackCardToken(token)) {
      metric('feedback.submitted', 1, { outcome: 'invalid_token', category });
      return Response.json(
        {
          ok: false,
          error:
            'หน้านี้เปิดให้ส่งข้อเสนอแนะได้เฉพาะผ่านปุ่มบนการ์ดหลังประเมินความพึงพอใจในแชท LINE OA เท่านั้นครับ',
        },
        { status: 403 }
      );
    }

    if (message.length < 2 || message.length > 1500) {
      metric('feedback.submitted', 1, { outcome: 'validation_error', category });
      return Response.json(
        { ok: false, error: 'กรุณากรอกข้อเสนอแนะอย่างน้อย 2 ตัวอักษร (สูงสุด 1,500 ตัวอักษร) ครับ' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('anonymous_feedback').insert([
      {
        category,
        message,
      },
    ]);

    if (error) {
      console.error('[feedback/submit] Supabase insert error:', error);
      metric('feedback.submitted', 1, { outcome: 'db_error', category });
      return Response.json(
        { ok: false, error: 'ไม่สามารถบันทึกข้อเสนอแนะได้ในขณะนี้ กรุณาลองใหม่อีกครั้งครับ' },
        { status: 500 }
      );
    }

    metric('feedback.submitted', 1, { outcome: 'success', category });
    return Response.json({ ok: true });
  } catch (err) {
    console.error('[feedback/submit] Unexpected error:', err);
    metric('feedback.submitted', 1, { outcome: 'error', category: 'general' });
    return Response.json({ ok: false, error: 'Server error' }, { status: 500 });
  } finally {
    metric('feedback.submit_duration_ms', performance.now() - startedAt);
  }
}
