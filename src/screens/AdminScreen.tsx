import React, { useState, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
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
} from 'lucide-react';

interface AdminScreenProps {
  onBack: () => void;
}

type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

interface AppointmentRecord {
  id: string;
  ref_code: string;
  channel: string;
  appointment_date: string;
  time_slot: string;
  nickname: string;
  contact: string;
  note: string;
  is_high_risk: boolean;
  status: AppointmentStatus;
  created_at: string;
}

type FilterType = 'all' | 'high_risk' | AppointmentStatus;

const CLINIC_LOCATION = 'ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช';
const DAILY_SLOT_CAPACITY = 4;

export function AdminScreen({ onBack }: AdminScreenProps) {
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Appointments state
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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

  // Load appointments once logged in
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
    link.download = `V-Smile-Appointments-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Statistics & per-tab counts
  const stats = useMemo(() => {
    return {
      total: appointments.length,
      pending: appointments.filter((a) => a.status === 'pending').length,
      confirmed: appointments.filter((a) => a.status === 'confirmed').length,
      completed: appointments.filter((a) => a.status === 'completed').length,
      cancelled: appointments.filter((a) => a.status === 'cancelled').length,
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
    }),
    [stats]
  );

  // Daily occupancy summary (active appointments)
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

  // Filtered appointments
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
      bg: 'bg-v-sky/45 dark:bg-sky-500/20',
      text: 'text-v-blue dark:text-sky-300',
      dot: 'bg-v-blue dark:bg-sky-300',
      bar: 'bg-v-blue dark:bg-sky-400',
    },
    confirmed: {
      label: 'ยืนยันคิวแล้ว',
      bg: 'bg-v-pastel-mint/85 dark:bg-emerald-500/20',
      text: 'text-v-mint dark:text-emerald-300',
      dot: 'bg-v-mint dark:bg-emerald-300',
      bar: 'bg-v-mint dark:bg-emerald-400',
    },
    completed: {
      label: 'เสร็จสิ้น',
      bg: 'bg-slate-100 dark:bg-slate-600/35',
      text: 'text-v-slate dark:text-slate-300',
      dot: 'bg-slate-400 dark:bg-slate-400',
      bar: 'bg-slate-300 dark:bg-slate-600',
    },
    cancelled: {
      label: 'ยกเลิกแล้ว',
      bg: 'bg-v-pastel-rose/75 dark:bg-rose-500/20',
      text: 'text-v-rose dark:text-rose-300',
      dot: 'bg-v-rose dark:bg-rose-300',
      bar: 'bg-slate-300 dark:bg-slate-600',
    },
  };

  if (checkingAuth) {
    return (
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-v-blue dark:text-sky-300" />
        <span className="text-xs font-medium text-v-slate-muted dark:text-slate-400">
          กำลังตรวจสอบสิทธิ์เจ้าหน้าที่...
        </span>
      </div>
    );
  }

  // LOGIN VIEW (When not authenticated)
  if (!sessionEmail) {
    return (
      <div className="w-full max-w-md mx-auto flex flex-col space-y-5 pb-24 lg:pb-10 pt-4 md:pt-8 px-4 animate-fadeIn">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="กลับหน้าหลัก"
            className="w-10 h-10 rounded-full bg-white dark:bg-v-night-surface border border-slate-200 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-v-night-elevated active:scale-95 transition-all shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-v-night-surface border border-slate-200/80 dark:border-v-night-border text-xs font-bold text-v-blue dark:text-sky-300 shadow-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300" /> Staff Portal
          </span>

          <div className="w-10" />
        </div>

        {/* Polished Staff Login Card */}
        <div className="bg-white dark:bg-v-night-surface rounded-squircle-lg border border-slate-100 dark:border-v-night-border shadow-cute dark:shadow-cute-night overflow-hidden transition-colors">
          {/* Warm Accent Header Strip */}
          <div className="h-1.5 w-full bg-gradient-to-r from-v-blue via-sky-400 to-v-mint" />

          <div className="p-6 md:p-7 space-y-5">
            <div className="text-center space-y-2.5">
              <div className="flex justify-center">
                <Mascot state="listening" size={88} />
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-v-sky/40 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 text-[11px] font-bold border border-v-blue/15 dark:border-sky-400/25">
                <Lock className="w-3.5 h-3.5" /> เจ้าหน้าที่ศูนย์ศุภระ NMU
              </div>

              <div className="space-y-1">
                <h2 className="text-lg md:text-xl font-bold text-v-slate-dark dark:text-[#FFFBF2] tracking-tight">
                  เข้าสู่ระบบจัดการนัดหมาย
                </h2>
                <p className="text-xs text-v-slate dark:text-slate-300 leading-relaxed">
                  ลงชื่อเข้าใช้ด้วยบัญชีนักจิตวิทยาหรือเจ้าหน้าที่ เพื่อดูแลและยืนยันคิวรับคำปรึกษา
                </p>
              </div>
            </div>

            {!isSupabaseConfigured ? (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-xs text-rose-700 dark:text-rose-200 space-y-1.5">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> ยังไม่ได้เชื่อมต่อระบบยืนยันตัวตน
                </p>
                <p className="leading-relaxed">
                  กรุณาตั้งค่าการเชื่อมต่อฐานข้อมูล Supabase (VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY) เพื่อเปิดใช้งานระบบจัดการสำหรับเจ้าหน้าที่ครับ
                </p>
              </div>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                {/* Email Field */}
                <div>
                  <label
                    htmlFor="staff-email"
                    className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] block mb-1.5"
                  >
                    อีเมลเจ้าหน้าที่
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="staff-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staff@nmu.ac.th"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-v-night-border bg-slate-50/70 dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-v-night-elevated focus:border-v-blue dark:focus:border-sky-400 focus:ring-2 focus:ring-v-sky/50 dark:focus:ring-sky-400/20 transition-all"
                    />
                  </div>
                </div>

                {/* Password Field with Show/Hide Toggle */}
                <div>
                  <label
                    htmlFor="staff-password"
                    className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] block mb-1.5"
                  >
                    รหัสผ่าน
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="staff-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="กรอกรหัสผ่านของคุณ"
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 dark:border-v-night-border bg-slate-50/70 dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-v-night-elevated focus:border-v-blue dark:focus:border-sky-400 focus:ring-2 focus:ring-v-sky/50 dark:focus:ring-sky-400/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-v-blue dark:hover:text-sky-300 hover:bg-slate-200/60 dark:hover:bg-v-night-border/60 absolute right-1.5 top-1/2 -translate-y-1/2 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-xs text-v-rose dark:text-rose-200 font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <Button type="submit" variant="primary" size="lg" fullWidth disabled={loginLoading}>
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
              </form>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-v-night-border text-center space-y-1">
              <p className="text-[11px] text-v-slate-muted dark:text-slate-400 flex items-center justify-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-v-blue dark:text-sky-300 shrink-0" />
                <span>ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ</span>
              </p>
              <p className="text-[10px] text-v-slate-muted dark:text-slate-400">
                จำกัดการเข้าถึงเฉพาะเจ้าหน้าที่ที่ได้รับสิทธิ์ตามนโยบาย PDPA
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // AUTHENTICATED COUNSELOR WORKSPACE VIEW
  const hasActiveFilterOrSearch = filter !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="w-full flex flex-col space-y-5 pb-24 lg:pb-10 pt-3 md:pt-5 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Counselor Workspace Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-v-night-surface p-4 md:p-5 rounded-squircle border border-slate-100 dark:border-v-night-border shadow-card transition-colors">
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="กลับหน้าหลัก"
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-v-night-elevated border border-slate-200/80 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-[#333B63] shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-v-blue to-sky-500 dark:from-sky-500 dark:to-indigo-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <ClipboardList className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <h2 className="text-base md:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-tight">
              ระบบจัดการนัดหมาย ศูนย์ศุภระ NMU
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-v-slate-muted dark:text-slate-400">
              <span className="inline-flex items-center gap-1 text-v-slate dark:text-slate-300 font-medium truncate">
                <ShieldCheck className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300 shrink-0" />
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
          <Button variant="outline" size="sm" onClick={fetchAppointments} disabled={loadingData}>
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} /> รีเฟรช
          </Button>
          <Button
            variant="mint"
            size="sm"
            onClick={handleExportCSV}
            disabled={filteredAppointments.length === 0}
          >
            <Download className="w-3.5 h-3.5" /> Export CSV ({filteredAppointments.length})
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-v-rose dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15"
          >
            <LogOut className="w-3.5 h-3.5" /> ออกจากระบบ
          </Button>
        </div>
      </div>

      {/* 2. Interactive KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Total */}
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`text-left bg-white dark:bg-v-night-surface p-4 rounded-2xl border shadow-card transition-all hover:shadow-md active:scale-[0.99] ${
            filter === 'all'
              ? 'border-v-blue/50 dark:border-sky-400/50 ring-1 ring-v-blue/15 dark:ring-sky-400/20'
              : 'border-slate-100 dark:border-v-night-border'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-v-slate dark:text-slate-300 font-bold">นัดหมายทั้งหมด</span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-v-night-elevated text-v-slate-dark dark:text-slate-200 flex items-center justify-center shrink-0">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-v-slate-dark dark:text-[#FFFBF2] mt-2 tabular-nums">
            {stats.total}
          </p>
          <p className="text-[10px] text-v-slate-muted dark:text-slate-400 mt-0.5">รายการสะสมทั้งหมด</p>
        </button>

        {/* Pending */}
        <button
          type="button"
          onClick={() => setFilter('pending')}
          className={`text-left bg-white dark:bg-v-night-surface p-4 rounded-2xl border shadow-card transition-all hover:shadow-md active:scale-[0.99] ${
            filter === 'pending'
              ? 'border-v-blue dark:border-sky-400 ring-1 ring-v-blue/25 dark:ring-sky-400/25'
              : 'border-v-sky dark:border-sky-400/25'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-v-blue dark:text-sky-300 font-bold">รอยืนยันคิว</span>
            <div className="w-8 h-8 rounded-xl bg-v-sky/45 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-v-blue dark:text-sky-300 mt-2 tabular-nums">
            {stats.pending}
          </p>
          <p className="text-[10px] text-v-slate-muted dark:text-slate-400 mt-0.5">รอเจ้าหน้าที่ติดต่อกลับ</p>
        </button>

        {/* Confirmed */}
        <button
          type="button"
          onClick={() => setFilter('confirmed')}
          className={`text-left bg-white dark:bg-v-night-surface p-4 rounded-2xl border shadow-card transition-all hover:shadow-md active:scale-[0.99] ${
            filter === 'confirmed'
              ? 'border-v-mint dark:border-emerald-400 ring-1 ring-v-mint/25 dark:ring-emerald-400/25'
              : 'border-v-mint/30 dark:border-emerald-400/25'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-v-mint dark:text-emerald-300 font-bold">ยืนยันนัดแล้ว</span>
            <div className="w-8 h-8 rounded-xl bg-v-pastel-mint/80 dark:bg-emerald-500/20 text-v-mint dark:text-emerald-300 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-v-mint dark:text-emerald-300 mt-2 tabular-nums">
            {stats.confirmed}
          </p>
          <p className="text-[10px] text-v-slate-muted dark:text-slate-400 mt-0.5">พร้อมรับคำปรึกษา ณ ศูนย์</p>
        </button>

        {/* High Risk Active */}
        <button
          type="button"
          onClick={() => setFilter('high_risk')}
          className={`text-left p-4 rounded-2xl border shadow-card transition-all hover:shadow-md active:scale-[0.99] ${
            stats.highRiskActive > 0
              ? 'bg-gradient-to-br from-[#FFF5F7] to-white dark:from-rose-500/15 dark:to-v-night-surface'
              : 'bg-white dark:bg-v-night-surface'
          } ${
            filter === 'high_risk'
              ? 'border-v-rose dark:border-rose-400 ring-1 ring-v-rose/25 dark:ring-rose-400/25'
              : 'border-v-rose/30 dark:border-rose-400/30'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-v-rose dark:text-rose-300 font-bold">เคสเร่งด่วน</span>
            <div className="w-8 h-8 rounded-xl bg-v-pastel-rose dark:bg-rose-500/20 text-v-rose dark:text-rose-300 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl md:text-3xl font-bold text-v-rose dark:text-rose-300 mt-2 tabular-nums">
            {stats.highRiskActive}
          </p>
          <p className="text-[10px] text-v-slate-muted dark:text-slate-400 mt-0.5">High Risk ที่ยังรอติดตาม</p>
        </button>
      </div>

      {/* 3. Active Schedule Sidebar + Appointment Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Daily Schedule Sidebar */}
        <div className="lg:col-span-4 space-y-3">
          <div className="bg-white dark:bg-v-night-surface p-4 md:p-5 rounded-squircle border border-slate-100 dark:border-v-night-border shadow-card space-y-3.5 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-v-blue dark:text-sky-300" /> คิวนัดหมายรายวัน
              </h3>
              <span className="text-[10px] font-semibold text-v-slate-muted dark:text-slate-400">
                ที่ยังเปิดอยู่
              </span>
            </div>

            {scheduleSummary.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-v-night-elevated/70 border border-slate-100 dark:border-v-night-border text-center space-y-1">
                <Calendar className="w-5 h-5 text-slate-400 mx-auto" />
                <p className="text-xs font-medium text-v-slate-muted dark:text-slate-400">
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
                      className={`w-full text-left p-3 rounded-xl border text-xs transition-all space-y-2 ${
                        isActiveDate
                          ? 'bg-v-sky/25 dark:bg-sky-500/20 border-v-blue dark:border-sky-400 shadow-xs'
                          : 'bg-slate-50/80 dark:bg-v-night-elevated border-slate-100 dark:border-v-night-border hover:border-v-sky dark:hover:border-sky-400/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5">
                          {dateLabel}
                          {info.hasUrgent && (
                            <span
                              title="มีเคสเร่งด่วนในวันนี้"
                              className="w-2 h-2 rounded-full bg-v-rose dark:bg-rose-400 inline-block"
                            />
                          )}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-v-sky/50 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 font-bold text-[11px] tabular-nums">
                          {info.count} / {DAILY_SLOT_CAPACITY} คิว
                        </span>
                      </div>

                      {/* Slot Occupancy Bar */}
                      <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-v-night-bg overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            info.count >= DAILY_SLOT_CAPACITY
                              ? 'bg-v-rose dark:bg-rose-400'
                              : 'bg-v-blue dark:bg-sky-400'
                          }`}
                          style={{ width: `${fillPercent}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pt-2.5 border-t border-slate-100 dark:border-v-night-border flex items-start gap-2 text-[11px] text-v-slate-muted dark:text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300 shrink-0 mt-0.5" />
              <span>{CLINIC_LOCATION}</span>
            </div>
          </div>
        </div>

        {/* Main Appointment Queue */}
        <div className="lg:col-span-8 space-y-3.5">
          {/* Search + Filter Controls */}
          <div className="bg-white dark:bg-v-night-surface p-4 rounded-squircle border border-slate-100 dark:border-v-night-border shadow-card space-y-3 transition-colors">
            {/* Search Input with Quick-Clear */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหารหัส BK-..., นามแฝง, LINE ID/เบอร์โทร, วันที่ หรือบันทึก..."
                aria-label="ค้นหารายการนัดหมาย"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-v-night-border bg-slate-50/80 dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-v-night-elevated focus:border-v-blue dark:focus:border-sky-400 focus:ring-2 focus:ring-v-sky/50 dark:focus:ring-sky-400/20 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="ล้างคำค้นหา"
                  className="w-6 h-6 rounded-full bg-slate-200/80 dark:bg-v-night-border text-v-slate dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Tabs with Active Count Badges */}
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
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all border inline-flex items-center gap-1.5 ${
                      isActive
                        ? isUrgentTab
                          ? 'bg-v-rose dark:bg-rose-500 text-white border-v-rose dark:border-rose-500 shadow-xs'
                          : 'bg-v-blue dark:bg-sky-500 text-white border-v-blue dark:border-sky-500 shadow-xs'
                        : isUrgentTab
                          ? 'bg-v-pastel-rose/60 dark:bg-rose-500/15 text-v-rose dark:text-rose-200 border-v-rose/30 dark:border-rose-400/30 hover:bg-v-pastel-rose'
                          : 'bg-slate-50 dark:bg-v-night-elevated text-v-slate dark:text-slate-300 border-slate-200/80 dark:border-v-night-border hover:bg-slate-100 dark:hover:bg-[#333B63]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums leading-none ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : isUrgentTab
                            ? 'bg-v-rose/15 dark:bg-rose-400/20 text-v-rose dark:text-rose-200'
                            : 'bg-slate-200/80 dark:bg-v-night-border text-v-slate dark:text-slate-300'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Filter Result Strip */}
            <div className="flex items-center justify-between text-[11px] text-v-slate-muted dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-v-night-border">
              <span>
                แสดง{' '}
                <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2] tabular-nums">
                  {filteredAppointments.length}
                </span>{' '}
                จากทั้งหมด{' '}
                <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2] tabular-nums">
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
                  className="text-v-blue dark:text-sky-300 font-bold hover:underline inline-flex items-center gap-1"
                >
                  <X className="w-3 h-3" /> ล้างตัวกรอง
                </button>
              )}
            </div>
          </div>

          {dataError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-xs text-rose-700 dark:text-rose-200 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {dataError}
              </span>
              <button
                type="button"
                onClick={() => setDataError(null)}
                aria-label="ปิดข้อความแจ้งเตือน"
                className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-500/20"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Appointments List */}
          {loadingData ? (
            <div className="bg-white dark:bg-v-night-surface rounded-squircle p-12 flex flex-col items-center justify-center gap-2.5 border border-slate-100 dark:border-v-night-border shadow-card">
              <Loader2 className="w-6 h-6 animate-spin text-v-blue dark:text-sky-300" />
              <span className="text-xs text-v-slate-muted dark:text-slate-400">
                กำลังโหลดรายการนัดหมาย...
              </span>
            </div>
          ) : appointments.length === 0 ? (
            <div className="bg-white dark:bg-v-night-surface rounded-squircle p-10 text-center border border-slate-100 dark:border-v-night-border shadow-card space-y-3">
              <div className="flex justify-center">
                <Mascot state="listening" size={76} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                  ยังไม่มีรายการนัดหมายในระบบ
                </p>
                <p className="text-xs text-v-slate-muted dark:text-slate-400">
                  เมื่อนักศึกษาหรือบุคลากรส่งคำขอนัดหมาย รายการจะแสดงที่นี่ทันที
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={fetchAppointments}>
                <RefreshCw className="w-3.5 h-3.5" /> รีเฟรชข้อมูล
              </Button>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="bg-white dark:bg-v-night-surface rounded-squircle p-10 text-center border border-slate-100 dark:border-v-night-border shadow-card space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-v-night-elevated text-slate-400 mx-auto flex items-center justify-center">
                <Search className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                  ไม่พบรายการที่ตรงกับเงื่อนไข
                </p>
                <p className="text-xs text-v-slate-muted dark:text-slate-400">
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
            <div className="space-y-3">
              {filteredAppointments.map((appt) => {
                const meta = statusMeta[appt.status];
                const isUpdating = updatingId === appt.id;
                const isActiveHighRisk =
                  appt.is_high_risk && appt.status !== 'completed' && appt.status !== 'cancelled';
                const isConfirmingDelete = confirmDeleteId === appt.id;

                return (
                  <article
                    key={appt.id}
                    className={`bg-white dark:bg-v-night-surface rounded-2xl border shadow-card overflow-hidden flex transition-all ${
                      isActiveHighRisk
                        ? 'border-v-rose/50 dark:border-rose-400/50 shadow-cute dark:shadow-cute-night'
                        : 'border-slate-100 dark:border-v-night-border'
                    }`}
                  >
                    {/* Left Priority / Status Visual Bar */}
                    <div
                      className={`w-1.5 shrink-0 ${
                        isActiveHighRisk ? 'bg-v-rose dark:bg-rose-400' : meta.bar
                      }`}
                    />

                    {/* Card Main Body */}
                    <div className="flex-1 min-w-0">
                      {/* Card Top Row */}
                      <div
                        className={`px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b ${
                          isActiveHighRisk
                            ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-100 dark:border-rose-400/20'
                            : 'border-slate-100 dark:border-v-night-border'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-v-blue dark:text-sky-300 bg-v-sky/35 dark:bg-sky-500/20 px-2.5 py-0.5 rounded-lg tabular-nums">
                            {appt.ref_code}
                          </span>

                          {appt.is_high_risk && (
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 ${
                                isActiveHighRisk
                                  ? 'bg-v-rose dark:bg-rose-500 text-white'
                                  : 'bg-v-pastel-rose dark:bg-rose-500/20 text-v-rose dark:text-rose-300'
                              }`}
                            >
                              <AlertTriangle className="w-3 h-3" /> เคสเร่งด่วน
                            </span>
                          )}

                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 ${meta.bg} ${meta.text}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </span>
                        </div>

                        <span className="text-[10px] text-v-slate-muted dark:text-slate-400 tabular-nums">
                          ส่งคำขอ:{' '}
                          {new Date(appt.created_at).toLocaleString('th-TH', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>

                      {/* Card Details & Actions */}
                      <div className="p-4 space-y-3">
                        {/* Date, Time & Nickname Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          <div className="flex flex-wrap items-center gap-2 text-v-slate-dark dark:text-[#FFFBF2]">
                            <span className="inline-flex items-center gap-1.5 font-bold">
                              <Calendar className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0" />
                              {appt.appointment_date}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-v-night-elevated text-v-slate-dark dark:text-slate-200 font-semibold">
                              <Clock className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300 shrink-0" />
                              {appt.time_slot}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-v-slate-dark dark:text-[#FFFBF2]">
                            <User className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0" />
                            <span>
                              นามแฝง: <span className="font-bold">{appt.nickname}</span>
                            </span>
                          </div>
                        </div>

                        {/* Contact Strip with 1-Click Copy */}
                        <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-v-night-elevated px-3.5 py-2.5 rounded-xl border border-slate-100 dark:border-v-night-border text-xs">
                          <div className="flex items-center gap-2 text-v-slate-dark dark:text-slate-200 min-w-0">
                            <Phone className="w-3.5 h-3.5 text-v-blue dark:text-sky-300 shrink-0" />
                            <span className="truncate font-medium">ติดต่อ: {appt.contact}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyContact(appt.id, appt.contact)}
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shrink-0 transition-colors ${
                              copiedId === appt.id
                                ? 'bg-v-pastel-mint dark:bg-emerald-500/20 text-v-mint dark:text-emerald-300'
                                : 'text-v-blue dark:text-sky-300 hover:bg-v-sky/30 dark:hover:bg-sky-500/15'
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

                        {/* Initial Note from User */}
                        {appt.note && (
                          <div className="text-xs text-v-slate dark:text-slate-300 bg-v-cream dark:bg-v-night-bg/50 p-3 rounded-xl border border-slate-100 dark:border-v-night-border leading-relaxed flex items-start gap-2">
                            <MessageSquareText className="w-4 h-4 text-v-slate-muted dark:text-slate-400 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                                ข้อความเบื้องต้น:{' '}
                              </span>
                              <span>{appt.note}</span>
                            </div>
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1.5 border-t border-slate-100/80 dark:border-v-night-border/70">
                          {appt.status === 'pending' && (
                            <>
                              <Button
                                variant="mint"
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
                                variant="outline"
                                size="sm"
                                disabled={isUpdating}
                                onClick={() => handleUpdateStatus(appt.id, 'cancelled')}
                                className="text-v-rose dark:text-rose-300 border-rose-200 dark:border-rose-400/30 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                              >
                                <XCircle className="w-3.5 h-3.5" /> ยกเลิกคิว
                              </Button>
                            </>
                          )}

                          {appt.status === 'confirmed' && (
                            <>
                              <Button
                                variant="primary"
                                size="sm"
                                disabled={isUpdating}
                                onClick={() => handleUpdateStatus(appt.id, 'completed')}
                              >
                                {isUpdating ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}{' '}
                                เสร็จสิ้นการปรึกษา
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isUpdating}
                                onClick={() => handleUpdateStatus(appt.id, 'cancelled')}
                                className="text-v-rose dark:text-rose-300 border-rose-200 dark:border-rose-400/30 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                              >
                                <XCircle className="w-3.5 h-3.5" /> ยกเลิกคิว
                              </Button>
                            </>
                          )}

                          {(appt.status === 'completed' || appt.status === 'cancelled') && (
                            <>
                              {isConfirmingDelete ? (
                                <div className="flex flex-wrap items-center gap-2 bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 px-3 py-1.5 rounded-xl animate-fadeIn">
                                  <span className="text-[11px] font-bold text-v-rose dark:text-rose-200 flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> ยืนยันลบถาวร?
                                  </span>
                                  <Button
                                    variant="alert"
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
                                  className="text-v-slate-muted dark:text-slate-400 hover:text-v-rose dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15"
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
    </div>
  );
}
