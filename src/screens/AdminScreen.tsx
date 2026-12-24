import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import { LineFlexPreview } from '../components/LineFlexPreview';
import { AdminAnalytics, AnalyticsFeedbackRow } from '../components/AdminAnalytics';
import { ScreeningAnalytics, ScreeningLogRow } from '../components/ScreeningAnalytics';
import {
  QrManagerAndAnalytics,
  QrCampaignRow,
  QrScanRow,
} from '../components/QrManagerAndAnalytics';
import { ThaiDateInputButton, formatIsoToDmy } from '../components/ThaiCalendar';
import {
  AffiliationCategory,
  AffiliationOptionRecord,
  ALL_SERVICE_SLOTS,
  CLINIC_LOCATION,
  CLINIC_MAPS_URL,
  CLINIC_SERVICE_DAYS_LABEL,
  CLINIC_SERVICE_HOURS_LABEL,
  DAILY_SLOT_CAPACITY,
  DEFAULT_AFFILIATION_OPTIONS,
  isServiceDayDate,
  isServiceDayIso,
  UserRoleType,
} from '../data/affiliations';
import {
  ShieldCheck,
  Lock,
  LogOut,
  RefreshCw,
  Download,
  Search,
  X,
  Calendar,
  Clock,
  User,
  Phone,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Copy,
  Check,
  ArrowLeft,
  Loader2,
  Trash2,
  ClipboardList,
  Eye,
  EyeOff,
  Mail,
  MessageSquareText,
  MapPin,
  MessageCircle,
  Bell,
  FileText,
  CalendarPlus,
  Sparkles,
  Star,
  BarChart3,
  SlidersHorizontal,
  Plus,
  GraduationCap,
  Briefcase,
  Radio,
  Minus,
  Users,
  History,
  Save,
  RotateCcw,
  CalendarOff,
  QrCode,
  Activity,
} from 'lucide-react';

interface AdminScreenProps {
  onBack: () => void;
  onOpenFeedbackPreview?: () => void;
}

type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rescheduled';
type AdminWorkspaceTab = 'queue' | 'analytics' | 'qr' | 'quotas' | 'affiliations';
type AnalyticsSubTab = 'bookings' | 'screenings';

interface ClosedDateRecord {
  id: string;
  date_iso: string;
  reason: string;
  created_by?: string;
  created_at?: string;
}

interface SlotQuotaOverrideRecord {
  id: string;
  date_iso: string;
  time_slot: string; // '__ALL__' or exact slot like '09:00 - 10:00'
  capacity: number;
  note?: string;
  updated_at?: string;
}

interface AppointmentRecord {
  id: string;
  ref_code: string;
  channel: string;
  appointment_date: string;
  appointment_date_iso?: string | null;
  time_slot: string;
  nickname: string;
  contact: string;
  user_role?: UserRoleType | null;
  affiliation?: string;
  year_level?: string;
  preferred_language?: string;
  visit_history?: 'first_time' | 'returning' | '';
  note: string;
  is_high_risk: boolean;
  line_user_id?: string | null;
  is_reminded?: boolean;
  is_evaluated?: boolean;
  confirmed_via?: 'line' | 'admin' | null;
  confirmed_at?: string | null;
  cancelled_via?: 'line' | 'admin' | null;
  cancelled_at?: string | null;
  next_booking_id?: string | null;
  status: AppointmentStatus;
  created_at: string;
}

interface VisitNoteRecord {
  id: string;
  appointment_id: string;
  staff_email?: string;
  note_detail: string;
  next_appointment_summary?: string;
  created_at: string;
}

interface EvaluationRecord {
  id: string;
  appointment_id: string;
  score: number;
  comment?: string;
  created_at: string;
}

type FilterType = 'all' | 'high_risk' | AppointmentStatus;

const THAI_DAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const THAI_MONTHS_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];

function formatIsoToThaiDisplay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(y, m - 1, d);
  const nowYear = new Date().getFullYear();
  const dayShort = THAI_DAYS_SHORT[dateObj.getDay()];
  const monthShort = THAI_MONTHS_SHORT[dateObj.getMonth()];
  const beShort = String((y + 543) % 100);
  return y === nowYear
    ? `${dayShort} ${d} ${monthShort}`
    : `${dayShort} ${d} ${monthShort} ${beShort}`;
}

/** Picks the nearest Mon / Tue / Wed ~14 days from today */
function getDefaultFollowUpIso(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 14);
  while (!isServiceDayDate(d)) {
    d.setDate(d.getDate() + 1);
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
}

function getNextServiceDayIso(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  while (!isServiceDayDate(d)) {
    d.setDate(d.getDate() + 1);
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function AdminScreen({ onBack, onOpenFeedbackPreview }: AdminScreenProps) {
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminWorkspaceTab>('queue');
  const [analyticsSubTab, setAnalyticsSubTab] = useState<AnalyticsSubTab>('bookings');
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [visitNotesMap, setVisitNotesMap] = useState<Record<string, VisitNoteRecord>>({});
  const [evaluationsMap, setEvaluationsMap] = useState<Record<string, EvaluationRecord>>({});
  const [affiliationOptions, setAffiliationOptions] = useState<AffiliationOptionRecord[]>(
    DEFAULT_AFFILIATION_OPTIONS
  );
  const [affTableReady, setAffTableReady] = useState<boolean>(true);
  const [anonymousFeedbacks, setAnonymousFeedbacks] = useState<AnalyticsFeedbackRow[]>([]);
  const [screeningLogs, setScreeningLogs] = useState<ScreeningLogRow[]>([]);
  const [screeningTableReady, setScreeningTableReady] = useState<boolean>(true);
  const [qrCampaigns, setQrCampaigns] = useState<QrCampaignRow[]>([]);
  const [qrScans, setQrScans] = useState<QrScanRow[]>([]);
  const [qrTablesReady, setQrTablesReady] = useState<boolean>(true);
  const [closedDates, setClosedDates] = useState<ClosedDateRecord[]>([]);
  const [closedTableReady, setClosedTableReady] = useState<boolean>(true);
  const [holidayDateIso, setHolidayDateIso] = useState<string>(getNextServiceDayIso);
  const [holidayReason, setHolidayReason] = useState<string>('');
  const [savingHoliday, setSavingHoliday] = useState<boolean>(false);
  const [defaultSlotCapacity, setDefaultSlotCapacity] = useState<number>(2);
  const [draftDefaultCapacity, setDraftDefaultCapacity] = useState<number>(2);
  const [quotaOverrides, setQuotaOverrides] = useState<SlotQuotaOverrideRecord[]>([]);
  const [quotaTablesReady, setQuotaTablesReady] = useState<boolean>(true);
  const [quotaDateIso, setQuotaDateIso] = useState<string>(getNextServiceDayIso);
  const [draftDaySlots, setDraftDaySlots] = useState<Record<string, number>>({});
  const [draftDayNote, setDraftDayNote] = useState<string>('');
  const [savingDefaultQuota, setSavingDefaultQuota] = useState(false);
  const [savingDayQuota, setSavingDayQuota] = useState(false);
  const [realtimeLive, setRealtimeLive] = useState<boolean>(false);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showLinePreview, setShowLinePreview] = useState(false);

  // Affiliation / Short-Course Manager Form State
  const [newAffName, setNewAffName] = useState('');
  const [newAffRole, setNewAffRole] = useState<UserRoleType>('student');
  const [newAffCategory, setNewAffCategory] = useState<AffiliationCategory>('short_course');
  const [newAffRequiresYear, setNewAffRequiresYear] = useState(false);
  const [newAffActive, setNewAffActive] = useState(true);
  const [savingAff, setSavingAff] = useState(false);
  const [togglingAffId, setTogglingAffId] = useState<string | null>(null);
  const [confirmDeleteAffId, setConfirmDeleteAffId] = useState<string | null>(null);

  // Flow 3: Post-Visit Completion Modal state
  const [completingAppt, setCompletingAppt] = useState<AppointmentRecord | null>(null);
  const [visitNoteInput, setVisitNoteInput] = useState('');
  const [hasNextAppt, setHasNextAppt] = useState(false);
  const [nextApptIso, setNextApptIso] = useState(getDefaultFollowUpIso);
  const [nextApptSlot, setNextApptSlot] = useState(ALL_SERVICE_SLOTS[0]);
  const [submittingVisit, setSubmittingVisit] = useState(false);

  // Check active Supabase Auth session
  useEffect(() => {
    let mounted = true;
    async function initAuth() {
      if (!supabase) {
        if (mounted) setCheckingAuth(false);
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (mounted) {
        setSessionEmail(data.session?.user?.email ?? null);
        setCheckingAuth(false);
      }
    }
    initAuth();

    if (supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        setSessionEmail(session?.user?.email ?? null);
      });
      return () => {
        mounted = false;
        listener.subscription.unsubscribe();
      };
    }
    return () => {
      mounted = false;
    };
  }, []);

  const fetchAppointments = useCallback(
    async (silent = false) => {
      if (!supabase || !sessionEmail) return;
      if (!silent) {
        setLoadingData(true);
        setDataError(null);
      }
      try {
        const { data, error } = await supabase
          .from('appointments')
          .select('*')
          .order('is_high_risk', { ascending: false })
          .order('created_at', { ascending: false });

        if (error) throw new Error(error.message);
        setAppointments((data as AppointmentRecord[]) || []);

        const [
          notesRes,
          evalsRes,
          affRes,
          fbRes,
          settingsRes,
          overridesRes,
          closedRes,
          screeningsRes,
          qrCampRes,
          qrScansRes,
        ] = await Promise.all([
          supabase.from('visit_notes').select('*').order('created_at', { ascending: false }),
          supabase.from('evaluations').select('*'),
          supabase
            .from('affiliation_options')
            .select('*')
            .order('sort_order', { ascending: true })
            .order('name', { ascending: true }),
          supabase
            .from('anonymous_feedback')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('booking_settings')
            .select('*')
            .eq('id', 1)
            .maybeSingle(),
          supabase
            .from('slot_quota_overrides')
            .select('*')
            .order('date_iso', { ascending: true }),
          supabase
            .from('closed_dates')
            .select('*')
            .order('date_iso', { ascending: true }),
          supabase
            .from('screening_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(2000),
          supabase
            .from('qr_campaigns')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('qr_scans')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(5000),
        ]);

        if (!notesRes.error && Array.isArray(notesRes.data)) {
          const nMap: Record<string, VisitNoteRecord> = {};
          for (const row of notesRes.data as VisitNoteRecord[]) {
            if (!nMap[row.appointment_id]) nMap[row.appointment_id] = row;
          }
          setVisitNotesMap(nMap);
        }

        if (!evalsRes.error && Array.isArray(evalsRes.data)) {
          const eMap: Record<string, EvaluationRecord> = {};
          for (const row of evalsRes.data as EvaluationRecord[]) {
            eMap[row.appointment_id] = row;
          }
          setEvaluationsMap(eMap);
        }

        if (!affRes.error && Array.isArray(affRes.data)) {
          setAffTableReady(true);
          if (affRes.data.length > 0) {
            setAffiliationOptions(affRes.data as AffiliationOptionRecord[]);
          }
        } else if (affRes.error) {
          setAffTableReady(false);
        }

        if (!fbRes.error && Array.isArray(fbRes.data)) {
          setAnonymousFeedbacks(fbRes.data as AnalyticsFeedbackRow[]);
        }

        if (!settingsRes.error && !overridesRes.error) {
          setQuotaTablesReady(true);
          const cap =
            settingsRes.data && typeof settingsRes.data.default_slot_capacity === 'number'
              ? settingsRes.data.default_slot_capacity
              : 2;
          setDefaultSlotCapacity(cap);
          if (!silent) setDraftDefaultCapacity(cap);
          setQuotaOverrides((overridesRes.data as SlotQuotaOverrideRecord[]) || []);
        } else if (settingsRes.error || overridesRes.error) {
          setQuotaTablesReady(false);
        }

        if (!closedRes.error && Array.isArray(closedRes.data)) {
          setClosedTableReady(true);
          setClosedDates(closedRes.data as ClosedDateRecord[]);
        } else if (closedRes.error) {
          setClosedTableReady(false);
        }

        if (!screeningsRes.error && Array.isArray(screeningsRes.data)) {
          setScreeningTableReady(true);
          setScreeningLogs(screeningsRes.data as ScreeningLogRow[]);
        } else if (screeningsRes.error) {
          setScreeningTableReady(false);
        }

        if (!qrCampRes.error && !qrScansRes.error) {
          setQrTablesReady(true);
          setQrCampaigns((qrCampRes.data as QrCampaignRow[]) || []);
          setQrScans((qrScansRes.data as QrScanRow[]) || []);
        } else if (qrCampRes.error || qrScansRes.error) {
          setQrTablesReady(false);
        }

        setLastUpdated(
          new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      } catch (err) {
        if (!silent) {
          setDataError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลนัดหมายได้');
        }
      } finally {
        if (!silent) setLoadingData(false);
      }
    },
    [sessionEmail]
  );

  // Initial load + Bulletproof Live Sync (Supabase Realtime + Focus/Visibility + 15s silent poll)
  useEffect(() => {
    if (!sessionEmail || !supabase) return;

    fetchAppointments(false);

    // 1. Supabase Realtime subscription (sub-second sync when user confirms/cancels/rates in LINE!)
    const channel = supabase
      .channel('nmu-smile-admin-live-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'appointments' },
        () => {
          fetchAppointments(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'evaluations' },
        () => {
          fetchAppointments(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'affiliation_options' },
        () => {
          fetchAppointments(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'anonymous_feedback' },
        () => {
          fetchAppointments(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'slot_quota_overrides' },
        () => {
          fetchAppointments(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'booking_settings' },
        () => {
          fetchAppointments(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'closed_dates' },
        () => {
          fetchAppointments(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'screening_logs' },
        () => {
          fetchAppointments(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'qr_scans' },
        () => {
          fetchAppointments(true);
        }
      )
      .subscribe((status) => {
        setRealtimeLive(status === 'SUBSCRIBED');
      });

    // 2. Window focus & tab visibility refresh
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchAppointments(true);
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    // 3. Lightweight 15-second silent background sync (guarantees auto-sync even before Realtime SQL is applied)
    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchAppointments(true);
      }
    }, 15_000);

    return () => {
      window.clearInterval(pollId);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      supabase?.removeChannel(channel);
      setRealtimeLive(false);
    };
  }, [sessionEmail, fetchAppointments]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoginLoading(true);
    setLoginError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw new Error(error.message);
      setSessionEmail(data.user?.email ?? null);
      setPassword('');
      setShowPassword(false);
    } catch {
      setLoginError('อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!supabase) return;
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setLoginError('กรุณากรอกอีเมลเจ้าหน้าที่ด้านบนก่อนกดรีเซ็ตรหัสผ่านครับ');
      return;
    }
    setResetLoading(true);
    setLoginError(null);
    setResetNotice(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/#admin`,
      });
      if (error) throw new Error(error.message);
      setResetNotice('ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณแล้ว กรุณาตรวจสอบกล่องจดหมาย (หรือ Junk/Spam) ครับ');
    } catch {
      setLoginError('ไม่สามารถส่งอีเมลรีเซ็ตได้ในขณะนี้ สามารถตั้งรหัสผ่านใหม่ได้โดยตรงใน Supabase → Authentication → Users');
    } finally {
      setResetLoading(false);
    }
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSessionEmail(null);
    setAppointments([]);
    setConfirmDeleteId(null);
  };

  const handleUpdateStatus = async (id: string, newStatus: AppointmentStatus) => {
    if (!supabase) return;
    setUpdatingId(id);
    setConfirmDeleteId(null);
    const nowIso = new Date().toISOString();
    const extendedPatch: Record<string, unknown> = { status: newStatus };
    if (newStatus === 'confirmed') {
      extendedPatch.confirmed_via = 'admin';
      extendedPatch.confirmed_at = nowIso;
    } else if (newStatus === 'cancelled') {
      extendedPatch.cancelled_via = 'admin';
      extendedPatch.cancelled_at = nowIso;
    }

    try {
      let { error } = await supabase
        .from('appointments')
        .update(extendedPatch)
        .eq('id', id);

      if (error && error.message.toLowerCase().includes('column')) {
        const retry = await supabase
          .from('appointments')
          .update({ status: newStatus })
          .eq('id', id);
        error = retry.error;
      }

      if (error) throw new Error(error.message);
      setAppointments((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: newStatus,
                ...(newStatus === 'confirmed'
                  ? { confirmed_via: 'admin' as const, confirmed_at: nowIso }
                  : {}),
                ...(newStatus === 'cancelled'
                  ? { cancelled_via: 'admin' as const, cancelled_at: nowIso }
                  : {}),
              }
            : item
        )
      );
    } catch {
      setDataError('ไม่สามารถอัปเดตสถานะได้ กรุณาลองใหม่');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!supabase) return;
    setUpdatingId(id);
    try {
      const { error } = await supabase.from('appointments').delete().eq('id', id);
      if (error) throw new Error(error.message);
      setAppointments((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
    } catch {
      setDataError('ไม่สามารถลบรายการได้ กรุณาลองใหม่');
    } finally {
      setUpdatingId(null);
    }
  };

  // Sync per-date quota editor draft whenever selected date or overrides change
  useEffect(() => {
    const dayRows = quotaOverrides.filter((o) => o.date_iso === quotaDateIso);
    const wholeDay = dayRows.find((o) => o.time_slot === '__ALL__');
    const nextDraft: Record<string, number> = {};
    for (const slot of ALL_SERVICE_SLOTS) {
      const exact = dayRows.find((o) => o.time_slot === slot);
      nextDraft[slot] = exact
        ? exact.capacity
        : wholeDay
          ? wholeDay.capacity
          : defaultSlotCapacity;
    }
    setDraftDaySlots(nextDraft);
    const anyNote = dayRows.find((o) => o.note && o.note.trim())?.note || '';
    setDraftDayNote(anyNote);
  }, [quotaDateIso, quotaOverrides, defaultSlotCapacity]);

  // =========================================================================
  // Hidden Slot Quota Manager Handlers (Default 2/hr + Per-Date / Per-Hour)
  // =========================================================================
  const handleSaveDefaultQuota = async () => {
    if (!supabase || !quotaTablesReady) {
      setDataError('กรุณารันไฟล์ supabase_setup.sql ล่าสุดใน Supabase SQL Editor ก่อนตั้งค่าโควต้าครับ');
      return;
    }
    setSavingDefaultQuota(true);
    setDataError(null);
    try {
      const { error } = await supabase.from('booking_settings').upsert(
        [
          {
            id: 1,
            default_slot_capacity: draftDefaultCapacity,
            updated_by: sessionEmail || '',
            updated_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'id' }
      );
      if (error) throw new Error(error.message);
      setDefaultSlotCapacity(draftDefaultCapacity);
      setActionToast(
        `อัปเดตโควต้ามาตรฐานเป็น ${draftDefaultCapacity} คน / ชั่วโมง เรียบร้อยแล้วครับ (ไม่แสดงตัวเลขให้ผู้ใช้เห็น)`
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกโควต้ามาตรฐานได้');
    } finally {
      setSavingDefaultQuota(false);
    }
  };

  const handleSaveDaySlotQuotas = async () => {
    if (!supabase || !quotaTablesReady || !quotaDateIso) {
      setDataError('กรุณารันไฟล์ supabase_setup.sql ล่าสุดใน Supabase SQL Editor ก่อนตั้งค่าโควต้ารายวันครับ');
      return;
    }
    setSavingDayQuota(true);
    setDataError(null);
    try {
      // Remove previous overrides for this date, then upsert exact overrides that differ from default (or all if note set)
      const { error: delErr } = await supabase
        .from('slot_quota_overrides')
        .delete()
        .eq('date_iso', quotaDateIso);
      if (delErr) throw new Error(delErr.message);

      const cleanNote = draftDayNote.trim();
      const rowsToInsert = ALL_SERVICE_SLOTS.filter(
        (slot) => (draftDaySlots[slot] ?? defaultSlotCapacity) !== defaultSlotCapacity || Boolean(cleanNote)
      ).map((slot) => ({
        date_iso: quotaDateIso,
        time_slot: slot,
        capacity: draftDaySlots[slot] ?? defaultSlotCapacity,
        note: cleanNote,
        updated_at: new Date().toISOString(),
      }));

      if (rowsToInsert.length > 0) {
        const { error: insErr } = await supabase
          .from('slot_quota_overrides')
          .insert(rowsToInsert);
        if (insErr) throw new Error(insErr.message);
      }

      await fetchAppointments(true);
      setActionToast(
        rowsToInsert.length > 0
          ? `บันทึกโควต้าพิเศษวันที่ ${formatIsoToThaiDisplay(quotaDateIso)} เรียบร้อยแล้วครับ`
          : `รีเซ็ตวันที่ ${formatIsoToThaiDisplay(quotaDateIso)} กลับไปใช้ค่ามาตรฐาน (${defaultSlotCapacity} คน/ชม.) แล้วครับ`
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกโควต้ารายวันได้');
    } finally {
      setSavingDayQuota(false);
    }
  };

  const handleResetDayQuota = async (targetDateIso: string) => {
    if (!supabase || !quotaTablesReady) return;
    setSavingDayQuota(true);
    setDataError(null);
    try {
      const { error } = await supabase
        .from('slot_quota_overrides')
        .delete()
        .eq('date_iso', targetDateIso);
      if (error) throw new Error(error.message);
      await fetchAppointments(true);
      setActionToast(
        `คืนค่าโควต้าวันที่ ${formatIsoToThaiDisplay(targetDateIso)} กลับเป็นค่ามาตรฐานแล้วครับ`
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถรีเซ็ตโควต้าได้');
    } finally {
      setSavingDayQuota(false);
    }
  };

  const closedDatesMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const row of closedDates) {
      map[row.date_iso] = row.reason || 'วันหยุดทำการ';
    }
    return map;
  }, [closedDates]);

  const handleSaveClosedDate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReason = holidayReason.trim();
    if (!holidayDateIso || !cleanReason) return;
    if (!supabase || !closedTableReady) {
      setDataError('กรุณารันไฟล์ supabase_setup.sql ล่าสุดใน Supabase SQL Editor ก่อนตั้งค่าวันหยุดครับ');
      return;
    }
    setSavingHoliday(true);
    setDataError(null);
    try {
      const { error } = await supabase.from('closed_dates').upsert(
        [
          {
            date_iso: holidayDateIso,
            reason: cleanReason,
            created_by: sessionEmail || '',
          },
        ],
        { onConflict: 'date_iso' }
      );
      if (error) throw new Error(error.message);
      setHolidayReason('');
      await fetchAppointments(true);
      setActionToast(
        `ตั้งวันที่ ${formatIsoToDmy(holidayDateIso, 'th')} เป็นวันปิดให้บริการ (${cleanReason}) เรียบร้อยแล้วครับ`
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกวันปิดให้บริการได้');
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleRemoveClosedDate = async (row: ClosedDateRecord) => {
    if (!supabase) return;
    setSavingHoliday(true);
    setDataError(null);
    try {
      const { error } = await supabase.from('closed_dates').delete().eq('id', row.id);
      if (error) throw new Error(error.message);
      setClosedDates((prev) => prev.filter((item) => item.id !== row.id));
      setActionToast(
        `เปิดรับจองวันที่ ${formatIsoToDmy(row.date_iso, 'th')} ตามปกติแล้วครับ`
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถลบวันหยุดได้');
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleDeleteAnonymousFeedback = async (id: string) => {
    if (!supabase) return;
    try {
      const { error } = await supabase.from('anonymous_feedback').delete().eq('id', id);
      if (error) throw new Error(error.message);
      setAnonymousFeedbacks((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setDataError('ไม่สามารถลบข้อความข้อเสนอแนะได้');
    }
  };

  // =========================================================================
  // Affiliation & Short-Course CRUD Handlers (Show / Hide / Add / Delete)
  // =========================================================================
  const handleToggleAffiliationActive = async (opt: AffiliationOptionRecord) => {
    if (!supabase || !affTableReady) {
      setDataError('กรุณารันไฟล์ supabase_setup.sql ล่าสุดใน Supabase SQL Editor ก่อนแก้ไขรายการสังกัดครับ');
      return;
    }
    setTogglingAffId(opt.id);
    setDataError(null);
    const nextVal = !opt.is_active;
    try {
      const { error } = await supabase
        .from('affiliation_options')
        .update({ is_active: nextVal })
        .eq('id', opt.id);
      if (error) throw new Error(error.message);
      setAffiliationOptions((prev) =>
        prev.map((item) => (item.id === opt.id ? { ...item, is_active: nextVal } : item))
      );
      setActionToast(
        nextVal
          ? `เปิดแสดง "${opt.name}" บนหน้าจองนัดหมายแล้วครับ`
          : `ซ่อน "${opt.name}" จากหน้าจองนัดหมายแล้วครับ (ข้อมูลเดิมในสถิติยังคงอยู่ครบ)`
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถเปลี่ยนสถานะการแสดงผลได้');
    } finally {
      setTogglingAffId(null);
    }
  };

  const handleAddAffiliation = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newAffName.trim();
    if (!cleanName) return;
    if (!supabase || !affTableReady) {
      setDataError('กรุณารันไฟล์ supabase_setup.sql ล่าสุดใน Supabase SQL Editor ก่อนเพิ่มรายการครับ');
      return;
    }
    setSavingAff(true);
    setDataError(null);
    const effectiveCategory: AffiliationCategory =
      newAffRole === 'staff' ? 'faculty' : newAffCategory;
    const effectiveReqYear = newAffRole === 'student' ? newAffRequiresYear : false;

    try {
      const maxOrder = affiliationOptions.reduce((m, o) => Math.max(m, o.sort_order || 0), 100);
      const { data, error } = await supabase
        .from('affiliation_options')
        .insert([
          {
            name: cleanName,
            user_role: newAffRole,
            category: effectiveCategory,
            requires_year_level: effectiveReqYear,
            is_active: newAffActive,
            sort_order: maxOrder + 10,
          },
        ])
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          throw new Error(`มีชื่อ "${cleanName}" ในกลุ่มนี้แล้วครับ`);
        }
        throw new Error(error.message);
      }

      if (data) {
        setAffiliationOptions((prev) => [...prev, data as AffiliationOptionRecord]);
      }
      setNewAffName('');
      setActionToast(`เพิ่ม "${cleanName}" เรียบร้อยแล้วครับ!`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถเพิ่มรายการสังกัดได้');
    } finally {
      setSavingAff(false);
    }
  };

  const handleDeleteAffiliation = async (opt: AffiliationOptionRecord) => {
    if (!supabase || !affTableReady) return;
    setTogglingAffId(opt.id);
    setDataError(null);
    try {
      const { error } = await supabase
        .from('affiliation_options')
        .delete()
        .eq('id', opt.id);
      if (error) throw new Error(error.message);
      setAffiliationOptions((prev) => prev.filter((item) => item.id !== opt.id));
      setConfirmDeleteAffId(null);
      setActionToast(`ลบ "${opt.name}" ออกจากตัวเลือกเรียบร้อยแล้วครับ`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถลบรายการสังกัดได้');
    } finally {
      setTogglingAffId(null);
    }
  };

  const openCompleteVisitModal = (appt: AppointmentRecord) => {
    setCompletingAppt(appt);
    setVisitNoteInput(visitNotesMap[appt.id]?.note_detail || '');
    setHasNextAppt(false);
    setNextApptIso(getDefaultFollowUpIso());
    setNextApptSlot(ALL_SERVICE_SLOTS[0]);
    setDataError(null);
  };

  const isNextApptValidDay = !hasNextAppt || isServiceDayIso(nextApptIso);

  // Lock background page scroll while Post-Visit Completion modal is open
  useEffect(() => {
    if (!completingAppt) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [completingAppt]);

  // Flow 3: Save clinical note + optional follow-up booking + trigger LINE Card #3
  const handleCompleteVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !completingAppt) return;
    if (hasNextAppt && !isServiceDayIso(nextApptIso)) {
      setDataError(`ศูนย์ศุภรเปิดให้บริการเฉพาะวัน${CLINIC_SERVICE_DAYS_LABEL} กรุณาเลือกวันนัดครั้งถัดไปใหม่ครับ`);
      return;
    }

    setSubmittingVisit(true);
    setDataError(null);
    setActionToast(null);

    const nextAppointmentPayload =
      hasNextAppt && nextApptIso
        ? {
            appointmentDate: formatIsoToThaiDisplay(nextApptIso),
            appointmentDateIso: nextApptIso,
            timeSlot: nextApptSlot,
          }
        : null;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      let handledViaApi = false;
      let lineSent = false;
      let lineReason = '';

      if (accessToken) {
        try {
          const res = await fetch('/api/line/complete-visit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              appointmentId: completingAppt.id,
              noteDetail: visitNoteInput.trim(),
              nextAppointment: nextAppointmentPayload,
            }),
          });
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const json = await res.json();
            if (res.ok && json?.ok) {
              handledViaApi = true;
              lineSent = Boolean(json.lineSent);
              lineReason = json.lineReason || '';
            } else if (res.status === 400 && json?.error) {
              throw new Error(json.error);
            }
          }
        } catch (apiErr) {
          if (apiErr instanceof Error && apiErr.message.includes('จันทร์ / อังคาร / พุธ')) {
            throw apiErr;
          }
        }
      }

      if (!handledViaApi) {
        let nextBookingId: string | null = null;
        if (nextAppointmentPayload) {
          const nextRefCode = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
          const nextBase = {
            ref_code: nextRefCode,
            channel: completingAppt.channel || 'onsite',
            appointment_date: nextAppointmentPayload.appointmentDate,
            appointment_date_iso: nextAppointmentPayload.appointmentDateIso,
            time_slot: nextAppointmentPayload.timeSlot,
            nickname: completingAppt.nickname,
            contact: completingAppt.contact,
            affiliation: completingAppt.affiliation || '',
            year_level: completingAppt.year_level || '',
            preferred_language: completingAppt.preferred_language || 'th',
            note: `[นัดต่อเนื่องจาก ${completingAppt.ref_code}]`,
            is_high_risk: Boolean(completingAppt.is_high_risk),
            line_user_id: completingAppt.line_user_id || null,
            status: 'pending',
          };
          let { data: createdNext, error: nextErr } = await supabase
            .from('appointments')
            .insert([{ ...nextBase, user_role: completingAppt.user_role || 'student' }])
            .select()
            .single();
          if (nextErr && nextErr.message.toLowerCase().includes('column')) {
            const retry = await supabase.from('appointments').insert([nextBase]).select().single();
            createdNext = retry.data;
          }
          nextBookingId = createdNext?.id || null;
        }

        if (visitNoteInput.trim() || nextAppointmentPayload) {
          await supabase.from('visit_notes').insert([
            {
              appointment_id: completingAppt.id,
              staff_email: sessionEmail || '',
              note_detail: visitNoteInput.trim() || '(ไม่มีบันทึกเพิ่มเติม)',
              next_appointment_summary: nextAppointmentPayload
                ? `${nextAppointmentPayload.appointmentDate} เวลา ${nextAppointmentPayload.timeSlot} น.`
                : '',
            },
          ]);
        }

        const { error: updErr } = await supabase
          .from('appointments')
          .update({
            status: 'completed',
            ...(nextBookingId ? { next_booking_id: nextBookingId } : {}),
          })
          .eq('id', completingAppt.id);

        if (updErr) throw new Error(updErr.message);
      }

      setCompletingAppt(null);
      await fetchAppointments(false);
      setActionToast(
        lineSent
          ? 'บันทึกผลการตรวจเรียบร้อย และส่งการ์ดสรุป + แบบประเมิน 5 ระดับเข้าแชท LINE แล้วครับ!'
          : lineReason
            ? `บันทึกผลการตรวจเรียบร้อยแล้ว (${lineReason})`
            : 'บันทึกผลการตรวจและอัปเดตสถานะเรียบร้อยแล้วครับ'
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกผลการตรวจได้ กรุณาลองใหม่');
    } finally {
      setSubmittingVisit(false);
    }
  };

  // Manual trigger for Flow 2 (08:30 AM Reminder Flex Card)
  const handleSendLineReminder = async (appt: AppointmentRecord) => {
    if (!supabase) return;
    setUpdatingId(appt.id);
    setDataError(null);
    setActionToast(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      const res = await fetch('/api/line/send-reminder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ appointmentId: appt.id }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || 'ส่งการ์ดแจ้งเตือน LINE ไม่สำเร็จ (ตรวจสอบ LINE_CHANNEL_ACCESS_TOKEN บน Vercel)');
      }
      setAppointments((prev) =>
        prev.map((item) => (item.id === appt.id ? { ...item, is_reminded: true } : item))
      );
      setActionToast(`ส่งการ์ดแจ้งเตือน 08:30 น. พร้อมปุ่มยืนยัน/เลื่อน/ยกเลิกเข้าแชทคุณ ${appt.nickname} แล้วครับ!`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถส่งแจ้งเตือน LINE ได้');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCopyContact = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1800);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  // Export UTF-8 BOM CSV for Excel
  const handleExportCSV = () => {
    const headers = [
      'รหัสอ้างอิง',
      'วันที่นัด',
      'ช่วงเวลา',
      'ประเภทผู้รับบริการ',
      'สังกัด',
      'ชั้นปี',
      'นามแฝง',
      'ติดต่อ',
      'ภาษาสื่อสาร',
      'ประวัติรับบริการ',
      'เร่งด่วน',
      'สถานะ',
      'ยืนยันผ่าน',
      'คะแนนประเมิน',
      'บันทึกเบื้องต้น',
      'เวลาที่ส่งคำขอ',
    ];
    const rows = filteredAppointments.map((a) => [
      a.ref_code,
      a.appointment_date,
      a.time_slot,
      a.user_role === 'staff' ? 'บุคลากร' : 'นักศึกษา',
      `"${(a.affiliation || '').replace(/"/g, '""')}"`,
      a.year_level || '-',
      `"${(a.nickname || '').replace(/"/g, '""')}"`,
      `"${(a.contact || '').replace(/"/g, '""')}"`,
      a.preferred_language === 'en' ? 'English' : 'ภาษาไทย',
      a.visit_history === 'returning'
        ? 'เคยเข้ารับบริการแล้ว'
        : a.visit_history === 'first_time'
          ? 'ครั้งแรก'
          : '-',
      a.is_high_risk ? 'เร่งด่วน (High Risk)' : 'ปกติ',
      a.status,
      a.confirmed_via === 'line' ? 'LINE OA' : a.confirmed_via === 'admin' ? 'Admin' : '-',
      evaluationsMap[a.id]?.score ?? '-',
      `"${(a.note || '').replace(/"/g, '""')}"`,
      new Date(a.created_at).toLocaleString('th-TH'),
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `NMU-Smile-Appointments-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const stats = useMemo(() => {
    return {
      total: appointments.length,
      pending: appointments.filter((a) => a.status === 'pending').length,
      confirmed: appointments.filter((a) => a.status === 'confirmed').length,
      completed: appointments.filter((a) => a.status === 'completed').length,
      cancelled: appointments.filter((a) => a.status === 'cancelled').length,
      rescheduled: appointments.filter((a) => a.status === 'rescheduled').length,
      highRiskActive: appointments.filter(
        (a) => a.is_high_risk && a.status !== 'completed' && a.status !== 'cancelled'
      ).length,
      highRiskTotal: appointments.filter((a) => a.is_high_risk).length,
    };
  }, [appointments]);

  const filterCounts: Record<FilterType, number> = useMemo(
    () => ({
      all: stats.total,
      high_risk: stats.highRiskTotal,
      pending: stats.pending,
      confirmed: stats.confirmed,
      completed: stats.completed,
      cancelled: stats.cancelled,
      rescheduled: stats.rescheduled,
    }),
    [stats]
  );

  const scheduleSummary = useMemo(() => {
    const map: Record<string, { count: number; hasUrgent: boolean; iso?: string | null }> = {};
    appointments
      .filter((a) => a.status === 'pending' || a.status === 'confirmed')
      .forEach((a) => {
        if (!map[a.appointment_date]) {
          map[a.appointment_date] = {
            count: 0,
            hasUrgent: false,
            iso: a.appointment_date_iso,
          };
        }
        map[a.appointment_date].count += 1;
        if (a.is_high_risk) {
          map[a.appointment_date].hasUrgent = true;
        }
      });
    return Object.entries(map);
  }, [appointments]);

  // Helper: computes total daily quota for a given ISO date (sum across all 5 hourly slots)
  const getDailyCapacityForDate = useCallback(
    (dateIso?: string | null): number => {
      if (!dateIso) return DAILY_SLOT_CAPACITY * defaultSlotCapacity;
      const dayRows = quotaOverrides.filter((o) => o.date_iso === dateIso);
      const wholeDay = dayRows.find((o) => o.time_slot === '__ALL__');
      return ALL_SERVICE_SLOTS.reduce((sum, slot) => {
        const exact = dayRows.find((o) => o.time_slot === slot);
        const cap = exact ? exact.capacity : wholeDay ? wholeDay.capacity : defaultSlotCapacity;
        return sum + cap;
      }, 0);
    },
    [quotaOverrides, defaultSlotCapacity]
  );

  // Active booked counts per slot for the currently selected Quota Manager date
  const bookedBySlotOnQuotaDate = useMemo(() => {
    const thaiDisplay = formatIsoToThaiDisplay(quotaDateIso);
    const counts: Record<string, number> = {};
    appointments
      .filter(
        (a) =>
          (a.status === 'pending' || a.status === 'confirmed') &&
          (a.appointment_date_iso === quotaDateIso || a.appointment_date === thaiDisplay)
      )
      .forEach((a) => {
        counts[a.time_slot] = (counts[a.time_slot] || 0) + 1;
      });
    return counts;
  }, [appointments, quotaDateIso]);

  // Group saved overrides by date_iso for clean summary list
  const overrideSummaryByDate = useMemo(() => {
    const byDate: Record<string, { dateIso: string; slots: Record<string, number>; note: string }> =
      {};
    for (const row of quotaOverrides) {
      if (!byDate[row.date_iso]) {
        byDate[row.date_iso] = { dateIso: row.date_iso, slots: {}, note: '' };
      }
      byDate[row.date_iso].slots[row.time_slot] = row.capacity;
      if (row.note && !byDate[row.date_iso].note) {
        byDate[row.date_iso].note = row.note;
      }
    }
    return Object.values(byDate).sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  }, [quotaOverrides]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((item) => {
      if (filter === 'high_risk' && !item.is_high_risk) return false;
      if (filter !== 'all' && filter !== 'high_risk' && item.status !== filter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          item.ref_code.toLowerCase().includes(q) ||
          item.nickname.toLowerCase().includes(q) ||
          item.contact.toLowerCase().includes(q) ||
          item.appointment_date.toLowerCase().includes(q) ||
          (item.affiliation || '').toLowerCase().includes(q) ||
          (item.note || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [appointments, filter, searchQuery]);

  // Grouped affiliation options for Tab 3 (Short-Course & Faculty Manager)
  const groupedAffiliations = useMemo(() => {
    const shortCourses = affiliationOptions.filter(
      (o) => o.user_role === 'student' && o.category === 'short_course'
    );
    const studentFaculties = affiliationOptions.filter(
      (o) => o.user_role === 'student' && o.category !== 'short_course'
    );
    const staffUnits = affiliationOptions.filter((o) => o.user_role === 'staff');
    return { shortCourses, studentFaculties, staffUnits };
  }, [affiliationOptions]);

  const statusMeta: Record<
    AppointmentStatus,
    { label: string; bg: string; text: string; dot: string; bar: string }
  > = {
    pending: {
      label: 'รอยืนยัน',
      bg: 'bg-k-blue-soft',
      text: 'text-k-blue-deep',
      dot: 'bg-k-blue',
      bar: 'bg-k-blue',
    },
    confirmed: {
      label: 'ยืนยันคิวแล้ว',
      bg: 'bg-k-mint-soft',
      text: 'text-k-mint-deep',
      dot: 'bg-k-mint',
      bar: 'bg-k-mint',
    },
    completed: {
      label: 'เสร็จสิ้น',
      bg: 'bg-k-surface',
      text: 'text-k-slate',
      dot: 'bg-k-muted',
      bar: 'bg-gray-300',
    },
    cancelled: {
      label: 'ยกเลิกแล้ว',
      bg: 'bg-k-coral-soft',
      text: 'text-k-coral-deep',
      dot: 'bg-k-coral',
      bar: 'bg-gray-300',
    },
    rescheduled: {
      label: 'เลื่อนนัดแล้ว',
      bg: 'bg-k-yellow-soft',
      text: 'text-k-yellow-deep',
      dot: 'bg-k-yellow',
      bar: 'bg-k-yellow',
    },
  };

  if (checkingAuth) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-k-blue" />
        <span className="text-xs font-bold text-k-muted">
          กำลังตรวจสอบสิทธิ์เจ้าหน้าที่...
        </span>
      </div>
    );
  }

  // LOGIN VIEW (Light-Only Kodomamo Style)
  if (!sessionEmail) {
    return (
      <div className="w-full max-w-2xl mx-auto flex flex-col items-center space-y-5 pb-28 lg:pb-16 pt-4 px-4">
        <div className="w-full max-w-md flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="กลับหน้าแรก"
            className="w-10 h-10 rounded-full bg-white border-2 border-k-border flex items-center justify-center text-k-ink hover:bg-k-surface active:scale-95 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-k-ink text-white text-xs font-extrabold">
            <ShieldCheck className="w-3.5 h-3.5 text-k-mint" /> Staff Portal
          </span>

          <div className="w-10" />
        </div>

        <div className="w-full max-w-md bg-white rounded-squircle-lg border-2 border-k-border shadow-card-clean overflow-hidden">
          <div className="h-2.5 w-full bg-k-blue" />

          <div className="p-6 sm:p-7 space-y-5">
            <div className="text-center space-y-2.5">
              <div className="flex justify-center">
                <Mascot color="blue" size={92} />
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-k-blue-soft text-k-blue-deep text-[11px] font-extrabold">
                <Lock className="w-3.5 h-3.5" /> เจ้าหน้าที่ศูนย์ศุภร NMU-Smile
              </div>

              <div className="space-y-1">
                <h1 className="text-xl font-extrabold text-k-ink tracking-tight">
                  เข้าสู่ระบบจัดการนัดหมาย
                </h1>
                <p className="text-xs text-k-slate leading-relaxed font-medium">
                  ลงชื่อเข้าใช้ด้วยบัญชีนักจิตวิทยาหรือเจ้าหน้าที่ เพื่อดูแลคิว วิเคราะห์สถิติ และจัดการโครงการอบรม
                </p>
              </div>
            </div>

            {!isSupabaseConfigured ? (
              <div className="p-4 rounded-2xl bg-k-coral-soft border-2 border-k-coral/35 text-xs text-k-coral-deep space-y-1.5">
                <p className="font-extrabold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> ยังไม่ได้เชื่อมต่อระบบยืนยันตัวตน
                </p>
                <p className="leading-relaxed font-medium">
                  กรุณาตั้งค่าการเชื่อมต่อฐานข้อมูล Supabase (VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY) เพื่อเปิดใช้งานระบบจัดการสำหรับเจ้าหน้าที่ครับ
                </p>
              </div>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="staff-email" className="text-xs font-extrabold text-k-ink block mb-1.5">
                    อีเมลเจ้าหน้าที่
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-k-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="staff-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staff@nmu.ac.th"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl border-2 border-transparent bg-k-surface text-xs font-medium text-k-ink placeholder:text-k-muted focus:outline-none focus:bg-white focus:border-k-blue transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="staff-password" className="text-xs font-extrabold text-k-ink block mb-1.5">
                    รหัสผ่าน
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-k-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="staff-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="กรอกรหัสผ่านของคุณ"
                      className="w-full pl-10 pr-11 py-2.5 rounded-2xl border-2 border-transparent bg-k-surface text-xs font-medium text-k-ink placeholder:text-k-muted focus:outline-none focus:bg-white focus:border-k-blue transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-k-muted hover:text-k-ink hover:bg-gray-200/60 absolute right-1.5 top-1/2 -translate-y-1/2 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div className="p-3 rounded-2xl bg-k-coral-soft border border-k-coral/35 text-xs text-k-coral-deep font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                {resetNotice && (
                  <div className="p-3 rounded-2xl bg-k-mint-soft border border-k-mint/40 text-xs text-k-mint-deep font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{resetNotice}</span>
                  </div>
                )}

                <Button type="submit" variant="dark" size="lg" fullWidth disabled={loginLoading}>
                  {loginLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> กำลังตรวจสอบสิทธิ์...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" /> เข้าสู่ระบบเจ้าหน้าที่
                    </>
                  )}
                </Button>

                <div className="text-center pt-0.5">
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    disabled={resetLoading}
                    className="text-xs font-bold text-k-blue hover:underline disabled:opacity-50"
                  >
                    {resetLoading ? 'กำลังส่งลิงก์รีเซ็ต...' : 'ลืมรหัสผ่าน? ส่งลิงก์รีเซ็ตทางอีเมล'}
                  </button>
                </div>
              </form>
            )}

            <div className="pt-3 border-t border-k-border text-center space-y-2.5">
              <p className="text-[11px] text-k-slate font-semibold flex items-center justify-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-k-blue shrink-0" />
                <span>ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ</span>
              </p>
              <p className="text-[10px] text-k-muted">
                จำกัดการเข้าถึงเฉพาะเจ้าหน้าที่ที่ได้รับสิทธิ์ตามนโยบาย PDPA
              </p>
              <button
                type="button"
                onClick={() => setShowLinePreview((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-k-mint-soft border border-k-mint/40 text-k-mint-deep text-xs font-extrabold hover:bg-k-mint hover:text-white transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {showLinePreview
                  ? 'ซ่อนตัวอย่างการ์ด LINE OA'
                  : 'ดูตัวอย่างการ์ด LINE OA + การ์ดตอบกลับ 08:30 / รีวิว'}
              </button>
            </div>
          </div>
        </div>

        {showLinePreview && (
          <div className="w-full max-w-2xl self-center animate-fadeIn">
            <LineFlexPreview compact onOpenFeedbackPreview={onOpenFeedbackPreview} />
          </div>
        )}
      </div>
    );
  }

  // AUTHENTICATED COUNSELOR WORKSPACE VIEW
  const hasActiveFilterOrSearch = filter !== 'all' || searchQuery.trim().length > 0;

  const renderAffiliationRow = (opt: AffiliationOptionRecord) => {
    const busy = togglingAffId === opt.id;
    const confirmingDel = confirmDeleteAffId === opt.id;
    return (
      <div
        key={opt.id}
        className={`p-3.5 rounded-2xl border-2 flex flex-wrap items-center justify-between gap-3 transition-all ${
          opt.is_active
            ? 'bg-white border-k-border'
            : 'bg-k-surface/75 border-dashed border-k-border/80 opacity-85'
        }`}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs sm:text-sm font-extrabold text-k-ink">{opt.name}</span>
            <span
              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                opt.is_active
                  ? 'bg-k-mint-soft text-k-mint-deep'
                  : 'bg-gray-200 text-k-slate'
              }`}
            >
              {opt.is_active ? 'กำลังแสดงบนหน้าจอง' : 'ซ่อนอยู่'}
            </span>
            {opt.requires_year_level && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-k-blue-soft text-k-blue-deep">
                แสดงชั้นปี 1–6
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Show / Hide Toggle Button */}
          <button
            type="button"
            disabled={busy || !affTableReady}
            onClick={() => handleToggleAffiliationActive(opt)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 border-2 transition-all active:scale-95 disabled:opacity-50 ${
              opt.is_active
                ? 'bg-k-mint text-white border-k-mint hover:bg-k-mint-deep'
                : 'bg-white text-k-ink border-k-border hover:border-k-ink/40'
            }`}
          >
            {busy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : opt.is_active ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            <span>{opt.is_active ? 'แสดงอยู่' : 'ซ่อนอยู่'}</span>
          </button>

          {/* Delete with inline confirmation */}
          {confirmingDel ? (
            <div className="flex items-center gap-1.5 bg-k-coral-soft border border-k-coral/40 px-2.5 py-1 rounded-full">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDeleteAffiliation(opt)}
                className="text-[11px] font-extrabold text-white bg-k-coral px-2.5 py-0.5 rounded-full hover:bg-k-coral-deep"
              >
                ยืนยันลบ
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDeleteAffId(null)}
                className="text-[11px] font-bold text-k-slate px-1.5"
              >
                ยกเลิก
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy || !affTableReady}
              onClick={() => setConfirmDeleteAffId(opt.id)}
              aria-label={`ลบ ${opt.name}`}
              title="ลบรายการนี้"
              className="w-8 h-8 rounded-full bg-k-surface hover:bg-k-coral-soft text-k-muted hover:text-k-coral-deep flex items-center justify-center transition-colors disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-28 lg:pb-16 pt-2 space-y-5">
      {/* 1. Counselor Workspace Banner Header */}
      <div className="rounded-squircle-lg bg-[#6E8CEF] dot-texture-light text-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-card-clean">
        <div className="flex items-start sm:items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="กลับหน้าแรก"
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>

          <div className="w-11 h-11 rounded-2xl bg-k-ink text-k-mint flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-extrabold leading-tight">
              ระบบจัดการนัดหมายและสถิติ ศูนย์ศุภร NMU-Smile
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-white/90">
              <span className="inline-flex items-center gap-1 font-semibold truncate">
                <ShieldCheck className="w-3.5 h-3.5 text-k-yellow shrink-0" />
                {sessionEmail}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold">
                <Radio className={`w-3 h-3 ${realtimeLive ? 'text-[#7CFFCB] animate-pulse' : 'text-white/80'}`} />
                {realtimeLive ? 'ซิงค์สด Realtime (LINE ↔ Admin)' : 'ซิงค์อัตโนมัติทุก 15 วิ'}
              </span>
              {lastUpdated && (
                <span className="inline-flex items-center gap-1 text-[11px]">
                  <Clock className="w-3 h-3 shrink-0" /> ล่าสุด {lastUpdated} น.
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLinePreview((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold transition-colors ${
              showLinePreview
                ? 'bg-k-ink text-white'
                : 'bg-white/20 hover:bg-white/30 text-white'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />{' '}
            {showLinePreview ? 'ซ่อนตัวอย่างการ์ด LINE' : 'ตัวอย่างการ์ด LINE'}
          </button>
          <button
            type="button"
            onClick={() => fetchAppointments(false)}
            disabled={loadingData}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-extrabold transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} /> รีเฟรช
          </button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExportCSV}
            disabled={filteredAppointments.length === 0}
          >
            <Download className="w-3.5 h-3.5" /> CSV ({filteredAppointments.length})
          </Button>
          <Button variant="coral" size="sm" onClick={handleLogout}>
            <LogOut className="w-3.5 h-3.5" /> ออก
          </Button>
        </div>
      </div>

      {/* 2. Primary 5-Tab Workspace Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 bg-white p-2 rounded-squircle border-2 border-k-border shadow-card-clean">
        {(
          [
            {
              id: 'queue',
              label: 'จัดการนัดหมาย',
              sub: `เปิดอยู่ ${stats.pending + stats.confirmed} • ทั้งหมด ${stats.total}`,
              icon: ClipboardList,
            },
            {
              id: 'analytics',
              label: 'สถิติ & Data Science',
              sub: `นัดหมาย (${stats.total}) • คัดกรอง (${screeningLogs.length})`,
              icon: BarChart3,
            },
            {
              id: 'qr',
              label: 'QR Code & จุดวาง',
              sub: `${qrCampaigns.length} จุดวาง • ${qrScans.length} สแกน`,
              icon: QrCode,
            },
            {
              id: 'quotas',
              label: 'โควต้าคิว & วันหยุด',
              sub: `${defaultSlotCapacity} คน/ชม. • ปิด ${closedDates.length} วัน`,
              icon: Users,
            },
            {
              id: 'affiliations',
              label: 'สังกัด / อบรมระยะสั้น',
              sub: `แสดง ${affiliationOptions.filter((o) => o.is_active).length} / ${affiliationOptions.length} รายการ`,
              icon: SlidersHorizontal,
            },
          ] as { id: AdminWorkspaceTab; label: string; sub: string; icon: typeof ClipboardList }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-3 rounded-2xl text-left transition-all flex items-center gap-3 ${
                active
                  ? 'bg-k-ink text-white shadow-sm'
                  : 'bg-k-surface/65 text-k-ink hover:bg-k-surface'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? 'bg-k-mint text-white' : 'bg-white text-k-blue border border-k-border'
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="block text-xs sm:text-sm font-extrabold truncate">{t.label}</span>
                <span
                  className={`block text-[10px] font-semibold truncate ${
                    active ? 'text-white/75' : 'text-k-muted'
                  }`}
                >
                  {t.sub}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Collapsible Interactive LINE OA Flex Card Preview */}
      {showLinePreview && (
        <div className="animate-fadeIn">
          <LineFlexPreview onOpenFeedbackPreview={onOpenFeedbackPreview} />
        </div>
      )}

      {/* Global Toast / Error Banner */}
      {actionToast && (
        <div className="p-3.5 rounded-2xl bg-k-mint-soft border-2 border-k-mint/45 text-xs font-extrabold text-k-mint-deep flex items-center justify-between gap-2 animate-fadeIn">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {actionToast}
          </span>
          <button
            type="button"
            onClick={() => setActionToast(null)}
            aria-label="ปิดข้อความ"
            className="p-1 rounded-lg hover:bg-white/60"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {dataError && (
        <div className="p-3.5 rounded-2xl bg-k-coral-soft border-2 border-k-coral/40 text-xs font-bold text-k-coral-deep flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {dataError}
          </span>
          <button
            type="button"
            onClick={() => setDataError(null)}
            aria-label="ปิดข้อความแจ้งเตือน"
            className="p-1 rounded-lg hover:bg-white/60"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: STAFF STATISTICS, DATA SCIENCE & MENTAL HEALTH SCREENINGS      */}
      {/* ===================================================================== */}
      {activeTab === 'analytics' && (
        <div className="space-y-4">
          <div className="inline-flex flex-wrap gap-2 bg-white p-1.5 rounded-full border-2 border-k-border shadow-xs">
            <button
              type="button"
              onClick={() => setAnalyticsSubTab('bookings')}
              className={`px-4 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-all ${
                analyticsSubTab === 'bookings'
                  ? 'bg-k-ink text-white shadow-xs'
                  : 'text-k-slate hover:text-k-ink hover:bg-k-surface'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> สถิตินัดหมาย &amp; ข้อเสนอแนะ ({appointments.length})
            </button>
            <button
              type="button"
              onClick={() => setAnalyticsSubTab('screenings')}
              className={`px-4 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-all ${
                analyticsSubTab === 'screenings'
                  ? 'bg-k-mint text-white shadow-xs'
                  : 'text-k-slate hover:text-k-ink hover:bg-k-surface'
              }`}
            >
              <Activity className="w-3.5 h-3.5" /> สถิติการคัดกรองสุขภาพจิต ({screeningLogs.length})
            </button>
          </div>

          {analyticsSubTab === 'bookings' ? (
            <AdminAnalytics
              appointments={appointments}
              evaluationsMap={evaluationsMap}
              affiliationOptions={affiliationOptions}
              anonymousFeedbacks={anonymousFeedbacks}
              onDeleteFeedback={handleDeleteAnonymousFeedback}
            />
          ) : (
            <ScreeningAnalytics logs={screeningLogs} tableReady={screeningTableReady} />
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: QR CODE GENERATOR & PLACEMENT ATTRIBUTION DATA SCIENCE         */}
      {/* ===================================================================== */}
      {activeTab === 'qr' && (
        <QrManagerAndAnalytics
          campaigns={qrCampaigns}
          scans={qrScans}
          staffEmail={sessionEmail}
          tableReady={qrTablesReady}
          onRefresh={() => fetchAppointments(true)}
        />
      )}

      {/* ===================================================================== */}
      {/* TAB 3: STAFF HIDDEN SLOT QUOTA MANAGER (Default 2/hr + Per-Day/Hour)  */}
      {/* ===================================================================== */}
      {activeTab === 'quotas' && (
        <div className="space-y-5 animate-fadeIn">
          {!quotaTablesReady && (
            <div className="p-4 rounded-2xl bg-k-yellow-soft border-2 border-k-yellow/60 text-xs text-k-ink space-y-1">
              <p className="font-extrabold text-k-yellow-deep flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" /> ยังไม่พบตาราง booking_settings / slot_quota_overrides ใน Supabase
              </p>
              <p className="font-medium leading-relaxed">
                กรุณารันไฟล์ <code className="font-bold">supabase_setup.sql</code> ล่าสุดใน Supabase SQL Editor เพื่อบันทึกการปรับโควต้าถาวรครับ (ระหว่างนี้ระบบ API ใช้ค่าเริ่มต้น 2 คน/ชั่วโมง ให้อัตโนมัติ)
              </p>
            </div>
          )}

          {/* Card A: Global Default Hourly Quota */}
          <div className="bg-white rounded-squircle-lg p-5 sm:p-6 border-2 border-k-border shadow-card-clean space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-k-blue-soft text-k-blue-deep flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-k-ink">
                    โควต้ามาตรฐานต่อชั่วโมง (ใช้ทุกวันทำการที่ไม่ได้ปรับพิเศษ)
                  </h2>
                  <p className="text-[11px] text-k-muted font-medium">
                    ตั้งต้นไว้ที่ 2 คน / ชั่วโมง — ตัวเลขโควต้านี้ซ่อนจากผู้รับบริการ 100% (หน้าจองแสดงเพียง &quot;ว่าง&quot; หรือ &quot;เต็มแล้ว&quot;)
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-k-mint-soft text-k-mint-deep text-[10px] font-extrabold shrink-0 self-start sm:self-center">
                <EyeOff className="w-3.5 h-3.5" /> ซ่อนจากผู้ใช้ 100%
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-k-cream rounded-2xl p-4 border border-k-border">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={draftDefaultCapacity <= 0}
                  onClick={() => setDraftDefaultCapacity((v) => Math.max(0, v - 1))}
                  aria-label="ลดโควต้ามาตรฐาน"
                  className="w-10 h-10 rounded-xl bg-white border-2 border-k-border text-k-ink flex items-center justify-center hover:border-k-ink/40 disabled:opacity-35 transition-all"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="min-w-[120px] text-center">
                  <span className="text-2xl font-extrabold text-k-ink tabular-nums">
                    {draftDefaultCapacity}
                  </span>
                  <span className="text-xs font-extrabold text-k-slate block">คน / ชั่วโมง</span>
                </div>
                <button
                  type="button"
                  disabled={draftDefaultCapacity >= 30}
                  onClick={() => setDraftDefaultCapacity((v) => Math.min(30, v + 1))}
                  aria-label="เพิ่มโควต้ามาตรฐาน"
                  className="w-10 h-10 rounded-xl bg-white border-2 border-k-border text-k-ink flex items-center justify-center hover:border-k-ink/40 disabled:opacity-35 transition-all"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <div className="hidden md:block pl-3 border-l border-k-border text-xs text-k-slate">
                  <span className="font-extrabold text-k-ink block tabular-nums">
                    รวมวันละ {ALL_SERVICE_SLOTS.length * draftDefaultCapacity} คิว / วันทำการ
                  </span>
                  <span className="text-[11px]">
                    ({ALL_SERVICE_SLOTS.length} รอบเวลา × {draftDefaultCapacity} คน)
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={savingDefaultQuota || !quotaTablesReady || draftDefaultCapacity === defaultSlotCapacity}
                onClick={handleSaveDefaultQuota}
              >
                {savingDefaultQuota ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> กำลังบันทึก...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" /> บันทึกค่ามาตรฐาน
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Card B: Per-Date & Per-Hour Slot Quota Editor */}
          <div className="bg-white rounded-squircle-lg p-5 sm:p-6 border-2 border-k-border shadow-card-clean space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-k-ink flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-k-blue" /> ปรับโควต้าเฉพาะวัน หรือเฉพาะชั่วโมง
                </h3>
                <p className="text-[11px] text-k-muted font-medium">
                  เช่น วันที่นักจิตวิทยา/แพทย์เข้าหลายท่านสามารถปรับเพิ่มเป็น 3–4 คน/ชม. หรือตั้งเป็น 0 เพื่อปิดรับจองชั่วโมงประชุม / วันหยุดนักขัตฤกษ์
                </p>
              </div>

              <div className="w-full md:w-[300px] shrink-0">
                <ThaiDateInputButton
                  valueIso={quotaDateIso}
                  onChangeIso={setQuotaDateIso}
                  allowPastDates
                  allowToday
                  closedDatesMap={closedDatesMap}
                  title="เลือกวันที่ตั้งโควต้า (วัน/เดือน/ปี พ.ศ.)"
                  subtitle="รูปแบบ วัน/เดือน/ปี พ.ศ. เหมือนกันทั้งเว็บ"
                />
              </div>
            </div>

            {!isServiceDayIso(quotaDateIso) && (
              <div className="p-3 rounded-2xl bg-k-yellow-soft border border-k-yellow/60 text-xs font-bold text-k-yellow-deep flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  วันที่เลือกไม่ใช่จันทร์ / อังคาร / พุธ (วันปกติศูนย์ศุภรปิดรับจองวันพฤหัส–อาทิตย์อยู่แล้วครับ)
                </span>
              </div>
            )}

            {/* Quick Bulk Adjust Buttons for Entire Day */}
            <div className="flex flex-wrap items-center gap-2 bg-k-surface p-3 rounded-2xl border border-k-border text-xs">
              <span className="font-extrabold text-k-slate mr-1">ปรับทุกชั่วโมงในวันนี้พร้อมกัน:</span>
              {[
                { val: 0, label: 'ปิดทั้งวัน (0)' },
                { val: 1, label: '1 คน/ชม.' },
                { val: 2, label: '2 คน/ชม. (ปกติ)' },
                { val: 3, label: '3 คน/ชม.' },
                { val: 4, label: '4 คน/ชม.' },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => {
                    const next: Record<string, number> = {};
                    ALL_SERVICE_SLOTS.forEach((s) => {
                      next[s] = preset.val;
                    });
                    setDraftDaySlots(next);
                  }}
                  className="px-3 py-1.5 rounded-full bg-white border border-k-border text-[11px] font-extrabold text-k-ink hover:border-k-blue hover:bg-k-blue-soft/40 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* 5-Slot Interactive Stepper Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ALL_SERVICE_SLOTS.map((slot) => {
                const cap = draftDaySlots[slot] ?? defaultSlotCapacity;
                const booked = bookedBySlotOnQuotaDate[slot] || 0;
                const isClosed = cap === 0;
                const isFull = !isClosed && booked >= cap;
                const isModified = cap !== defaultSlotCapacity;

                return (
                  <div
                    key={slot}
                    className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 transition-all ${
                      isClosed
                        ? 'bg-k-coral-soft/40 border-k-coral/35'
                        : isModified
                          ? 'bg-k-blue-soft/45 border-k-blue/40'
                          : 'bg-k-surface/70 border-k-border'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-k-blue shrink-0" />
                        <span className="text-xs sm:text-sm font-extrabold text-k-ink tabular-nums">
                          {slot} น.
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
                        <span className="px-2 py-0.5 rounded-full bg-white border border-k-border text-k-slate tabular-nums">
                          จองแล้ว {booked} คน
                        </span>
                        {isClosed ? (
                          <span className="px-2 py-0.5 rounded-full bg-k-coral text-white">
                            ปิดรับคิว
                          </span>
                        ) : isFull ? (
                          <span className="px-2 py-0.5 rounded-full bg-k-coral-soft text-k-coral-deep">
                            เต็มแล้ว ({booked}/{cap})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-k-mint-soft text-k-mint-deep tabular-nums">
                            รับได้อีก {cap - booked} ที่
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={cap <= 0}
                        onClick={() =>
                          setDraftDaySlots((prev) => ({
                            ...prev,
                            [slot]: Math.max(0, (prev[slot] ?? defaultSlotCapacity) - 1),
                          }))
                        }
                        aria-label={`ลดโควต้ารอบ ${slot}`}
                        className="w-8 h-8 rounded-xl bg-white border border-k-border text-k-ink flex items-center justify-center hover:border-k-ink/40 disabled:opacity-35"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center text-sm font-extrabold text-k-ink tabular-nums">
                        {cap}
                      </span>
                      <button
                        type="button"
                        disabled={cap >= 30}
                        onClick={() =>
                          setDraftDaySlots((prev) => ({
                            ...prev,
                            [slot]: Math.min(30, (prev[slot] ?? defaultSlotCapacity) + 1),
                          }))
                        }
                        aria-label={`เพิ่มโควต้ารอบ ${slot}`}
                        className="w-8 h-8 rounded-xl bg-white border border-k-border text-k-ink flex items-center justify-center hover:border-k-ink/40 disabled:opacity-35"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Optional Staff Memo + Save / Reset Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3 pt-3 border-t border-k-border">
              <div className="flex-1">
                <label className="text-xs font-extrabold text-k-ink block mb-1">
                  บันทึกช่วยจำเฉพาะเจ้าหน้าที่ (ไม่บังคับ)
                </label>
                <input
                  type="text"
                  value={draftDayNote}
                  onChange={(e) => setDraftDayNote(e.target.value)}
                  placeholder="เช่น วันนี้มีนักจิตวิทยาเข้าเวรเพิ่ม 3 ท่าน หรือ ปิดวันหยุดราชการ..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-k-border bg-k-surface text-xs font-semibold text-k-ink placeholder:text-k-muted focus:bg-white focus:border-k-blue focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={savingDayQuota || !quotaTablesReady}
                  onClick={() => handleResetDayQuota(quotaDateIso)}
                >
                  <RotateCcw className="w-3.5 h-3.5" /> คืนค่าปกติ
                </Button>
                <Button
                  type="button"
                  variant="blue"
                  size="md"
                  disabled={savingDayQuota || !quotaTablesReady}
                  onClick={handleSaveDaySlotQuotas}
                >
                  {savingDayQuota ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> กำลังบันทึก...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> บันทึกโควต้าวันนี้
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Card C: Saved Special-Date Overrides Overview */}
          <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-k-ink">
                รายการวันที่ตั้งโควต้าพิเศษไว้ ({overrideSummaryByDate.length} วัน)
              </h3>
            </div>
            {overrideSummaryByDate.length === 0 ? (
              <p className="text-xs text-k-muted text-center py-4 bg-k-surface rounded-2xl">
                ยังไม่มีวันที่ปรับโควต้าพิเศษ ทุกวันทำการใช้ค่ามาตรฐาน ({defaultSlotCapacity} คน/ชั่วโมง)
              </p>
            ) : (
              <div className="space-y-2">
                {overrideSummaryByDate.map((item) => {
                  const totalDayCap = getDailyCapacityForDate(item.dateIso);
                  return (
                    <div
                      key={item.dateIso}
                      className="p-3.5 rounded-2xl bg-k-surface border border-k-border flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-k-ink tabular-nums">
                            {formatIsoToDmy(item.dateIso, 'th')} ({formatIsoToThaiDisplay(item.dateIso)})
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-k-blue-soft text-k-blue-deep text-[10px] font-extrabold tabular-nums">
                            รวมรับ {totalDayCap} คิว/วัน
                          </span>
                        </div>
                        {item.note && (
                          <p className="text-[11px] text-k-slate font-medium">{item.note}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setQuotaDateIso(item.dateIso)}
                          className="px-3 py-1.5 rounded-full bg-white border border-k-border text-xs font-extrabold text-k-ink hover:border-k-blue"
                        >
                          แก้ไข
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetDayQuota(item.dateIso)}
                          className="px-3 py-1.5 rounded-full bg-k-coral-soft text-k-coral-deep text-xs font-extrabold hover:bg-k-coral hover:text-white transition-colors"
                        >
                          ลบ / คืนค่าปกติ
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {/* Card D: Closed Holidays / Non-Service Day Manager */}
          <div className="bg-white rounded-squircle-lg p-5 sm:p-6 border-2 border-k-coral/35 shadow-card-clean space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-k-coral-soft text-k-coral-deep flex items-center justify-center shrink-0">
                <CalendarOff className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-k-ink">
                  กำหนดวันหยุดนักขัตฤกษ์ / วันปิดให้บริการ
                </h3>
                <p className="text-[11px] text-k-muted font-medium">
                  เลือกวันที่และระบุชื่อวันหยุด เช่น วันขึ้นปีใหม่, วันมาฆบูชา — ระบบจะปิดการจองวันนั้นบนปฏิทินและหน้าจองนัดหมายให้อัตโนมัติทันที
                </p>
              </div>
            </div>

            {!closedTableReady && (
              <div className="p-3 rounded-2xl bg-k-yellow-soft border border-k-yellow/60 text-xs font-bold text-k-yellow-deep">
                ยังไม่พบตาราง <code>closed_dates</code> กรุณารัน <code>supabase_setup.sql</code> ล่าสุดก่อนครับ
              </div>
            )}

            <form
              onSubmit={handleSaveClosedDate}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-k-cream p-4 rounded-2xl border border-k-border items-end"
            >
              <div className="md:col-span-5">
                <label className="text-xs font-extrabold text-k-ink block mb-1.5">
                  เลือกวันที่ปิดให้บริการ (วัน/เดือน/ปี พ.ศ.)
                </label>
                <ThaiDateInputButton
                  valueIso={holidayDateIso}
                  onChangeIso={setHolidayDateIso}
                  allowToday
                  closedDatesMap={closedDatesMap}
                  title="เลือกวันหยุด / วันปิดให้บริการ"
                  subtitle="กดวันที่ต้องการปิดรับจอง (วัน/เดือน/ปี พ.ศ.)"
                />
              </div>

              <div className="md:col-span-5">
                <label className="text-xs font-extrabold text-k-ink block mb-1.5">
                  ระบุวันหยุด / เหตุผลที่ปิด <span className="text-k-coral">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={holidayReason}
                  onChange={(e) => setHolidayReason(e.target.value)}
                  placeholder="เช่น วันขึ้นปีใหม่, วันมาฆบูชา, วันหยุดชดเชย"
                  className="w-full px-3.5 py-3 rounded-2xl border-2 border-k-border bg-white text-xs font-semibold text-k-ink placeholder:text-k-muted focus:border-k-coral focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <Button
                  type="submit"
                  variant="coral"
                  size="md"
                  fullWidth
                  disabled={savingHoliday || !closedTableReady}
                >
                  {savingHoliday ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <CalendarOff className="w-4 h-4" /> ปิดวันนี้
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Quick Holiday Name Presets */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold text-k-muted">เติมคำด่วน:</span>
              {[
                'วันขึ้นปีใหม่',
                'วันมาฆบูชา',
                'วันจักรี',
                'วันสงกรานต์',
                'วันฉัตรมงคล',
                'วันวิสาขบูชา',
                'วันเข้าพรรษา',
                'วันหยุดชดเชย',
                'ปิดปรับปรุงระบบ / อบรมเจ้าหน้าที่',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setHolidayReason(preset)}
                  className="px-2.5 py-1 rounded-full bg-k-surface border border-k-border font-bold text-k-slate hover:border-k-coral hover:text-k-coral-deep transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>

            {/* Saved Closed Holidays List */}
            {closedDates.length === 0 ? (
              <p className="text-xs text-k-muted text-center py-4 bg-k-surface rounded-2xl">
                ยังไม่มีวันหยุดพิเศษที่ตั้งปิดไว้ (เปิดทำการตามรอบจันทร์ / อังคาร / พุธ ปกติ)
              </p>
            ) : (
              <div className="space-y-2">
                {closedDates.map((cd) => (
                  <div
                    key={cd.id}
                    className="p-3.5 rounded-2xl bg-k-coral-soft/45 border border-k-coral/35 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="px-2.5 py-1 rounded-xl bg-white border border-k-coral/35 font-extrabold text-k-coral-deep tabular-nums">
                        {formatIsoToDmy(cd.date_iso, 'th')}
                      </span>
                      <span className="font-extrabold text-k-ink">{cd.reason}</span>
                      <span className="text-[11px] font-semibold text-k-slate">
                        ({formatIsoToThaiDisplay(cd.date_iso)})
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={savingHoliday}
                      onClick={() => handleRemoveClosedDate(cd)}
                      className="px-3 py-1.5 rounded-full bg-white border border-k-border text-[11px] font-extrabold text-k-ink hover:bg-k-mint-soft hover:border-k-mint hover:text-k-mint-deep transition-colors"
                    >
                      เปิดรับจองตามปกติ
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {/* ===================================================================== */}
      {activeTab === 'affiliations' && (
        <div className="space-y-5 animate-fadeIn">
          {!affTableReady && (
            <div className="p-4 rounded-2xl bg-k-yellow-soft border-2 border-k-yellow/60 text-xs text-k-ink space-y-1">
              <p className="font-extrabold text-k-yellow-deep flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" /> ยังไม่พบตาราง affiliation_options ใน Supabase
              </p>
              <p className="font-medium leading-relaxed">
                กรุณานำไฟล์ <code className="font-bold">supabase_setup.sql</code> ล่าสุดไปกด Run ใน Supabase SQL Editor เพื่อเปิดใช้งานการเพิ่ม / ลบ / เปิด-ปิดโครงการอบรมระยะสั้นแบบบันทึกจริงครับ
              </p>
            </div>
          )}

          {/* Add New Program / Faculty / Staff Unit Form */}
          <form
            onSubmit={handleAddAffiliation}
            className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-k-mint text-white flex items-center justify-center shrink-0">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-k-ink">
                  เพิ่มโครงการอบรมระยะสั้น หรือ สังกัดใหม่
                </h2>
                <p className="text-[11px] text-k-muted font-medium">
                  เช่น อบรมระยะสั้น-ผู้ช่วยพยาบาล, อบรมระยะสั้น-ผู้ช่วยทันตกรรม หรือหลักสูตรเฉพาะกิจ สามารถกดเปิด/ปิดการแสดงผลได้ทันทีตามช่วงจัดอบรม
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5">
                <label className="text-xs font-extrabold text-k-ink block mb-1.5">
                  ชื่อสังกัด / ชื่อโครงการอบรม <span className="text-k-coral">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newAffName}
                  onChange={(e) => setNewAffName(e.target.value)}
                  placeholder="เช่น อบรมระยะสั้น-ผู้ช่วยเภสัชกรรม"
                  className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-k-border bg-k-surface text-xs font-semibold text-k-ink placeholder:text-k-muted focus:bg-white focus:border-k-blue focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label className="text-xs font-extrabold text-k-ink block mb-1.5">
                  จัดอยู่ในกลุ่ม
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setNewAffRole('student');
                      setNewAffCategory('short_course');
                      setNewAffRequiresYear(false);
                    }}
                    className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border-2 transition-all ${
                      newAffRole === 'student'
                        ? 'bg-k-mint-soft border-k-mint text-k-mint-deep'
                        : 'bg-k-surface border-transparent text-k-slate'
                    }`}
                  >
                    นักศึกษา
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewAffRole('staff');
                      setNewAffCategory('faculty');
                      setNewAffRequiresYear(false);
                    }}
                    className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border-2 transition-all ${
                      newAffRole === 'staff'
                        ? 'bg-k-blue-soft border-k-blue text-k-blue-deep'
                        : 'bg-k-surface border-transparent text-k-slate'
                    }`}
                  >
                    บุคลากร
                  </button>
                </div>
              </div>

              {newAffRole === 'student' && (
                <div className="md:col-span-4">
                  <label className="text-xs font-extrabold text-k-ink block mb-1.5">
                    ประเภทย่อย (นักศึกษา)
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setNewAffCategory('short_course');
                        setNewAffRequiresYear(false);
                      }}
                      className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border-2 transition-all ${
                        newAffCategory === 'short_course'
                          ? 'bg-k-yellow-soft border-k-yellow text-k-yellow-deep'
                          : 'bg-k-surface border-transparent text-k-slate'
                      }`}
                    >
                      อบรมระยะสั้น
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewAffCategory('faculty');
                        setNewAffRequiresYear(true);
                      }}
                      className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border-2 transition-all ${
                        newAffCategory === 'faculty'
                          ? 'bg-k-ink border-k-ink text-white'
                          : 'bg-k-surface border-transparent text-k-slate'
                      }`}
                    >
                      คณะประจำ
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-k-border">
              <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-k-ink">
                {newAffRole === 'student' && (
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newAffRequiresYear}
                      onChange={(e) => setNewAffRequiresYear(e.target.checked)}
                      className="w-4 h-4 accent-[#3B6AF0] rounded"
                    />
                    <span>แสดงช่องเลือกชั้นปี (ปี 1–6)</span>
                  </label>
                )}
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newAffActive}
                    onChange={(e) => setNewAffActive(e.target.checked)}
                    className="w-4 h-4 accent-[#1EC98F] rounded"
                  />
                  <span>เปิดแสดงบนหน้าจองนัดหมายทันที</span>
                </label>
              </div>

              <Button type="submit" variant="primary" size="sm" disabled={savingAff || !affTableReady}>
                {savingAff ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> กำลังบันทึก...
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" /> เพิ่มตัวเลือกนี้
                  </>
                )}
              </Button>
            </div>
          </form>

          {/* Group 1: Student Short-Course Programs (Toggleable) */}
          <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-yellow/55 shadow-card-clean space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-k-yellow-soft text-k-yellow-deep flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-k-ink">
                    นักศึกษา — โครงการอบรมระยะสั้น (เปิด/ปิดตามช่วงจัดอบรม)
                  </h3>
                  <p className="text-[11px] text-k-muted font-medium">
                    นับรวมในสถิติกลุ่มนักศึกษา เมื่อหมดช่วงอบรมสามารถกดปุ่ม &quot;ซ่อน&quot; โดยข้อมูลสถิติเดิมจะไม่หายครับ
                  </p>
                </div>
              </div>
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-k-yellow-soft text-k-yellow-deep tabular-nums">
                {groupedAffiliations.shortCourses.length} โครงการ
              </span>
            </div>
            {groupedAffiliations.shortCourses.length === 0 ? (
              <p className="text-xs text-k-muted text-center py-4 bg-k-surface rounded-2xl">
                ยังไม่มีโครงการอบรมระยะสั้น เพิ่มได้จากฟอร์มด้านบนเลยครับ
              </p>
            ) : (
              <div className="space-y-2">
                {groupedAffiliations.shortCourses.map(renderAffiliationRow)}
              </div>
            )}
          </div>

          {/* Group 2 & 3: Regular Student Faculties + Staff Units */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-k-mint" /> นักศึกษา — คณะ / สถาบันประจำ
                </h3>
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-k-mint-soft text-k-mint-deep tabular-nums">
                  {groupedAffiliations.studentFaculties.length}
                </span>
              </div>
              <div className="space-y-2">
                {groupedAffiliations.studentFaculties.map(renderAffiliationRow)}
              </div>
            </div>

            <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-k-blue" /> บุคลากร — คณะ / หน่วยงาน
                </h3>
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-k-blue-soft text-k-blue-deep tabular-nums">
                  {groupedAffiliations.staffUnits.length}
                </span>
              </div>
              <div className="space-y-2">
                {groupedAffiliations.staffUnits.map(renderAffiliationRow)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: APPOINTMENT QUEUE WORKSPACE                                    */}
      {/* ===================================================================== */}
      {activeTab === 'queue' && (
        <>
          {/* Interactive Colorful KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`text-left bg-white p-4 sm:p-5 rounded-squircle border-2 transition-all hover:-translate-y-0.5 ${
                filter === 'all' ? 'border-k-ink shadow-card-clean' : 'border-k-border'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-k-slate font-extrabold">นัดหมายทั้งหมด</span>
                <div className="w-9 h-9 rounded-xl bg-k-surface text-k-ink flex items-center justify-center shrink-0">
                  <ClipboardList className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-k-ink mt-2 tabular-nums">
                {stats.total}
              </p>
              <p className="text-[11px] text-k-muted mt-0.5 font-medium">รายการสะสมทั้งหมด</p>
            </button>

            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={`text-left bg-white p-4 sm:p-5 rounded-squircle border-2 transition-all hover:-translate-y-0.5 ${
                filter === 'pending' ? 'border-k-blue shadow-card-clean' : 'border-k-border'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-k-blue-deep font-extrabold">รอยืนยันคิว</span>
                <div className="w-9 h-9 rounded-xl bg-k-blue-soft text-k-blue-deep flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-k-blue mt-2 tabular-nums">
                {stats.pending}
              </p>
              <p className="text-[11px] text-k-muted mt-0.5 font-medium">รอผู้ใช้ยืนยัน LINE หรือเจ้าหน้าที่กด</p>
            </button>

            <button
              type="button"
              onClick={() => setFilter('confirmed')}
              className={`text-left bg-white p-4 sm:p-5 rounded-squircle border-2 transition-all hover:-translate-y-0.5 ${
                filter === 'confirmed' ? 'border-k-mint shadow-card-clean' : 'border-k-border'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-k-mint-deep font-extrabold">ยืนยันนัดแล้ว</span>
                <div className="w-9 h-9 rounded-xl bg-k-mint-soft text-k-mint-deep flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-k-mint-deep mt-2 tabular-nums">
                {stats.confirmed}
              </p>
              <p className="text-[11px] text-k-muted mt-0.5 font-medium">พร้อมรับคำปรึกษา ณ ศูนย์ศุภร</p>
            </button>

            <button
              type="button"
              onClick={() => setFilter('high_risk')}
              className={`text-left p-4 sm:p-5 rounded-squircle border-2 transition-all hover:-translate-y-0.5 ${
                stats.highRiskActive > 0 ? 'bg-k-coral-soft' : 'bg-white'
              } ${filter === 'high_risk' ? 'border-k-coral shadow-card-clean' : 'border-k-coral/35'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-k-coral-deep font-extrabold">เคสเร่งด่วน</span>
                <div className="w-9 h-9 rounded-xl bg-k-coral text-white flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-k-coral-deep mt-2 tabular-nums">
                {stats.highRiskActive}
              </p>
              <p className="text-[11px] text-k-muted mt-0.5 font-medium">High Risk ที่ยังรอติดตาม</p>
            </button>
          </div>

          {/* Active Schedule Sidebar + Appointment Queue */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Daily Schedule Sidebar */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white p-5 rounded-squircle-lg border-2 border-k-border shadow-card-clean space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-k-blue" /> คิวนัดหมายรายวัน
                  </h2>
                  <span className="text-[11px] font-bold text-k-muted">
                    มาตรฐาน {DAILY_SLOT_CAPACITY * defaultSlotCapacity} คิว/วัน ({defaultSlotCapacity}/ชม.)
                  </span>
                </div>

                {scheduleSummary.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-k-surface text-center space-y-1">
                    <Calendar className="w-5 h-5 text-k-muted mx-auto" />
                    <p className="text-xs font-semibold text-k-muted">
                      ยังไม่มีคิวนัดหมายที่เปิดอยู่
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {scheduleSummary.map(([dateLabel, info]) => {
                      const isActiveDate = searchQuery.trim() === dateLabel;
                      const dayCap = Math.max(1, getDailyCapacityForDate(info.iso));
                      const fillPercent = Math.min(100, Math.round((info.count / dayCap) * 100));
                      return (
                        <button
                          type="button"
                          key={dateLabel}
                          onClick={() => setSearchQuery(isActiveDate ? '' : dateLabel)}
                          className={`w-full text-left p-3.5 rounded-2xl border-2 text-xs transition-all space-y-2 ${
                            isActiveDate
                              ? 'bg-k-blue-soft border-k-blue'
                              : 'bg-k-surface border-transparent hover:border-k-border'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-k-ink flex items-center gap-1.5">
                              {dateLabel}
                              {info.hasUrgent && (
                                <span
                                  title="มีเคสเร่งด่วนในวันนี้"
                                  className="w-2 h-2 rounded-full bg-k-coral inline-block"
                                />
                              )}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-white text-k-blue-deep font-extrabold text-[11px] tabular-nums border border-k-border">
                              {info.count} / {dayCap} คิว
                            </span>
                          </div>

                          <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                info.count >= dayCap ? 'bg-k-coral' : 'bg-k-blue'
                              }`}
                              style={{ width: `${fillPercent}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="pt-3 border-t border-k-border space-y-1.5 text-[11px] text-k-slate font-semibold">
                  <div className="flex items-start gap-2">
                    <Clock className="w-3.5 h-3.5 text-k-blue shrink-0 mt-0.5" />
                    <span>
                      {CLINIC_SERVICE_DAYS_LABEL} • {CLINIC_SERVICE_HOURS_LABEL}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-k-mint-deep shrink-0 mt-0.5" />
                    <a
                      href={CLINIC_MAPS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-k-blue hover:underline transition-colors"
                    >
                      {CLINIC_LOCATION}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Appointment Queue */}
            <div className="lg:col-span-8 space-y-4">
              {/* Search + Filter Controls */}
              <div className="bg-white p-5 rounded-squircle-lg border-2 border-k-border shadow-card-clean space-y-3.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-k-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ค้นหารหัส BK-..., นามแฝง, สังกัด, เบอร์โทร, วันที่ หรือบันทึก..."
                    aria-label="ค้นหารายการนัดหมาย"
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl border-2 border-transparent bg-k-surface text-xs font-medium text-k-ink placeholder:text-k-muted focus:outline-none focus:bg-white focus:border-k-blue transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="ล้างคำค้นหา"
                      className="w-6 h-6 rounded-full bg-gray-200 text-k-ink hover:bg-gray-300 flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'ทั้งหมด' },
                      { id: 'high_risk', label: 'เคสเร่งด่วน' },
                      { id: 'pending', label: 'รอยืนยัน' },
                      { id: 'confirmed', label: 'ยืนยันแล้ว' },
                      { id: 'completed', label: 'เสร็จสิ้น' },
                      { id: 'cancelled', label: 'ยกเลิก' },
                    ] as { id: FilterType; label: string }[]
                  ).map((tab) => {
                    const isActive = filter === tab.id;
                    const count = filterCounts[tab.id];
                    const isUrgentTab = tab.id === 'high_risk' && count > 0;

                    return (
                      <button
                        type="button"
                        key={tab.id}
                        onClick={() => setFilter(tab.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all border inline-flex items-center gap-1.5 ${
                          isActive
                            ? isUrgentTab
                              ? 'bg-k-coral text-white border-k-coral'
                              : 'bg-k-ink text-white border-k-ink'
                            : isUrgentTab
                              ? 'bg-k-coral-soft text-k-coral-deep border-k-coral/35 hover:bg-k-coral hover:text-white'
                              : 'bg-k-surface text-k-slate border-transparent hover:bg-gray-200/80'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums leading-none ${
                            isActive ? 'bg-white/25 text-white' : 'bg-white text-k-ink'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-xs text-k-muted pt-2 border-t border-k-border">
                  <span>
                    แสดง{' '}
                    <span className="font-extrabold text-k-ink tabular-nums">
                      {filteredAppointments.length}
                    </span>{' '}
                    จากทั้งหมด{' '}
                    <span className="font-extrabold text-k-ink tabular-nums">
                      {appointments.length}
                    </span>{' '}
                    รายการ
                  </span>

                  {hasActiveFilterOrSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilter('all');
                        setSearchQuery('');
                      }}
                      className="text-k-blue-deep font-extrabold hover:underline inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> ล้างตัวกรอง
                    </button>
                  )}
                </div>
              </div>

              {/* Appointments List */}
              {loadingData ? (
                <div className="bg-white rounded-squircle-lg p-12 flex flex-col items-center justify-center gap-2.5 border-2 border-k-border">
                  <Loader2 className="w-6 h-6 animate-spin text-k-blue" />
                  <span className="text-xs font-bold text-k-muted">กำลังโหลดรายการนัดหมาย...</span>
                </div>
              ) : appointments.length === 0 ? (
                <div className="bg-white rounded-squircle-lg p-10 text-center border-2 border-k-border space-y-3">
                  <div className="flex justify-center">
                    <Mascot color="mint" size={84} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-k-ink">ยังไม่มีรายการนัดหมายในระบบ</p>
                    <p className="text-xs text-k-muted">
                      เมื่อนักศึกษาหรือบุคลากรส่งคำขอนัดหมาย รายการจะแสดงที่นี่ทันที
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => fetchAppointments(false)}>
                    <RefreshCw className="w-3.5 h-3.5" /> รีเฟรชข้อมูล
                  </Button>
                </div>
              ) : filteredAppointments.length === 0 ? (
                <div className="bg-white rounded-squircle-lg p-10 text-center border-2 border-k-border space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-k-surface text-k-muted mx-auto flex items-center justify-center">
                    <Search className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-k-ink">ไม่พบรายการที่ตรงกับเงื่อนไข</p>
                    <p className="text-xs text-k-muted">
                      ลองเปลี่ยนแถบสถานะหรือล้างคำค้นหาเพื่อดูรายการทั้งหมด
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFilter('all');
                      setSearchQuery('');
                    }}
                  >
                    แสดงนัดหมายทั้งหมด
                  </Button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredAppointments.map((appt) => {
                    const meta = statusMeta[appt.status] || statusMeta.pending;
                    const isUpdating = updatingId === appt.id;
                    const isActiveHighRisk =
                      appt.is_high_risk &&
                      appt.status !== 'completed' &&
                      appt.status !== 'cancelled';
                    const isConfirmingDelete = confirmDeleteId === appt.id;
                    const confirmedTimeStr = formatShortTime(appt.confirmed_at);

                    return (
                      <article
                        key={appt.id}
                        className={`bg-white rounded-squircle border-2 shadow-card-clean overflow-hidden flex transition-all ${
                          isActiveHighRisk ? 'border-k-coral' : 'border-k-border'
                        }`}
                      >
                        {/* Left Priority / Status Bar */}
                        <div
                          className={`w-2 shrink-0 ${isActiveHighRisk ? 'bg-k-coral' : meta.bar}`}
                        />

                        <div className="flex-1 min-w-0">
                          {/* Card Top Row */}
                          <div
                            className={`px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b ${
                              isActiveHighRisk
                                ? 'bg-k-coral-soft border-k-coral/25'
                                : 'border-k-border'
                            }`}
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-extrabold text-k-ink bg-white border border-k-border px-2.5 py-0.5 rounded-lg tabular-nums">
                                {appt.ref_code}
                              </span>

                              {appt.is_high_risk && (
                                <span
                                  className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 ${
                                    isActiveHighRisk
                                      ? 'bg-k-coral text-white'
                                      : 'bg-k-coral-soft text-k-coral-deep'
                                  }`}
                                >
                                  <AlertTriangle className="w-3 h-3" /> เคสเร่งด่วน
                                </span>
                              )}

                              <span
                                className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 ${meta.bg} ${meta.text}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                                {meta.label}
                              </span>

                              {appt.confirmed_via === 'line' &&
                                (appt.status === 'confirmed' || appt.status === 'completed') && (
                                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#06C755] text-white inline-flex items-center gap-1 shadow-2xs">
                                    <CheckCircle2 className="w-3 h-3" />
                                    ยืนยันผ่าน LINE{confirmedTimeStr ? ` (${confirmedTimeStr} น.)` : ''}
                                  </span>
                                )}

                              {appt.line_user_id && appt.confirmed_via !== 'line' && (
                                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-k-mint-soft text-k-mint-deep inline-flex items-center gap-1">
                                  <MessageCircle className="w-3 h-3" /> เชื่อม LINE
                                </span>
                              )}

                              {appt.is_reminded && (
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-k-yellow-soft text-k-yellow-deep inline-flex items-center gap-1">
                                  <Bell className="w-3 h-3" /> เตือน 08:30 แล้ว
                                </span>
                              )}

                              {evaluationsMap[appt.id] && (
                                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#FFF4D2] text-[#B4730A] border border-[#F2C94C]/50 inline-flex items-center gap-1">
                                  <Star className="w-3 h-3 fill-[#F2A91B] text-[#F2A91B]" /> ประเมิน{' '}
                                  {evaluationsMap[appt.id].score}/5
                                </span>
                              )}
                            </div>

                            <span className="text-[10px] font-semibold text-k-muted tabular-nums">
                              ส่งคำขอ:{' '}
                              {new Date(appt.created_at).toLocaleString('th-TH', {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })}
                            </span>
                          </div>

                          {/* Card Details & Actions */}
                          <div className="p-4 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                              <div className="flex flex-wrap items-center gap-2 text-k-ink">
                                <span className="inline-flex items-center gap-1.5 font-extrabold">
                                  <Calendar className="w-4 h-4 text-k-blue shrink-0" />
                                  {appt.appointment_date}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-k-surface text-k-ink font-bold">
                                  <Clock className="w-3.5 h-3.5 text-k-mint-deep shrink-0" />
                                  {appt.time_slot}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-k-ink">
                                <User className="w-4 h-4 text-k-mint-deep shrink-0" />
                                <span>
                                  นามแฝง: <span className="font-extrabold">{appt.nickname}</span>
                                </span>
                                <span
                                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                    appt.user_role === 'staff'
                                      ? 'bg-k-blue-soft text-k-blue-deep'
                                      : 'bg-k-mint-soft text-k-mint-deep'
                                  }`}
                                >
                                  {appt.user_role === 'staff' ? 'บุคลากร' : 'นักศึกษา'}
                                </span>
                                {appt.visit_history && (
                                  <span
                                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                                      appt.visit_history === 'returning'
                                        ? 'bg-k-yellow-soft text-k-yellow-deep'
                                        : 'bg-k-surface text-k-slate border border-k-border'
                                    }`}
                                  >
                                    <History className="w-2.5 h-2.5" />
                                    {appt.visit_history === 'returning'
                                      ? 'เคยรับบริการแล้ว'
                                      : 'ครั้งแรก'}
                                  </span>
                                )}
                              </div>
                            </div>

                            {appt.affiliation && (
                              <div className="flex flex-wrap items-center gap-2 text-xs text-k-slate bg-k-cream/75 px-3 py-2 rounded-xl border border-k-border">
                                {appt.user_role === 'staff' ? (
                                  <Briefcase className="w-3.5 h-3.5 text-k-blue shrink-0" />
                                ) : (
                                  <GraduationCap className="w-3.5 h-3.5 text-k-mint-deep shrink-0" />
                                )}
                                <span className="font-bold text-k-ink">
                                  {appt.affiliation}
                                  {appt.year_level ? ` (${appt.year_level})` : ''}
                                </span>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-k-border text-k-slate">
                                  {appt.preferred_language === 'en' ? 'English' : 'ภาษาไทย'}
                                </span>
                              </div>
                            )}

                            {/* Contact Strip with 1-Click Copy */}
                            <div className="flex items-center justify-between gap-2 bg-k-surface px-3.5 py-2.5 rounded-2xl border border-k-border text-xs">
                              <div className="flex items-center gap-2 text-k-ink min-w-0">
                                <Phone className="w-3.5 h-3.5 text-k-blue shrink-0" />
                                <span className="truncate font-semibold">ติดต่อ: {appt.contact}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyContact(appt.id, appt.contact)}
                                className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1 shrink-0 transition-colors ${
                                  copiedId === appt.id
                                    ? 'bg-k-mint text-white'
                                    : 'bg-white text-k-ink border border-k-border hover:border-k-ink/40'
                                }`}
                              >
                                {copiedId === appt.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" /> คัดลอกแล้ว
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" /> คัดลอก
                                  </>
                                )}
                              </button>
                            </div>

                            {appt.note && (
                              <div className="text-xs text-k-slate bg-k-yellow-soft/60 p-3 rounded-2xl border border-k-yellow/35 leading-relaxed flex items-start gap-2">
                                <MessageSquareText className="w-4 h-4 text-k-yellow-deep shrink-0 mt-0.5" />
                                <div>
                                  <span className="font-extrabold text-k-ink">ข้อความเบื้องต้น: </span>
                                  <span className="font-medium whitespace-pre-line">{appt.note}</span>
                                </div>
                              </div>
                            )}

                            {/* Confidential Staff Clinical Visit Note (PDPA Staff-Only) */}
                            {visitNotesMap[appt.id] && (
                              <div className="text-xs text-k-ink bg-k-blue-soft/60 p-3 rounded-2xl border border-k-blue/30 leading-relaxed space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-extrabold text-k-blue-deep inline-flex items-center gap-1.5">
                                    <FileText className="w-3.5 h-3.5" /> บันทึกการตรวจ (ความลับเฉพาะเจ้าหน้าที่)
                                  </span>
                                  {visitNotesMap[appt.id].next_appointment_summary && (
                                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white text-k-blue-deep border border-k-blue/30">
                                      นัดต่อ: {visitNotesMap[appt.id].next_appointment_summary}
                                    </span>
                                  )}
                                </div>
                                <p className="text-k-slate font-medium whitespace-pre-line">
                                  {visitNotesMap[appt.id].note_detail}
                                </p>
                              </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-k-border">
                              {appt.status === 'pending' && (
                                <>
                                  {appt.line_user_id && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={isUpdating}
                                      onClick={() => handleSendLineReminder(appt)}
                                      className="text-k-yellow-deep border-k-yellow/50 hover:bg-k-yellow-soft"
                                    >
                                      <Bell className="w-3.5 h-3.5" /> ส่งเตือน 08:30 (LINE)
                                    </Button>
                                  )}
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    disabled={isUpdating}
                                    onClick={() => handleUpdateStatus(appt.id, 'confirmed')}
                                  >
                                    {isUpdating ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    )}{' '}
                                    ยืนยันนัด
                                  </Button>
                                  <Button
                                    variant="blue"
                                    size="sm"
                                    disabled={isUpdating}
                                    onClick={() => openCompleteVisitModal(appt)}
                                  >
                                    <FileText className="w-3.5 h-3.5" /> บันทึกและจบการตรวจ
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isUpdating}
                                    onClick={() => handleUpdateStatus(appt.id, 'cancelled')}
                                    className="text-k-coral-deep border-k-coral/35 hover:bg-k-coral-soft"
                                  >
                                    <XCircle className="w-3.5 h-3.5" /> ยกเลิกคิว
                                  </Button>
                                </>
                              )}

                              {appt.status === 'confirmed' && (
                                <>
                                  <Button
                                    variant="blue"
                                    size="sm"
                                    disabled={isUpdating}
                                    onClick={() => openCompleteVisitModal(appt)}
                                  >
                                    {isUpdating ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    )}{' '}
                                    บันทึกและจบการตรวจ
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isUpdating}
                                    onClick={() => handleUpdateStatus(appt.id, 'cancelled')}
                                    className="text-k-coral-deep border-k-coral/35 hover:bg-k-coral-soft"
                                  >
                                    <XCircle className="w-3.5 h-3.5" /> ยกเลิกคิว
                                  </Button>
                                </>
                              )}

                              {(appt.status === 'completed' || appt.status === 'cancelled') && (
                                <>
                                  {isConfirmingDelete ? (
                                    <div className="flex flex-wrap items-center gap-2 bg-k-coral-soft border border-k-coral/35 px-3 py-1.5 rounded-full">
                                      <span className="text-[11px] font-extrabold text-k-coral-deep flex items-center gap-1">
                                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> ยืนยันลบถาวร?
                                      </span>
                                      <Button
                                        variant="coral"
                                        size="sm"
                                        disabled={isUpdating}
                                        onClick={() => handleDelete(appt.id)}
                                      >
                                        {isUpdating ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                          <Trash2 className="w-3.5 h-3.5" />
                                        )}{' '}
                                        ยืนยันลบ
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        disabled={isUpdating}
                                        onClick={() => setConfirmDeleteId(null)}
                                      >
                                        ยกเลิก
                                      </Button>
                                    </div>
                                  ) : (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      disabled={isUpdating}
                                      onClick={() => setConfirmDeleteId(appt.id)}
                                      className="text-k-muted hover:text-k-coral-deep hover:bg-k-coral-soft"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> ลบรายการ
                                    </Button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Flow 3: Post-Visit Completion & Follow-Up Booking Modal (Rendered via Portal so backdrop blur covers 100% viewport) */}
      {completingAppt &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="complete-visit-title"
            className="fixed inset-0 z-[80] m-0 bg-k-ink/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
            onClick={() => !submittingVisit && setCompletingAppt(null)}
          >
            <form
              onSubmit={handleCompleteVisitSubmit}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-squircle-lg max-w-lg w-full max-h-[88vh] shadow-2xl border-2 border-k-border overflow-hidden flex flex-col"
            >
              {/* Fixed Clean Header */}
              <div className="px-6 py-4 flex items-start justify-between gap-3 border-b border-k-border bg-white shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-k-mint-soft text-k-mint-deep flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 id="complete-visit-title" className="text-base font-extrabold text-k-ink leading-snug">
                      บันทึกการตรวจและจบการรับบริการ
                    </h3>
                    <p className="text-xs text-k-slate font-semibold">
                      {completingAppt.ref_code} • คุณ{completingAppt.nickname} ({completingAppt.appointment_date})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={submittingVisit}
                  onClick={() => setCompletingAppt(null)}
                  aria-label="ปิดหน้าต่าง"
                  className="w-8 h-8 rounded-full bg-k-surface text-k-ink flex items-center justify-center hover:bg-k-border/60 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Inner Body with Sleek Inset Scrollbar */}
              <div className="flex-1 overflow-y-auto modal-scrollbar px-6 py-5 space-y-4">
                {/* Section 1: Confidential Clinical/Visit Note */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="visit-note-textarea"
                      className="text-xs font-extrabold text-k-ink flex items-center gap-1.5"
                    >
                      <ShieldCheck className="w-4 h-4 text-k-blue" /> บันทึกรายละเอียดการตรวจ (ความลับเฉพาะเจ้าหน้าที่)
                    </label>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-k-blue-soft text-k-blue-deep shrink-0">
                      ไม่ส่งเข้า LINE
                    </span>
                  </div>
                  <textarea
                    id="visit-note-textarea"
                    rows={4}
                    value={visitNoteInput}
                    onChange={(e) => setVisitNoteInput(e.target.value)}
                    placeholder="บันทึกรายละเอียดการให้คำปรึกษา แผนการดูแล หรือข้อสังเกตทางคลินิก (เก็บเป็นความลับในตาราง visit_notes เฉพาะเจ้าหน้าที่ที่ล็อกอินเท่านั้น)..."
                    className="w-full p-3.5 rounded-2xl border-2 border-k-border bg-k-surface text-xs font-medium text-k-ink placeholder:text-k-muted focus:bg-white focus:border-k-blue focus:outline-none resize-none leading-relaxed"
                  />
                </div>

                {/* Section 2: Optional Next Follow-Up Appointment (Mon-Wed ONLY) */}
                <div className="rounded-2xl bg-k-cream/85 border-2 border-k-border p-4 space-y-3.5">
                  <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
                    <div className="flex items-center gap-2">
                      <CalendarPlus className="w-4 h-4 text-k-blue shrink-0" />
                      <div>
                        <span className="text-xs font-extrabold text-k-ink block">
                          สร้างนัดหมายครั้งถัดไป (Follow-up)
                        </span>
                        <span className="text-[11px] text-k-slate font-medium">
                          หากเปิดไว้ ระบบจะสร้างคิวใหม่ให้อัตโนมัติและแจ้งวันนัดต่อในการ์ด LINE ด้วย
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={hasNextAppt}
                      onChange={(e) => setHasNextAppt(e.target.checked)}
                      className="w-5 h-5 accent-[#1EC98F] rounded shrink-0"
                    />
                  </label>

                  {hasNextAppt && (
                    <div className="space-y-3 pt-3 border-t border-k-border animate-fadeIn">
                      <div>
                        <span className="text-xs font-extrabold text-k-ink block mb-1.5">
                          เลือกวันที่นัดครั้งถัดไป (วัน/เดือน/ปี พ.ศ.) — {CLINIC_SERVICE_DAYS_LABEL}
                        </span>
                        <ThaiDateInputButton
                          valueIso={nextApptIso}
                          onChangeIso={setNextApptIso}
                          onlyServiceDays
                          allowToday={false}
                          closedDatesMap={closedDatesMap}
                          disableClosedDates
                          error={!isNextApptValidDay || Boolean(closedDatesMap[nextApptIso])}
                          title="เลือกวันที่นัดครั้งถัดไป (วัน/เดือน/ปี พ.ศ.)"
                          subtitle="เลือกได้เฉพาะวันจันทร์ / อังคาร / พุธ (ไม่รวมวันหยุด)"
                        />
                        {(!isNextApptValidDay || closedDatesMap[nextApptIso]) && (
                          <p className="text-[11px] text-k-coral-deep font-bold mt-1 flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />{' '}
                            {closedDatesMap[nextApptIso]
                              ? `วันที่เลือกเป็นวันปิดให้บริการ (${closedDatesMap[nextApptIso]})`
                              : 'ศูนย์ศุภรเปิดเฉพาะวันจันทร์ / อังคาร / พุธ เท่านั้นครับ'}
                          </p>
                        )}
                      </div>

                      <div>
                        <span className="text-xs font-extrabold text-k-ink block mb-1.5">
                          เลือกช่วงเวลานัดต่อ ({CLINIC_SERVICE_HOURS_LABEL})
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          {ALL_SERVICE_SLOTS.map((slot) => {
                            const selected = nextApptSlot === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => setNextApptSlot(slot)}
                                className={`py-2 px-3 rounded-xl text-xs font-extrabold border-2 transition-all ${
                                  selected
                                    ? 'bg-k-blue text-white border-k-blue shadow-xs'
                                    : 'bg-white text-k-ink border-k-border hover:border-k-blue/50'
                                }`}
                              >
                                {slot} น.
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Info Box about instant LINE Card #3 Push */}
                <div className="rounded-2xl bg-k-mint-soft border border-k-mint/40 p-3.5 flex items-start gap-2.5 text-xs text-k-mint-deep">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-extrabold">
                      {completingAppt.line_user_id
                        ? 'พร้อมส่งการ์ด LINE สรุปหลังตรวจ + แบบประเมินน้องฟุกุ 5 ระดับทันที'
                        : 'นัดหมายนี้ยังไม่ได้เชื่อม LINE User ID (จะบันทึกเฉพาะฐานข้อมูล)'}
                    </p>
                    <p className="text-[11px] font-medium text-k-ink/75">
                      ทันทีที่กดยืนยัน ระบบจะเปลี่ยนสถานะเป็นเสร็จสิ้น{hasNextAppt ? ' สร้างคิวนัดครั้งถัดไป' : ''} และส่งการ์ดขอบคุณพร้อมไอคอนน้องฟุกุ 1–5 ให้ผู้รับบริการกดประเมินในแชท LINE ได้ทันที
                    </p>
                  </div>
                </div>
              </div>

              {/* Fixed Clean Action Footer */}
              <div className="px-6 py-4 border-t border-k-border bg-white grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  fullWidth
                  disabled={submittingVisit}
                  onClick={() => setCompletingAppt(null)}
                >
                  ยกเลิก
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  fullWidth
                  disabled={submittingVisit || !isNextApptValidDay}
                >
                  {submittingVisit ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> กำลังบันทึกและส่ง LINE...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> ยืนยันจบการตรวจและส่งการ์ด
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
