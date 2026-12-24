import { metric } from '@vercel/functions';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';
import { getClosedDateReason, getFullSlotsForDate } from '../_lib/slotQuota.js';

/**
 * GET /api/bookings/slots?date=...&dateIso=...&channel=onsite
 * Returns ONLY `fullSlots: string[]` (and `closedReason` if holiday) based on hidden staff quota rules.
 * Never exposes quota counts or current booking numbers to public users.
 */
export async function GET(request: Request): Promise<Response> {
  const startedAt = performance.now();

  try {
    const url = new URL(request.url);
    const date = url.searchParams.get('date')?.trim() || '';
    const dateIso = url.searchParams.get('dateIso')?.trim() || null;
    const channel = url.searchParams.get('channel')?.trim() || 'onsite';

    if (!date && !dateIso) {
      return Response.json({ ok: false, error: 'Missing date parameter' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const [closedReason, fullSlots] = await Promise.all([
      getClosedDateReason(supabase, dateIso),
      getFullSlotsForDate(supabase, date || dateIso || '', dateIso, channel),
    ]);

    metric('booking.slots_checked', 1, { outcome: 'success' });
    return Response.json({ ok: true, fullSlots, closedReason });
  } catch (err) {
    console.error('[bookings/slots] Error:', err);
    metric('booking.slots_checked', 1, { outcome: 'error' });
    return Response.json({ ok: false, fullSlots: [], closedReason: null }, { status: 500 });
  } finally {
    metric('booking.slots_duration_ms', performance.now() - startedAt);
  }
}
