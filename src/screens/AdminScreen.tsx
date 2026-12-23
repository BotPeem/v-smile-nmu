import React, { useState, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import { LineFlexPreview } from '../components/LineFlexPreview';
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
} from 'lucide-react';

interface AdminScreenProps {
  onBack: () => void;
}

type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rescheduled';

interface AppointmentRecord {
  id: string;
  ref_code: string;
  channel: string;
  appointment_date: string;
  appointment_date_iso?: string | null;
  time_slot: string;
  nickname: string;
  contact: string;
  affiliation?: string;
  year_level?: string;
  preferred_language?: string;
  note: string;
  is_high_risk: boolean;
  line_user_id?: string | null;
  is_reminded?: boolean;
  is_evaluated?: boolean;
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

const CLINIC_LOCATION = 'ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช';
const DAILY_SLOT_CAPACITY = 4;
const FOLLOWUP_SLOTS = ['09:00 - 10:00', '10:30 - 11:30', '13:30 - 14:30', '15:00 - 16:00'];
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

function getDefaultFollowUpIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  // Shift weekend forward to Monday
  if (d.getDay() === 6) d.setDate(d.getDate() + 2);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function AdminScreen({ onBack }: AdminScreenProps) {
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [visitNotesMap, setVisitNotesMap] = useState<Record<string, VisitNoteRecord>>({});
  const [evaluationsMap, setEvaluationsMap] = useState<Record<string, EvaluationRecord>>({});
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

  // Flow 3: Post-Visit Completion Modal state
  const [completingAppt, setCompletingAppt] = useState<AppointmentRecord | null>(null);
  const [visitNoteInput, setVisitNoteInput] = useState('');
  const [hasNextAppt, setHasNextAppt] = useState(false);
  const [nextApptIso, setNextApptIso] = useState(getDefaultFollowUpIso);
  const [nextApptSlot, setNextApptSlot] = useState(FOLLOWUP_SLOTS[0]);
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

  const fetchAppointments = async () => {
    if (!supabase || !sessionEmail) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .order('is_high_risk', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      setAppointments((data as AppointmentRecord[]) || []);

      // Fetch confidential visit notes & 5-level LINE evaluations (gracefully ignore if tables not created yet)
      const [notesRes, evalsRes] = await Promise.all([
        supabase.from('visit_notes').select('*').order('created_at', { ascending: false }),
        supabase.from('evaluations').select('*'),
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

      setLastUpdated(
        new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลนัดหมายได้');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (sessionEmail) {
      fetchAppointments();
    }
  }, [sessionEmail]);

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
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw new Error(error.message);
      setAppointments((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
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

  const openCompleteVisitModal = (appt: AppointmentRecord) => {
    setCompletingAppt(appt);
    setVisitNoteInput(visitNotesMap[appt.id]?.note_detail || '');
    setHasNextAppt(false);
    setNextApptIso(getDefaultFollowUpIso());
    setNextApptSlot(FOLLOWUP_SLOTS[0]);
    setDataError(null);
  };

  // Flow 3: Save clinical note + optional follow-up booking + trigger LINE Card #3 (Post-Visit & 5-Level Rating)
  const handleCompleteVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !completingAppt) return;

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
            }
          }
        } catch {
          // Local dev without Vercel API — fallback to direct Supabase update below
        }
      }

      if (!handledViaApi) {
        // Direct Supabase fallback (updates status, saves visit note & creates follow-up booking)
        let nextBookingId: string | null = null;
        if (nextAppointmentPayload) {
          const nextRefCode = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
          const { data: createdNext } = await supabase
            .from('appointments')
            .insert([
              {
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
              },
            ])
            .select()
            .single();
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
      await fetchAppointments();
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
      'นามแฝง',
      'ติดต่อ',
      'เร่งด่วน',
      'สถานะ',
      'บันทึกเบื้องต้น',
      'เวลาที่ส่งคำขอ',
    ];
    const rows = filteredAppointments.map((a) => [
      a.ref_code,
      a.appointment_date,
      a.time_slot,
      `"${(a.nickname || '').replace(/"/g, '""')}"`,
      `"${(a.contact || '').replace(/"/g, '""')}"`,
      a.is_high_risk ? 'เร่งด่วน (High Risk)' : 'ปกติ',
      a.status,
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
    const map: Record<string, { count: number; hasUrgent: boolean }> = {};
    appointments
      .filter((a) => a.status === 'pending' || a.status === 'confirmed')
      .forEach((a) => {
        if (!map[a.appointment_date]) {
          map[a.appointment_date] = { count: 0, hasUrgent: false };
        }
        map[a.appointment_date].count += 1;
        if (a.is_high_risk) {
          map[a.appointment_date].hasUrgent = true;
        }
      });
    return Object.entries(map);
  }, [appointments]);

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
          (item.note || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [appointments, filter, searchQuery]);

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
                <Lock className="w-3.5 h-3.5" /> เจ้าหน้าที่ศูนย์ศุภระ NMU-Smile
              </div>

              <div className="space-y-1">
                <h1 className="text-xl font-extrabold text-k-ink tracking-tight">
                  เข้าสู่ระบบจัดการนัดหมาย
                </h1>
                <p className="text-xs text-k-slate leading-relaxed font-medium">
                  ลงชื่อเข้าใช้ด้วยบัญชีนักจิตวิทยาหรือเจ้าหน้าที่ เพื่อดูแลและยืนยันคิวรับคำปรึกษา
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
                <span>ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ</span>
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
                {showLinePreview ? 'ซ่อนตัวอย่างการ์ด LINE OA' : 'ดูตัวอย่างการ์ดข้อความ LINE OA (3 แบบ)'}
              </button>
            </div>
          </div>
        </div>

        {showLinePreview && (
          <div className="w-full max-w-2xl self-center animate-fadeIn">
            <LineFlexPreview compact />
          </div>
        )}
      </div>
    );
  }

  // AUTHENTICATED COUNSELOR WORKSPACE VIEW
  const hasActiveFilterOrSearch = filter !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-28 lg:pb-16 pt-2 space-y-6">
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
              ระบบจัดการนัดหมาย NMU-Smile
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-white/85">
              <span className="inline-flex items-center gap-1 font-semibold truncate">
                <ShieldCheck className="w-3.5 h-3.5 text-k-yellow shrink-0" />
                {sessionEmail}
              </span>
              {lastUpdated && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 shrink-0" /> อัปเดต {lastUpdated} น.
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
            {showLinePreview ? 'ซ่อนตัวอย่างการ์ด LINE' : 'ตัวอย่างการ์ด LINE OA'}
          </button>
          <button
            type="button"
            onClick={fetchAppointments}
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
            <Download className="w-3.5 h-3.5" /> Export CSV ({filteredAppointments.length})
          </Button>
          <Button variant="coral" size="sm" onClick={handleLogout}>
            <LogOut className="w-3.5 h-3.5" /> ออกจากระบบ
          </Button>
        </div>
      </div>

      {/* Collapsible Interactive LINE OA Flex Card Preview */}
      {showLinePreview && (
        <div className="animate-fadeIn">
          <LineFlexPreview />
        </div>
      )}

      {/* Action Success Toast */}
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

      {/* 2. Interactive Colorful KPI Summary Cards */}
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
          <p className="text-[11px] text-k-muted mt-0.5 font-medium">รอเจ้าหน้าที่ติดต่อกลับ</p>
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
          <p className="text-[11px] text-k-muted mt-0.5 font-medium">พร้อมรับคำปรึกษา ณ ศูนย์</p>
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

      {/* 3. Active Schedule Sidebar + Appointment Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Daily Schedule Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-5 rounded-squircle-lg border-2 border-k-border shadow-card-clean space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-k-ink flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-k-blue" /> คิวนัดหมายรายวัน
              </h2>
              <span className="text-[11px] font-bold text-k-muted">ที่ยังเปิดอยู่</span>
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
                  const fillPercent = Math.min(100, Math.round((info.count / DAILY_SLOT_CAPACITY) * 100));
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
                          {info.count} / {DAILY_SLOT_CAPACITY} คิว
                        </span>
                      </div>

                      <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            info.count >= DAILY_SLOT_CAPACITY ? 'bg-k-coral' : 'bg-k-blue'
                          }`}
                          style={{ width: `${fillPercent}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-3 border-t border-k-border flex items-start gap-2 text-[11px] text-k-slate font-semibold">
              <MapPin className="w-3.5 h-3.5 text-k-mint-deep shrink-0 mt-0.5" />
              <a
                href="https://maps.app.goo.gl/X3fiPzpkw4ECQNEUA"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-k-blue hover:underline transition-colors"
              >
                {CLINIC_LOCATION}
              </a>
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
                placeholder="ค้นหารหัส BK-..., นามแฝง, เบอร์โทรศัพท์, วันที่ หรือบันทึก..."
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
              <Button variant="outline" size="sm" onClick={fetchAppointments}>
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
                const meta = statusMeta[appt.status];
                const isUpdating = updatingId === appt.id;
                const isActiveHighRisk =
                  appt.is_high_risk && appt.status !== 'completed' && appt.status !== 'cancelled';
                const isConfirmingDelete = confirmDeleteId === appt.id;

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
                        <div className="flex flex-wrap items-center gap-2">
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

                          {appt.line_user_id && (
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

                          <div className="flex items-center gap-2 text-k-ink">
                            <User className="w-4 h-4 text-k-mint-deep shrink-0" />
                            <span>
                              นามแฝง: <span className="font-extrabold">{appt.nickname}</span>
                            </span>
                          </div>
                        </div>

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
      {/* Flow 3: Post-Visit Completion & Follow-Up Booking Modal */}
      {completingAppt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="complete-visit-title"
          className="fixed inset-0 z-[60] bg-k-ink/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !submittingVisit && setCompletingAppt(null)}
        >
          <form
            onSubmit={handleCompleteVisitSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-squircle-lg max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl border-2 border-k-border space-y-5"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-k-border">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-k-mint-soft text-k-mint-deep flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="complete-visit-title" className="text-base font-extrabold text-k-ink">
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
                className="w-8 h-8 rounded-full bg-k-surface text-k-ink flex items-center justify-center hover:bg-k-border/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Section 1: Confidential Clinical/Visit Note */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="visit-note-textarea"
                  className="text-xs font-extrabold text-k-ink flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4 text-k-blue" /> บันทึกรายละเอียดการตรวจ (ความลับเฉพาะเจ้าหน้าที่)
                </label>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-k-blue-soft text-k-blue-deep">
                  ไม่ส่งเข้า LINE
                </span>
              </div>
              <textarea
                id="visit-note-textarea"
                rows={4}
                value={visitNoteInput}
                onChange={(e) => setVisitNoteInput(e.target.value)}
                placeholder="บันทึกรายละเอียดการให้คำปรึกษา แผนการดูแล หรือข้อสังเกตทางคลินิก (เก็บเป็นความลับในตาราง visit_notes เฉพาะเจ้าหน้าที่ที่ล็อกอินเท่านั้น)..."
                className="w-full p-3.5 rounded-2xl border-2 border-k-border bg-k-surface text-xs font-medium text-k-ink placeholder:text-k-muted focus:bg-white focus:border-k-blue focus:outline-none resize-none"
              />
            </div>

            {/* Section 2: Optional Next Follow-Up Appointment */}
            <div className="rounded-2xl bg-k-cream/85 border-2 border-k-border p-4 space-y-3.5">
              <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
                <div className="flex items-center gap-2">
                  <CalendarPlus className="w-4 h-4 text-k-blue" />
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
                    <label
                      htmlFor="next-appt-date"
                      className="text-xs font-extrabold text-k-ink block mb-1.5"
                    >
                      เลือกวันที่นัดครั้งถัดไป ({formatIsoToThaiDisplay(nextApptIso)})
                    </label>
                    <input
                      id="next-appt-date"
                      type="date"
                      value={nextApptIso}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setNextApptIso(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-k-border bg-white text-xs font-bold text-k-ink focus:border-k-blue focus:outline-none"
                    />
                  </div>

                  <div>
                    <span className="text-xs font-extrabold text-k-ink block mb-1.5">
                      เลือกช่วงเวลานัดต่อ
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {FOLLOWUP_SLOTS.map((slot) => {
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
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
                disabled={submittingVisit}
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
        </div>
      )}
    </div>
  );
}
