import { useState, useMemo } from 'react';
import {
  AffiliationOptionRecord,
  AFTERNOON_SLOTS,
  ALL_SERVICE_SLOTS,
  MORNING_SLOTS,
  UserRoleType,
  YEAR_LEVELS,
} from '../data/affiliations';
import {
  BarChart3,
  BrainCircuit,
  TrendingUp,
  Users,
  CheckCircle2,
  Star,
  AlertTriangle,
  Download,
  Calendar,
  Clock,
  Sparkles,
  Flame,
  Filter,
  Activity,
  MessageCircle,
  Repeat,
  ShieldAlert,
  Lightbulb,
  FlaskConical,
  Database,
  GraduationCap,
  Briefcase,
  MessageSquareHeart,
  EyeOff,
  Trash2,
} from 'lucide-react';

export interface AnalyticsFeedbackRow {
  id: string;
  category: string;
  message: string;
  created_at: string;
}

export interface AnalyticsAppointmentRow {
  id: string;
  ref_code: string;
  channel: string;
  appointment_date: string;
  appointment_date_iso?: string | null;
  time_slot: string;
  nickname: string;
  contact: string;
  user_role?: UserRoleType | null;
  affiliation?: string | null;
  year_level?: string | null;
  preferred_language?: string | null;
  visit_history?: 'first_time' | 'returning' | '' | null;
  note: string;
  is_high_risk: boolean;
  line_user_id?: string | null;
  is_reminded?: boolean | null;
  is_evaluated?: boolean | null;
  confirmed_via?: 'line' | 'admin' | null;
  confirmed_at?: string | null;
  cancelled_via?: 'line' | 'admin' | null;
  next_booking_id?: string | null;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rescheduled';
  created_at: string;
}

export interface AnalyticsEvaluationRow {
  id: string;
  appointment_id: string;
  score: number;
  comment?: string;
  created_at: string;
}

interface AdminAnalyticsProps {
  appointments: AnalyticsAppointmentRow[];
  evaluationsMap: Record<string, AnalyticsEvaluationRow>;
  affiliationOptions: AffiliationOptionRecord[];
  anonymousFeedbacks?: AnalyticsFeedbackRow[];
  onDeleteFeedback?: (id: string) => void;
}

type AnalyticsMode = 'overview' | 'deep_dive';
type DateRangeFilter = 'all' | '90d' | '30d' | '7d';
type RoleFilter = 'all' | 'student' | 'staff';

const SERVICE_DAY_META = [
  { dow: 1, key: 'mon', short: 'จ.', label: 'วันจันทร์' },
  { dow: 2, key: 'tue', short: 'อ.', label: 'วันอังคาร' },
  { dow: 3, key: 'wed', short: 'พ.', label: 'วันพุธ' },
] as const;

function safePct(num: number, den: number): number {
  if (!den || den <= 0) return 0;
  return Math.round((num / den) * 1000) / 10;
}

function inferRole(appt: AnalyticsAppointmentRow, affList: AffiliationOptionRecord[]): UserRoleType {
  if (appt.user_role === 'staff' || appt.user_role === 'student') return appt.user_role;
  const aff = (appt.affiliation || '').trim();
  if (aff === 'บุคลากร' || aff === 'สำนักงานอธิการบดี') return 'staff';
  if ((appt.note || '').includes('ประเภท: บุคลากร')) return 'staff';
  const match = affList.find((o) => o.name === aff);
  if (match) return match.user_role;
  return 'student';
}

function isShortCourseAffiliation(aff: string, affList: AffiliationOptionRecord[]): boolean {
  if (!aff) return false;
  if (aff.includes('อบรมระยะสั้น')) return true;
  return affList.some((o) => o.name === aff && o.category === 'short_course');
}

function extractServiceDow(appt: AnalyticsAppointmentRow): number | null {
  if (appt.appointment_date_iso) {
    const parts = appt.appointment_date_iso.split('-').map(Number);
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
      return new Date(parts[0], parts[1] - 1, parts[2]).getDay();
    }
  }
  const d = (appt.appointment_date || '').trim();
  if (d.startsWith('จ.')) return 1;
  if (d.startsWith('อ.')) return 2;
  if (d.startsWith('พ.') && !d.startsWith('พฤ.')) return 3;
  return null;
}

function normalizeSlotBucket(slot: string): string {
  const s = (slot || '').trim();
  if (ALL_SERVICE_SLOTS.includes(s)) return s;
  if (s.startsWith('09:')) return '09:00 - 10:00';
  if (s.startsWith('10:')) return '10:00 - 11:00';
  if (s.startsWith('11:')) return '11:00 - 12:00';
  if (s.startsWith('13:')) return '13:00 - 14:00';
  if (s.startsWith('14:') || s.startsWith('15:')) return '14:00 - 15:00';
  return '09:00 - 10:00';
}

function computeLeadTimeDays(appt: AnalyticsAppointmentRow): number | null {
  if (!appt.appointment_date_iso || !appt.created_at) return null;
  const parts = appt.appointment_date_iso.split('-').map(Number);
  if (parts.length !== 3) return null;
  const apptTime = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
  const created = new Date(appt.created_at);
  const createdDay = new Date(created.getFullYear(), created.getMonth(), created.getDate()).getTime();
  const diffDays = Math.round((apptTime - createdDay) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

/**
 * Generates a realistic anonymized synthetic cohort ONLY when staff explicitly activates Demo Mode
 * to preview Data Science visualizations before live production volume accumulates.
 */
function buildSyntheticDemoDataset(): {
  appointments: AnalyticsAppointmentRow[];
  evaluationsMap: Record<string, AnalyticsEvaluationRow>;
} {
  const now = new Date();
  const facultiesStudent = [
    'คณะแพทยศาสตร์วชิรพยาบาล',
    'คณะพยาบาลศาสตร์เกื้อการุณย์',
    'คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ',
    'สถาบันพัฒนามหานคร',
    'อบรมระยะสั้น-ผู้ช่วยพยาบาล',
    'อบรมระยะสั้น-ผู้ช่วยทันตกรรม',
  ];
  const facultiesStaff = [
    'คณะแพทยศาสตร์วชิรพยาบาล',
    'คณะพยาบาลศาสตร์เกื้อการุณย์',
    'คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ',
    'สถาบันพัฒนามหานคร',
    'สำนักงานอธิการบดี',
  ];

  // Collect past 12 Mon/Tue/Wed dates
  const serviceDates: Date[] = [];
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);
  for (let offset = 45; offset >= 0; offset--) {
    const d = new Date(cursor);
    d.setDate(cursor.getDate() - offset);
    if (d.getDay() === 1 || d.getDay() === 2 || d.getDay() === 3) {
      serviceDates.push(d);
    }
  }

  const demoRows: AnalyticsAppointmentRow[] = [];
  const demoEvals: Record<string, AnalyticsEvaluationRow> = {};
  const THAI_DAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const THAI_MONTHS = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
  ];

  // Deterministic pseudo-random generator so Demo charts stay stable across renders
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 42; i++) {
    const dateObj = serviceDates[i % serviceDates.length];
    const iso = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(
      dateObj.getDate()
    ).padStart(2, '0')}`;
    const thaiLabel = `${THAI_DAYS[dateObj.getDay()]} ${dateObj.getDate()} ${THAI_MONTHS[dateObj.getMonth()]}`;

    const isStaff = rand() < 0.22;
    const role: UserRoleType = isStaff ? 'staff' : 'student';
    const affPool = isStaff ? facultiesStaff : facultiesStudent;
    // Skew demand realistically toward Medicine & Nursing + Tue 10:00–12:00 peak
    const affPick = rand();
    const affiliation = isStaff
      ? affPool[Math.floor(rand() * affPool.length)]
      : affPick < 0.34
        ? facultiesStudent[0]
        : affPick < 0.62
          ? facultiesStudent[1]
          : affPick < 0.78
            ? facultiesStudent[2]
            : affPick < 0.89
              ? facultiesStudent[3]
              : affPick < 0.95
                ? facultiesStudent[4]
                : facultiesStudent[5];

    const isShortCourse = affiliation.includes('อบรมระยะสั้น');
    const yearLevel =
      role === 'student' && !isShortCourse
        ? YEAR_LEVELS[Math.min(5, Math.floor(Math.pow(rand(), 1.35) * 6))]
        : '';

    const slotPick = rand();
    const timeSlot =
      slotPick < 0.22
        ? '09:00 - 10:00'
        : slotPick < 0.5
          ? '10:00 - 11:00'
          : slotPick < 0.68
            ? '11:00 - 12:00'
            : slotPick < 0.87
              ? '13:00 - 14:00'
              : '14:00 - 15:00';

    const hasLine = rand() < 0.82;
    const leadDays = Math.floor(rand() * 10);
    const createdObj = new Date(dateObj.getTime() - leadDays * 24 * 60 * 60 * 1000);

    const highRiskProb =
      affiliation === 'คณะแพทยศาสตร์วชิรพยาบาล' || yearLevel === 'ปี 1' ? 0.3 : 0.14;
    const isHighRisk = rand() < highRiskProb;

    // Higher attendance when LINE-linked & shorter lead time
    const cancelProb = (hasLine ? 0.08 : 0.28) + (leadDays > 6 ? 0.14 : 0);
    const stPick = rand();
    let status: AnalyticsAppointmentRow['status'] = 'completed';
    if (i >= 38) status = 'pending';
    else if (i >= 35) status = 'confirmed';
    else if (stPick < cancelProb) status = 'cancelled';

    const isReminded = hasLine && status !== 'pending';
    const confirmedVia: 'line' | 'admin' | null =
      status === 'confirmed' || status === 'completed'
        ? hasLine && rand() < 0.78
          ? 'line'
          : 'admin'
        : null;

    const id = `demo-${i + 1}`;
    const hasFollowUp = status === 'completed' && rand() < 0.36;
    const isEvaluated = status === 'completed' && hasLine && rand() < 0.84;

    demoRows.push({
      id,
      ref_code: `BK-${4100 + i}`,
      channel: 'onsite',
      appointment_date: thaiLabel,
      appointment_date_iso: iso,
      time_slot: timeSlot,
      nickname: `ตัวอย่าง ${i + 1}`,
      contact: '08x-xxx-xxxx',
      user_role: role,
      affiliation,
      year_level: yearLevel,
      preferred_language: rand() < 0.9 ? 'th' : 'en',
      note: hasFollowUp ? `[นัดต่อเนื่องจาก BK-${4080 + i}]` : '',
      is_high_risk: isHighRisk,
      line_user_id: hasLine ? `Udemo${i}` : null,
      is_reminded: isReminded,
      is_evaluated: isEvaluated,
      confirmed_via: confirmedVia,
      next_booking_id: hasFollowUp ? `demo-next-${i}` : null,
      status,
      created_at: createdObj.toISOString(),
    });

    if (isEvaluated) {
      const sRand = rand();
      const score = sRand < 0.54 ? 5 : sRand < 0.84 ? 4 : sRand < 0.94 ? 3 : sRand < 0.98 ? 2 : 1;
      demoEvals[id] = {
        id: `eval-${id}`,
        appointment_id: id,
        score,
        created_at: dateObj.toISOString(),
      };
    }
  }

  return { appointments: demoRows, evaluationsMap: demoEvals };
}

export function AdminAnalytics({
  appointments,
  evaluationsMap,
  affiliationOptions,
  anonymousFeedbacks = [],
  onDeleteFeedback,
}: AdminAnalyticsProps) {
  const [mode, setMode] = useState<AnalyticsMode>('overview');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [useDemoData, setUseDemoData] = useState(false);

  const FEEDBACK_CATEGORY_LABELS: Record<string, string> = {
    general: 'ภาพรวมบริการ',
    counselor: 'การรับฟัง / นักจิตวิทยา',
    facility: 'สถานที่ / บรรยากาศ',
    booking: 'ระบบจองคิว & LINE OA',
    praise: 'คำชื่นชม / กำลังใจ',
  };

  const demoBundle = useMemo(() => buildSyntheticDemoDataset(), []);
  const activeAppointments = useDemoData ? demoBundle.appointments : appointments;
  const activeEvaluationsMap = useDemoData ? demoBundle.evaluationsMap : evaluationsMap;

  // Apply Date Range & Role Segment filters
  const filteredRows = useMemo(() => {
    const nowMs = Date.now();
    const cutoffMs =
      dateRange === '7d'
        ? nowMs - 7 * 86400_000
        : dateRange === '30d'
          ? nowMs - 30 * 86400_000
          : dateRange === '90d'
            ? nowMs - 90 * 86400_000
            : 0;

    return activeAppointments.filter((row) => {
      if (cutoffMs > 0) {
        const ts = new Date(row.created_at).getTime();
        if (!Number.isNaN(ts) && ts < cutoffMs) return false;
      }
      if (roleFilter !== 'all') {
        const r = inferRole(row, affiliationOptions);
        if (r !== roleFilter) return false;
      }
      return true;
    });
  }, [activeAppointments, dateRange, roleFilter, affiliationOptions]);

  // =========================================================================
  // COMPREHENSIVE DATA SCIENCE COMPUTATION ENGINE
  // =========================================================================
  const analytics = useMemo(() => {
    const total = filteredRows.length;
    const pending = filteredRows.filter((a) => a.status === 'pending').length;
    const confirmed = filteredRows.filter((a) => a.status === 'confirmed').length;
    const completed = filteredRows.filter((a) => a.status === 'completed').length;
    const cancelled = filteredRows.filter((a) => a.status === 'cancelled').length;
    const highRiskTotal = filteredRows.filter((a) => a.is_high_risk).length;
    const highRiskActive = filteredRows.filter(
      (a) => a.is_high_risk && a.status !== 'completed' && a.status !== 'cancelled'
    ).length;

    const resolvedTotal = completed + cancelled;
    const completionRate = safePct(completed, resolvedTotal);
    const cancellationRate = safePct(cancelled, resolvedTotal);
    const highRiskShare = safePct(highRiskTotal, total);

    // Audience breakdown
    let studentFacultyCount = 0;
    let studentShortCourseCount = 0;
    let staffCount = 0;
    let thLangCount = 0;
    let enLangCount = 0;
    let firstTimeCount = 0;
    let returningCount = 0;

    // Affiliation ranking & cohort vulnerability matrix
    const affMap: Record<
      string,
      {
        name: string;
        role: UserRoleType;
        isShortCourse: boolean;
        total: number;
        completed: number;
        cancelled: number;
        highRisk: number;
        followUp: number;
        scores: number[];
      }
    > = {};

    // Year level matrix (ปี 1..6 + อบรมระยะสั้น)
    const yearMap: Record<
      string,
      { label: string; total: number; highRisk: number; completed: number }
    > = {};
    for (const yr of YEAR_LEVELS) {
      yearMap[yr] = { label: yr, total: 0, highRisk: 0, completed: 0 };
    }
    yearMap['อบรมระยะสั้น'] = { label: 'อบรมระยะสั้น', total: 0, highRisk: 0, completed: 0 };

    // Service Day & Shift & 3x5 Heatmap
    const dayCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0 };
    let morningCount = 0;
    let afternoonCount = 0;
    const heatmap: Record<string, number> = {};
    const observedServiceDatesByDow: Record<number, Set<string>> = {
      1: new Set(),
      2: new Set(),
      3: new Set(),
    };

    // Funnel & LINE Lift
    let lineLinked = 0;
    let reminded = 0;
    let confirmedOrDone = 0;
    let confirmedByLine = 0;
    let confirmedByAdmin = 0;
    let followUpCount = 0;

    let lineResolved = 0;
    let lineCompleted = 0;
    let lineCancelled = 0;
    let nonLineResolved = 0;
    let nonLineCompleted = 0;
    let nonLineCancelled = 0;

    // Lead-time buckets
    const leadBuckets = [
      { id: '0-1', label: '0–1 วัน (ด่วน)', min: 0, max: 1, total: 0, completed: 0, cancelled: 0 },
      { id: '2-3', label: '2–3 วัน', min: 2, max: 3, total: 0, completed: 0, cancelled: 0 },
      { id: '4-7', label: '4–7 วัน', min: 4, max: 7, total: 0, completed: 0, cancelled: 0 },
      { id: '8+', label: 'มากกว่า 7 วัน', min: 8, max: 9999, total: 0, completed: 0, cancelled: 0 },
    ];

    // Weekly time-series buckets (ISO week start Monday)
    const weekMap: Record<string, { label: string; sortKey: string; total: number; completed: number }> = {};

    // CSAT scores
    const allScores: number[] = [];
    const scoreHistogram: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const studentScores: number[] = [];
    const staffScores: number[] = [];

    for (const row of filteredRows) {
      const role = inferRole(row, affiliationOptions);
      const affName = (row.affiliation || '').trim() || 'ไม่ระบุสังกัด';
      const shortCourse = role === 'student' && isShortCourseAffiliation(affName, affiliationOptions);

      if (role === 'staff') staffCount += 1;
      else if (shortCourse) studentShortCourseCount += 1;
      else studentFacultyCount += 1;

      if (row.preferred_language === 'en') enLangCount += 1;
      else thLangCount += 1;

      if (
        row.visit_history === 'returning' ||
        (row.note || '').includes('ประวัติ: เคยเข้ารับบริการแล้ว') ||
        (row.note || '').includes('[นัดต่อเนื่อง')
      ) {
        returningCount += 1;
      } else {
        firstTimeCount += 1;
      }

      const evalRow = activeEvaluationsMap[row.id];
      const score = evalRow ? Number(evalRow.score) : null;
      if (score && score >= 1 && score <= 5) {
        allScores.push(score);
        scoreHistogram[score] = (scoreHistogram[score] || 0) + 1;
        if (role === 'staff') staffScores.push(score);
        else studentScores.push(score);
      }

      const isFollowUp = Boolean(row.next_booking_id || (row.note || '').includes('[นัดต่อเนื่อง'));
      if (isFollowUp) followUpCount += 1;

      // Affiliation cohort map
      const affKey = `${role}::${affName}`;
      if (!affMap[affKey]) {
        affMap[affKey] = {
          name: affName,
          role,
          isShortCourse: shortCourse,
          total: 0,
          completed: 0,
          cancelled: 0,
          highRisk: 0,
          followUp: 0,
          scores: [],
        };
      }
      affMap[affKey].total += 1;
      if (row.status === 'completed') affMap[affKey].completed += 1;
      if (row.status === 'cancelled') affMap[affKey].cancelled += 1;
      if (row.is_high_risk) affMap[affKey].highRisk += 1;
      if (isFollowUp) affMap[affKey].followUp += 1;
      if (score) affMap[affKey].scores.push(score);

      // Year level distribution
      if (role === 'student') {
        if (shortCourse) {
          yearMap['อบรมระยะสั้น'].total += 1;
          if (row.is_high_risk) yearMap['อบรมระยะสั้น'].highRisk += 1;
          if (row.status === 'completed') yearMap['อบรมระยะสั้น'].completed += 1;
        } else if (row.year_level && yearMap[row.year_level]) {
          yearMap[row.year_level].total += 1;
          if (row.is_high_risk) yearMap[row.year_level].highRisk += 1;
          if (row.status === 'completed') yearMap[row.year_level].completed += 1;
        }
      }

      // Day / Slot / Heatmap
      const dow = extractServiceDow(row);
      const normSlot = normalizeSlotBucket(row.time_slot);
      if ((MORNING_SLOTS as readonly string[]).includes(normSlot)) morningCount += 1;
      else if ((AFTERNOON_SLOTS as readonly string[]).includes(normSlot)) afternoonCount += 1;

      if (dow === 1 || dow === 2 || dow === 3) {
        dayCounts[dow] = (dayCounts[dow] || 0) + 1;
        const hk = `${dow}::${normSlot}`;
        heatmap[hk] = (heatmap[hk] || 0) + 1;
        observedServiceDatesByDow[dow].add(row.appointment_date_iso || row.appointment_date);
      }

      // Funnel & LINE lift
      const hasLine = Boolean(row.line_user_id);
      if (hasLine) lineLinked += 1;
      if (row.is_reminded) reminded += 1;
      if (row.status === 'confirmed' || row.status === 'completed') {
        confirmedOrDone += 1;
        if (row.confirmed_via === 'line') confirmedByLine += 1;
        else confirmedByAdmin += 1;
      }

      if (row.status === 'completed' || row.status === 'cancelled') {
        if (hasLine) {
          lineResolved += 1;
          if (row.status === 'completed') lineCompleted += 1;
          else lineCancelled += 1;
        } else {
          nonLineResolved += 1;
          if (row.status === 'completed') nonLineCompleted += 1;
          else nonLineCancelled += 1;
        }
      }

      // Lead-time analysis
      const lead = computeLeadTimeDays(row);
      if (lead !== null) {
        const b = leadBuckets.find((item) => lead >= item.min && lead <= item.max);
        if (b) {
          b.total += 1;
          if (row.status === 'completed') b.completed += 1;
          if (row.status === 'cancelled') b.cancelled += 1;
        }
      }

      // Weekly Trend
      const refIso = row.appointment_date_iso || row.created_at.slice(0, 10);
      const dObj = new Date(refIso);
      if (!Number.isNaN(dObj.getTime())) {
        const weekStart = new Date(dObj);
        const dayShift = (weekStart.getDay() + 6) % 7; // Monday = 0
        weekStart.setDate(weekStart.getDate() - dayShift);
        const wkKey = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(
          2,
          '0'
        )}-${String(weekStart.getDate()).padStart(2, '0')}`;
        const THAI_M = [
          'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
          'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
        ];
        if (!weekMap[wkKey]) {
          weekMap[wkKey] = {
            sortKey: wkKey,
            label: `${weekStart.getDate()} ${THAI_M[weekStart.getMonth()]}`,
            total: 0,
            completed: 0,
          };
        }
        weekMap[wkKey].total += 1;
        if (row.status === 'completed') weekMap[wkKey].completed += 1;
      }
    }

    // Descriptive CSAT Statistics
    const evalCount = allScores.length;
    const csatMean =
      evalCount > 0
        ? Math.round((allScores.reduce((a, b) => a + b, 0) / evalCount) * 100) / 100
        : 0;
    const csatStdDev =
      evalCount > 1
        ? Math.round(
            Math.sqrt(
              allScores.reduce((acc, s) => acc + Math.pow(s - csatMean, 2), 0) / (evalCount - 1)
            ) * 100
          ) / 100
        : 0;
    const sortedScores = [...allScores].sort((a, b) => a - b);
    const csatMedian =
      evalCount === 0
        ? 0
        : evalCount % 2 === 1
          ? sortedScores[Math.floor(evalCount / 2)]
          : (sortedScores[evalCount / 2 - 1] + sortedScores[evalCount / 2]) / 2;
    const top2Count = (scoreHistogram[4] || 0) + (scoreHistogram[5] || 0);
    const detractorCount = (scoreHistogram[1] || 0) + (scoreHistogram[2] || 0);
    const top2Pct = safePct(top2Count, evalCount);
    const detractorPct = safePct(detractorCount, evalCount);
    const npsProxy = Math.round(top2Pct - detractorPct);
    const evalResponseRate = safePct(evalCount, completed);

    const studentCsat =
      studentScores.length > 0
        ? Math.round((studentScores.reduce((a, b) => a + b, 0) / studentScores.length) * 100) / 100
        : 0;
    const staffCsat =
      staffScores.length > 0
        ? Math.round((staffScores.reduce((a, b) => a + b, 0) / staffScores.length) * 100) / 100
        : 0;

    // Ranked cohorts with Relative Risk Index (RRI)
    const overallRiskRatio = total > 0 ? highRiskTotal / total : 0;
    const cohorts = Object.values(affMap)
      .map((c) => {
        const riskPct = safePct(c.highRisk, c.total);
        const rri =
          overallRiskRatio > 0 && c.total >= 2
            ? Math.round((c.highRisk / c.total / overallRiskRatio) * 100) / 100
            : 0;
        const avgCsat =
          c.scores.length > 0
            ? Math.round((c.scores.reduce((a, b) => a + b, 0) / c.scores.length) * 100) / 100
            : null;
        return {
          ...c,
          sharePct: safePct(c.total, total),
          completionPct: safePct(c.completed, c.completed + c.cancelled),
          riskPct,
          rri,
          avgCsat,
        };
      })
      .sort((a, b) => b.total - a.total);

    // Heatmap peak & quiet slot
    let peakCell = { dow: 1, slot: ALL_SERVICE_SLOTS[0], count: 0, utilPct: 0 };
    let maxHeatCount = 0;
    const heatmapMatrix = SERVICE_DAY_META.map((day) => {
      const observedDays = Math.max(1, observedServiceDatesByDow[day.dow].size);
      return {
        ...day,
        observedDays,
        cells: ALL_SERVICE_SLOTS.map((slot) => {
          const count = heatmap[`${day.dow}::${slot}`] || 0;
          const utilPct = Math.min(100, Math.round((count / observedDays) * 100));
          if (count > maxHeatCount) {
            maxHeatCount = count;
            peakCell = { dow: day.dow, slot, count, utilPct };
          }
          return { slot, count, utilPct };
        }),
      };
    });

    // Weekly trend with 3-period moving average (SMA-3)
    const trendRaw = Object.values(weekMap)
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .slice(-10);
    const trendSeries = trendRaw.map((pt, idx) => {
      const windowSlice = trendRaw.slice(Math.max(0, idx - 2), idx + 1);
      const sma =
        Math.round(
          (windowSlice.reduce((sum, item) => sum + item.total, 0) / windowSlice.length) * 10
        ) / 10;
      return { ...pt, sma };
    });

    const latestGrowthPct =
      trendSeries.length >= 2 && trendSeries[trendSeries.length - 2].total > 0
        ? Math.round(
            ((trendSeries[trendSeries.length - 1].total -
              trendSeries[trendSeries.length - 2].total) /
              trendSeries[trendSeries.length - 2].total) *
              100
          )
        : null;

    // LINE lift metrics
    const lineCompletionPct = safePct(lineCompleted, lineResolved);
    const nonLineCompletionPct = safePct(nonLineCompleted, nonLineResolved);
    const lineLiftPp =
      lineResolved > 0 && nonLineResolved > 0
        ? Math.round((lineCompletionPct - nonLineCompletionPct) * 10) / 10
        : null;

    const lineConfirmShare = safePct(confirmedByLine, confirmedOrDone);
    const followUpRate = safePct(followUpCount, Math.max(1, completed));

    // Automated Data Science Insights Engine (Prescriptive Thai Recommendations)
    const insights: {
      tag: string;
      tone: 'mint' | 'blue' | 'yellow' | 'coral';
      title: string;
      detail: string;
    }[] = [];

    if (total === 0) {
      insights.push({
        tag: 'Data Readiness',
        tone: 'blue',
        title: 'ยังไม่มีข้อมูลในช่วงเวลาที่เลือก',
        detail:
          'เมื่อมีการจองคิวและประเมินความพึงพอใจเข้ามา ระบบจะประมวลผล Heatmap, Cohort Risk และ LINE Lift อัตโนมัติ (สามารถกดปุ่ม "ดูตัวอย่าง Data Science" ด้านบนเพื่อพรีวิวรูปแบบกราฟก่อนได้ครับ)',
      });
    } else {
      if (peakCell.count > 0) {
        const peakDayLabel =
          SERVICE_DAY_META.find((d) => d.dow === peakCell.dow)?.label || 'วันทำการ';
        insights.push({
          tag: 'Capacity Bottleneck',
          tone: 'blue',
          title: `ช่วงเวลาหนาแน่นที่สุด: ${peakDayLabel} รอบ ${peakCell.slot} น.`,
          detail: `มียอดจองสะสม ${peakCell.count} คิว (อัตราการใช้คิว ~${peakCell.utilPct}%) แนะนำจัดนักจิตวิทยาประจำเต็มอัตราในรอบนี้ และประชาสัมพันธ์รอบบ่ายที่ยังว่างเพื่อกระจายโหลดคิวครับ`,
        });
      }

      const topRiskCohort = cohorts
        .filter((c) => c.total >= 2 && c.highRisk > 0)
        .sort((a, b) => b.rri - a.rri)[0];
      if (topRiskCohort && topRiskCohort.rri >= 1.15) {
        insights.push({
          tag: 'Clinical Outreach',
          tone: 'coral',
          title: `กลุ่มความเสี่ยงสูงเด่นชัด: ${topRiskCohort.name}`,
          detail: `พบสัดส่วนเคสเร่งด่วน ${topRiskCohort.riskPct}% (Relative Risk Index = ${topRiskCohort.rri} เท่าของค่าเฉลี่ยศูนย์ศุภร) แนะนำจัดกิจกรรมเชิงรุก (Mental Wellness Workshop) หรือประชาสัมพันธ์ NMU-Smile เพิ่มเติมในสังกัดนี้`,
        });
      }

      if (lineLiftPp !== null) {
        insights.push({
          tag: 'LINE Automation Lift',
          tone: 'mint',
          title:
            lineLiftPp >= 0
              ? `การแจ้งเตือน LINE OA ช่วยเพิ่มอัตราเข้าพบ +${lineLiftPp} pp`
              : `อัตราเข้าพบของกลุ่ม LINE อยู่ที่ ${lineCompletionPct}%`,
          detail: `กลุ่มที่เชื่อม LINE OA มีอัตราเข้าพบสำเร็จ ${lineCompletionPct}% เทียบกับกลุ่มไม่เชื่อม LINE (${nonLineCompletionPct}%) และมีผู้กดยืนยันนัดเองผ่านการ์ด 08:30 น. คิดเป็น ${lineConfirmShare}% ของคิวที่ยืนยันแล้ว`,
        });
      }

      const longLead = leadBuckets[3];
      const shortLead = leadBuckets[0];
      if (longLead.total >= 2 && safePct(longLead.cancelled, longLead.completed + longLead.cancelled) > 20) {
        insights.push({
          tag: 'No-Show Risk',
          tone: 'yellow',
          title: 'การจองล่วงหน้าเกิน 7 วัน มีแนวโน้มยกเลิกสูงกว่าปกติ',
          detail: `คิวที่จองล่วงหน้า >7 วัน มีอัตรายกเลิก ${safePct(
            longLead.cancelled,
            longLead.completed + longLead.cancelled
          )}% เทียบกับคิวเร่งด่วน 0–1 วัน (${safePct(
            shortLead.cancelled,
            shortLead.completed + shortLead.cancelled
          )}%) ระบบแจ้งเตือน 08:30 น. ในวันนัดจึงสำคัญมากในการคืนคิวว่างกลับเข้าระบบ`,
        });
      }

      if (evalCount > 0) {
        insights.push({
          tag: 'Service Quality (CSAT)',
          tone: csatMean >= 4.2 ? 'mint' : 'yellow',
          title: `คุณภาพบริการเฉลี่ย ${csatMean.toFixed(2)} / 5.00 (SD = ${csatStdDev.toFixed(2)})`,
          detail: `สัดส่วนผู้พึงพอใจระดับสูง (4–5 ดาว) อยู่ที่ ${top2Pct}% (NPS-Proxy = ${npsProxy >= 0 ? '+' : ''}${npsProxy}) และอัตราการตอบแบบประเมินหลังตรวจผ่านแชท LINE อยู่ที่ ${evalResponseRate}%`,
        });
      }
    }

    return {
      total,
      pending,
      confirmed,
      completed,
      cancelled,
      highRiskTotal,
      highRiskActive,
      completionRate,
      cancellationRate,
      highRiskShare,
      studentFacultyCount,
      studentShortCourseCount,
      staffCount,
      thLangCount,
      enLangCount,
      firstTimeCount,
      returningCount,
      cohorts,
      yearRows: Object.values(yearMap),
      dayCounts,
      morningCount,
      afternoonCount,
      heatmapMatrix,
      maxHeatCount,
      peakCell,
      lineLinked,
      reminded,
      confirmedOrDone,
      confirmedByLine,
      confirmedByAdmin,
      lineConfirmShare,
      followUpCount,
      followUpRate,
      lineCompletionPct,
      nonLineCompletionPct,
      lineResolved,
      nonLineResolved,
      lineLiftPp,
      leadBuckets,
      trendSeries,
      latestGrowthPct,
      evalCount,
      csatMean,
      csatStdDev,
      csatMedian,
      scoreHistogram,
      top2Pct,
      detractorPct,
      npsProxy,
      evalResponseRate,
      studentCsat,
      staffCsat,
      insights,
    };
  }, [filteredRows, activeEvaluationsMap, affiliationOptions]);

  // Export Executive & Data Science Summary CSV
  const handleExportAnalyticsCsv = () => {
    const lines: string[] = [
      'NMU-Smile ศูนย์ศุภร — รายงานสถิติและข้อมูลเชิงลึก (Data Science Report)',
      `ช่วงข้อมูล,${dateRange},กลุ่มผู้ใช้,${roleFilter},แหล่งข้อมูล,${useDemoData ? 'Demo Simulation' : 'Live Supabase'}`,
      '',
      '=== 1. สรุปภาพรวม (KPI Summary) ===',
      'ตัวชี้วัด,ค่า',
      `นัดหมายทั้งหมด,${analytics.total}`,
      `เข้าพบเสร็จสิ้น,${analytics.completed}`,
      `ยกเลิกนัด,${analytics.cancelled}`,
      `อัตราเข้าพบสำเร็จ (%),${analytics.completionRate}%`,
      `เคสเร่งด่วน (High Risk),${analytics.highRiskTotal} (${analytics.highRiskShare}%)`,
      `คะแนนพึงพอใจเฉลี่ย (CSAT),${analytics.csatMean} / 5 (SD=${analytics.csatStdDev})`,
      `Top-2-Box พึงพอใจสูง (4-5 ดาว),${analytics.top2Pct}%`,
      `อัตราตอบแบบประเมินหลังตรวจ,${analytics.evalResponseRate}%`,
      `อัตราการนัดต่อเนื่อง (Follow-up Retention),${analytics.followUpRate}%`,
      '',
      '=== 2. สถิติแยกตามคณะ / หน่วยงาน / อบรมระยะสั้น ===',
      'ประเภท,สังกัด,จำนวนนัดหมาย,สัดส่วน (%),เสร็จสิ้น,อัตราสำเร็จ (%),เคสเร่งด่วน (%),Relative Risk Index,CSAT เฉลี่ย',
      ...analytics.cohorts.map((c) =>
        [
          c.role === 'staff' ? 'บุคลากร' : c.isShortCourse ? 'นักศึกษา (อบรมระยะสั้น)' : 'นักศึกษา',
          `"${c.name.replace(/"/g, '""')}"`,
          c.total,
          `${c.sharePct}%`,
          c.completed,
          `${c.completionPct}%`,
          `${c.riskPct}%`,
          c.rri || '-',
          c.avgCsat ?? '-',
        ].join(',')
      ),
      '',
      '=== 3. Heatmap ความหนาแน่นรายวัน x ช่วงเวลา ===',
      `วัน,${ALL_SERVICE_SLOTS.join(',')}`,
      ...analytics.heatmapMatrix.map(
        (row) => `${row.label},${row.cells.map((c) => c.count).join(',')}`
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `NMU-Smile-Analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // SVG Donut metrics
  const donutTotal = Math.max(
    1,
    analytics.studentFacultyCount + analytics.studentShortCourseCount + analytics.staffCount
  );
  const donutCircumference = 2 * Math.PI * 52;
  const stuFacLen = (analytics.studentFacultyCount / donutTotal) * donutCircumference;
  const stuShortLen = (analytics.studentShortCourseCount / donutTotal) * donutCircumference;
  const staffLen = (analytics.staffCount / donutTotal) * donutCircumference;

  // SVG Trend Chart scaling
  const trendMax = Math.max(
    4,
    ...analytics.trendSeries.map((t) => Math.max(t.total, t.sma))
  );

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* 1. Analytics Command Strip: Mode Toggle + Filters + Demo Switch + CSV Export */}
      <div className="bg-white rounded-squircle-lg p-4 sm:p-5 border-2 border-k-border shadow-card-clean space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Mode Toggle: Overview vs Data Science Deep Dive */}
          <div className="inline-grid grid-cols-2 gap-1.5 bg-k-surface p-1.5 rounded-2xl border border-k-border w-full lg:w-auto">
            <button
              type="button"
              onClick={() => setMode('overview')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 ${
                mode === 'overview'
                  ? 'bg-k-ink text-white shadow-sm'
                  : 'text-k-slate hover:bg-white hover:text-k-ink'
              }`}
            >
              <BarChart3 className={`w-4 h-4 ${mode === 'overview' ? 'text-k-mint' : 'text-k-muted'}`} />
              <span>ข้อมูลทั่วไป (Overview)</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('deep_dive')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-2 ${
                mode === 'deep_dive'
                  ? 'bg-k-ink text-white shadow-sm'
                  : 'text-k-slate hover:bg-white hover:text-k-ink'
              }`}
            >
              <BrainCircuit
                className={`w-4 h-4 ${mode === 'deep_dive' ? 'text-k-yellow' : 'text-k-muted'}`}
              />
              <span>ข้อมูลเชิงลึก (Data Science)</span>
            </button>
          </div>

          {/* Right Action Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setUseDemoData((v) => !v)}
              className={`px-3.5 py-2 rounded-full text-xs font-extrabold border-2 transition-all inline-flex items-center gap-1.5 ${
                useDemoData
                  ? 'bg-k-yellow-soft border-k-yellow text-k-yellow-deep'
                  : 'bg-k-surface border-k-border text-k-slate hover:bg-white hover:text-k-ink'
              }`}
            >
              {useDemoData ? (
                <>
                  <FlaskConical className="w-3.5 h-3.5" /> กำลังดูข้อมูลตัวอย่าง (กลับไปข้อมูลจริง)
                </>
              ) : (
                <>
                  <FlaskConical className="w-3.5 h-3.5" /> ดูตัวอย่างกราฟ Data Science
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportAnalyticsCsv}
              className="px-4 py-2 rounded-full bg-k-mint hover:bg-k-mint-deep text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Export รายงานสถิติ CSV
            </button>
          </div>
        </div>

        {/* Filters & Data Source Indicator Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-k-border">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold text-k-muted inline-flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> ช่วงเวลา:
            </span>
            {(
              [
                { id: 'all', label: 'ทั้งหมด' },
                { id: '90d', label: '90 วัน' },
                { id: '30d', label: '30 วัน' },
                { id: '7d', label: '7 วัน' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setDateRange(r.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-extrabold transition-all ${
                  dateRange === r.id
                    ? 'bg-k-blue text-white'
                    : 'bg-k-surface text-k-slate hover:bg-k-border/50'
                }`}
              >
                {r.label}
              </button>
            ))}

            <span className="text-k-border mx-1 hidden sm:inline">|</span>

            <span className="text-[11px] font-extrabold text-k-muted">กลุ่ม:</span>
            {(
              [
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'student', label: 'นักศึกษา' },
                { id: 'staff', label: 'บุคลากร' },
              ] as const
            ).map((rf) => (
              <button
                key={rf.id}
                type="button"
                onClick={() => setRoleFilter(rf.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-extrabold transition-all ${
                  roleFilter === rf.id
                    ? 'bg-k-ink text-white'
                    : 'bg-k-surface text-k-slate hover:bg-k-border/50'
                }`}
              >
                {rf.label}
              </button>
            ))}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold ${
              useDemoData
                ? 'bg-k-yellow-soft text-k-yellow-deep border border-k-yellow/60'
                : 'bg-k-mint-soft text-k-mint-deep'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            {useDemoData
              ? `โหมดตัวอย่างจำลอง (N = ${analytics.total})`
              : `ข้อมูลจริงจาก Supabase (N = ${analytics.total})`}
          </span>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODE 1: EXECUTIVE OVERVIEW (ข้อมูลทั่วไปสำหรับพี่ ๆ บุคลากร)            */}
      {/* ===================================================================== */}
      {mode === 'overview' && (
        <div className="space-y-5">
          {/* 5 Executive KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white rounded-squircle p-4 border-2 border-k-border shadow-card-clean">
              <div className="flex items-center justify-between text-xs font-extrabold text-k-slate">
                <span>นัดหมายทั้งหมด</span>
                <Users className="w-4 h-4 text-k-ink" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-k-ink mt-2 tabular-nums">
                {analytics.total}
              </p>
              <p className="text-[11px] text-k-muted font-medium mt-0.5">
                กำลังเปิดอยู่ {analytics.pending + analytics.confirmed} คิว
              </p>
            </div>

            <div className="bg-white rounded-squircle p-4 border-2 border-k-mint/45 shadow-card-clean">
              <div className="flex items-center justify-between text-xs font-extrabold text-k-mint-deep">
                <span>อัตราเข้าพบสำเร็จ</span>
                <CheckCircle2 className="w-4 h-4 text-k-mint" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-k-mint-deep mt-2 tabular-nums">
                {analytics.completionRate}%
              </p>
              <p className="text-[11px] text-k-muted font-medium mt-0.5">
                เสร็จสิ้น {analytics.completed} / ยกเลิก {analytics.cancelled}
              </p>
            </div>

            <div className="bg-white rounded-squircle p-4 border-2 border-k-yellow/60 shadow-card-clean">
              <div className="flex items-center justify-between text-xs font-extrabold text-k-yellow-deep">
                <span>พึงพอใจเฉลี่ย (CSAT)</span>
                <Star className="w-4 h-4 fill-[#F2A91B] text-[#F2A91B]" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-k-ink mt-2 tabular-nums">
                {analytics.evalCount > 0 ? analytics.csatMean.toFixed(2) : '-'}
                <span className="text-xs text-k-muted font-bold"> / 5</span>
              </p>
              <p className="text-[11px] text-k-muted font-medium mt-0.5">
                จาก {analytics.evalCount} รีวิว ({analytics.top2Pct}% พึงพอใจสูง)
              </p>
            </div>

            <div className="bg-white rounded-squircle p-4 border-2 border-k-blue/35 shadow-card-clean">
              <div className="flex items-center justify-between text-xs font-extrabold text-k-blue-deep">
                <span>ตอบรีวิวผ่าน LINE</span>
                <MessageCircle className="w-4 h-4 text-k-blue" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-k-blue mt-2 tabular-nums">
                {analytics.evalResponseRate}%
              </p>
              <p className="text-[11px] text-k-muted font-medium mt-0.5">
                เชื่อม LINE {safePct(analytics.lineLinked, analytics.total)}% ของทั้งหมด
              </p>
            </div>

            <div className="col-span-2 lg:col-span-1 bg-k-coral-soft/60 rounded-squircle p-4 border-2 border-k-coral/40 shadow-card-clean">
              <div className="flex items-center justify-between text-xs font-extrabold text-k-coral-deep">
                <span>เคสเร่งด่วน (High Risk)</span>
                <AlertTriangle className="w-4 h-4 text-k-coral" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-k-coral-deep mt-2 tabular-nums">
                {analytics.highRiskShare}%
              </p>
              <p className="text-[11px] text-k-slate font-semibold mt-0.5">
                สะสม {analytics.highRiskTotal} เคส (รอติดตาม {analytics.highRiskActive})
              </p>
            </div>
          </div>

          {/* Row 2: Role SVG Donut + Ranked Affiliations Bar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Audience Composition Donut */}
            <div className="lg:col-span-5 bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-k-ink">สัดส่วนผู้รับบริการ</h3>
                  <p className="text-[11px] text-k-muted font-medium">
                    แยกนักศึกษา (คณะประจำ / อบรมระยะสั้น) และบุคลากร
                  </p>
                </div>
                <GraduationCap className="w-5 h-5 text-k-mint" />
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="relative w-36 h-36 shrink-0">
                  <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                    <circle
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke="#F2E9D5"
                      strokeWidth="18"
                    />
                    {analytics.total > 0 && (
                      <>
                        <circle
                          cx="70"
                          cy="70"
                          r="52"
                          fill="none"
                          stroke="#1EC98F"
                          strokeWidth="18"
                          strokeDasharray={`${stuFacLen} ${donutCircumference}`}
                          strokeDashoffset={0}
                        />
                        <circle
                          cx="70"
                          cy="70"
                          r="52"
                          fill="none"
                          stroke="#F2A91B"
                          strokeWidth="18"
                          strokeDasharray={`${stuShortLen} ${donutCircumference}`}
                          strokeDashoffset={-stuFacLen}
                        />
                        <circle
                          cx="70"
                          cy="70"
                          r="52"
                          fill="none"
                          stroke="#5B7CEB"
                          strokeWidth="18"
                          strokeDasharray={`${staffLen} ${donutCircumference}`}
                          strokeDashoffset={-(stuFacLen + stuShortLen)}
                        />
                      </>
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-2xl font-extrabold text-k-ink tabular-nums">
                      {analytics.total}
                    </span>
                    <span className="text-[10px] font-bold text-k-muted">คน / คิว</span>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-k-mint-soft/65">
                    <span className="flex items-center gap-2 font-bold text-k-ink">
                      <span className="w-2.5 h-2.5 rounded-full bg-k-mint" /> นักศึกษา (คณะประจำ)
                    </span>
                    <span className="font-extrabold tabular-nums text-k-mint-deep">
                      {analytics.studentFacultyCount} ({safePct(analytics.studentFacultyCount, analytics.total)}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-k-yellow-soft/80">
                    <span className="flex items-center gap-2 font-bold text-k-ink">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F2A91B]" /> นักศึกษา (อบรมระยะสั้น)
                    </span>
                    <span className="font-extrabold tabular-nums text-k-yellow-deep">
                      {analytics.studentShortCourseCount} ({safePct(analytics.studentShortCourseCount, analytics.total)}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-k-blue-soft/75">
                    <span className="flex items-center gap-2 font-bold text-k-ink">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#5B7CEB]" /> บุคลากร ม.นวมินทราธิราช
                    </span>
                    <span className="font-extrabold tabular-nums text-k-blue-deep">
                      {analytics.staffCount} ({safePct(analytics.staffCount, analytics.total)}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Language & First-Time vs Returning Split Strip */}
              <div className="pt-3 border-t border-k-border space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-k-slate">กลุ่มเคสใหม่ / เคสเดิม:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-k-yellow-soft font-extrabold text-k-yellow-deep tabular-nums">
                      ครั้งแรก {analytics.firstTimeCount} ({safePct(analytics.firstTimeCount, analytics.total)}%)
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-k-mint-soft font-extrabold text-k-mint-deep tabular-nums">
                      เคสเดิม {analytics.returningCount} ({safePct(analytics.returningCount, analytics.total)}%)
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-k-slate">ภาษาที่ใช้สื่อสาร:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-k-surface font-extrabold text-k-ink tabular-nums">
                      ไทย {analytics.thLangCount} ({safePct(analytics.thLangCount, analytics.total)}%)
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-k-blue-soft font-extrabold text-k-blue-deep tabular-nums">
                      EN {analytics.enLangCount} ({safePct(analytics.enLangCount, analytics.total)}%)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Ranked Bar Chart by Faculty / Unit / Short Course */}
            <div className="lg:col-span-7 bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-k-ink">
                    อันดับยอดเข้ารับบริการตามคณะ / หน่วยงาน / อบรมระยะสั้น
                  </h3>
                  <p className="text-[11px] text-k-muted font-medium">
                    ช่วยสรุปสถิติส่งรายงานประจำเดือนของศูนย์ศุภรได้ทันที
                  </p>
                </div>
                <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-k-surface text-k-ink">
                  {analytics.cohorts.length} สังกัด
                </span>
              </div>

              {analytics.cohorts.length === 0 ? (
                <div className="p-8 text-center text-xs text-k-muted font-semibold bg-k-surface rounded-2xl">
                  ยังไม่มีข้อมูลสังกัดในช่วงเวลานี้
                </div>
              ) : (
                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {analytics.cohorts.map((c) => {
                    const barColor =
                      c.role === 'staff'
                        ? 'bg-[#5B7CEB]'
                        : c.isShortCourse
                          ? 'bg-[#F2A91B]'
                          : 'bg-k-mint';
                    return (
                      <div key={`${c.role}-${c.name}`} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${
                                c.role === 'staff'
                                  ? 'bg-k-blue-soft text-k-blue-deep'
                                  : c.isShortCourse
                                    ? 'bg-k-yellow-soft text-k-yellow-deep'
                                    : 'bg-k-mint-soft text-k-mint-deep'
                              }`}
                            >
                              {c.role === 'staff'
                                ? 'บุคลากร'
                                : c.isShortCourse
                                  ? 'อบรมระยะสั้น'
                                  : 'นักศึกษา'}
                            </span>
                            <span className="font-bold text-k-ink truncate">{c.name}</span>
                          </div>
                          <span className="font-extrabold text-k-ink tabular-nums shrink-0">
                            {c.total} ({c.sharePct}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-k-surface overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${barColor}`}
                            style={{ width: `${Math.max(4, c.sharePct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Row 3: Service Days (Mon/Tue/Wed) + Shift Split + CSAT 1–5 Distribution */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Service Days & Shift Load */}
            <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-k-blue" /> ปริมาณคิวตามวันทำการ (จ. / อ. / พ.)
                  </h3>
                  <p className="text-[11px] text-k-muted font-medium">
                    เปรียบเทียบช่วงเช้า (09.00–12.00) และช่วงบ่าย (13.00–15.00)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {SERVICE_DAY_META.map((day) => {
                  const cnt = analytics.dayCounts[day.dow] || 0;
                  const pct = safePct(cnt, analytics.total);
                  return (
                    <div
                      key={day.key}
                      className="rounded-2xl bg-k-cream border border-k-border p-3.5 text-center space-y-1"
                    >
                      <span className="text-xs font-extrabold text-k-slate block">{day.label}</span>
                      <span className="text-2xl font-extrabold text-k-ink tabular-nums block">
                        {cnt}
                      </span>
                      <span className="text-[10px] font-bold text-k-mint-deep bg-k-mint-soft px-2 py-0.5 rounded-full inline-block tabular-nums">
                        {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-k-border">
                <div className="flex justify-between text-xs font-extrabold">
                  <span className="text-k-yellow-deep">
                    ช่วงเช้า 09.00–12.00 น. ({analytics.morningCount} คิว)
                  </span>
                  <span className="text-k-blue-deep">
                    ช่วงบ่าย 13.00–15.00 น. ({analytics.afternoonCount} คิว)
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-k-surface overflow-hidden flex">
                  <div
                    className="h-full bg-[#F2A91B] transition-all"
                    style={{
                      width: `${safePct(
                        analytics.morningCount,
                        analytics.morningCount + analytics.afternoonCount
                      )}%`,
                    }}
                  />
                  <div
                    className="h-full bg-[#5B7CEB] transition-all"
                    style={{
                      width: `${safePct(
                        analytics.afternoonCount,
                        analytics.morningCount + analytics.afternoonCount
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* 5-Level CSAT Score Distribution */}
            <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                    <Star className="w-4 h-4 fill-[#F2A91B] text-[#F2A91B]" /> การกระจายคะแนนความพึงพอใจ (1–5)
                  </h3>
                  <p className="text-[11px] text-k-muted font-medium">
                    เก็บผลอัตโนมัติจากการ์ดน้องฟุกุ 5 ระดับในแชท LINE OA
                  </p>
                </div>
                <span className="text-xs font-extrabold text-k-mint-deep bg-k-mint-soft px-2.5 py-1 rounded-full tabular-nums">
                  {analytics.evalCount} รีวิว
                </span>
              </div>

              <div className="space-y-2">
                {[5, 4, 3, 2, 1].map((s) => {
                  const cnt = analytics.scoreHistogram[s] || 0;
                  const pct = safePct(cnt, analytics.evalCount);
                  const barCls =
                    s >= 4 ? 'bg-k-mint' : s === 3 ? 'bg-[#F2A91B]' : 'bg-k-coral';
                  return (
                    <div key={s} className="flex items-center gap-2.5 text-xs">
                      <span className="w-12 font-extrabold text-k-ink shrink-0 tabular-nums">
                        {s} ดาว
                      </span>
                      <div className="flex-1 h-2.5 rounded-full bg-k-surface overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barCls}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-20 text-right font-bold text-k-slate tabular-nums">
                        {cnt} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 2: DATA SCIENCE DEEP DIVE (วิเคราะห์เชิงลึกจัดเต็ม!)              */}
      {/* ===================================================================== */}
      {mode === 'deep_dive' && (
        <div className="space-y-5">
          {/* 1. Automated Data Science Insights & Prescriptive Recommendations */}
          <div className="rounded-squircle-lg bg-gradient-to-br from-[#FAF3E3] via-white to-[#EEF4FF] p-5 border-2 border-k-blue/30 shadow-card-clean space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-k-ink text-k-yellow flex items-center justify-center shrink-0">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-k-ink">
                    Automated Data Science Insights — ข้อค้นพบและข้อเสนอแนะเชิงรุก
                  </h3>
                  <p className="text-[11px] text-k-slate font-medium">
                    สรุปอัตโนมัติจาก Capacity Utilization, Relative Risk Index (RRI), Lead-Time Survival และ LINE Lift
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-k-ink text-white text-[10px] font-extrabold">
                <Sparkles className="w-3 h-3 text-k-mint" /> Real-Time Engine
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analytics.insights.map((ins, idx) => {
                const styleMap = {
                  mint: 'bg-k-mint-soft/75 border-k-mint/45 text-k-mint-deep',
                  blue: 'bg-k-blue-soft/75 border-k-blue/35 text-k-blue-deep',
                  yellow: 'bg-k-yellow-soft/85 border-k-yellow/60 text-k-yellow-deep',
                  coral: 'bg-k-coral-soft/80 border-k-coral/45 text-k-coral-deep',
                }[ins.tone];
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl p-3.5 border-2 space-y-1 bg-white/90 ${styleMap}`}
                  >
                    <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-85 block">
                      {ins.tag}
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-k-ink leading-snug">
                      {ins.title}
                    </p>
                    <p className="text-[11px] text-k-slate font-medium leading-relaxed">
                      {ins.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. End-to-End Service Lifecycle Conversion Funnel */}
          <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-k-mint" /> Service Lifecycle Conversion Funnel (6 ขั้นตอน)
                </h3>
                <p className="text-[11px] text-k-muted font-medium">
                  วัดอัตราการเปลี่ยนผ่านและจุดหลุด (Drop-off) ตั้งแต่ส่งคำขอ → เชื่อม LINE → เตือน 08:30 → ยืนยัน → เข้าพบ → รีวิว
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-k-blue-soft text-k-blue-deep text-xs font-extrabold">
                <Repeat className="w-3.5 h-3.5" /> Follow-up Retention: {analytics.followUpRate}%
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  step: '1. ส่งคำขอนัดหมายทั้งหมด',
                  count: analytics.total,
                  pct: analytics.total > 0 ? 100 : 0,
                  sub: 'จุดเริ่มต้นของ Funnel',
                  color: 'bg-k-ink',
                },
                {
                  step: '2. เชื่อมต่อบัญชี LINE OA (LIFF)',
                  count: analytics.lineLinked,
                  pct: safePct(analytics.lineLinked, analytics.total),
                  sub: 'รับการ์ดแจ้งเตือนอัตโนมัติได้',
                  color: 'bg-[#06C755]',
                },
                {
                  step: '3. ได้รับการ์ดเตือนเช้า 08:30 น.',
                  count: analytics.reminded,
                  pct: safePct(analytics.reminded, analytics.total),
                  sub: 'ครอบคลุมคิวที่ถึงรอบแจ้งเตือน',
                  color: 'bg-[#F2A91B]',
                },
                {
                  step: '4. ยืนยันนัดหมาย (LINE / Admin)',
                  count: analytics.confirmedOrDone,
                  pct: safePct(analytics.confirmedOrDone, analytics.total),
                  sub: `ยืนยันเองผ่าน LINE ${analytics.confirmedByLine} คิว (${analytics.lineConfirmShare}%) • Admin ${analytics.confirmedByAdmin} คิว`,
                  color: 'bg-k-blue',
                },
                {
                  step: '5. เข้าพบนักจิตวิทยาเสร็จสิ้น',
                  count: analytics.completed,
                  pct: safePct(analytics.completed, analytics.total),
                  sub: `Follow-up ต่อเนื่อง ${analytics.followUpCount} เคส`,
                  color: 'bg-k-mint',
                },
                {
                  step: '6. ตอบแบบประเมินน้องฟุกุ (1–5)',
                  count: analytics.evalCount,
                  pct: safePct(analytics.evalCount, analytics.total),
                  sub: `คิดเป็น ${analytics.evalResponseRate}% ของเคสที่ตรวจเสร็จ`,
                  color: 'bg-[#9B6EF3]',
                },
              ].map((stage) => (
                <div key={stage.step} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-k-ink">{stage.step}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-k-muted font-medium hidden sm:inline">
                        {stage.sub}
                      </span>
                      <span className="font-extrabold text-k-ink tabular-nums">
                        {stage.count} ({stage.pct}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-3 w-full rounded-full bg-k-surface overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${stage.color}`}
                      style={{ width: `${Math.max(stage.count > 0 ? 3 : 0, stage.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. 3x5 Capacity Utilization Heatmap + Weekly Moving-Average Trend Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Day x Time Slot Heatmap */}
            <div className="lg:col-span-7 bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-k-coral" /> Capacity Utilization Heatmap (วันทำการ × 5 รอบเวลา)
                  </h3>
                  <p className="text-[11px] text-k-muted font-medium">
                    สีเข้มยิ่งมาก = ความหนาแน่นคิวสูง (ช่วยวางแผนจัดเวรนักจิตวิทยาและลดคอขวด)
                  </p>
                </div>
                {analytics.peakCell.count > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-k-coral-soft text-k-coral-deep text-[10px] font-extrabold">
                    Peak: {SERVICE_DAY_META.find((d) => d.dow === analytics.peakCell.dow)?.short}{' '}
                    {analytics.peakCell.slot}
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-separate border-spacing-1.5">
                  <thead>
                    <tr>
                      <th className="text-left text-[11px] font-extrabold text-k-muted py-1 px-2">
                        วัน / รอบเวลา
                      </th>
                      {ALL_SERVICE_SLOTS.map((slot) => (
                        <th
                          key={slot}
                          className="text-center text-[10px] font-extrabold text-k-slate py-1 px-1 whitespace-nowrap"
                        >
                          {slot.replace(' - ', '–')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.heatmapMatrix.map((row) => (
                      <tr key={row.key}>
                        <td className="font-extrabold text-k-ink py-2 px-2 whitespace-nowrap bg-k-cream rounded-xl">
                          {row.label}
                        </td>
                        {row.cells.map((cell) => {
                          const intensity =
                            analytics.maxHeatCount > 0 ? cell.count / analytics.maxHeatCount : 0;
                          const cellStyle =
                            cell.count === 0
                              ? 'bg-k-surface text-k-muted'
                              : intensity >= 0.8
                                ? 'bg-k-coral text-white shadow-xs'
                                : intensity >= 0.55
                                  ? 'bg-[#6E8CEF] text-white'
                                  : intensity >= 0.3
                                    ? 'bg-k-mint text-white'
                                    : 'bg-k-mint-soft text-k-mint-deep';
                          return (
                            <td key={cell.slot} className="p-0">
                              <div
                                className={`rounded-xl py-2.5 px-1.5 text-center transition-all ${cellStyle}`}
                                title={`${row.label} ${cell.slot} น.: ${cell.count} คิว (~${cell.utilPct}% utilization)`}
                              >
                                <span className="block text-sm font-extrabold tabular-nums leading-none">
                                  {cell.count}
                                </span>
                                <span className="block text-[9px] font-bold opacity-85 mt-0.5 tabular-nums">
                                  {cell.utilPct}%
                                </span>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-k-muted pt-1">
                <span>ตัวเลขบน = จำนวนคิวสะสม • ตัวเลขล่าง = อัตราการใช้คิวเทียบวันเปิดทำการ</span>
                <div className="flex items-center gap-1.5">
                  <span>ต่ำ</span>
                  <span className="w-3.5 h-3.5 rounded bg-k-surface border border-k-border" />
                  <span className="w-3.5 h-3.5 rounded bg-k-mint-soft" />
                  <span className="w-3.5 h-3.5 rounded bg-k-mint" />
                  <span className="w-3.5 h-3.5 rounded bg-[#6E8CEF]" />
                  <span className="w-3.5 h-3.5 rounded bg-k-coral" />
                  <span>หนาแน่นสูง</span>
                </div>
              </div>
            </div>

            {/* Weekly Rolling Demand Trend & SMA-3 SVG Chart */}
            <div className="lg:col-span-5 bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-k-blue" /> แนวโน้มรายสัปดาห์ + Moving Avg (SMA-3)
                  </h3>
                  <p className="text-[11px] text-k-muted font-medium">
                    เส้นทึบ = คิวทั้งหมด • เส้นประ = ค่าเฉลี่ยเคลื่อนที่ 3 สัปดาห์
                  </p>
                </div>
                {analytics.latestGrowthPct !== null && (
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold tabular-nums ${
                      analytics.latestGrowthPct >= 0
                        ? 'bg-k-mint-soft text-k-mint-deep'
                        : 'bg-k-coral-soft text-k-coral-deep'
                    }`}
                  >
                    WoW {analytics.latestGrowthPct >= 0 ? '+' : ''}
                    {analytics.latestGrowthPct}%
                  </span>
                )}
              </div>

              {analytics.trendSeries.length < 2 ? (
                <div className="h-44 rounded-2xl bg-k-surface flex items-center justify-center text-xs text-k-muted font-semibold px-4 text-center">
                  ต้องมีข้อมูลอย่างน้อย 2 สัปดาห์เพื่อวาดกราฟแนวโน้ม (กดดูตัวอย่างกราฟด้านบนได้ครับ)
                </div>
              ) : (
                <div className="space-y-2">
                  <svg viewBox="0 0 360 170" className="w-full h-44 overflow-visible">
                    {[0, 0.25, 0.5, 0.75, 1].map((g) => {
                      const y = 142 - g * 120;
                      return (
                        <g key={g}>
                          <line
                            x1="28"
                            y1={y}
                            x2="348"
                            y2={y}
                            stroke="#EFE6D3"
                            strokeWidth="1"
                          />
                          <text
                            x="22"
                            y={y + 3}
                            textAnchor="end"
                            fontSize="9"
                            fill="#8B919E"
                            fontWeight="700"
                          >
                            {Math.round(trendMax * g)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Bars for Completed Visits */}
                    {analytics.trendSeries.map((pt, idx) => {
                      const stepX =
                        300 / Math.max(1, analytics.trendSeries.length - 1);
                      const cx = 38 + idx * stepX;
                      const barH = (pt.completed / trendMax) * 120;
                      return (
                        <rect
                          key={`bar-${pt.sortKey}`}
                          x={cx - 8}
                          y={142 - barH}
                          width="16"
                          height={Math.max(2, barH)}
                          rx="4"
                          fill="#DCF8EE"
                        />
                      );
                    })}

                    {/* Total Bookings Line */}
                    <polyline
                      fill="none"
                      stroke="#3B6AF0"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={analytics.trendSeries
                        .map((pt, idx) => {
                          const x =
                            38 +
                            (idx * 300) / Math.max(1, analytics.trendSeries.length - 1);
                          const y = 142 - (pt.total / trendMax) * 120;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />

                    {/* 3-Period SMA Dashed Line */}
                    <polyline
                      fill="none"
                      stroke="#F2A91B"
                      strokeWidth="2.2"
                      strokeDasharray="5 4"
                      strokeLinecap="round"
                      points={analytics.trendSeries
                        .map((pt, idx) => {
                          const x =
                            38 +
                            (idx * 300) / Math.max(1, analytics.trendSeries.length - 1);
                          const y = 142 - (pt.sma / trendMax) * 120;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />

                    {/* Data Points & X Labels */}
                    {analytics.trendSeries.map((pt, idx) => {
                      const x =
                        38 +
                        (idx * 300) / Math.max(1, analytics.trendSeries.length - 1);
                      const y = 142 - (pt.total / trendMax) * 120;
                      return (
                        <g key={pt.sortKey}>
                          <circle
                            cx={x}
                            cy={y}
                            r="4"
                            fill="#FFFFFF"
                            stroke="#3B6AF0"
                            strokeWidth="2.5"
                          />
                          <text
                            x={x}
                            y="160"
                            textAnchor="middle"
                            fontSize="8.5"
                            fill="#5A6170"
                            fontWeight="700"
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  <div className="flex flex-wrap items-center justify-center gap-4 text-[10px] font-bold text-k-slate">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-1 rounded bg-[#3B6AF0]" /> ยอดจองทั้งหมด
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-[#DCF8EE] border border-k-mint/50" /> เข้าพบสำเร็จ
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-0.5 border-t-2 border-dashed border-[#F2A91B]" /> SMA-3
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 4. Lead-Time vs Cancellation Risk + LINE Confirmation Lift + Statistical CSAT */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Lead-Time Survival / Cancellation Risk */}
            <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-k-yellow-deep" /> Lead-Time vs. อัตรายกเลิกนัด
                </h3>
                <p className="text-[11px] text-k-muted font-medium">
                  วิเคราะห์ระยะเวลาจองล่วงหน้ากับความเสี่ยงในการยกเลิกคิว
                </p>
              </div>
              <div className="space-y-2.5">
                {analytics.leadBuckets.map((b) => {
                  const cancelPct = safePct(b.cancelled, b.completed + b.cancelled);
                  return (
                    <div
                      key={b.id}
                      className="rounded-xl bg-k-surface p-3 space-y-1.5 border border-k-border"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-k-ink">{b.label}</span>
                        <span className="font-bold text-k-slate tabular-nums">
                          {b.total} คิว • ยกเลิก{' '}
                          <strong
                            className={
                              cancelPct >= 25 ? 'text-k-coral-deep' : 'text-k-mint-deep'
                            }
                          >
                            {cancelPct}%
                          </strong>
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            cancelPct >= 25
                              ? 'bg-k-coral'
                              : cancelPct >= 12
                                ? 'bg-[#F2A91B]'
                                : 'bg-k-mint'
                          }`}
                          style={{ width: `${Math.max(b.total > 0 ? 4 : 0, cancelPct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* LINE Automation Observational Lift */}
            <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-[#06C755]" /> LINE OA Automation Lift
                </h3>
                <p className="text-[11px] text-k-muted font-medium">
                  เปรียบเทียบอัตราเข้าพบสำเร็จระหว่างกลุ่มเชื่อม LINE vs ไม่เชื่อม LINE
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-k-mint-soft/75 border border-k-mint/40 p-3.5 text-center space-y-1">
                  <span className="text-[10px] font-extrabold text-k-mint-deep block">
                    เชื่อม LINE OA
                  </span>
                  <span className="text-2xl font-extrabold text-k-ink tabular-nums block">
                    {analytics.lineCompletionPct}%
                  </span>
                  <span className="text-[10px] text-k-slate font-semibold">
                    N = {analytics.lineResolved} คิวที่ปิดแล้ว
                  </span>
                </div>
                <div className="rounded-2xl bg-k-surface border border-k-border p-3.5 text-center space-y-1">
                  <span className="text-[10px] font-extrabold text-k-slate block">
                    ไม่เชื่อม LINE
                  </span>
                  <span className="text-2xl font-extrabold text-k-ink tabular-nums block">
                    {analytics.nonLineCompletionPct}%
                  </span>
                  <span className="text-[10px] text-k-slate font-semibold">
                    N = {analytics.nonLineResolved} คิวที่ปิดแล้ว
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-k-cream border border-k-border p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-k-slate">Completion Lift (Δ pp)</span>
                  <span className="font-extrabold text-k-mint-deep tabular-nums">
                    {analytics.lineLiftPp !== null
                      ? `${analytics.lineLiftPp >= 0 ? '+' : ''}${analytics.lineLiftPp} pp`
                      : 'รอข้อมูลเปรียบเทียบ'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-k-slate">Self-Confirm ผ่านการ์ด 08:30</span>
                  <span className="font-extrabold text-k-blue-deep tabular-nums">
                    {analytics.lineConfirmShare}% ({analytics.confirmedByLine} คิว)
                  </span>
                </div>
              </div>
            </div>

            {/* Statistical CSAT Engine */}
            <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-[#F2A91B] text-[#F2A91B]" /> CSAT Statistical Distribution
                </h3>
                <p className="text-[11px] text-k-muted font-medium">
                  ค่าสถิติเชิงพรรณนา (Mean, SD, Median, Top-2-Box, NPS-Proxy)
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-k-cream p-2.5 border border-k-border">
                  <span className="text-[10px] font-bold text-k-muted block">Mean (x̄)</span>
                  <span className="text-lg font-extrabold text-k-ink tabular-nums">
                    {analytics.evalCount > 0 ? analytics.csatMean.toFixed(2) : '-'}
                  </span>
                </div>
                <div className="rounded-xl bg-k-cream p-2.5 border border-k-border">
                  <span className="text-[10px] font-bold text-k-muted block">Std Dev (s)</span>
                  <span className="text-lg font-extrabold text-k-ink tabular-nums">
                    {analytics.evalCount > 1 ? analytics.csatStdDev.toFixed(2) : '-'}
                  </span>
                </div>
                <div className="rounded-xl bg-k-cream p-2.5 border border-k-border">
                  <span className="text-[10px] font-bold text-k-muted block">Median</span>
                  <span className="text-lg font-extrabold text-k-ink tabular-nums">
                    {analytics.evalCount > 0 ? analytics.csatMedian : '-'}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs pt-1">
                <div className="flex justify-between">
                  <span className="text-k-slate font-semibold">Top-2-Box (4–5 ดาว)</span>
                  <span className="font-extrabold text-k-mint-deep tabular-nums">
                    {analytics.top2Pct}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-k-slate font-semibold">Detractor (1–2 ดาว)</span>
                  <span className="font-extrabold text-k-coral-deep tabular-nums">
                    {analytics.detractorPct}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-k-slate font-semibold">NPS-Proxy (Top2 − Detractor)</span>
                  <span className="font-extrabold text-k-blue-deep tabular-nums">
                    {analytics.evalCount > 0
                      ? `${analytics.npsProxy >= 0 ? '+' : ''}${analytics.npsProxy}`
                      : '-'}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-k-border">
                  <span className="text-k-slate font-semibold inline-flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-k-mint" /> นักศึกษา vs{' '}
                    <Briefcase className="w-3.5 h-3.5 text-k-blue" /> บุคลากร
                  </span>
                  <span className="font-extrabold text-k-ink tabular-nums">
                    {analytics.studentCsat || '-'} / {analytics.staffCsat || '-'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 5. Cohort Vulnerability Matrix (Faculty / Short Course + Year Level 1–6) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Full Cohort Matrix Table */}
            <div className="lg:col-span-8 bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-k-coral" /> Cohort Risk &amp; Vulnerability Matrix
                </h3>
                <p className="text-[11px] text-k-muted font-medium">
                  Relative Risk Index (RRI) ≥ 1.25× บ่งชี้ว่าสังกัดนี้มีสัดส่วนเคสเร่งด่วนสูงกว่าค่าเฉลี่ยศูนย์ศุภรอย่างมีนัยสำคัญ
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-k-border text-[11px] text-k-muted">
                      <th className="py-2 pr-3 font-extrabold">สังกัด / โครงการ</th>
                      <th className="py-2 px-2 text-right font-extrabold">คิว</th>
                      <th className="py-2 px-2 text-right font-extrabold">สำเร็จ %</th>
                      <th className="py-2 px-2 text-right font-extrabold">High Risk %</th>
                      <th className="py-2 px-2 text-right font-extrabold">RRI</th>
                      <th className="py-2 pl-2 text-right font-extrabold">CSAT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-k-border/70">
                    {analytics.cohorts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-k-muted font-semibold">
                          ยังไม่มีข้อมูลเพียงพอ
                        </td>
                      </tr>
                    ) : (
                      analytics.cohorts.map((c) => (
                        <tr key={`mat-${c.role}-${c.name}`} className="hover:bg-k-cream/55">
                          <td className="py-2.5 pr-3">
                            <span className="font-bold text-k-ink block">{c.name}</span>
                            <span className="text-[10px] font-semibold text-k-muted">
                              {c.role === 'staff'
                                ? 'บุคลากร'
                                : c.isShortCourse
                                  ? 'นักศึกษา · อบรมระยะสั้น'
                                  : 'นักศึกษา'}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-extrabold tabular-nums">
                            {c.total}
                          </td>
                          <td className="py-2.5 px-2 text-right font-bold tabular-nums text-k-mint-deep">
                            {c.completionPct}%
                          </td>
                          <td className="py-2.5 px-2 text-right font-bold tabular-nums text-k-coral-deep">
                            {c.riskPct}%
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums">
                            {c.rri > 0 ? (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  c.rri >= 1.25
                                    ? 'bg-k-coral text-white'
                                    : c.rri >= 0.9
                                      ? 'bg-k-yellow-soft text-k-yellow-deep'
                                      : 'bg-k-mint-soft text-k-mint-deep'
                                }`}
                              >
                                {c.rri.toFixed(2)}×
                              </span>
                            ) : (
                              <span className="text-k-muted">-</span>
                            )}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-extrabold tabular-nums">
                            {c.avgCsat ? c.avgCsat.toFixed(1) : '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Year-Level (ปี 1–6 + อบรมระยะสั้น) Concentration */}
            <div className="lg:col-span-4 bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-k-blue" /> การกระจายตามชั้นปี (นักศึกษา)
                </h3>
                <p className="text-[11px] text-k-muted font-medium">
                  เปรียบเทียบจำนวนคิวทั้งหมดกับเคสเร่งด่วนในแต่ละชั้นปี
                </p>
              </div>

              <div className="space-y-2.5">
                {analytics.yearRows.map((yr) => {
                  const maxY = Math.max(1, ...analytics.yearRows.map((r) => r.total));
                  const barW = Math.round((yr.total / maxY) * 100);
                  const riskW = yr.total > 0 ? Math.round((yr.highRisk / maxY) * 100) : 0;
                  return (
                    <div key={yr.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-extrabold text-k-ink">{yr.label}</span>
                        <span className="font-bold text-k-slate tabular-nums">
                          {yr.total} คิว
                          {yr.highRisk > 0 && (
                            <span className="text-k-coral-deep ml-1">
                              (เร่งด่วน {yr.highRisk})
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-k-surface overflow-hidden relative">
                        <div
                          className="h-full rounded-full bg-[#6E8CEF]"
                          style={{ width: `${yr.total > 0 ? Math.max(5, barW) : 0}%` }}
                        />
                        {yr.highRisk > 0 && (
                          <div
                            className="h-full rounded-full bg-k-coral absolute left-0 top-0"
                            style={{ width: `${Math.max(4, riskW)}%` }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[10px] text-k-muted font-semibold pt-1">
                แถบสีน้ำเงิน = คิวทั้งหมด • แถบสีชมพูทับด้านซ้าย = สัดส่วนเคสเร่งด่วน (High Risk)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ANONYMOUS FEEDBACK INBOX (From Private Post-Review LINE Card Only)    */}
      {/* ===================================================================== */}
      <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-k-mint-soft text-k-mint-deep flex items-center justify-center shrink-0">
              <MessageSquareHeart className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-k-ink">
                กล่องข้อเสนอแนะไม่ระบุตัวตน (จากการ์ดหลังรีวิวใน LINE)
              </h3>
              <p className="text-[11px] text-k-muted font-medium">
                ไม่มีการบันทึกชื่อ เบอร์โทร LINE ID หรือรหัสนัดหมายของผู้ส่ง เก็บเฉพาะข้อความเพื่อนำไปพัฒนาบริการ
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-k-mint-soft text-k-mint-deep text-xs font-extrabold tabular-nums">
            <EyeOff className="w-3.5 h-3.5" /> {anonymousFeedbacks.length} ข้อความ
          </span>
        </div>

        {anonymousFeedbacks.length === 0 ? (
          <div className="p-6 rounded-2xl bg-k-surface text-center text-xs text-k-muted font-semibold">
            ยังไม่มีข้อเสนอแนะส่งเข้ามาในระบบ (จะปรากฏที่นี่อัตโนมัติเมื่อผู้รับบริการกดปุ่ม &quot;เขียนข้อเสนอแนะ&quot; บนการ์ดหลังให้คะแนนในแชท LINE)
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto pr-1">
            {anonymousFeedbacks.map((fb) => (
              <div
                key={fb.id}
                className="rounded-2xl bg-k-cream/75 border border-k-border p-4 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-k-border text-[10px] font-extrabold text-k-blue-deep">
                      {FEEDBACK_CATEGORY_LABELS[fb.category] || fb.category}
                    </span>
                    <span className="text-[10px] font-semibold text-k-muted tabular-nums">
                      {new Date(fb.created_at).toLocaleString('th-TH', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-k-ink font-medium leading-relaxed whitespace-pre-line">
                    {fb.message}
                  </p>
                </div>

                {onDeleteFeedback && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => onDeleteFeedback(fb.id)}
                      className="text-[10px] font-bold text-k-muted hover:text-k-coral-deep inline-flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" /> ลบข้อความ
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
