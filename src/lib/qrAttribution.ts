import { supabase } from './supabase';

const QR_CODE_KEY = 'nmu_smile_qr_code';
const QR_SCAN_ID_KEY = 'nmu_smile_qr_scan_id';

function extractQrCodeFromWindow(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const direct = params.get('qr') || params.get('utm_qr') || params.get('src');
  if (direct && direct.trim()) return direct.trim().toLowerCase().slice(0, 64);

  const liffState = params.get('liff.state');
  if (liffState) {
    try {
      const decoded = decodeURIComponent(liffState);
      const fakeUrl = new URL(
        decoded.startsWith('/') || decoded.startsWith('?') ? decoded : `/${decoded}`,
        'https://liff.local'
      );
      const fromLiff = fakeUrl.searchParams.get('qr');
      if (fromLiff && fromLiff.trim()) return fromLiff.trim().toLowerCase().slice(0, 64);
    } catch {
      // ignore malformed liff.state
    }
  }
  return null;
}

function getClientDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function getBangkokTimeParts() {
  const now = new Date();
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
  const weekdayStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Bangkok',
    weekday: 'short',
  }).format(now);
  const dowMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    bangkokDate,
    bangkokHour: Number(hourStr) % 24,
    bangkokDow: dowMap[weekdayStr] ?? 0,
  };
}

export function getActiveQrCode(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(QR_CODE_KEY) || extractQrCodeFromWindow();
  } catch {
    return extractQrCodeFromWindow();
  }
}

/**
 * Called once on App startup. If URL carries `?qr=<code>`, records a deduplicated scan per browser session.
 */
export async function initQrAttribution(): Promise<void> {
  if (typeof window === 'undefined') return;
  const code = extractQrCodeFromWindow();
  if (!code) return;

  try {
    const existingCode = window.sessionStorage.getItem(QR_CODE_KEY);
    const existingScanId = window.sessionStorage.getItem(QR_SCAN_ID_KEY);
    if (existingCode === code && existingScanId) {
      return; // Already recorded this QR scan in this session
    }
    window.sessionStorage.setItem(QR_CODE_KEY, code);

    const deviceType = getClientDeviceType();
    const referrer = (document.referrer || '').slice(0, 120);

    // 1. Primary path: Vercel API (/api/qr/track)
    let recorded = false;
    try {
      const res = await fetch('/api/qr/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'scan', code, deviceType, referrer }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const json = await res.json();
        if (json?.ok && json.scanId) {
          window.sessionStorage.setItem(QR_SCAN_ID_KEY, String(json.scanId));
          recorded = true;
        }
      }
    } catch {
      // Local Vite dev fallback below
    }

    // 2. Fallback: Direct Supabase anon insert (RLS allows anon INSERT on qr_scans)
    if (!recorded && supabase) {
      const { data: camp } = await supabase
        .from('qr_campaigns')
        .select('id')
        .eq('code', code)
        .maybeSingle();
      const { bangkokDate, bangkokHour, bangkokDow } = getBangkokTimeParts();
      const { data: scanRow } = await supabase
        .from('qr_scans')
        .insert([
          {
            campaign_id: camp?.id || null,
            campaign_code: code,
            device_type: deviceType,
            referrer,
            bangkok_date: bangkokDate,
            bangkok_hour: bangkokHour,
            bangkok_dow: bangkokDow,
          },
        ])
        .select('id')
        .maybeSingle();
      if (scanRow?.id) {
        window.sessionStorage.setItem(QR_SCAN_ID_KEY, String(scanRow.id));
      }
    }
  } catch {
    // Silent telemetry: never interrupt user experience
  }
}

export async function trackQrConversion(type: 'assessment' | 'booking'): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const scanId = window.sessionStorage.getItem(QR_SCAN_ID_KEY);
    if (!scanId) return;

    const action = type === 'assessment' ? 'convert_assessment' : 'convert_booking';
    await fetch('/api/qr/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, scanId }),
    }).catch(() => {});
  } catch {
    // Silent
  }
}
