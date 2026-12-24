import { useState, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  Calendar,
  Clock,
  Database,
  Download,
  Filter,
  Flame,
  FlaskConical,
  Lightbulb,
  Moon,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { formatIsoToDmy } from './ThaiCalendar';

export interface ScreeningLogRow {
  id: string;
  pathway: 'clinical' | 'supplemental' | 'all' | string;
  overall_triage: 'green' | 'yellow' | 'orange' | 'red' | string;
  is_crisis: boolean;
  two_q_positive?: boolean | null;
  two_q_score?: number | null;
  nine_q_score?: number | null;
  eight_q_score?: number | null;
  st5_score?: number | null;
  who5_score?: number | null;
  cbi_score?: number | null;
  gad7_score?: number | null;
  modules_completed?: string[] | null;
  qr_source?: string | null;
  language?: string | null;
  bangkok_date: string; // YYYY-MM-DD
  bangkok_hour: number; // 0..23
  bangkok_dow: number; // 0..6 (0=Sun)
  created_at: string;
}

interface ScreeningAnalyticsProps {
  logs: ScreeningLogRow[];
  tableReady?: boolean;
}

type ViewMode = 'overview' | 'deep_dive';
type RangeFilter = 'all' | '90d' | '30d' | '7d';

const DOW_LABELS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const TIME_BLOCKS = [
  { id: 'late', label: 'ดึก (00–05)', hours: [0, 1, 2, 3, 4, 5] },
  { id: 'morning', label: 'เช้า (06–11)', hours: [6, 7, 8, 9, 10, 11] },
  { id: 'afternoon', label: 'บ่าย (12–17)', hours: [12, 13, 14, 15, 16, 17] },
  { id: 'evening', label: 'ค่ำ (18–23)', hours: [18, 19, 20, 21, 22, 23] },
] as const;

const TRIAGE_META: Record<
  'green' | 'yellow' | 'orange' | 'red',
  { label: string; color: string; bg: string; text: string; weight: number }
> = {
  green: {
    label: 'ปกติ (เขียว)',
    color: '#1EC98F',
    bg: 'bg-k-mint-soft',
    text: 'text-k-mint-deep',
    weight: 0,
  },
  yellow: {
    label: 'เฝ้าระวัง (เหลือง)',
    color: '#F5B82E',
    bg: 'bg-k-yellow-soft',
    text: 'text-k-yellow-deep',
    weight: 1,
  },
  orange: {
    label: 'เสี่ยงปานกลาง (ส้ม)',
    color: '#F27D42',
    bg: 'bg-[#FFF0E6]',
    text: 'text-[#C8531B]',
    weight: 2,
  },
  red: {
    label: 'เร่งด่วน (แดง)',
    color: '#EF5370',
    bg: 'bg-k-coral-soft',
    text: 'text-k-coral-deep',
    weight: 3,
  },
};

function pearsonCorrelation(pairs: Array<[number, number]>): number | null {
  const n = pairs.length;
  if (n < 3) return null;
  let sumX = 0;
  let sumY = 0;
  for (const [x, y] of pairs) {
    sumX += x;
    sumY += y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const [x, y] of pairs) {
    const dx = x - meanX;
    const dy = y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return null;
  return num / denom;
}

/**
 * Deterministic synthetic dataset simulating a realistic university semester (including a midterm exam surge!)
 * so staff can preview every Data Science chart even before real screening records accumulate.
 */
function buildSyntheticScreeningLogs(): ScreeningLogRow[] {
  const rows: ScreeningLogRow[] = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let daysAgo = 27; daysAgo >= 0; daysAgo -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - daysAgo);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${day}`;
    const dow = d.getDay();

    // Simulate exam-week spike on daysAgo 4..7 (midterm / final pressure wave)
    const isExamWave = daysAgo >= 4 && daysAgo <= 7;
    const baseCount = isExamWave ? 13 + Math.floor(rand() * 7) : 3 + Math.floor(rand() * 5);

    for (let i = 0; i < baseCount; i += 1) {
      // Realistic circadian distribution: evening & late-night peak
      const rHour = rand();
      let hour: number;
      if (rHour < 0.28) hour = 22 + Math.floor(rand() * 2); // 22-23
      else if (rHour < 0.48) hour = Math.floor(rand() * 3); // 00-02 late night
      else if (rHour < 0.72) hour = 13 + Math.floor(rand() * 8); // 13-20
      else hour = 8 + Math.floor(rand() * 5); // 08-12

      const isLateNight = hour >= 22 || hour <= 3;
      const stressBoost = (isExamWave ? 3.2 : 0) + (isLateNight ? 2.1 : 0);
      const st5 = Math.max(0, Math.min(15, Math.round(3 + rand() * 7 + stressBoost)));

      const twoQPos = st5 >= 7 ? rand() < 0.76 : rand() < 0.25;
      const twoQScore = twoQPos ? (rand() < 0.55 ? 2 : 1) : 0;

      const nineQ = twoQPos
        ? Math.max(0, Math.min(27, Math.round(st5 * 1.15 + (rand() - 0.35) * 6)))
        : null;
      const eightQ =
        nineQ !== null && nineQ >= 7
          ? Math.max(0, Math.min(35, Math.round((nineQ - 5) * 0.8 + rand() * 5)))
          : null;

      let triage: 'green' | 'yellow' | 'orange' | 'red' = 'green';
      let isCrisis = false;
      if ((eightQ !== null && eightQ >= 17) || (nineQ !== null && nineQ >= 19)) {
        triage = 'red';
        isCrisis = eightQ !== null && eightQ >= 17;
      } else if ((eightQ !== null && eightQ >= 9) || (nineQ !== null && nineQ >= 13) || st5 >= 10) {
        triage = 'orange';
      } else if ((nineQ !== null && nineQ >= 7) || st5 >= 5) {
        triage = 'yellow';
      }

      const includeSupp = rand() < 0.35;
      const who5 = includeSupp ? Math.max(12, Math.min(96, Math.round(82 - st5 * 3.8 + (rand() - 0.5) * 14))) : null;
      const cbi = includeSupp ? Math.max(10, Math.min(95, Math.round(25 + st5 * 4.4 + (rand() - 0.5) * 15))) : null;
      const gad7 = includeSupp ? Math.max(0, Math.min(21, Math.round(st5 * 1.1 + (rand() - 0.4) * 4))) : null;

      rows.push({
        id: `demo-scr-${daysAgo}-${i}`,
        pathway: includeSupp ? 'all' : 'clinical',
        overall_triage: triage,
        is_crisis: isCrisis,
        two_q_positive: twoQPos,
        two_q_score: twoQScore,
        nine_q_score: nineQ,
        eight_q_score: eightQ,
        st5_score: st5,
        who5_score: who5,
        cbi_score: cbi,
        gad7_score: gad7,
        modules_completed: [
          'q2',
          ...(nineQ !== null ? ['q9'] : []),
          ...(eightQ !== null ? ['q8'] : []),
          'st5',
          ...(includeSupp ? ['who5', 'cbi', 'gad7'] : []),
        ],
        qr_source: rand() < 0.45 ? ['med-b1', 'nurse-lift', 'dorm-lobby'][Math.floor(rand() * 3)] : null,
        language: rand() < 0.12 ? 'en' : 'th',
        bangkok_date: iso,
        bangkok_hour: hour,
        bangkok_dow: dow,
        created_at: new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, 15).toISOString(),
      });
    }
  }
  return rows;
}

export function ScreeningAnalytics({ logs, tableReady = true }: ScreeningAnalyticsProps) {
  const [mode, setMode] = useState<ViewMode>('overview');
  const [range, setRange] = useState<RangeFilter>('30d');
  const [useDemo, setUseDemo] = useState<boolean>(false);

  const syntheticData = useMemo(() => buildSyntheticScreeningLogs(), []);
  const activeDataset = useDemo ? syntheticData : logs;

  const filtered = useMemo(() => {
    if (range === 'all') return activeDataset;
    const daysMap: Record<Exclude<RangeFilter, 'all'>, number> = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
    };
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - daysMap[range]);
    return activeDataset.filter((row) => new Date(row.created_at).getTime() >= cutoff.getTime());
  }, [activeDataset, range]);

  const metrics = useMemo(() => {
    const total = filtered.length;
    const triageCounts = { green: 0, yellow: 0, orange: 0, red: 0 };
    let crisisCount = 0;
    let twoQTotal = 0;
    let twoQPos = 0;
    let nineQSum = 0;
    let nineQCount = 0;
    let nineQGe7 = 0;
    let eightQCount = 0;
    let eightQModHigh = 0;
    let st5Sum = 0;
    let st5Count = 0;
    let who5Sum = 0;
    let who5Count = 0;
    let cbiSum = 0;
    let cbiCount = 0;
    let gad7Sum = 0;
    let gad7Count = 0;
    let lateNightTotal = 0;
    let lateNightRisk = 0;
    let dayTimeTotal = 0;
    let dayTimeRisk = 0;

    const hourly = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      total: 0,
      highRisk: 0,
      st5Sum: 0,
      st5Count: 0,
    }));

    // 7 days x 4 time blocks
    const heatmap: Record<string, { total: number; highRisk: number; severitySum: number }> = {};
    for (let dow = 0; dow < 7; dow += 1) {
      for (const blk of TIME_BLOCKS) {
        heatmap[`${dow}-${blk.id}`] = { total: 0, highRisk: 0, severitySum: 0 };
      }
    }

    const dailyMap: Record<string, { date: string; total: number; highRisk: number; st5Sum: number; st5Count: number }> = {};
    const st5NineQPairs: Array<[number, number]> = [];
    const nineQEightQPairs: Array<[number, number]> = [];

    for (const r of filtered) {
      const tKey = (['green', 'yellow', 'orange', 'red'].includes(r.overall_triage)
        ? r.overall_triage
        : 'green') as 'green' | 'yellow' | 'orange' | 'red';
      triageCounts[tKey] += 1;
      const isRisk = tKey === 'orange' || tKey === 'red';
      if (r.is_crisis) crisisCount += 1;

      if (typeof r.two_q_positive === 'boolean') {
        twoQTotal += 1;
        if (r.two_q_positive) twoQPos += 1;
      }
      if (typeof r.nine_q_score === 'number') {
        nineQSum += r.nine_q_score;
        nineQCount += 1;
        if (r.nine_q_score >= 7) nineQGe7 += 1;
      }
      if (typeof r.eight_q_score === 'number') {
        eightQCount += 1;
        if (r.eight_q_score >= 9) eightQModHigh += 1;
      }
      if (typeof r.st5_score === 'number') {
        st5Sum += r.st5_score;
        st5Count += 1;
      }
      if (typeof r.who5_score === 'number') {
        who5Sum += r.who5_score;
        who5Count += 1;
      }
      if (typeof r.cbi_score === 'number') {
        cbiSum += r.cbi_score;
        cbiCount += 1;
      }
      if (typeof r.gad7_score === 'number') {
        gad7Sum += r.gad7_score;
        gad7Count += 1;
      }

      if (typeof r.st5_score === 'number' && typeof r.nine_q_score === 'number') {
        st5NineQPairs.push([r.st5_score, r.nine_q_score]);
      }
      if (typeof r.nine_q_score === 'number' && typeof r.eight_q_score === 'number') {
        nineQEightQPairs.push([r.nine_q_score, r.eight_q_score]);
      }

      const h = Number.isFinite(r.bangkok_hour) ? Math.max(0, Math.min(23, r.bangkok_hour)) : 12;
      hourly[h].total += 1;
      if (isRisk) hourly[h].highRisk += 1;
      if (typeof r.st5_score === 'number') {
        hourly[h].st5Sum += r.st5_score;
        hourly[h].st5Count += 1;
      }

      const isLate = h >= 22 || h <= 3;
      if (isLate) {
        lateNightTotal += 1;
        if (isRisk) lateNightRisk += 1;
      } else {
        dayTimeTotal += 1;
        if (isRisk) dayTimeRisk += 1;
      }

      const dow = Number.isFinite(r.bangkok_dow) ? Math.max(0, Math.min(6, r.bangkok_dow)) : 0;
      const blk = TIME_BLOCKS.find((b) => (b.hours as readonly number[]).includes(h)) || TIME_BLOCKS[2];
      const hmCell = heatmap[`${dow}-${blk.id}`];
      hmCell.total += 1;
      if (isRisk) hmCell.highRisk += 1;
      hmCell.severitySum += TRIAGE_META[tKey].weight;

      const dKey = r.bangkok_date || r.created_at.slice(0, 10);
      if (!dailyMap[dKey]) {
        dailyMap[dKey] = { date: dKey, total: 0, highRisk: 0, st5Sum: 0, st5Count: 0 };
      }
      dailyMap[dKey].total += 1;
      if (isRisk) dailyMap[dKey].highRisk += 1;
      if (typeof r.st5_score === 'number') {
        dailyMap[dKey].st5Sum += r.st5_score;
        dailyMap[dKey].st5Count += 1;
      }
    }

    const dailySeries = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));

    // Z-Score Exam-Wave Surge Detector
    const dailyTotals = dailySeries.map((d) => d.total);
    const dailyMean =
      dailyTotals.length > 0
        ? dailyTotals.reduce((a, b) => a + b, 0) / dailyTotals.length
        : 0;
    const dailyVar =
      dailyTotals.length > 1
        ? dailyTotals.reduce((acc, v) => acc + (v - dailyMean) ** 2, 0) / dailyTotals.length
        : 0;
    const dailyStd = Math.sqrt(dailyVar);

    const surgeDays = dailySeries
      .map((d) => {
        const z = dailyStd > 0 ? (d.total - dailyMean) / dailyStd : 0;
        return { ...d, zScore: z, riskPct: d.total > 0 ? Math.round((d.highRisk / d.total) * 100) : 0 };
      })
      .filter((d) => d.zScore >= 1.45)
      .sort((a, b) => b.zScore - a.zScore);

    const highRiskCount = triageCounts.orange + triageCounts.red;
    const highRiskPct = total > 0 ? Math.round((highRiskCount / total) * 100) : 0;
    const twoQPosPct = twoQTotal > 0 ? Math.round((twoQPos / twoQTotal) * 100) : 0;
    const lateNightRiskPct = lateNightTotal > 0 ? Math.round((lateNightRisk / lateNightTotal) * 100) : 0;
    const dayTimeRiskPct = dayTimeTotal > 0 ? Math.round((dayTimeRisk / dayTimeTotal) * 100) : 0;

    const peakHourObj = [...hourly].sort((a, b) => b.total - a.total)[0];

    const rSt5NineQ = pearsonCorrelation(st5NineQPairs);
    const rNineQEightQ = pearsonCorrelation(nineQEightQPairs);

    // Automated Epidemiological Insights
    const insights: Array<{ tone: 'coral' | 'blue' | 'mint' | 'yellow'; title: string; detail: string }> = [];

    if (surgeDays.length > 0) {
      const top = surgeDays[0];
      insights.push({
        tone: 'coral',
        title: `ตรวจพบคลื่นความเครียดผิดปกติ (Exam Surge Z = +${top.zScore.toFixed(1)}σ)`,
        detail: `วันที่ ${formatIsoToDmy(top.date, 'th')} มีผู้คัดกรอง ${top.total} ครั้ง (ค่าเฉลี่ยปกติ ${dailyMean.toFixed(1)} ครั้ง/วัน) และเป็นกลุ่มเสี่ยง ${top.riskPct}% แนะนำเตรียมเพิ่มโควต้าคิวจันทร์–พุธช่วงสัปดาห์นี้ครับ`,
      });
    }

    if (lateNightTotal >= 3 && lateNightRiskPct > dayTimeRiskPct + 8) {
      insights.push({
        tone: 'blue',
        title: `ช่วงดึก (22:00–03:59) มีความเสี่ยงสูงกว่าเวลากลางวัน +${lateNightRiskPct - dayTimeRiskPct}%`,
        detail: `ผู้ที่เข้ามาคัดกรองช่วงดึก (${lateNightTotal} ครั้ง) พบกลุ่มเสี่ยงส้ม–แดงสูงถึง ${lateNightRiskPct}% เทียบกับกลางวัน ${dayTimeRiskPct}% — ระบบแชทบอท "น้องฟุกุ" และโหมดหายใจ 4-7-8 ช่วยรองรับช่วงนอกเวลาทำการได้ตรงจุดครับ`,
      });
    }

    if (rSt5NineQ !== null) {
      insights.push({
        tone: 'yellow',
        title: `ความสัมพันธ์ ST-5 (ความเครียด) ↔ 9Q (ซึมเศร้า): r = ${rSt5NineQ.toFixed(2)}`,
        detail:
          rSt5NineQ >= 0.6
            ? 'พบความสัมพันธ์เชิงบวกระดับสูง (Strong Positive Correlation) บ่งชี้ว่าความเครียดสะสมมีความเชื่อมโยงโดยตรงกับภาวะซึมเศร้า การทำกิจกรรมลดเครียดเชิงรุกก่อนสอบจะช่วยลดเคส 9Q ได้มากครับ'
            : 'ความเครียดและภาวะซึมเศร้ามีความสัมพันธ์ระดับปานกลาง ควรติดตามทั้งสองมิติคู่กันต่อไปครับ',
      });
    }

    if (total > 0 && insights.length === 0) {
      insights.push({
        tone: 'mint',
        title: 'แนวโน้มการคัดกรองอยู่ในเกณฑ์ปกติคงที่',
        detail: `ช่วงเวลาที่เลือกมีการคัดกรอง ${total} ครั้ง โดยช่วงเวลาที่มีผู้ใช้งานสูงสุดคือ ${String(peakHourObj.hour).padStart(2, '0')}:00 น. และยังไม่พบวันที่มีปริมาณพุ่งผิดปกติ (Z < 1.5σ)`,
      });
    }

    return {
      total,
      triageCounts,
      highRiskCount,
      highRiskPct,
      crisisCount,
      twoQTotal,
      twoQPos,
      twoQPosPct,
      nineQMean: nineQCount > 0 ? nineQSum / nineQCount : null,
      nineQCount,
      nineQGe7,
      eightQCount,
      eightQModHigh,
      st5Mean: st5Count > 0 ? st5Sum / st5Count : null,
      st5Count,
      who5Mean: who5Count > 0 ? who5Sum / who5Count : null,
      who5Count,
      cbiMean: cbiCount > 0 ? cbiSum / cbiCount : null,
      cbiCount,
      gad7Mean: gad7Count > 0 ? gad7Sum / gad7Count : null,
      gad7Count,
      hourly,
      heatmap,
      dailySeries,
      dailyMean,
      dailyStd,
      surgeDays,
      lateNightTotal,
      lateNightRiskPct,
      dayTimeRiskPct,
      peakHourObj,
      rSt5NineQ,
      rNineQEightQ,
      insights,
    };
  }, [filtered]);

  const handleExportCsv = () => {
    const headers = [
      'วันที่ (พ.ศ.)',
      'ชั่วโมง (กทม.)',
      'วันในสัปดาห์',
      'เส้นทางประเมิน',
      'ระดับความเสี่ยง',
      'Crisis',
      '2Q Positive',
      '9Q',
      '8Q',
      'ST-5',
      'WHO-5 (%)',
      'CBI (%)',
      'GAD-7',
      'แหล่ง QR',
      'ภาษา',
    ];
    const rows = filtered.map((r) => [
      formatIsoToDmy(r.bangkok_date, 'th'),
      `${String(r.bangkok_hour).padStart(2, '0')}:00`,
      DOW_LABELS[r.bangkok_dow] || '-',
      r.pathway,
      r.overall_triage,
      r.is_crisis ? 'YES' : 'NO',
      r.two_q_positive === null || r.two_q_positive === undefined ? '-' : r.two_q_positive ? 'Positive' : 'Negative',
      r.nine_q_score ?? '-',
      r.eight_q_score ?? '-',
      r.st5_score ?? '-',
      r.who5_score ?? '-',
      r.cbi_score ?? '-',
      r.gad7_score ?? '-',
      r.qr_source || '-',
      r.language || 'th',
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NMU-Smile-Screening-Analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Donut SVG segments
  const donutSegments = useMemo(() => {
    const r = 42;
    const c = 2 * Math.PI * r;
    const order: Array<'green' | 'yellow' | 'orange' | 'red'> = ['green', 'yellow', 'orange', 'red'];
    let acc = 0;
    return order.map((key) => {
      const val = metrics.triageCounts[key];
      const frac = metrics.total > 0 ? val / metrics.total : 0;
      const len = frac * c;
      const seg = {
        key,
        val,
        pct: Math.round(frac * 100),
        color: TRIAGE_META[key].color,
        dashArray: `${len} ${c - len}`,
        dashOffset: -acc,
      };
      acc += len;
      return seg;
    });
  }, [metrics]);

  const maxDailyCount = Math.max(1, ...metrics.dailySeries.map((d) => d.total));
  const maxHourlyCount = Math.max(1, ...metrics.hourly.map((h) => h.total));

  return (
    <div className="space-y-5 animate-fadeIn">
      {!tableReady && !useDemo && (
        <div className="p-4 rounded-2xl bg-k-yellow-soft border-2 border-k-yellow/60 text-xs text-k-ink space-y-1">
          <p className="font-extrabold text-k-yellow-deep flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" /> ยังไม่พบตาราง screening_logs ใน Supabase
          </p>
          <p className="font-medium leading-relaxed">
            กรุณารันไฟล์ <code className="font-bold">supabase_setup.sql</code> ล่าสุดใน Supabase SQL Editor เพื่อเริ่มเก็บสถิติผลคัดกรองไม่ระบุตัวตนแบบเรียลไทม์ครับ (ระหว่างนี้สามารถกดปุ่ม &quot;ดูข้อมูลจำลอง Demo&quot; เพื่อชมระบบวิเคราะห์ได้เลย)
          </p>
        </div>
      )}

      {/* Top Toolbar: Mode Switcher + Range + Demo Toggle + CSV */}
      <div className="bg-white rounded-squircle-lg p-4 sm:p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-k-mint-soft text-k-mint-deep text-[10px] font-extrabold mb-1">
              <Sparkles className="w-3 h-3" /> 100% PDPA Anonymous Telemetry (ไม่มีชื่อ / เบอร์โทร / LINE ID)
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-k-ink flex items-center gap-2">
              <Activity className="w-5 h-5 text-k-mint" /> สถิติการคัดกรองสุขภาพจิต &amp; ความสัมพันธ์ตามช่วงเวลา
            </h2>
            <p className="text-xs text-k-slate font-medium">
              ติดตามแนวโน้มความเครียดช่วงสอบ ช่วงเวลาดึกที่เสี่ยงสูง และความสัมพันธ์ 2Q → 9Q → 8Q → ST-5
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-k-surface p-1 border border-k-border">
              <button
                type="button"
                onClick={() => setMode('overview')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-all ${
                  mode === 'overview' ? 'bg-k-ink text-white shadow-xs' : 'text-k-slate hover:text-k-ink'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" /> ข้อมูลทั่วไป
              </button>
              <button
                type="button"
                onClick={() => setMode('deep_dive')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-all ${
                  mode === 'deep_dive' ? 'bg-k-blue text-white shadow-xs' : 'text-k-slate hover:text-k-ink'
                }`}
              >
                <BrainCircuit className="w-3.5 h-3.5" /> เชิงลึก (Data Science)
              </button>
            </div>

            <button
              type="button"
              onClick={() => setUseDemo((v) => !v)}
              className={`px-3 py-1.5 rounded-full text-xs font-extrabold border-2 inline-flex items-center gap-1.5 transition-all ${
                useDemo
                  ? 'bg-k-yellow-soft border-k-yellow text-k-yellow-deep'
                  : 'bg-white border-k-border text-k-slate hover:border-k-ink/40'
              }`}
            >
              {useDemo ? <FlaskConical className="w-3.5 h-3.5" /> : <Database className="w-3.5 h-3.5" />}
              {useDemo ? 'โหมดข้อมูลจำลอง Demo' : 'ข้อมูลจริงจากฐานข้อมูล'}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="px-3 py-1.5 rounded-full bg-k-mint text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-k-mint-deep disabled:opacity-40 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> CSV ({filtered.length})
            </button>
          </div>
        </div>

        {/* Date Range Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-k-border text-xs">
          <span className="inline-flex items-center gap-1 text-k-muted font-bold">
            <Filter className="w-3.5 h-3.5" /> ช่วงเวลา:
          </span>
          {(
            [
              { id: '7d', label: '7 วันล่าสุด' },
              { id: '30d', label: '30 วันล่าสุด' },
              { id: '90d', label: '90 วันล่าสุด' },
              { id: 'all', label: 'ทั้งหมด' },
            ] as { id: RangeFilter; label: string }[]
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`px-3 py-1 rounded-full font-extrabold transition-colors ${
                range === r.id
                  ? 'bg-k-ink text-white'
                  : 'bg-k-surface text-k-slate hover:bg-gray-200/70'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-squircle-lg p-10 text-center border-2 border-k-border space-y-3">
          <Activity className="w-10 h-10 text-k-mint mx-auto" />
          <p className="text-sm font-extrabold text-k-ink">ยังไม่มีข้อมูลการคัดกรองในช่วงเวลาที่เลือก</p>
          <p className="text-xs text-k-muted max-w-md mx-auto">
            เมื่อนักศึกษาหรือบุคลากรทำแบบคัดกรองสุขภาพจิต ระบบจะบันทึกผลแบบไม่ระบุตัวตนพร้อมวันเวลาให้อัตโนมัติ หรือลองกดปุ่ม &quot;โหมดข้อมูลจำลอง Demo&quot; เพื่อดูตัวอย่างการวิเคราะห์ Data Science ครับ
          </p>
          <button
            type="button"
            onClick={() => setUseDemo(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-k-blue text-white text-xs font-extrabold hover:bg-k-blue-deep transition-colors"
          >
            <FlaskConical className="w-3.5 h-3.5" /> ทดลองดูข้อมูลจำลอง (รวมจำลองช่วงสอบ)
          </button>
        </div>
      ) : (
        <>
          {/* 5 Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white rounded-squircle p-4 border-2 border-k-border shadow-card-clean">
              <span className="text-[11px] font-extrabold text-k-slate">คัดกรองทั้งหมด</span>
              <p className="text-2xl font-extrabold text-k-ink mt-1 tabular-nums">{metrics.total}</p>
              <span className="text-[10px] font-semibold text-k-muted">
                เฉลี่ย {metrics.dailyMean.toFixed(1)} ครั้ง/วัน
              </span>
            </div>

            <div className="bg-white rounded-squircle p-4 border-2 border-k-coral/35 shadow-card-clean">
              <span className="text-[11px] font-extrabold text-k-coral-deep">กลุ่มเสี่ยง (ส้ม–แดง)</span>
              <p className="text-2xl font-extrabold text-k-coral-deep mt-1 tabular-nums">
                {metrics.highRiskPct}%
              </p>
              <span className="text-[10px] font-semibold text-k-muted tabular-nums">
                {metrics.highRiskCount} ครั้ง • Crisis {metrics.crisisCount}
              </span>
            </div>

            <div className="bg-white rounded-squircle p-4 border-2 border-k-yellow/45 shadow-card-clean">
              <span className="text-[11px] font-extrabold text-k-yellow-deep">2Q Positive</span>
              <p className="text-2xl font-extrabold text-k-ink mt-1 tabular-nums">
                {metrics.twoQPosPct}%
              </p>
              <span className="text-[10px] font-semibold text-k-muted tabular-nums">
                {metrics.twoQPos} / {metrics.twoQTotal} ครั้งที่ทำ 2Q
              </span>
            </div>

            <div className="bg-white rounded-squircle p-4 border-2 border-k-blue/35 shadow-card-clean">
              <span className="text-[11px] font-extrabold text-k-blue-deep">ค่าเฉลี่ย ST-5 (เครียด)</span>
              <p className="text-2xl font-extrabold text-k-blue mt-1 tabular-nums">
                {metrics.st5Mean !== null ? metrics.st5Mean.toFixed(1) : '-'}
                <span className="text-xs font-bold text-k-muted"> /15</span>
              </p>
              <span className="text-[10px] font-semibold text-k-muted">จาก {metrics.st5Count} รายการ</span>
            </div>

            <div className="bg-white rounded-squircle p-4 border-2 border-k-mint/40 shadow-card-clean col-span-2 lg:col-span-1">
              <span className="text-[11px] font-extrabold text-k-mint-deep">ค่าเฉลี่ย 9Q (ซึมเศร้า)</span>
              <p className="text-2xl font-extrabold text-k-ink mt-1 tabular-nums">
                {metrics.nineQMean !== null ? metrics.nineQMean.toFixed(1) : '-'}
                <span className="text-xs font-bold text-k-muted"> /27</span>
              </p>
              <span className="text-[10px] font-semibold text-k-muted">
                {metrics.nineQGe7} รายการ ≥ 7 คะแนน
              </span>
            </div>
          </div>

          {/* =============================================================== */}
          {/* OVERVIEW MODE                                                    */}
          {/* =============================================================== */}
          {mode === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Triage Donut Chart */}
                <div className="lg:col-span-5 bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
                  <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-k-coral" /> สัดส่วนระดับความเสี่ยง (Triage)
                  </h3>
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <div className="relative w-32 h-32 shrink-0">
                      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                        <circle cx="50" cy="50" r="42" fill="none" stroke="#F0E9D8" strokeWidth="14" />
                        {donutSegments.map((seg) => (
                          <circle
                            key={seg.key}
                            cx="50"
                            cy="50"
                            r="42"
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="14"
                            strokeDasharray={seg.dashArray}
                            strokeDashoffset={seg.dashOffset}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xl font-extrabold text-k-ink tabular-nums">
                          {metrics.total}
                        </span>
                        <span className="text-[10px] font-bold text-k-muted">ครั้ง</span>
                      </div>
                    </div>

                    <div className="flex-1 w-full space-y-2">
                      {donutSegments.map((seg) => (
                        <div key={seg.key} className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-2 font-bold text-k-ink">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: seg.color }}
                            />
                            {TRIAGE_META[seg.key].label}
                          </span>
                          <span className="font-extrabold text-k-ink tabular-nums">
                            {seg.val} <span className="text-k-muted font-semibold">({seg.pct}%)</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Instrument Mean Score Overview */}
                <div className="lg:col-span-7 bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
                  <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-k-blue" /> ค่าเฉลี่ยแยกตามเครื่องมือประเมิน
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        code: 'ST-5',
                        name: 'ความเครียด (0–15)',
                        val: metrics.st5Mean,
                        max: 15,
                        count: metrics.st5Count,
                        bar: 'bg-k-blue',
                      },
                      {
                        code: '9Q',
                        name: 'ภาวะซึมเศร้า (0–27)',
                        val: metrics.nineQMean,
                        max: 27,
                        count: metrics.nineQCount,
                        bar: 'bg-k-coral',
                      },
                      {
                        code: 'WHO-5',
                        name: 'ความสุขใจ (0–100%)',
                        val: metrics.who5Mean,
                        max: 100,
                        count: metrics.who5Count,
                        bar: 'bg-k-mint',
                      },
                      {
                        code: 'CBI',
                        name: 'ภาวะหมดไฟ (0–100%)',
                        val: metrics.cbiMean,
                        max: 100,
                        count: metrics.cbiCount,
                        bar: 'bg-k-yellow',
                      },
                      {
                        code: 'GAD-7',
                        name: 'ความวิตกกังวล (0–21)',
                        val: metrics.gad7Mean,
                        max: 21,
                        count: metrics.gad7Count,
                        bar: 'bg-[#8B6CEF]',
                      },
                    ].map((inst) => {
                      const pct =
                        inst.val !== null ? Math.min(100, Math.round((inst.val / inst.max) * 100)) : 0;
                      return (
                        <div
                          key={inst.code}
                          className="p-3 rounded-2xl bg-k-surface border border-k-border space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-extrabold text-k-ink">
                              {inst.code}{' '}
                              <span className="font-medium text-k-slate">· {inst.name}</span>
                            </span>
                            <span className="font-extrabold text-k-ink tabular-nums">
                              {inst.val !== null ? inst.val.toFixed(1) : '-'}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-white overflow-hidden">
                            <div className={`h-full rounded-full ${inst.bar}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="block text-[10px] font-semibold text-k-muted">
                            ข้อมูล {inst.count} รายการ
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Daily Trend Volume Chart (with High-Risk Overlay) */}
              <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-k-mint" /> แนวโน้มจำนวนการคัดกรองรายวัน (พ.ศ.)
                    </h3>
                    <p className="text-[11px] text-k-muted font-medium">
                      แท่งสีฟ้า = คัดกรองทั้งหมด · แท่งสีชมพูด้านใน = กลุ่มเสี่ยงปานกลาง–สูง (ส้ม/แดง)
                    </p>
                  </div>
                  <span className="text-[11px] font-extrabold text-k-slate bg-k-surface px-3 py-1 rounded-full">
                    {metrics.dailySeries.length} วันที่มีข้อมูล
                  </span>
                </div>

                <div className="overflow-x-auto pb-2">
                  <div className="flex items-end gap-1.5 min-w-[480px] h-44 pt-4">
                    {metrics.dailySeries.slice(-28).map((d) => {
                      const totalH = Math.max(8, Math.round((d.total / maxDailyCount) * 100));
                      const riskH =
                        d.total > 0 ? Math.round((d.highRisk / d.total) * totalH) : 0;
                      const isSurge = metrics.surgeDays.some((s) => s.date === d.date);
                      const dmy = formatIsoToDmy(d.date, 'th');
                      return (
                        <div
                          key={d.date}
                          title={`${dmy}: ทั้งหมด ${d.total} ครั้ง (เสี่ยง ${d.highRisk} ครั้ง)`}
                          className="flex-1 min-w-[16px] flex flex-col items-center gap-1 group"
                        >
                          <span className="text-[9px] font-extrabold text-k-slate tabular-nums">
                            {d.total}
                          </span>
                          <div className="w-full max-w-[26px] h-28 bg-k-surface rounded-t-lg relative overflow-hidden flex items-end">
                            <div
                              className={`w-full rounded-t-lg transition-all ${
                                isSurge ? 'bg-k-yellow' : 'bg-[#6E8CEF]'
                              }`}
                              style={{ height: `${totalH}%` }}
                            />
                            {riskH > 0 && (
                              <div
                                className="w-full bg-k-coral rounded-t-sm absolute bottom-0 left-0"
                                style={{ height: `${riskH}%` }}
                              />
                            )}
                          </div>
                          <span className="text-[9px] font-bold text-k-muted tabular-nums">
                            {dmy.slice(0, 5)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* DATA SCIENCE DEEP DIVE MODE                                      */}
          {/* =============================================================== */}
          {mode === 'deep_dive' && (
            <div className="space-y-5">
              {/* 1. Automated Epidemiological Insights */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {metrics.insights.map((ins, i) => {
                  const styleMap = {
                    coral: 'bg-k-coral-soft border-k-coral/40 text-k-coral-deep',
                    blue: 'bg-k-blue-soft border-k-blue/35 text-k-blue-deep',
                    yellow: 'bg-k-yellow-soft border-k-yellow/55 text-k-yellow-deep',
                    mint: 'bg-k-mint-soft border-k-mint/45 text-k-mint-deep',
                  }[ins.tone];
                  return (
                    <div key={i} className={`rounded-squircle p-4 border-2 space-y-1.5 ${styleMap}`}>
                      <p className="text-xs font-extrabold flex items-start gap-2">
                        <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{ins.title}</span>
                      </p>
                      <p className="text-[11px] font-medium text-k-ink/85 leading-relaxed">
                        {ins.detail}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* 2. 24-Hour Circadian Distress Pattern */}
              <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
                      <Moon className="w-4 h-4 text-k-blue" /> 24-Hour Circadian Distress Curve (ช่วงเวลาเสี่ยงตลอด 24 ชม.)
                    </h3>
                    <p className="text-[11px] text-k-muted font-medium">
                      วิเคราะห์ชั่วโมงที่มีการเช็กสุขภาพจิตสูงสุดและสัดส่วนความเสี่ยงช่วงดึก (22:00–03:59 น.)
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-extrabold">
                    <span className="px-2.5 py-1 rounded-full bg-k-blue-soft text-k-blue-deep">
                      ดึกเสี่ยง {metrics.lateNightRiskPct}%
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-k-surface text-k-slate">
                      กลางวันเสี่ยง {metrics.dayTimeRiskPct}%
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1 min-w-[540px] items-end h-40 pt-3">
                    {metrics.hourly.map((h) => {
                      const barH = h.total > 0 ? Math.max(10, Math.round((h.total / maxHourlyCount) * 100)) : 3;
                      const riskH = h.total > 0 ? Math.round((h.highRisk / h.total) * barH) : 0;
                      const isLate = h.hour >= 22 || h.hour <= 3;
                      return (
                        <div
                          key={h.hour}
                          title={`${String(h.hour).padStart(2, '0')}:00 น. — ทั้งหมด ${h.total} ครั้ง, เสี่ยง ${h.highRisk} ครั้ง`}
                          className="flex flex-col items-center gap-1"
                        >
                          <div className="w-full h-28 bg-k-surface rounded-t-md relative overflow-hidden flex items-end">
                            <div
                              className={`w-full rounded-t-md ${isLate ? 'bg-[#5B6EE1]' : 'bg-[#73C6A8]'}`}
                              style={{ height: `${barH}%` }}
                            />
                            {riskH > 0 && (
                              <div
                                className="w-full bg-k-coral absolute bottom-0 left-0 rounded-t-xs"
                                style={{ height: `${riskH}%` }}
                              />
                            )}
                          </div>
                          <span className={`text-[9px] font-bold tabular-nums ${isLate ? 'text-k-blue-deep' : 'text-k-muted'}`}>
                            {String(h.hour).padStart(2, '0')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Day-of-Week x Time-of-Day Severity Heatmap + Exam-Surge Detector */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Heatmap */}
                <div className="lg:col-span-7 bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
                  <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
                    <Flame className="w-4 h-4 text-k-coral" /> 7-Day × Time-of-Day Distress Heatmap
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-separate border-spacing-1.5">
                      <thead>
                        <tr>
                          <th className="text-left text-[10px] font-extrabold text-k-muted px-1">วัน</th>
                          {TIME_BLOCKS.map((blk) => (
                            <th key={blk.id} className="text-center text-[10px] font-extrabold text-k-slate px-1">
                              {blk.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {DOW_LABELS.map((dLabel, dow) => (
                          <tr key={dLabel}>
                            <td className="font-extrabold text-k-ink px-1 py-1 whitespace-nowrap">
                              {dLabel}
                            </td>
                            {TIME_BLOCKS.map((blk) => {
                              const cell = metrics.heatmap[`${dow}-${blk.id}`];
                              const avgSev = cell.total > 0 ? cell.severitySum / cell.total : 0;
                              const riskPct = cell.total > 0 ? Math.round((cell.highRisk / cell.total) * 100) : 0;
                              const bg =
                                cell.total === 0
                                  ? 'bg-k-surface text-k-muted/60'
                                  : avgSev >= 1.8
                                    ? 'bg-k-coral text-white'
                                    : avgSev >= 1.2
                                      ? 'bg-[#F6A15A] text-white'
                                      : avgSev >= 0.65
                                        ? 'bg-k-yellow-soft text-k-yellow-deep'
                                        : 'bg-k-mint-soft text-k-mint-deep';
                              return (
                                <td key={blk.id} className={`rounded-xl p-2 text-center ${bg}`}>
                                  <span className="block font-extrabold tabular-nums leading-tight">
                                    {cell.total}
                                  </span>
                                  {cell.total > 0 && (
                                    <span className="block text-[9px] font-bold opacity-90 tabular-nums">
                                      เสี่ยง {riskPct}%
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Exam Surge Anomaly Detector & Correlation Box */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3">
                    <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-k-yellow-deep" /> Exam-Period Surge Detector (Z ≥ 1.5σ)
                    </h3>
                    <p className="text-[11px] text-k-muted font-medium">
                      ค่าเฉลี่ยรายวัน μ = {metrics.dailyMean.toFixed(1)} · ส่วนเบี่ยงเบน σ = {metrics.dailyStd.toFixed(1)}
                    </p>
                    {metrics.surgeDays.length === 0 ? (
                      <div className="p-3 rounded-2xl bg-k-mint-soft text-k-mint-deep text-xs font-bold">
                        ยังไม่พบวันที่ปริมาณคัดกรองพุ่งเกินเกณฑ์ผิดปกติ (Z &lt; 1.5σ)
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {metrics.surgeDays.slice(0, 4).map((sd) => (
                          <div
                            key={sd.date}
                            className="p-3 rounded-2xl bg-k-coral-soft/75 border border-k-coral/35 flex items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-extrabold text-k-ink block tabular-nums">
                                {formatIsoToDmy(sd.date, 'th')}
                              </span>
                              <span className="text-[10px] font-bold text-k-coral-deep">
                                {sd.total} ครั้ง (กลุ่มเสี่ยง {sd.riskPct}%)
                              </span>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-k-coral text-white text-[11px] font-extrabold tabular-nums">
                              Z = +{sd.zScore.toFixed(1)}σ
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3">
                    <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
                      <BrainCircuit className="w-4 h-4 text-k-blue" /> Clinical Correlation &amp; Cascade
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-2xl bg-k-blue-soft/60 border border-k-blue/25">
                        <span className="text-[10px] font-extrabold text-k-blue-deep block">
                          ST-5 ↔ 9Q (Pearson r)
                        </span>
                        <span className="text-xl font-extrabold text-k-ink tabular-nums">
                          {metrics.rSt5NineQ !== null ? metrics.rSt5NineQ.toFixed(2) : 'N/A'}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-k-coral-soft/60 border border-k-coral/25">
                        <span className="text-[10px] font-extrabold text-k-coral-deep block">
                          9Q ↔ 8Q (Pearson r)
                        </span>
                        <span className="text-xl font-extrabold text-k-ink tabular-nums">
                          {metrics.rNineQEightQ !== null ? metrics.rNineQEightQ.toFixed(2) : 'N/A'}
                        </span>
                      </div>
                    </div>

                    {/* Clinical Cascade Steps */}
                    <div className="space-y-1.5 pt-2 border-t border-k-border text-xs">
                      {[
                        { label: '1. ทำ 2Q เบื้องต้น', count: metrics.twoQTotal, pct: 100 },
                        {
                          label: '2. 2Q Positive → ส่งต่อ 9Q',
                          count: metrics.twoQPos,
                          pct: metrics.twoQTotal > 0 ? Math.round((metrics.twoQPos / metrics.twoQTotal) * 100) : 0,
                        },
                        {
                          label: '3. 9Q ≥ 7 → ส่งต่อ 8Q',
                          count: metrics.nineQGe7,
                          pct: metrics.twoQTotal > 0 ? Math.round((metrics.nineQGe7 / metrics.twoQTotal) * 100) : 0,
                        },
                        {
                          label: '4. 8Q ปานกลาง–รุนแรง (≥ 9)',
                          count: metrics.eightQModHigh,
                          pct: metrics.twoQTotal > 0 ? Math.round((metrics.eightQModHigh / metrics.twoQTotal) * 100) : 0,
                        },
                      ].map((step) => (
                        <div key={step.label} className="space-y-1">
                          <div className="flex justify-between text-[11px] font-bold text-k-ink">
                            <span>{step.label}</span>
                            <span className="tabular-nums">
                              {step.count} ({step.pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-k-surface overflow-hidden">
                            <div
                              className="h-full rounded-full bg-k-blue"
                              style={{ width: `${Math.min(100, step.pct)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <p className="text-[11px] text-k-muted flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>
          เวลาทั้งหมดอ้างอิงตามเขตเวลาประเทศไทย (Asia/Bangkok UTC+7) และไม่จัดเก็บข้อมูลระบุตัวตนของผู้ทำแบบประเมิน
        </span>
      </p>
    </div>
  );
}
