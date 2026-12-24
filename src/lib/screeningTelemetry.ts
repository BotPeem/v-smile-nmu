import { AssessmentResult, DimensionScore } from '../types/assessment';
import { supabase } from './supabase';
import { getActiveQrCode } from './qrAttribution';
import { AppLang } from '../contexts/LanguageContext';

const TRIAGE_COLOR_MAP: Record<AssessmentResult['overallTriage'], 'green' | 'yellow' | 'orange' | 'red'> = {
  normal: 'green',
  mild: 'yellow',
  moderate: 'orange',
  severe: 'red',
};

function getDim(dims: DimensionScore[], key: DimensionScore['key']): DimensionScore | undefined {
  return dims.find((d) => d.key === key);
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

/**
 * Silently records 100% PDPA-anonymous mental health screening scores & Bangkok timestamp
 * so ศูนย์ศุภร staff can analyze exam-period spikes, circadian late-night distress,
 * and pathway cascades without storing any user PII.
 */
export async function logAnonymousScreening(
  result: AssessmentResult,
  language: AppLang = 'th'
): Promise<void> {
  try {
    const q2 = getDim(result.dimensions, 'q2');
    const q9 = getDim(result.dimensions, 'q9');
    const q8 = getDim(result.dimensions, 'q8');
    const st5 = getDim(result.dimensions, 'st5');
    const who5 = getDim(result.dimensions, 'who5');
    const cbi = getDim(result.dimensions, 'cbi');
    const gad7 = getDim(result.dimensions, 'gad7');

    const modulesCompleted = result.dimensions.map((d) => d.key);
    const hasClinical = Boolean(q2 || q9 || q8);
    const hasSupplemental = Boolean(who5 || cbi || gad7);
    const pathway =
      hasClinical && hasSupplemental
        ? 'all'
        : hasClinical
          ? 'clinical'
          : 'supplemental';

    const overallTriage = TRIAGE_COLOR_MAP[result.overallTriage] || 'green';
    const qrSource = getActiveQrCode();

    const payload = {
      pathway,
      overallTriage,
      isCrisis: Boolean(result.needsCrisisHotline),
      twoQPositive: q2 ? q2.rawScore >= 1 : null,
      twoQScore: q2 ? q2.rawScore : null,
      nineQScore: q9 ? q9.rawScore : null,
      eightQScore: q8 ? q8.rawScore : null,
      st5Score: st5 ? st5.rawScore : null,
      who5Score: who5 ? who5.percentage : null,
      cbiScore: cbi ? cbi.percentage : null,
      gad7Score: gad7 ? gad7.rawScore : null,
      modulesCompleted,
      qrSource,
      language,
    };

    // 1. Primary path: Vercel API (/api/screenings/log)
    let saved = false;
    try {
      const res = await fetch('/api/screenings/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.ok) saved = true;
      }
    } catch {
      // Local Vite dev fallback below
    }

    // 2. Fallback: Direct Supabase anon INSERT (RLS permits anonymous INSERT only)
    if (!saved && supabase) {
      const { bangkokDate, bangkokHour, bangkokDow } = getBangkokTimeParts();
      await supabase.from('screening_logs').insert([
        {
          pathway: payload.pathway,
          overall_triage: payload.overallTriage,
          is_crisis: payload.isCrisis,
          two_q_positive: payload.twoQPositive,
          two_q_score: payload.twoQScore,
          nine_q_score: payload.nineQScore,
          eight_q_score: payload.eightQScore,
          st5_score: payload.st5Score,
          who5_score: payload.who5Score,
          cbi_score: payload.cbiScore,
          gad7_score: payload.gad7Score,
          modules_completed: payload.modulesCompleted,
          qr_source: payload.qrSource,
          language: payload.language,
          bangkok_date: bangkokDate,
          bangkok_hour: bangkokHour,
          bangkok_dow: bangkokDow,
        },
      ]);
    }
  } catch {
    // Non-blocking: never disturb user's summary card experience
  }
}
