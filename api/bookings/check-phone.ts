import { metric } from '@vercel/functions';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';

interface CheckPhoneBody {
  phone?: string;
}

/**
 * POST /api/bookings/check-phone
 * Privacy-Preserving Phone Check (PDPA):
 * Normalizes digits and checks whether a prior non-cancelled appointment exists.
 * Returns ONLY `{ ok: true, found: boolean }` — NEVER exposes names, dates, or booking details.
 */
export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();

  try {
    const body = (await request.json()) as CheckPhoneBody;
    const digits = (body.phone || '').replace(/\D/g, '');

    if (digits.length < 9) {
      return Response.json({ ok: true, found: false });
    }

    const supabase = getSupabaseAdmin();

    // Primary path: fast SECURITY DEFINER RPC in Postgres
    const { data: rpcFound, error: rpcErr } = await supabase.rpc('check_returning_phone', {
      target_phone: digits,
    });

    if (!rpcErr && typeof rpcFound === 'boolean') {
      metric('booking.phone_check', 1, {
        outcome: rpcFound ? 'returning' : 'not_found',
      });
      return Response.json({ ok: true, found: rpcFound });
    }

    // Graceful fallback before new SQL RPC is applied: compare normalized digits server-side
    const { data: rows, error: selErr } = await supabase
      .from('appointments')
      .select('contact, status')
      .neq('status', 'cancelled');

    if (selErr) {
      console.error('[bookings/check-phone] Query error:', selErr);
      metric('booking.phone_check', 1, { outcome: 'db_error' });
      return Response.json({ ok: true, found: false });
    }

    const found = (rows || []).some(
      (r) => String(r.contact || '').replace(/\D/g, '') === digits
    );

    metric('booking.phone_check', 1, {
      outcome: found ? 'returning' : 'not_found',
    });
    return Response.json({ ok: true, found });
  } catch (err) {
    console.error('[bookings/check-phone] Unexpected error:', err);
    metric('booking.phone_check', 1, { outcome: 'error' });
    return Response.json({ ok: true, found: false });
  } finally {
    metric('booking.phone_check_duration_ms', performance.now() - startedAt);
  }
}
