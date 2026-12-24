import { metric } from '@vercel/functions';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';

interface QrTrackBody {
  action?: 'scan' | 'convert_assessment' | 'convert_booking';
  code?: string;
  scanId?: string;
  deviceType?: string;
  referrer?: string;
}

function getBangkokTimeParts(now = new Date()): {
  bangkokDate: string;
  bangkokHour: number;
  bangkokDow: number;
} {
  const bangkokDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Bangkok',
    hour: '2-digit',
    hour12: false,
  }).format(now);
  const parsedHour = Number(hourStr);
  const bangkokHour = Number.isFinite(parsedHour) ? parsedHour % 24 : 0;

  const weekdayStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Bangkok',
    weekday: 'short',
  }).format(now);
  const dowMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return { bangkokDate, bangkokHour, bangkokDow: dowMap[weekdayStr] ?? 0 };
}

function detectDeviceType(request: Request, clientHint?: string): string {
  if (clientHint === 'mobile' || clientHint === 'tablet' || clientHint === 'desktop') {
    return clientHint;
  }
  const ua = (request.headers.get('user-agent') || '').toLowerCase();
  if (/ipad|tablet/.test(ua)) return 'tablet';
  if (/mobile|iphone|android|line\//.test(ua)) return 'mobile';
  return 'desktop';
}

/**
 * POST /api/qr/track
 * Tracks physical QR placement scans and downstream conversions (assessment / booking)
 * without storing any user PII.
 */
export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();
  let action = 'unknown';

  try {
    const body = (await request.json()) as QrTrackBody;
    action = body.action || 'scan';
    const supabase = getSupabaseAdmin();

    if (action === 'scan') {
      const code = (body.code || '').trim().toLowerCase().slice(0, 64);
      if (!code) {
        metric('qr.event', 1, { action: 'scan', outcome: 'invalid_code' });
        return Response.json({ ok: false, error: 'Missing QR code' }, { status: 400 });
      }

      const { data: campaign } = await supabase
        .from('qr_campaigns')
        .select('id, code, location_name, zone, is_active')
        .eq('code', code)
        .maybeSingle();

      const { bangkokDate, bangkokHour, bangkokDow } = getBangkokTimeParts();
      const deviceType = detectDeviceType(request, body.deviceType);

      const { data: scanRow, error: insertErr } = await supabase
        .from('qr_scans')
        .insert([
          {
            campaign_id: campaign?.id || null,
            campaign_code: code,
            device_type: deviceType,
            referrer: (body.referrer || '').slice(0, 120),
            bangkok_date: bangkokDate,
            bangkok_hour: bangkokHour,
            bangkok_dow: bangkokDow,
          },
        ])
        .select('id')
        .single();

      if (insertErr) {
        console.error('[qr/track] Scan insert error:', insertErr.message);
        metric('qr.event', 1, { action: 'scan', outcome: 'db_error' });
        return Response.json({ ok: false, error: insertErr.message }, { status: 500 });
      }

      metric('qr.event', 1, { action: 'scan', outcome: 'success' });
      return Response.json({
        ok: true,
        scanId: scanRow?.id || null,
        knownCampaign: Boolean(campaign),
      });
    }

    if (action === 'convert_assessment' || action === 'convert_booking') {
      const scanId = (body.scanId || '').trim();
      if (!scanId) {
        return Response.json({ ok: false, error: 'Missing scanId' }, { status: 400 });
      }

      const patch =
        action === 'convert_assessment'
          ? { converted_assessment: true }
          : { converted_booking: true };

      const { error: updErr } = await supabase
        .from('qr_scans')
        .update(patch)
        .eq('id', scanId);

      if (updErr) {
        console.error('[qr/track] Conversion update error:', updErr.message);
        metric('qr.event', 1, { action, outcome: 'db_error' });
        return Response.json({ ok: false, error: updErr.message }, { status: 500 });
      }

      metric('qr.event', 1, { action, outcome: 'success' });
      return Response.json({ ok: true });
    }

    return Response.json({ ok: false, error: 'Unsupported action' }, { status: 400 });
  } catch (err) {
    console.error('[qr/track] Unexpected error:', err);
    metric('qr.event', 1, { action, outcome: 'error' });
    return Response.json({ ok: false, error: 'QR tracking error' }, { status: 500 });
  } finally {
    metric('qr.track_duration_ms', performance.now() - startedAt);
  }
}
