import { metric } from '@vercel/functions';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';

interface ScreeningLogBody {
  pathway?: string;
  overallTriage?: string;
  isCrisis?: boolean;
  twoQPositive?: boolean | null;
  twoQScore?: number | null;
  nineQScore?: number | null;
  eightQScore?: number | null;
  st5Score?: number | null;
  who5Score?: number | null;
  cbiScore?: number | null;
  gad7Score?: number | null;
  modulesCompleted?: string[];
  qrSource?: string | null;
  language?: string;
}

function getBangkokTimeParts(now = new Date()): {
  bangkokDate: string;
  bangkokHour: number;
  bangkokDow: number;
} {
  const dateFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const bangkokDate = dateFmt.format(now);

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
  const bangkokDow = dowMap[weekdayStr] ?? 0;

  return { bangkokDate, bangkokHour, bangkokDow };
}

function clampNullableInt(val: unknown, min: number, max: number): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  if (!Number.isFinite(n)) return null;
  return Math.max(min, Math.min(max, Math.round(n)));
}

/**
 * POST /api/screenings/log
 * Stores 100% PDPA-anonymous mental health screening results + Bangkok timestamp metadata
 * for temporal epidemiological analysis (exam-week spikes, circadian late-night distress, etc.).
 * Zero personally identifiable fields are accepted or saved.
 */
export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();

  try {
    const body = (await request.json()) as ScreeningLogBody;

    const allowedTriage = new Set(['green', 'yellow', 'orange', 'red']);
    const overallTriage = allowedTriage.has(String(body.overallTriage || ''))
      ? String(body.overallTriage)
      : 'green';

    const pathway =
      body.pathway === 'supplemental' || body.pathway === 'all' ? body.pathway : 'clinical';

    const modulesCompleted = Array.isArray(body.modulesCompleted)
      ? body.modulesCompleted
          .map((m) => String(m).trim().slice(0, 24))
          .filter(Boolean)
          .slice(0, 12)
      : [];

    const qrSource = body.qrSource
      ? String(body.qrSource).trim().toLowerCase().slice(0, 64)
      : null;

    const language = body.language === 'en' ? 'en' : 'th';
    const { bangkokDate, bangkokHour, bangkokDow } = getBangkokTimeParts();

    const row = {
      pathway,
      overall_triage: overallTriage,
      is_crisis: Boolean(body.isCrisis),
      two_q_positive:
        typeof body.twoQPositive === 'boolean' ? body.twoQPositive : null,
      two_q_score: clampNullableInt(body.twoQScore, 0, 2),
      nine_q_score: clampNullableInt(body.nineQScore, 0, 27),
      eight_q_score: clampNullableInt(body.eightQScore, 0, 52),
      st5_score: clampNullableInt(body.st5Score, 0, 15),
      who5_score: clampNullableInt(body.who5Score, 0, 100),
      cbi_score: clampNullableInt(body.cbiScore, 0, 100),
      gad7_score: clampNullableInt(body.gad7Score, 0, 21),
      modules_completed: modulesCompleted,
      qr_source: qrSource,
      language,
      bangkok_date: bangkokDate,
      bangkok_hour: bangkokHour,
      bangkok_dow: bangkokDow,
    };

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('screening_logs')
      .insert([row])
      .select('id, bangkok_date, bangkok_hour')
      .single();

    if (error) {
      console.error('[screenings/log] Supabase insert error:', error.message);
      metric('screening.logged', 1, { triage: overallTriage, pathway, outcome: 'db_error' });
      return Response.json({ ok: false, error: error.message }, { status: 500 });
    }

    metric('screening.logged', 1, { triage: overallTriage, pathway, outcome: 'success' });
    return Response.json({ ok: true, id: data?.id });
  } catch (err) {
    console.error('[screenings/log] Unexpected error:', err);
    metric('screening.logged', 1, { triage: 'unknown', pathway: 'unknown', outcome: 'error' });
    return Response.json({ ok: false, error: 'Failed to log screening' }, { status: 500 });
  } finally {
    metric('screening.log_duration_ms', performance.now() - startedAt);
  }
}
