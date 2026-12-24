import React, { useState, useEffect, useMemo } from 'react';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import { ThemeSelect, ThemeSelectOption } from '../components/ThemeSelect';
import { ThaiFlagCircle, EnglishDualFlagCircles } from '../components/FlagIcons';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { initLineLiff, triggerLiffLogin, LiffContextState } from '../lib/liff';
import { AssessmentResult } from '../types/assessment';
import { DIMENSIONS_INFO } from '../data/assessments';
import {
  AffiliationOptionRecord,
  AFTERNOON_SLOTS,
  ALL_SERVICE_SLOTS,
  CLINIC_HOTLINES,
  CLINIC_LOCATION,
  CLINIC_LOCATION_SHORT,
  CLINIC_MAPS_URL,
  CLINIC_SERVICE_DAYS_LABEL,
  CLINIC_SERVICE_HOURS_LABEL,
  DEFAULT_AFFILIATION_OPTIONS,
  isServiceDayDate,
  MORNING_SLOTS,
  UserRoleType,
  YEAR_LEVELS,
} from '../data/affiliations';
import {
  Phone,
  PhoneCall,
  Building2,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  MapPin,
  Calendar,
  CalendarDays,
  CalendarCheck,
  User,
  Clock,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  FileText,
  Sparkles,
  RotateCcw,
  Sun,
  CloudSun,
  ChevronLeft,
  ChevronRight,
  X,
  GraduationCap,
  Briefcase,
  Globe,
  Info,
  MessageCircle,
  History,
} from 'lucide-react';

export { CLINIC_MAPS_URL };

interface BookingScreenProps {
  onBack?: () => void;
  isHighRisk?: boolean;
  lastResult?: AssessmentResult | null;
}

interface ServiceDayOption {
  value: string;
  dayShort: string;
  dateNum: string;
  monthShort: string;
  isoKey: string;
}

type LanguageChoice = 'th' | 'en';
type VisitHistoryChoice = '' | 'first_time' | 'returning';
type PhoneLookupStatus = 'idle' | 'checking' | 'found' | 'not_found';

interface ConfirmedReceipt {
  refCode: string;
  date: string;
  slot: string;
  nickname: string;
  contact: string;
  userRole: UserRoleType;
  affiliation: string;
  yearLevel: string;
  visitHistory: VisitHistoryChoice;
  language: LanguageChoice;
  isHighRisk: boolean;
  lineSent?: boolean;
  lineReason?: string;
  isRescheduled?: boolean;
}

interface RescheduleBookingSummary {
  id: string;
  ref_code: string;
  appointment_date: string;
  appointment_date_iso?: string | null;
  time_slot: string;
  nickname: string;
  user_role?: UserRoleType;
  affiliation?: string;
  year_level?: string;
  preferred_language?: string;
  status: string;
}

const THAI_DAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const THAI_MONTHS_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];
const THAI_MONTHS_FULL = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

function toIsoKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatThaiDateOption(d: Date): ServiceDayOption {
  const nowYear = new Date().getFullYear();
  const dayShort = THAI_DAYS[d.getDay()];
  const dateNum = String(d.getDate());
  const monthShort = THAI_MONTHS_SHORT[d.getMonth()];
  const beShort = String((d.getFullYear() + 543) % 100);
  const value =
    d.getFullYear() === nowYear
      ? `${dayShort} ${dateNum} ${monthShort}`
      : `${dayShort} ${dateNum} ${monthShort} ${beShort}`;
  return {
    value,
    dayShort,
    dateNum,
    monthShort,
    isoKey: toIsoKey(d),
  };
}

/**
 * Generates the next N available service days: Monday, Tuesday, Wednesday ONLY.
 */
function getUpcomingServiceDays(count = 3): ServiceDayOption[] {
  const result: ServiceDayOption[] = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  while (result.length < count) {
    if (isServiceDayDate(d)) {
      result.push(formatThaiDateOption(new Date(d)));
    }
    d.setDate(d.getDate() + 1);
  }
  return result;
}

// =========================================================================
// Thai Buddhist Era (พ.ศ.) Interactive Calendar Modal (Mon / Tue / Wed ONLY)
// =========================================================================
interface ThaiCalendarModalProps {
  isOpen: boolean;
  selectedIso: string | null;
  onSelectDate: (date: Date) => void;
  onClose: () => void;
}

function ThaiCalendarModal({
  isOpen,
  selectedIso,
  onSelectDate,
  onClose,
}: ThaiCalendarModalProps) {
  const tomorrow = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    t.setDate(t.getDate() + 1);
    return t;
  }, []);

  const currentCeYear = tomorrow.getFullYear();
  const yearOptions = useMemo(
    () => [currentCeYear, currentCeYear + 1, currentCeYear + 2],
    [currentCeYear]
  );

  const monthSelectOptions: ThemeSelectOption[] = useMemo(
    () => THAI_MONTHS_FULL.map((mName, idx) => ({ value: String(idx), label: mName })),
    []
  );

  const yearSelectOptions: ThemeSelectOption[] = useMemo(
    () => yearOptions.map((ceY) => ({ value: String(ceY), label: `พ.ศ. ${ceY + 543}` })),
    [yearOptions]
  );

  const [viewYear, setViewYear] = useState(tomorrow.getFullYear());
  const [viewMonth, setViewMonth] = useState(tomorrow.getMonth());

  useEffect(() => {
    if (!isOpen) return;
    if (selectedIso) {
      const [y, m] = selectedIso.split('-').map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
    }
  }, [isOpen, selectedIso]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(viewYear, viewMonth, day));
  }

  const minYear = yearOptions[0];
  const maxYear = yearOptions[yearOptions.length - 1];
  const canGoPrev = viewYear > minYear || (viewYear === minYear && viewMonth > tomorrow.getMonth());
  const canGoNext = viewYear < maxYear || (viewYear === maxYear && viewMonth < 11);

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const todayIso = toIsoKey(new Date());

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="thai-calendar-title"
      className="fixed inset-0 z-[60] !mt-0 bg-k-ink/60 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-squircle-lg max-w-sm w-full p-5 sm:p-6 shadow-2xl border-2 border-k-border space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-k-blue-soft text-k-blue-deep flex items-center justify-center">
              <CalendarDays className="w-4 h-4" />
            </span>
            <div>
              <h3 id="thai-calendar-title" className="text-sm font-extrabold text-k-ink">
                กำหนดวันที่นัดหมาย
              </h3>
              <p className="text-[11px] text-k-muted font-medium">
                เลือกได้เฉพาะวันจันทร์ / อังคาร / พุธ (พ.ศ.)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดปฏิทิน"
            className="w-8 h-8 rounded-full bg-k-surface hover:bg-[#E9DFC9] flex items-center justify-center text-k-ink transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Theme-Matched Month & Buddhist Year (พ.ศ.) Dropdown Controls */}
        <div className="flex items-center justify-between gap-1.5 bg-k-cream p-2 rounded-2xl border border-k-border">
          <button
            type="button"
            onClick={handlePrevMonth}
            disabled={!canGoPrev}
            aria-label="เดือนก่อนหน้า"
            className="w-8 h-8 rounded-xl bg-white border border-k-border flex items-center justify-center text-k-ink hover:border-k-ink/40 disabled:opacity-35 disabled:pointer-events-none transition-all shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <ThemeSelect
              ariaLabel="เลือกเดือน"
              compact
              value={String(viewMonth)}
              options={monthSelectOptions}
              onChange={(v) => setViewMonth(Number(v))}
              className="flex-1 min-w-0"
            />
            <ThemeSelect
              ariaLabel="เลือกปี พ.ศ."
              compact
              value={String(viewYear)}
              options={yearSelectOptions}
              onChange={(v) => setViewYear(Number(v))}
              className="w-[108px] shrink-0"
            />
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            disabled={!canGoNext}
            aria-label="เดือนถัดไป"
            className="w-8 h-8 rounded-xl bg-white border border-k-border flex items-center justify-center text-k-ink hover:border-k-ink/40 disabled:opacity-35 disabled:pointer-events-none transition-all shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 7-Day Weekday Headers (Highlight Mon / Tue / Wed) */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {THAI_DAYS.map((dLabel, idx) => {
            const isOpenDay = idx === 1 || idx === 2 || idx === 3;
            return (
              <span
                key={dLabel}
                className={`text-[11px] font-extrabold py-1 rounded-lg ${
                  isOpenDay
                    ? 'text-k-mint-deep bg-k-mint-soft/75'
                    : 'text-k-muted/55'
                }`}
              >
                {dLabel}
              </span>
            );
          })}
        </div>

        {/* Calendar Day Cells (Mon / Tue / Wed enabled only) */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cellDate, idx) => {
            if (!cellDate) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }

            const iso = toIsoKey(cellDate);
            const isOpenServiceDay = isServiceDayDate(cellDate);
            const isPastOrToday = cellDate.getTime() < tomorrow.getTime();
            const isDisabled = !isOpenServiceDay || isPastOrToday;
            const isSelected = selectedIso === iso;
            const isToday = iso === todayIso;

            return (
              <button
                key={iso}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  onSelectDate(cellDate);
                  onClose();
                }}
                aria-label={`วันที่ ${cellDate.getDate()} ${THAI_MONTHS_FULL[cellDate.getMonth()]} พ.ศ. ${cellDate.getFullYear() + 543}`}
                className={`h-9 rounded-xl text-xs font-bold flex items-center justify-center transition-all ${
                  isSelected
                    ? 'bg-k-ink text-white shadow-sm font-extrabold'
                    : isDisabled
                      ? 'text-gray-300 cursor-not-allowed'
                      : isToday
                        ? 'bg-k-blue-soft text-k-blue-deep ring-1 ring-k-blue'
                        : 'text-k-ink bg-k-cream/65 hover:bg-k-mint-soft hover:text-k-mint-deep active:scale-95'
                }`}
              >
                {cellDate.getDate()}
              </button>
            );
          })}
        </div>

        {/* Footnote */}
        <p className="text-[11px] text-k-muted text-center pt-2 border-t border-k-border leading-relaxed">
          ศูนย์ศุภรเปิดให้บริการเฉพาะวัน<strong>{CLINIC_SERVICE_DAYS_LABEL}</strong>
          <br />
          เวลา {CLINIC_SERVICE_HOURS_LABEL} (เว้นวันหยุดราชการ)
        </p>
      </div>
    </div>
  );
}

// =========================================================================
// Main Booking Screen
// =========================================================================
export function BookingScreen({
  onBack,
  isHighRisk = false,
  lastResult = null,
}: BookingScreenProps) {
  const quickDates = useMemo(() => getUpcomingServiceDays(3), []);

  const channel = 'onsite' as const;
  const [selectedDateObj, setSelectedDateObj] = useState<ServiceDayOption>(quickDates[0]);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const [selectedSlot, setSelectedSlot] = useState(ALL_SERVICE_SLOTS[0]);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Dynamic affiliations (faculties + toggleable short-course programs managed in Admin)
  const [affiliationRecords, setAffiliationRecords] = useState<AffiliationOptionRecord[]>(
    DEFAULT_AFFILIATION_OPTIONS.filter((o) => o.is_active)
  );
  const [userRole, setUserRole] = useState<UserRoleType>('student');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneLookupStatus, setPhoneLookupStatus] = useState<PhoneLookupStatus>('idle');
  const [visitHistory, setVisitHistory] = useState<VisitHistoryChoice>('');
  const [affiliation, setAffiliation] = useState('');
  const [yearLevel, setYearLevel] = useState('');
  const [language, setLanguage] = useState<LanguageChoice>('th');
  const [note, setNote] = useState('');
  const [attachScreeningConsent, setAttachScreeningConsent] = useState(false);
  const [touched, setTouched] = useState<{
    nickname: boolean;
    phone: boolean;
    affiliation: boolean;
    yearLevel: boolean;
    visitHistory: boolean;
  }>({
    nickname: false,
    phone: false,
    affiliation: false,
    yearLevel: false,
    visitHistory: false,
  });
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<ConfirmedReceipt | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // LINE LIFF context (captures lineUserId silently when opened from LINE OA)
  const [liffState, setLiffState] = useState<LiffContextState>({
    ready: false,
    isInLineClient: false,
    isLoggedIn: false,
    lineUserId: null,
    displayName: null,
    pictureUrl: null,
    isFriend: null,
  });

  // Reschedule mode (?reschedule=<uuid> or ?booking_id=<uuid> from LINE Flex Card buttons)
  const [rescheduleTarget, setRescheduleTarget] = useState<RescheduleBookingSummary | null>(null);
  const [loadingReschedule, setLoadingReschedule] = useState(false);

  useEffect(() => {
    let active = true;
    initLineLiff().then((state) => {
      if (active) setLiffState(state);
    });
    return () => {
      active = false;
    };
  }, []);

  // Load dynamic active affiliations & short-course options from Supabase
  useEffect(() => {
    let active = true;
    async function loadAffiliations() {
      if (!supabase) return;
      try {
        const { data, error } = await supabase
          .from('affiliation_options')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
          .order('name', { ascending: true });

        if (!error && Array.isArray(data) && data.length > 0 && active) {
          setAffiliationRecords(data as AffiliationOptionRecord[]);
        }
      } catch {
        // Fallback smoothly to DEFAULT_AFFILIATION_OPTIONS
      }
    }
    loadAffiliations();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    let rescheduleId = params.get('reschedule') || params.get('booking_id');

    // Also unwrap LINE LIFF's `?liff.state=...` when arriving from Card 2's "เลื่อนนัด" button
    if (!rescheduleId) {
      const liffStateParam = params.get('liff.state');
      if (liffStateParam) {
        try {
          const decoded = decodeURIComponent(liffStateParam);
          const fakeUrl = new URL(
            decoded.startsWith('/') || decoded.startsWith('?') ? decoded : `/${decoded}`,
            'https://liff.local'
          );
          rescheduleId =
            fakeUrl.searchParams.get('reschedule') || fakeUrl.searchParams.get('booking_id');
        } catch {
          // ignore
        }
      }
    }
    if (!rescheduleId) return;

    let active = true;
    setLoadingReschedule(true);
    fetch(`/api/bookings/reschedule?id=${encodeURIComponent(rescheduleId)}`)
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        if (json?.ok && json.appointment) {
          setRescheduleTarget(json.appointment as RescheduleBookingSummary);
        }
      })
      .catch(() => {
        // ignore outside Vercel API
      })
      .finally(() => {
        if (active) setLoadingReschedule(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const isRescheduleMode = Boolean(rescheduleTarget);

  const selectedDate = selectedDateObj.value;
  const isCustomDateSelected = !quickDates.some((d) => d.isoKey === selectedDateObj.isoKey);

  // Filtered affiliation list by chosen userRole (student vs staff)
  const roleAffiliations = useMemo(() => {
    const filtered = affiliationRecords.filter((o) => o.user_role === userRole && o.is_active);
    if (filtered.length > 0) return filtered;
    return DEFAULT_AFFILIATION_OPTIONS.filter((o) => o.user_role === userRole && o.is_active);
  }, [affiliationRecords, userRole]);

  const roleSelectOptions: ThemeSelectOption[] = useMemo(
    () =>
      roleAffiliations.map((opt) => ({
        value: opt.name,
        label: opt.category === 'short_course' ? `${opt.name} (อบรมระยะสั้น)` : opt.name,
      })),
    [roleAffiliations]
  );

  const activeShortCourseCount = useMemo(
    () => roleAffiliations.filter((o) => o.category === 'short_course').length,
    [roleAffiliations]
  );

  const selectedAffiliationObj = useMemo(
    () => roleAffiliations.find((o) => o.name === affiliation) || null,
    [roleAffiliations, affiliation]
  );

  const requiresYearLevel = Boolean(
    userRole === 'student' && selectedAffiliationObj?.requires_year_level
  );

  const handleRoleSwitch = (nextRole: UserRoleType) => {
    if (nextRole === userRole) return;
    setUserRole(nextRole);
    setAffiliation('');
    setYearLevel('');
    setTouched((prev) => ({ ...prev, affiliation: false, yearLevel: false }));
  };

  const handleAffiliationChange = (val: string) => {
    setAffiliation(val);
    setTouched((prev) => ({ ...prev, affiliation: true }));
    const picked = roleAffiliations.find((o) => o.name === val);
    if (!picked?.requires_year_level) {
      setYearLevel('');
    }
  };

  // Fetch full (unavailable) slots based on hidden staff quota (default 2/hr + Admin overrides)
  // Never displays quota numbers to public users — only shows ว่าง vs เต็มแล้ว
  useEffect(() => {
    let active = true;
    async function fetchFullSlots() {
      setLoadingSlots(true);
      setBookedSlots([]);
      try {
        let fullList: string[] | null = null;

        // 1. Primary path: Vercel API (/api/bookings/slots) enforces dynamic 2/hr default + overrides
        try {
          const res = await fetch(
            `/api/bookings/slots?date=${encodeURIComponent(selectedDate)}&dateIso=${encodeURIComponent(
              selectedDateObj.isoKey
            )}&channel=${encodeURIComponent(channel)}`
          );
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('application/json')) {
            const json = await res.json();
            if (json?.ok && Array.isArray(json.fullSlots)) {
              fullList = json.fullSlots as string[];
            }
          }
        } catch {
          // Local dev without Vercel API -> fall through to Supabase RPC
        }

        // 2. Fallback path: Supabase SECURITY DEFINER RPC (returns ONLY full slots, hides quota numbers)
        if (fullList === null && supabase) {
          let { data, error } = await supabase.rpc('get_booked_slots', {
            target_date: selectedDate,
            target_channel: channel,
            target_date_iso: selectedDateObj.isoKey,
          });
          if (error) {
            const legacy = await supabase.rpc('get_booked_slots', {
              target_date: selectedDate,
              target_channel: channel,
            });
            data = legacy.data;
            error = legacy.error;
          }
          if (!error && Array.isArray(data)) {
            fullList = data.map((row: { time_slot: string }) => row.time_slot);
          }
        }

        if (fullList && active) {
          setBookedSlots(fullList);
          setSelectedSlot((prev) => {
            if (fullList!.includes(prev)) {
              const available = ALL_SERVICE_SLOTS.find((s) => !fullList!.includes(s));
              return available ?? prev;
            }
            return prev;
          });
        }
      } catch {
        // Ignore network errors silently during slot check
      } finally {
        if (active) setLoadingSlots(false);
      }
    }
    fetchFullSlots();
    return () => {
      active = false;
    };
  }, [selectedDate, selectedDateObj.isoKey]);

  const phoneDigits = phone.replace(/\D/g, '');

  // Privacy-preserving phone check against database:
  // If found -> auto-display "เคยเข้ารับบริการแล้ว"; if not found -> expand First-time vs Returning selector (same UX as Year Level!)
  useEffect(() => {
    if (isRescheduleMode) return;
    if (phoneDigits.length < 9) {
      setPhoneLookupStatus('idle');
      setVisitHistory('');
      return;
    }

    let active = true;
    setPhoneLookupStatus('checking');

    const timer = window.setTimeout(async () => {
      let found: boolean | null = null;

      // 1. Primary path: Vercel API (/api/bookings/check-phone) -> returns ONLY { found: boolean }
      try {
        const res = await fetch('/api/bookings/check-phone', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: phoneDigits }),
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const json = await res.json();
          if (json?.ok && typeof json.found === 'boolean') {
            found = json.found;
          }
        }
      } catch {
        // Local dev without /api -> fallback below
      }

      // 2. Fallback path: Supabase SECURITY DEFINER RPC (returns ONLY boolean)
      if (found === null && supabase) {
        try {
          const { data, error } = await supabase.rpc('check_returning_phone', {
            target_phone: phoneDigits,
          });
          if (!error && typeof data === 'boolean') {
            found = data;
          }
        } catch {
          // ignore
        }
      }

      // 3. Offline local fallback (when running purely locally without DB RPC)
      if (found === null) {
        try {
          const localList = JSON.parse(
            localStorage.getItem('nmu_smile_local_appointments') || '[]'
          ) as { contact?: string }[];
          found = localList.some(
            (item) => String(item.contact || '').replace(/\D/g, '') === phoneDigits
          );
        } catch {
          found = false;
        }
      }

      if (!active) return;

      if (found) {
        setPhoneLookupStatus('found');
        setVisitHistory('returning');
      } else {
        setPhoneLookupStatus('not_found');
        setVisitHistory((prev) => (prev === 'first_time' || prev === 'returning' ? prev : ''));
      }
    }, 420);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [phoneDigits, isRescheduleMode]);

  const availableSlotCount = useMemo(
    () => ALL_SERVICE_SLOTS.filter((s) => !bookedSlots.includes(s)).length,
    [bookedSlots]
  );
  const allSlotsFull = !loadingSlots && availableSlotCount === 0;
  const isSelectedSlotTaken = bookedSlots.includes(selectedSlot);

  const nicknameError =
    (touched.nickname || attemptedSubmit) && !nickname.trim()
      ? 'กรุณาระบุชื่อเล่นหรือนามแฝงที่อยากให้เจ้าหน้าที่เรียก'
      : null;

  const phoneError =
    touched.phone || attemptedSubmit
      ? !phone.trim()
        ? 'กรุณาระบุเบอร์โทรศัพท์สำหรับติดต่อยืนยันคิว'
        : phoneDigits.length < 9
          ? 'กรุณาระบุเบอร์โทรศัพท์ให้ครบอย่างน้อย 9–10 หลัก'
          : null
      : null;

  const requiresVisitHistorySelection = phoneLookupStatus === 'not_found';
  const visitHistoryError =
    requiresVisitHistorySelection && (touched.visitHistory || attemptedSubmit) && !visitHistory
      ? 'กรุณาระบุว่าเป็นการเข้ารับบริการครั้งแรก หรือเคยเข้ารับบริการแล้ว'
      : null;

  const affiliationError =
    (touched.affiliation || attemptedSubmit) && !affiliation
      ? userRole === 'student'
        ? 'กรุณาเลือกคณะหรือโครงการอบรมของคุณ'
        : 'กรุณาเลือกคณะหรือหน่วยงานสังกัดของคุณ'
      : null;

  const yearLevelError =
    requiresYearLevel && (touched.yearLevel || attemptedSubmit) && !yearLevel
      ? 'กรุณาเลือกชั้นปีการศึกษา (ปี 1 – ปี 6)'
      : null;

  const isStep1Complete = Boolean(
    selectedDate && selectedSlot && !isSelectedSlotTaken && !allSlotsFull
  );
  const isStep2Complete = Boolean(
    nickname.trim() &&
      phoneDigits.length >= 9 &&
      phoneLookupStatus !== 'checking' &&
      Boolean(visitHistory) &&
      affiliation &&
      (!requiresYearLevel || yearLevel)
  );

  const handleSelectNextDate = () => {
    const currentIndex = quickDates.findIndex((d) => d.isoKey === selectedDateObj.isoKey);
    if (currentIndex >= 0 && currentIndex < quickDates.length - 1) {
      setSelectedDateObj(quickDates[currentIndex + 1]);
    } else {
      setIsCalendarOpen(true);
    }
  };

  const resetFormFields = () => {
    setNickname('');
    setPhone('');
    setPhoneLookupStatus('idle');
    setVisitHistory('');
    setAffiliation('');
    setYearLevel('');
    setLanguage('th');
    setNote('');
    setAttachScreeningConsent(false);
    setTouched({
      nickname: false,
      phone: false,
      affiliation: false,
      yearLevel: false,
      visitHistory: false,
    });
    setAttemptedSubmit(false);
    setSubmitError(null);
    setCopiedRef(false);
  };

  const handleCloseModal = () => {
    setConfirmedReceipt(null);
    resetFormFields();
    if (onBack) {
      onBack();
    }
  };

  const handleBookAnother = () => {
    setConfirmedReceipt(null);
    resetFormFields();
    const nextFree = ALL_SERVICE_SLOTS.find((s) => !bookedSlots.includes(s));
    if (nextFree) {
      setSelectedSlot(nextFree);
    }
  };

  const handleCopyRefCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedRef(true);
        setTimeout(() => setCopiedRef(false), 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);

    // ---- RESCHEDULE MODE (from LINE Flex Card "เลื่อนนัด") ----
    if (rescheduleTarget) {
      if (isSelectedSlotTaken || allSlotsFull) return;
      setIsSubmitting(true);
      setSubmitError(null);
      try {
        const res = await fetch('/api/bookings/reschedule', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bookingId: rescheduleTarget.id,
            appointmentDate: selectedDate,
            appointmentDateIso: selectedDateObj.isoKey,
            timeSlot: selectedSlot,
            lineUserId: liffState.lineUserId,
          }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.ok) {
          throw new Error(json?.error || 'ไม่สามารถเลื่อนนัดหมายได้ในขณะนี้');
        }
        setBookedSlots((prev) => (prev.includes(selectedSlot) ? prev : [...prev, selectedSlot]));
        setConfirmedReceipt({
          refCode: rescheduleTarget.ref_code,
          date: selectedDate,
          slot: selectedSlot,
          nickname: rescheduleTarget.nickname,
          contact: 'ยืนยันผ่านบัญชี LINE OA',
          userRole: rescheduleTarget.user_role || 'student',
          affiliation: rescheduleTarget.affiliation || '-',
          yearLevel: rescheduleTarget.year_level || '',
          visitHistory: 'returning',
          language: rescheduleTarget.preferred_language === 'en' ? 'en' : 'th',
          isHighRisk: false,
          lineSent: Boolean(json.lineSent),
          isRescheduled: true,
        });
        setRescheduleTarget(null);
        window.history.replaceState(null, '', `${window.location.pathname}?tab=booking`);
      } catch (err) {
        setSubmitError(
          err instanceof Error
            ? err.message
            : 'ไม่สามารถเลื่อนนัดหมายได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง หรือโทร Hot line ศูนย์ศุภร 063-946-7477 / 063-946-7988 ครับ'
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (
      !nickname.trim() ||
      phoneDigits.length < 9 ||
      phoneLookupStatus === 'checking' ||
      (requiresVisitHistorySelection && !visitHistory) ||
      !affiliation ||
      (requiresYearLevel && !yearLevel) ||
      isSelectedSlotTaken ||
      allSlotsFull
    ) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    const cleanNickname = nickname.trim();
    const cleanPhone = phone.trim();
    const rawNote = note.trim();
    const effectiveVisitHistory: VisitHistoryChoice =
      visitHistory || (phoneLookupStatus === 'found' ? 'returning' : 'first_time');
    const visitHistoryLabel =
      effectiveVisitHistory === 'returning' ? 'เคยเข้ารับบริการแล้ว' : 'เข้ารับบริการครั้งแรก';
    const roleLabel = userRole === 'staff' ? 'บุคลากร' : 'นักศึกษา';
    const langLabel = language === 'en' ? 'English' : 'ภาษาไทย';
    const affLabel = requiresYearLevel ? `${affiliation} (${yearLevel})` : affiliation;
    const profileMeta = `[ประเภท: ${roleLabel} | สังกัด: ${affLabel} | ประวัติ: ${visitHistoryLabel} | ภาษาสื่อสาร: ${langLabel}]`;

    const attachedSummary =
      attachScreeningConsent && lastResult
        ? `[ยินยอมแนบผลคัดกรอง ${lastResult.cardId}: ${lastResult.dimensions
            .map((d) =>
              d.key === 'cbi'
                ? `${DIMENSIONS_INFO[d.key].name} ${d.percentage}%`
                : `${DIMENSIONS_INFO[d.key].name} ${d.rawScore}/${d.maxScore}`
            )
            .join(', ')}]`
        : '';
    const cleanNote = [profileMeta, rawNote, attachedSummary].filter(Boolean).join('\n');

    let finalRefCode = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
    let lineSent = false;
    let lineReason: string | undefined = undefined;

    try {
      // 1. Primary path: Vercel Serverless API (/api/bookings/create) -> bypasses RLS safely & sends LINE Flex Card #1
      let savedViaApi = false;
      try {
        const apiRes = await fetch('/api/bookings/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channel,
            appointmentDate: selectedDate,
            appointmentDateIso: selectedDateObj.isoKey,
            timeSlot: selectedSlot,
            nickname: cleanNickname,
            contact: cleanPhone,
            userRole,
            affiliation,
            yearLevel: requiresYearLevel ? yearLevel : '',
            preferredLanguage: language,
            visitHistory: effectiveVisitHistory,
            note: cleanNote,
            isHighRisk,
            lineUserId: liffState.lineUserId,
          }),
        });

        const contentType = apiRes.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const apiJson = await apiRes.json();
          if (apiRes.ok && apiJson?.ok) {
            savedViaApi = true;
            finalRefCode = apiJson.refCode || finalRefCode;
            lineSent = Boolean(apiJson.lineSent);
            lineReason = apiJson.lineReason;
          } else if (apiRes.status === 409) {
            setBookedSlots((prev) => (prev.includes(selectedSlot) ? prev : [...prev, selectedSlot]));
            throw new Error(apiJson?.error || 'ช่วงเวลานี้มีผู้จองแล้ว กรุณาเลือกเวลาอื่นครับ');
          } else if (apiRes.status === 400 && apiJson?.error) {
            throw new Error(apiJson.error);
          } else if (apiJson?.error) {
            lineReason = `API ${apiRes.status}: ${apiJson.error}`;
          }
        } else if (!apiRes.ok) {
          lineReason = `API HTTP ${apiRes.status} (ยังไม่ได้ Deploy /api หรือเรียกไม่ได้)`;
        }
      } catch (apiErr) {
        if (
          apiErr instanceof Error &&
          (apiErr.message.includes('มีผู้จองแล้ว') || apiErr.message.includes('จันทร์ / อังคาร / พุธ'))
        ) {
          throw apiErr;
        }
      }

      // 2. Fallback path: Direct Supabase client insert (local dev or before SUPABASE_SERVICE_ROLE_KEY is added)
      if (!savedViaApi && supabase) {
        const fullPayload = {
          ref_code: finalRefCode,
          channel,
          appointment_date: selectedDate,
          appointment_date_iso: selectedDateObj.isoKey,
          time_slot: selectedSlot,
          nickname: cleanNickname,
          contact: cleanPhone,
          user_role: userRole,
          affiliation,
          year_level: requiresYearLevel ? yearLevel : '',
          preferred_language: language,
          visit_history: effectiveVisitHistory,
          note: cleanNote,
          is_high_risk: isHighRisk,
          line_user_id: liffState.lineUserId,
          status: 'pending',
        };

        let { error } = await supabase.from('appointments').insert([fullPayload]);

        if (error && error.message.toLowerCase().includes('column')) {
          const { user_role: _omit, visit_history: _omitVh, ...midPayload } = fullPayload;
          const retryMid = await supabase.from('appointments').insert([midPayload]);
          error = retryMid.error;

          if (error && error.message.toLowerCase().includes('column')) {
            const retryLegacy = await supabase.from('appointments').insert([
              {
                ref_code: finalRefCode,
                channel,
                appointment_date: selectedDate,
                time_slot: selectedSlot,
                nickname: cleanNickname,
                contact: cleanPhone,
                note: cleanNote,
                is_high_risk: isHighRisk,
                status: 'pending',
              },
            ]);
            error = retryLegacy.error;
          }
        }

        if (error) {
          console.error('[BookingScreen] Supabase insert error:', error);
          const msgLower = error.message.toLowerCase();
          if (msgLower.includes('row-level security')) {
            throw new Error(
              'สิทธิ์ฐานข้อมูล (RLS) ยังไม่อนุญาตให้บันทึก กรุณารันไฟล์ supabase_setup.sql ล่าสุดใน Supabase SQL Editor (หรือเพิ่ม SUPABASE_SERVICE_ROLE_KEY ใน Vercel) ครับ'
            );
          }
          throw new Error(error.message);
        }
      }

      const localRecord = {
        refCode: finalRefCode,
        channel,
        date: selectedDate,
        dateIso: selectedDateObj.isoKey,
        slot: selectedSlot,
        nickname: cleanNickname,
        contact: cleanPhone,
        userRole,
        affiliation,
        yearLevel: requiresYearLevel ? yearLevel : '',
        visitHistory: effectiveVisitHistory,
        language,
        note: cleanNote,
        isHighRisk,
        lineSent,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem('nmu_smile_last_booking', JSON.stringify(localRecord));

      const existingLocal = JSON.parse(localStorage.getItem('nmu_smile_local_appointments') || '[]');
      localStorage.setItem(
        'nmu_smile_local_appointments',
        JSON.stringify([localRecord, ...existingLocal])
      );

      setConfirmedReceipt({
        refCode: finalRefCode,
        date: selectedDate,
        slot: selectedSlot,
        nickname: cleanNickname,
        contact: cleanPhone,
        userRole,
        affiliation,
        yearLevel: requiresYearLevel ? yearLevel : '',
        visitHistory: effectiveVisitHistory,
        language,
        isHighRisk,
        lineSent,
        lineReason,
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      console.error('[BookingScreen] Submit failed:', detail);
      setSubmitError(
        detail &&
          (detail.includes('RLS') ||
            detail.includes('มีผู้จองแล้ว') ||
            detail.includes('จันทร์ / อังคาร / พุธ'))
          ? detail
          : 'ไม่สามารถส่งคำขอได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง หรือโทร Hot line ศูนย์ศุภร 063-946-7477 / 063-946-7988 ได้เลยครับ'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderSlotButton = (s: string) => {
    const isTaken = bookedSlots.includes(s);
    const isSelected = selectedSlot === s && !isTaken;
    return (
      <button
        type="button"
        key={s}
        disabled={isTaken || loadingSlots}
        onClick={() => setSelectedSlot(s)}
        aria-pressed={isSelected}
        className={`py-3 px-3.5 rounded-2xl text-xs transition-all border-2 flex items-center justify-between gap-2 ${
          isTaken
            ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
            : isSelected
              ? 'bg-k-blue-soft border-k-blue text-k-blue-deep font-extrabold shadow-xs'
              : 'bg-k-surface border-transparent text-k-ink hover:border-k-border hover:bg-white font-bold'
        }`}
      >
        <span className="flex items-center gap-1.5">
          <Clock
            className={`w-3.5 h-3.5 shrink-0 ${
              isTaken ? 'text-gray-400' : isSelected ? 'text-k-blue' : 'text-k-muted'
            }`}
          />
          <span className={isTaken ? 'line-through' : ''}>{s} น.</span>
        </span>

        {isTaken ? (
          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-k-coral-soft text-k-coral-deep">
            เต็มแล้ว
          </span>
        ) : isSelected ? (
          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-k-blue text-white inline-flex items-center gap-0.5">
            <Check className="w-3 h-3" /> เลือกอยู่
          </span>
        ) : (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-k-mint-soft text-k-mint-deep">
            ว่าง
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-28 lg:pb-16 pt-2 space-y-6">
      {/* 1. Soft Periwinkle-Blue Banner Header */}
      <div className="rounded-squircle-lg bg-[#6E8CEF] dot-texture-light text-white p-5 sm:p-7 flex items-center justify-between gap-4 shadow-card-clean">
        <div className="flex items-center gap-3.5 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="กลับหน้าแรก"
              className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
          )}
          <div className="min-w-0">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-k-ink text-white text-[10px] font-extrabold mb-1">
              นัดหมายเข้าพบนักจิตวิทยา (On-site) • ศูนย์ศุภร NMU
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
              <Calendar className="w-5 h-5 shrink-0" /> นัดหมายศูนย์ศุภร NMU
            </h1>
            <p className="text-xs text-white/90 font-semibold mt-0.5">
              เปิดให้บริการเฉพาะวัน{CLINIC_SERVICE_DAYS_LABEL} • {CLINIC_SERVICE_HOURS_LABEL}
            </p>
          </div>
        </div>

        <div className="hidden sm:block shrink-0">
          <Mascot mood="tired" size={78} animate={false} />
        </div>
      </div>

      {/* 2. Responsive Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Soft Coral Crisis Card & Clinic Info */}
        <div className="md:col-span-5 space-y-4">
          {/* Soft Coral Crisis Support & Hot Line Card */}
          <div
            className={`w-full rounded-squircle-lg p-5 border-2 transition-all ${
              isHighRisk
                ? 'bg-k-coral-soft border-k-coral shadow-card-clean'
                : 'bg-k-coral-soft/85 border-k-coral/35 shadow-card-clean'
            }`}
          >
            {isHighRisk && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-k-coral text-white text-[11px] font-extrabold mb-3">
                <Sparkles className="w-3.5 h-3.5" /> เราพร้อมอยู่เคียงข้างและรับฟังคุณเสมอ
              </div>
            )}

            <div className="flex items-center gap-3 mb-4">
              <div className="shrink-0">
                <Mascot mood="sad" size={76} animate={false} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-k-coral-deep leading-snug">
                  หากตอนนี้ใจไม่ไหว หรืออยากมีคนรับฟังทันที
                </h2>
                <p className="text-xs text-k-slate mt-1 leading-relaxed font-medium">
                  คุณไม่ได้อยู่คนเดียวนะครับ โทรปรึกษาสายด่วนสุขภาพจิต 1323 ได้ฟรีตลอด 24 ชั่วโมง หรือติดต่อ Hot line ศูนย์ศุภรได้เลย
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <a
                href="tel:1323"
                className="w-full py-2.5 px-3.5 rounded-2xl bg-k-coral text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm hover:bg-k-coral-deep active:scale-[0.98] transition-all"
              >
                <PhoneCall className="w-4 h-4 shrink-0" />
                <span>โทร 1323 — สายด่วนสุขภาพจิตฟรี 24 ชม.</span>
              </a>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2">
                {CLINIC_HOTLINES.map((h) => (
                  <a
                    key={h.tel}
                    href={`tel:${h.tel}`}
                    className="py-2.5 px-3 rounded-2xl bg-white border-2 border-k-coral/35 text-k-coral-deep text-xs font-extrabold flex items-center justify-center gap-2 hover:bg-white/80 active:scale-[0.98] transition-all"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span className="flex flex-col text-left leading-tight">
                      <span className="tabular-nums">{h.display}</span>
                      <span className="text-[10px] font-semibold text-k-slate">Hot line ศูนย์ศุภร</span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Supara Center Location, Service Hours, Fee Policy & Privacy Card */}
          <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-k-blue-soft text-k-blue-deep flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-k-ink">สถานที่และเงื่อนไขบริการ</h3>
                <p className="text-[11px] text-k-muted font-medium">
                  เข้าพบนักจิตวิทยาแบบส่วนตัว ณ ศูนย์ศุภร (On-site)
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-k-border text-xs text-k-slate">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-k-blue shrink-0 mt-0.5" />
                <a
                  href={CLINIC_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="leading-relaxed font-bold text-k-ink hover:text-k-blue hover:underline transition-colors"
                >
                  {CLINIC_LOCATION}
                </a>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-k-mint-deep shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <p className="font-extrabold text-k-ink">
                    ช่วงเวลาที่ให้บริการ: {CLINIC_SERVICE_DAYS_LABEL}
                  </p>
                  <p className="font-medium text-k-slate">
                    ตั้งแต่เวลา {CLINIC_SERVICE_HOURS_LABEL} (เว้นวันหยุดราชการ)
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-k-blue shrink-0 mt-0.5" />
                <span className="font-semibold text-k-ink leading-relaxed">
                  Hot line ศูนย์ศุภร โทร.{' '}
                  <a href="tel:0639467477" className="text-k-blue hover:underline tabular-nums">
                    063-946-7477
                  </a>{' '}
                  และ{' '}
                  <a href="tel:0639467988" className="text-k-blue hover:underline tabular-nums">
                    063-946-7988
                  </a>
                </span>
              </div>
              <div className="flex items-start gap-2.5 bg-k-yellow-soft/85 border border-k-yellow/45 rounded-xl p-2.5">
                <Info className="w-4 h-4 text-k-yellow-deep shrink-0 mt-0.5" />
                <span className="font-semibold text-k-ink leading-relaxed">
                  <strong>สิทธิค่าใช้จ่าย:</strong> ไม่มีค่าใช้จ่ายเฉพาะกรณีที่ย้ายสิทธิประกันสุขภาพถ้วนหน้า (บัตรทอง) มาที่โรงพยาบาลวชิรพยาบาลแล้วเท่านั้น หากยังไม่ได้ย้ายสิทธิจะมีค่าบริการตามเกณฑ์โรงพยาบาล
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-k-mint-deep shrink-0 mt-0.5" />
                <span className="font-medium">
                  ข้อมูลการรับบริการเก็บเป็นความลับ 100% ตามมาตรฐานวิชาชีพและ พ.ร.บ. PDPA
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Stepped On-Site Booking Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="md:col-span-7 bg-white rounded-squircle-lg p-5 sm:p-6 border-2 border-k-border shadow-card-clean space-y-5"
        >
          {/* Reschedule Mode Banner */}
          {loadingReschedule && (
            <div className="rounded-2xl bg-k-surface border border-k-border p-3.5 flex items-center gap-2 text-xs font-bold text-k-slate">
              <Loader2 className="w-4 h-4 animate-spin text-k-blue" /> กำลังโหลดข้อมูลนัดหมายเดิม...
            </div>
          )}

          {rescheduleTarget && (
            <div className="rounded-2xl bg-k-yellow-soft border-2 border-k-yellow/60 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-k-yellow-deep">
                  <CalendarDays className="w-4 h-4" /> กำลังเลื่อนนัดหมายเดิม ({rescheduleTarget.ref_code})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRescheduleTarget(null);
                    window.history.replaceState(null, '', `${window.location.pathname}?tab=booking`);
                  }}
                  className="text-[11px] font-bold text-k-slate hover:text-k-ink underline"
                >
                  ยกเลิกการเลื่อน
                </button>
              </div>
              <p className="text-xs text-k-ink font-medium">
                นัดเดิมของคุณ<strong>{rescheduleTarget.nickname}</strong>: {rescheduleTarget.appointment_date} เวลา {rescheduleTarget.time_slot} น. — เลือกวันและเวลาใหม่ด้านล่างแล้วกดยืนยันได้เลยครับ
              </p>
            </div>
          )}

          {/* LINE OA Connection & Add-Friend Status Strip */}
          {liffState.lineUserId ? (
            liffState.isFriend === false ? (
              <div className="rounded-2xl bg-k-yellow-soft/90 border border-k-yellow/55 p-3.5 flex items-start gap-2.5 text-xs text-k-ink">
                <MessageCircle className="w-4 h-4 text-k-yellow-deep shrink-0 mt-0.5" />
                <p className="font-medium leading-relaxed">
                  <strong>อย่าลืมเพิ่มเพื่อน LINE OA ของ NMU-Smile</strong> เพื่อให้น้องฟุกุส่งการ์ดยืนยันนัดหมายและการแจ้งเตือนเวลา 08:30 น. เข้าแชทได้อัตโนมัตินะครับ
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-k-mint-soft border border-k-mint/40 px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-k-mint-deep">
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>
                  เชื่อมต่อบัญชี LINE แล้ว{liffState.displayName ? ` (${liffState.displayName})` : ''} · น้องฟุกุจะส่งการ์ดยืนยันนัดหมายเข้าแชททันทีหลังกดจองครับ
                </span>
              </div>
            )
          ) : liffState.ready ? (
            <div className="rounded-2xl bg-k-cream border border-k-border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2 text-xs text-k-slate">
                <MessageCircle className="w-4 h-4 text-k-mint-deep shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-extrabold text-k-ink block">
                    ต้องการรับการ์ดแจ้งเตือนนัดหมายในแชท LINE OA ไหมครับ?
                  </span>
                  <span className="text-[11px] font-medium">
                    กดเชื่อมต่อบัญชี LINE ก่อนจอง (หรือเปิดผ่าน LINE OA) เพื่อให้น้องฟุกุส่งการ์ดยืนยันเข้าแชททันที
                  </span>
                  {liffState.error && (
                    <span className="block text-[10px] text-k-coral-deep font-semibold mt-0.5">
                      หมายเหตุ LIFF: {liffState.error}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={triggerLiffLogin}
                className="px-3.5 py-2 rounded-full bg-[#06C755] hover:bg-[#05b34c] text-white text-xs font-extrabold shrink-0 transition-colors active:scale-95 shadow-xs"
              >
                เชื่อมต่อ LINE
              </button>
            </div>
          ) : null}

          {/* On-site Location & Right-to-Care Strip */}
          <div className="bg-k-blue-soft border border-k-blue/25 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2.5 text-xs text-k-blue-deep font-bold">
              <MapPin className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-k-blue" />
              <a
                href={CLINIC_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="leading-snug hover:underline"
              >
                นัดเข้าพบนักจิตวิทยา ณ {CLINIC_LOCATION_SHORT}
              </a>
            </div>
            <span className="inline-flex items-center self-start sm:self-center gap-1 px-2.5 py-1 rounded-full bg-k-mint text-white text-[10px] font-extrabold shrink-0">
              <CheckCircle2 className="w-3 h-3" /> ฟรีเมื่อย้ายสิทธิมา รพ.วชิระ
            </span>
          </div>

          {/* STEP 1: Date (Mon–Wed ONLY) & Grouped Time Selection */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 transition-colors ${
                    isStep1Complete ? 'bg-k-mint text-white' : 'bg-k-ink text-white'
                  }`}
                >
                  {isStep1Complete ? <Check className="w-3.5 h-3.5" /> : '1'}
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-k-ink">1. เลือกวันและเวลา</h3>
                  <p className="text-[11px] text-k-muted font-medium">
                    เปิดให้บริการเฉพาะวัน{CLINIC_SERVICE_DAYS_LABEL} ({CLINIC_SERVICE_HOURS_LABEL})
                  </p>
                </div>
              </div>
              {isSupabaseConfigured && (
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-k-mint-deep bg-k-mint-soft px-2.5 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-k-mint" />
                  เช็กคิวว่างอัตโนมัติ
                </span>
              )}
            </div>

            {/* Date Selector: 3 Quick Upcoming Mon/Tue/Wed + 4th Slot "กำหนดวัน" */}
            <div className="space-y-2">
              <label className="text-xs font-extrabold text-k-ink flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-k-blue" /> เลือกวันที่สะดวก (จันทร์ / อังคาร / พุธ):
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4 gap-2">
                {quickDates.map((d) => {
                  const isSelected = selectedDateObj.isoKey === d.isoKey;
                  return (
                    <button
                      type="button"
                      key={d.isoKey}
                      onClick={() => setSelectedDateObj(d)}
                      aria-pressed={isSelected}
                      className={`py-2.5 px-3 rounded-2xl transition-all border-2 flex flex-col items-center justify-center gap-0.5 active:scale-[0.98] ${
                        isSelected
                          ? 'bg-k-ink border-k-ink text-white shadow-sm'
                          : 'bg-k-surface border-transparent text-k-ink hover:border-k-border hover:bg-white'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-bold ${
                          isSelected ? 'text-white/75' : 'text-k-muted'
                        }`}
                      >
                        {d.dayShort}
                      </span>
                      <span className="text-sm font-extrabold leading-tight">
                        {d.dateNum} {d.monthShort}
                      </span>
                    </button>
                  );
                })}

                {/* 4th Slot: "กำหนดวัน" opening Thai B.E. Calendar Modal */}
                <button
                  type="button"
                  onClick={() => setIsCalendarOpen(true)}
                  aria-pressed={isCustomDateSelected}
                  className={`py-2.5 px-3 rounded-2xl transition-all border-2 flex flex-col items-center justify-center gap-0.5 active:scale-[0.98] ${
                    isCustomDateSelected
                      ? 'bg-k-ink border-k-ink text-white shadow-sm'
                      : 'bg-k-blue-soft/65 border-k-blue/25 text-k-blue-deep hover:border-k-blue hover:bg-k-blue-soft'
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                      isCustomDateSelected ? 'text-white/80' : 'text-k-blue'
                    }`}
                  >
                    <CalendarDays className="w-3 h-3 shrink-0" />
                    <span>{isCustomDateSelected ? `${selectedDateObj.dayShort} · กำหนดวัน` : 'ปฏิทิน พ.ศ.'}</span>
                  </span>
                  <span className="text-sm font-extrabold leading-tight whitespace-nowrap">
                    {isCustomDateSelected
                      ? selectedDateObj.value.replace(`${selectedDateObj.dayShort} `, '')
                      : 'กำหนดวัน'}
                  </span>
                </button>
              </div>
            </div>

            {/* Grouped Time Slots (Morning 09.00-12.00 / Afternoon 13.00-15.00) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-k-ink flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-k-blue" /> เลือกรอบเวลา:
                </label>

                {loadingSlots ? (
                  <span className="text-[11px] text-k-blue font-bold flex items-center gap-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> กำลังตรวจสอบคิวว่าง...
                  </span>
                ) : (
                  <span
                    className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 ${
                      allSlotsFull
                        ? 'bg-k-coral-soft text-k-coral-deep'
                        : 'bg-k-mint-soft text-k-mint-deep'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        allSlotsFull ? 'bg-k-coral' : 'bg-k-mint'
                      }`}
                    />
                    {allSlotsFull
                      ? 'คิวเต็มทุกช่วงเวลา'
                      : `ว่าง ${availableSlotCount} / ${ALL_SERVICE_SLOTS.length} ช่วงเวลา`}
                  </span>
                )}
              </div>

              {/* Group 1: ช่วงเช้า 09.00 - 12.00 น. */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-k-ink">
                  <span className="w-6 h-6 rounded-lg bg-k-yellow-soft text-k-yellow-deep flex items-center justify-center shrink-0">
                    <Sun className="w-3.5 h-3.5" />
                  </span>
                  <span>ช่วงเช้า</span>
                  <span className="text-[11px] font-medium text-k-muted">(09.00 - 12.00 น.)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MORNING_SLOTS.map(renderSlotButton)}
                </div>
              </div>

              {/* Group 2: ช่วงบ่าย 13.00 - 15.00 น. */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-k-ink">
                  <span className="w-6 h-6 rounded-lg bg-[#FFF3EC] text-[#E66B37] flex items-center justify-center shrink-0">
                    <CloudSun className="w-3.5 h-3.5" />
                  </span>
                  <span>ช่วงบ่าย</span>
                  <span className="text-[11px] font-medium text-k-muted">(13.00 - 15.00 น.)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {AFTERNOON_SLOTS.map(renderSlotButton)}
                </div>
              </div>

              {/* Banner when all slots full */}
              {allSlotsFull && (
                <div className="p-4 rounded-2xl bg-k-yellow-soft border-2 border-k-yellow/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs text-k-ink">
                    <AlertCircle className="w-4 h-4 text-k-yellow-deep shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-extrabold">คิววันที่ {selectedDate} เต็มครบทุกช่วงเวลาแล้วครับ</p>
                      <p className="text-[11px] text-k-slate font-medium">
                        ลองเลือกวันจันทร์ / อังคาร / พุธ ถัดไป หรือโทร Hot line ศูนย์ศุภร 063-946-7477 / 063-946-7988 ได้เลย
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSelectNextDate}
                    className="px-4 py-2 rounded-full bg-k-ink text-white text-xs font-extrabold hover:bg-[#333336] transition-colors shrink-0 self-start sm:self-center"
                  >
                    เลือกวันอื่น
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* STEP 2: Role Split (Student vs Staff) + Anonymous Contact Info */}
          {!isRescheduleMode && (
            <>
              <section className="space-y-4 pt-4 border-t border-k-border">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 transition-colors ${
                        isStep2Complete ? 'bg-k-mint text-white' : 'bg-k-ink text-white'
                      }`}
                    >
                      {isStep2Complete ? <Check className="w-3.5 h-3.5" /> : '2'}
                    </span>
                    <div>
                      <h3 className="text-sm font-extrabold text-k-ink">
                        2. ข้อมูลติดต่อแบบไม่ระบุตัวตน
                      </h3>
                      <p className="text-[11px] text-k-muted font-medium">
                        ไม่ต้องกรอกชื่อจริงหรือรหัสนักศึกษา ใช้เบอร์โทรเป็นช่องทางยืนยันนัดและติดต่อสำรอง
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-k-mint-soft text-k-mint-deep text-[10px] font-extrabold">
                    <ShieldCheck className="w-3 h-3" /> PDPA Safe
                  </span>
                </div>

                {/* Role Switcher: นักศึกษา vs บุคลากร */}
                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-k-ink flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-k-blue" />
                    สถานะผู้รับบริการ <span className="text-k-coral">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleRoleSwitch('student')}
                      aria-pressed={userRole === 'student'}
                      className={`p-3 rounded-2xl border-2 text-left transition-all flex items-center gap-2.5 active:scale-[0.98] ${
                        userRole === 'student'
                          ? 'bg-k-mint-soft border-k-mint text-k-ink shadow-xs'
                          : 'bg-k-surface border-transparent text-k-slate hover:border-k-border hover:bg-white'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          userRole === 'student'
                            ? 'bg-k-mint text-white'
                            : 'bg-white text-k-muted border border-k-border'
                        }`}
                      >
                        <GraduationCap className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block text-xs font-extrabold text-k-ink leading-tight">
                          นักศึกษา
                        </span>
                        <span className="block text-[10px] text-k-slate font-medium truncate">
                          {activeShortCourseCount > 0
                            ? 'คณะ / อบรมระยะสั้น'
                            : 'คณะ / สถาบัน NMU'}
                        </span>
                      </div>
                      {userRole === 'student' && (
                        <span className="w-5 h-5 rounded-full bg-k-mint text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRoleSwitch('staff')}
                      aria-pressed={userRole === 'staff'}
                      className={`p-3 rounded-2xl border-2 text-left transition-all flex items-center gap-2.5 active:scale-[0.98] ${
                        userRole === 'staff'
                          ? 'bg-k-blue-soft border-k-blue text-k-ink shadow-xs'
                          : 'bg-k-surface border-transparent text-k-slate hover:border-k-border hover:bg-white'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          userRole === 'staff'
                            ? 'bg-k-blue text-white'
                            : 'bg-white text-k-muted border border-k-border'
                        }`}
                      >
                        <Briefcase className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block text-xs font-extrabold text-k-ink leading-tight">
                          บุคลากร
                        </span>
                        <span className="block text-[10px] text-k-slate font-medium truncate">
                          คณะ / สำนักงานอธิการบดี
                        </span>
                      </div>
                      {userRole === 'staff' && (
                        <span className="w-5 h-5 rounded-full bg-k-blue text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Affiliation (สังกัด) Theme-Styled Custom Dropdown filtered by Role */}
                <div>
                  <label
                    htmlFor="booking-affiliation"
                    className="text-xs font-extrabold text-k-ink block mb-1.5"
                  >
                    {userRole === 'student'
                      ? 'คณะ / โครงการอบรม (นักศึกษา)'
                      : 'คณะ / หน่วยงานสังกัด (บุคลากร)'}{' '}
                    <span className="text-k-coral">*</span>
                  </label>
                  <ThemeSelect
                    id="booking-affiliation"
                    ariaLabel={
                      userRole === 'student'
                        ? 'เลือกคณะหรือโครงการอบรมของนักศึกษา'
                        : 'เลือกคณะหรือหน่วยงานของบุคลากร'
                    }
                    value={affiliation}
                    options={roleSelectOptions}
                    placeholder={
                      userRole === 'student'
                        ? 'เลือกคณะหรือโครงการอบรมของคุณ'
                        : 'เลือกคณะหรือหน่วยงานที่สังกัด'
                    }
                    searchable={roleSelectOptions.length > 5}
                    searchPlaceholder="พิมพ์ค้นหาสังกัด..."
                    icon={
                      userRole === 'student' ? (
                        <GraduationCap className="w-4 h-4" />
                      ) : (
                        <Briefcase className="w-4 h-4" />
                      )
                    }
                    hasError={Boolean(affiliationError)}
                    onChange={handleAffiliationChange}
                    onBlur={() => setTouched((prev) => ({ ...prev, affiliation: true }))}
                  />
                  {affiliationError ? (
                    <p className="text-[11px] text-k-coral-deep font-semibold mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" /> {affiliationError}
                    </p>
                  ) : (
                    <p className="text-[10px] text-k-muted mt-1">
                      ช่วยให้ศูนย์ศุภรเตรียมความช่วยเหลือได้เหมาะสมกับบริบทการเรียนหรือการทำงาน
                    </p>
                  )}
                </div>

                {/* Conditional Year Level (ชั้นปี 1–6) — Shown ONLY when selected option requires_year_level */}
                {requiresYearLevel && (
                  <div className="space-y-2 p-3.5 rounded-2xl bg-k-cream/85 border border-k-border animate-fadeIn">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-extrabold text-k-ink flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-k-blue" />
                        ชั้นปีการศึกษา <span className="text-k-coral">*</span>
                      </label>
                      <span className="text-[10px] font-bold text-k-muted truncate max-w-[180px]">
                        {affiliation}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {YEAR_LEVELS.map((yr) => {
                        const isSelected = yearLevel === yr;
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => {
                              setYearLevel(yr);
                              setTouched((prev) => ({ ...prev, yearLevel: true }));
                            }}
                            aria-pressed={isSelected}
                            className={`py-2 px-2 rounded-xl text-xs font-extrabold border-2 transition-all active:scale-95 ${
                              isSelected
                                ? 'bg-k-ink border-k-ink text-white shadow-xs'
                                : 'bg-white border-k-border text-k-ink hover:border-k-blue/50 hover:bg-k-blue-soft/30'
                            }`}
                          >
                            {yr}
                          </button>
                        );
                      })}
                    </div>
                    {yearLevelError && (
                      <p className="text-[11px] text-k-coral-deep font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {yearLevelError}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Nickname Input */}
                  <div>
                    <label
                      htmlFor="booking-nickname"
                      className="text-xs font-extrabold text-k-ink block mb-1.5"
                    >
                      ชื่อเล่น / นามแฝง <span className="text-k-coral">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-k-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="booking-nickname"
                        type="text"
                        required
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        onBlur={() => setTouched((prev) => ({ ...prev, nickname: true }))}
                        placeholder="เช่น น้องฟุกุ, มาร์ช, สายลม"
                        aria-invalid={Boolean(nicknameError)}
                        className={`w-full pl-10 pr-3.5 py-2.5 rounded-2xl border-2 bg-k-surface text-xs font-medium text-k-ink placeholder:text-k-muted focus:bg-white focus:outline-none transition-all ${
                          nicknameError
                            ? 'border-k-coral focus:border-k-coral'
                            : 'border-transparent focus:border-k-blue'
                        }`}
                      />
                    </div>
                    {nicknameError ? (
                      <p className="text-[11px] text-k-coral-deep font-semibold mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {nicknameError}
                      </p>
                    ) : (
                      <p className="text-[10px] text-k-muted mt-1">
                        ใช้เรียกแทนตัวคุณเมื่อเจ้าหน้าที่ติดต่อยืนยัน
                      </p>
                    )}
                  </div>

                  {/* Phone Number Input */}
                  <div>
                    <label
                      htmlFor="booking-phone"
                      className="text-xs font-extrabold text-k-ink block mb-1.5"
                    >
                      เบอร์โทรศัพท์ <span className="text-k-coral">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-k-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="booking-phone"
                        type="tel"
                        inputMode="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                        placeholder="เช่น 08x-xxx-xxxx"
                        aria-invalid={Boolean(phoneError)}
                        className={`w-full pl-10 pr-3.5 py-2.5 rounded-2xl border-2 bg-k-surface text-xs font-medium text-k-ink placeholder:text-k-muted focus:bg-white focus:outline-none transition-all ${
                          phoneError
                            ? 'border-k-coral focus:border-k-coral'
                            : 'border-transparent focus:border-k-blue'
                        }`}
                      />
                    </div>
                    {phoneError ? (
                      <p className="text-[11px] text-k-coral-deep font-semibold mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {phoneError}
                      </p>
                    ) : (
                      <p className="text-[10px] text-k-muted mt-1">
                        เห็นได้เฉพาะเจ้าหน้าที่ศูนย์ศุภร (แจ้งเตือนต่อผ่านแชท LINE OA)
                      </p>
                    )}
                  </div>
                </div>

                {/* Conditional Visit History Pop-Out Box (Matches Year Level UI!) */}
                {phoneLookupStatus === 'checking' && (
                  <div className="p-3.5 rounded-2xl bg-k-cream/85 border border-k-border flex items-center gap-2.5 text-xs font-bold text-k-slate animate-fadeIn">
                    <Loader2 className="w-4 h-4 animate-spin text-k-blue shrink-0" />
                    <span>กำลังตรวจสอบประวัติการรับบริการจากเบอร์โทรศัพท์...</span>
                  </div>
                )}

                {phoneLookupStatus === 'found' && (
                  <div className="p-3.5 rounded-2xl bg-k-mint-soft/85 border-2 border-k-mint/45 flex items-start gap-2.5 animate-fadeIn">
                    <div className="w-8 h-8 rounded-xl bg-k-mint text-white flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-k-mint-deep">
                          เคยเข้ารับบริการแล้ว
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white text-k-mint-deep border border-k-mint/35">
                          พบประวัติในระบบ
                        </span>
                      </div>
                      <p className="text-[11px] text-k-ink/80 font-medium leading-relaxed">
                        ระบบตรวจสอบจากเบอร์โทรศัพท์พบว่าคุณเคยมีประวัติการนัดหมายกับศูนย์ศุภรแล้ว ยินดีต้อนรับกลับมาดูแลใจกันต่อนะครับ
                      </p>
                    </div>
                  </div>
                )}

                {phoneLookupStatus === 'not_found' && (
                  <div className="space-y-2 p-3.5 rounded-2xl bg-k-cream/85 border border-k-border animate-fadeIn">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-extrabold text-k-ink flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-k-blue" />
                        ประวัติการเข้ารับบริการที่ศูนย์ศุภร <span className="text-k-coral">*</span>
                      </label>
                      <span className="text-[10px] font-bold text-k-muted">
                        ยังไม่พบประวัติจากเบอร์นี้ในระบบออนไลน์
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'first_time', label: 'เข้ารับบริการครั้งแรก' },
                          {
                            id: 'returning',
                            label: 'เคยเข้ารับบริการแล้ว (อย่างน้อย 1 ครั้ง)',
                          },
                        ] as const
                      ).map((opt) => {
                        const isSelected = visitHistory === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setVisitHistory(opt.id);
                              setTouched((prev) => ({ ...prev, visitHistory: true }));
                            }}
                            aria-pressed={isSelected}
                            className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border-2 transition-all active:scale-95 text-center ${
                              isSelected
                                ? 'bg-k-ink border-k-ink text-white shadow-xs'
                                : 'bg-white border-k-border text-k-ink hover:border-k-blue/50 hover:bg-k-blue-soft/30'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {visitHistoryError && (
                      <p className="text-[11px] text-k-coral-deep font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {visitHistoryError}
                      </p>
                    )}
                  </div>
                )}

                {/* Communication Language Selector (Thai / English with Circular Flags) */}
                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-k-ink flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-k-blue" />
                    ภาษาที่ใช้สื่อสารในการพูดคุย <span className="text-k-coral">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setLanguage('th')}
                      aria-pressed={language === 'th'}
                      className={`py-2.5 px-3.5 rounded-2xl border-2 transition-all flex items-center justify-between gap-2 active:scale-[0.98] ${
                        language === 'th'
                          ? 'bg-k-blue-soft border-k-blue text-k-blue-deep font-extrabold shadow-xs'
                          : 'bg-k-surface border-transparent text-k-ink hover:border-k-border hover:bg-white font-bold'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <ThaiFlagCircle className="w-6 h-6" />
                        <span className="text-xs truncate">ภาษาไทย</span>
                      </span>
                      {language === 'th' && (
                        <span className="w-5 h-5 rounded-full bg-k-blue text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setLanguage('en')}
                      aria-pressed={language === 'en'}
                      className={`py-2.5 px-3.5 rounded-2xl border-2 transition-all flex items-center justify-between gap-2 active:scale-[0.98] ${
                        language === 'en'
                          ? 'bg-k-blue-soft border-k-blue text-k-blue-deep font-extrabold shadow-xs'
                          : 'bg-k-surface border-transparent text-k-ink hover:border-k-border hover:bg-white font-bold'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <EnglishDualFlagCircles />
                        <span className="text-xs truncate">
                          English<span className="hidden sm:inline"> (อังกฤษ)</span>
                        </span>
                      </span>
                      {language === 'en' && (
                        <span className="w-5 h-5 rounded-full bg-k-blue text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Optional Note */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="booking-note"
                      className="text-xs font-extrabold text-k-ink flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5 text-k-muted" />
                      สิ่งที่อยากเล่าเบื้องต้น <span className="font-medium text-k-muted">(ไม่บังคับ)</span>
                    </label>
                    {note.length > 0 && (
                      <span className="text-[10px] font-bold text-k-muted tabular-nums">
                        {note.length}/400
                      </span>
                    )}
                  </div>
                  <textarea
                    id="booking-note"
                    rows={2}
                    maxLength={400}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="เล่าเฉพาะเท่าที่สบายใจ เช่น ช่วงนี้นอนไม่หลับ กังวลเรื่องการเรียน หรืออยากหาคนช่วยรับฟัง..."
                    className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-transparent bg-k-surface text-xs font-medium text-k-ink placeholder:text-k-muted focus:bg-white focus:outline-none focus:border-k-blue resize-none transition-all"
                  />
                </div>
              </section>

              {/* PDPA Explicit Opt-In Consent for Attaching Screening Result */}
              {lastResult && (
                <label className="flex items-start gap-3 p-4 rounded-2xl bg-k-mint-soft/70 border-2 border-k-mint/35 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={attachScreeningConsent}
                    onChange={(e) => setAttachScreeningConsent(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#1EC98F] shrink-0"
                  />
                  <div className="space-y-0.5 text-xs">
                    <span className="font-extrabold text-k-ink block">
                      ยินยอมแนบผลคัดกรองเบื้องต้น ({lastResult.cardId}) ให้เจ้าหน้าที่ศูนย์ศุภร (ไม่บังคับ)
                    </span>
                    <span className="text-[11px] text-k-slate leading-relaxed block">
                      หากไม่ติ๊ก คะแนนประเมินจะยังคงอยู่บนอุปกรณ์ของคุณเท่านั้นและจะไม่ถูกส่งขึ้นระบบฐานข้อมูล (PDPA)
                    </span>
                  </div>
                </label>
              )}
            </>
          )}

          {/* Real-Time Summary Preview Strip */}
          <div className="rounded-2xl bg-k-surface border-2 border-k-border p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-k-blue-deep flex items-center gap-1.5">
                <CalendarCheck className="w-4 h-4 shrink-0" /> สรุปนัดหมายก่อนส่งคำขอ
              </span>
              {isHighRisk && (
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-k-coral text-white">
                  ดูแลเร่งด่วน
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-k-ink">
              <span className="inline-flex items-center gap-1.5 font-extrabold">
                <Calendar className="w-3.5 h-3.5 text-k-blue" />
                {selectedDate}
              </span>
              <span className="inline-flex items-center gap-1.5 font-extrabold">
                <Clock className="w-3.5 h-3.5 text-k-mint-deep" />
                {allSlotsFull || isSelectedSlotTaken ? (
                  <span className="text-k-coral-deep font-bold">กรุณาเลือกช่วงเวลาที่ว่าง</span>
                ) : (
                  <span>{selectedSlot} น.</span>
                )}
              </span>
              {!isRescheduleMode && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-k-border text-[11px] font-extrabold text-k-ink">
                  {userRole === 'staff' ? 'บุคลากร' : 'นักศึกษา'}
                </span>
              )}
              {!isRescheduleMode && visitHistory && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-k-mint-soft text-[11px] font-extrabold text-k-mint-deep">
                  {visitHistory === 'returning' ? 'เคยรับบริการแล้ว' : 'ครั้งแรก'}
                </span>
              )}
              {nickname.trim() && (
                <span className="inline-flex items-center gap-1.5 text-k-slate font-semibold">
                  <User className="w-3.5 h-3.5 text-k-muted" />
                  <span>{nickname.trim()}</span>
                </span>
              )}
              {affiliation && (
                <span className="inline-flex items-center gap-1.5 text-k-slate font-semibold">
                  {userRole === 'staff' ? (
                    <Briefcase className="w-3.5 h-3.5 text-k-blue" />
                  ) : (
                    <GraduationCap className="w-3.5 h-3.5 text-k-blue" />
                  )}
                  <span>
                    {affiliation}
                    {requiresYearLevel && yearLevel ? ` (${yearLevel})` : ''}
                  </span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-k-slate font-semibold">
                {language === 'en' ? (
                  <>
                    <EnglishDualFlagCircles />
                    <span>English</span>
                  </>
                ) : (
                  <>
                    <ThaiFlagCircle className="w-4 h-4" />
                    <span>ภาษาไทย</span>
                  </>
                )}
              </span>
            </div>

            <p className="text-[11px] text-k-slate font-medium flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-k-muted shrink-0" />
              <a
                href={CLINIC_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-k-blue hover:underline transition-colors"
              >
                {CLINIC_LOCATION_SHORT}
              </a>
            </p>
          </div>

          {submitError && (
            <div className="p-3.5 rounded-2xl bg-k-coral-soft border-2 border-k-coral/40 text-xs font-semibold text-k-coral-deep flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            variant="blue"
            size="lg"
            fullWidth
            disabled={isSubmitting || isSelectedSlotTaken || allSlotsFull || loadingSlots}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />{' '}
                {isRescheduleMode ? 'กำลังบันทึกการเลื่อนนัด...' : 'กำลังส่งคำขอนัดหมาย...'}
              </>
            ) : (
              <>
                <CalendarCheck className="w-4 h-4" />{' '}
                {isRescheduleMode ? 'ยืนยันเลื่อนนัดหมาย' : 'ยืนยันส่งคำขอนัดหมาย'}
              </>
            )}
          </Button>
        </form>
      </div>

      {/* Thai Buddhist Era (พ.ศ.) Calendar Modal — Mon / Tue / Wed ONLY */}
      <ThaiCalendarModal
        isOpen={isCalendarOpen}
        selectedIso={selectedDateObj.isoKey}
        onSelectDate={(pickedDate) => setSelectedDateObj(formatThaiDateOption(pickedDate))}
        onClose={() => setIsCalendarOpen(false)}
      />

      {/* Confirmation Receipt Modal */}
      {confirmedReceipt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-receipt-title"
          className="fixed inset-0 z-[60] !mt-0 bg-k-ink/60 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-squircle-lg max-w-md w-full max-h-[92vh] overflow-y-auto p-6 text-center space-y-4 shadow-2xl border-2 border-k-border">
            <div className="flex flex-col items-center">
              <div className="relative">
                <Mascot mood="okay" size={88} animate={false} />
                <div className="w-8 h-8 rounded-full bg-k-mint text-white flex items-center justify-center absolute -bottom-1 -right-1 shadow-sm border-2 border-white">
                  <Check className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <h3 id="booking-receipt-title" className="text-lg font-extrabold text-k-ink">
                {confirmedReceipt.isRescheduled
                  ? 'เลื่อนนัดหมายเรียบร้อยแล้ว'
                  : 'ส่งคำขอนัดหมายเรียบร้อยแล้ว'}
              </h3>
              <p className="text-xs text-k-slate font-medium">
                {confirmedReceipt.lineSent
                  ? 'น้องฟุกุส่งการ์ดสรุปนัดหมายเข้าแชท LINE OA ของคุณเรียบร้อยแล้วครับ'
                  : 'เก็บรหัสอ้างอิงนี้ไว้เพื่อแจ้งเจ้าหน้าที่ในแชท LINE OA หรือในวันเข้าพบนะครับ'}
              </p>
            </div>

            {confirmedReceipt.lineSent ? (
              <div className="bg-k-mint-soft border border-k-mint/40 rounded-2xl px-3.5 py-2.5 flex items-center justify-center gap-2 text-xs font-extrabold text-k-mint-deep">
                <MessageCircle className="w-4 h-4 shrink-0" /> ส่งการ์ดยืนยันเข้าแชท LINE OA แล้ว!
              </div>
            ) : confirmedReceipt.lineReason ? (
              <div className="bg-k-yellow-soft border border-k-yellow/50 rounded-2xl px-3.5 py-2.5 text-left text-[11px] text-k-ink space-y-0.5">
                <p className="font-extrabold text-k-yellow-deep flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 shrink-0" /> ยังไม่ได้ส่งการ์ดเข้าแชท LINE OA:
                </p>
                <p className="font-medium text-k-slate break-words">{confirmedReceipt.lineReason}</p>
              </div>
            ) : null}

            {/* 1-Click Copy Ref Code Ticket Box */}
            <div className="bg-k-blue-soft border-2 border-dashed border-k-blue/45 rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-k-slate block">
                  รหัสอ้างอิงนัดหมาย
                </span>
                <span className="text-lg font-extrabold text-k-blue-deep tabular-nums tracking-wide">
                  {confirmedReceipt.refCode}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleCopyRefCode(confirmedReceipt.refCode)}
                className={`px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-95 shrink-0 border ${
                  copiedRef
                    ? 'bg-k-mint text-white border-k-mint'
                    : 'bg-white text-k-ink border-k-border hover:border-k-ink/40'
                }`}
              >
                {copiedRef ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> คัดลอกแล้ว
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> คัดลอกรหัส
                  </>
                )}
              </button>
            </div>

            {/* Receipt Summary Details */}
            <div className="bg-k-surface p-4 rounded-2xl text-left text-xs space-y-2 text-k-slate border border-k-border">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-k-blue shrink-0 mt-0.5" />
                <span>
                  <span className="font-bold text-k-ink">สถานที่:</span>{' '}
                  <a
                    href={CLINIC_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-k-blue hover:underline transition-colors"
                  >
                    {CLINIC_LOCATION}
                  </a>
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-k-blue shrink-0" />
                <span>
                  <span className="font-bold text-k-ink">วัน-เวลา:</span> {confirmedReceipt.date} ({confirmedReceipt.slot} น.)
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <User className="w-4 h-4 text-k-mint-deep shrink-0" />
                <span>
                  <span className="font-bold text-k-ink">ผู้รับบริการ:</span> {confirmedReceipt.nickname} ({confirmedReceipt.userRole === 'staff' ? 'บุคลากร' : 'นักศึกษา'})
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                {confirmedReceipt.userRole === 'staff' ? (
                  <Briefcase className="w-4 h-4 text-k-blue shrink-0" />
                ) : (
                  <GraduationCap className="w-4 h-4 text-k-blue shrink-0" />
                )}
                <span>
                  <span className="font-bold text-k-ink">สังกัด:</span> {confirmedReceipt.affiliation}
                  {confirmedReceipt.yearLevel ? ` (${confirmedReceipt.yearLevel})` : ''}
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-k-blue shrink-0" />
                <span>
                  <span className="font-bold text-k-ink">ภาษาสื่อสาร:</span>{' '}
                  {confirmedReceipt.language === 'en' ? 'English (อังกฤษ)' : 'ภาษาไทย'}
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-k-mint-deep shrink-0" />
                <span className="truncate">
                  <span className="font-bold text-k-ink">เบอร์โทรศัพท์:</span> {confirmedReceipt.contact}
                </span>
              </p>
              {confirmedReceipt.visitHistory && (
                <p className="flex items-center gap-2.5">
                  <History className="w-4 h-4 text-k-blue shrink-0" />
                  <span>
                    <span className="font-bold text-k-ink">ประวัติรับบริการ:</span>{' '}
                    {confirmedReceipt.visitHistory === 'returning'
                      ? 'เคยเข้ารับบริการแล้ว'
                      : 'เข้ารับบริการครั้งแรก'}
                  </span>
                </p>
              )}
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-k-mint-deep font-bold">
              <ShieldCheck className="w-4 h-4 shrink-0" /> เจ้าหน้าที่จะแจ้งยืนยันคิวผ่านแชท LINE OA หรือเบอร์โทรศัพท์ที่ระบุ
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <Button variant="outline" size="md" fullWidth onClick={handleBookAnother}>
                <RotateCcw className="w-3.5 h-3.5" /> จองนัดหมายใหม่
              </Button>
              <Button variant="dark" size="md" fullWidth onClick={handleCloseModal}>
                ปิด / กลับหน้าหลัก
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
