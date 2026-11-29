import React, { useState, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import {
  ShieldCheck, Lock, LogOut, RefreshCw, Download, Search,
  Calendar, Clock, User, Phone, CheckCircle2, XCircle,
  AlertTriangle, Copy, Check, ArrowLeft, Loader2, Trash2, ClipboardList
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

export function AdminScreen({ onBack }: AdminScreenProps) {
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Appointments state
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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
    return () => { mounted = false; };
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
  };

  const handleUpdateStatus = async (id: string, newStatus: AppointmentStatus) => {
    if (!supabase) return;
    setUpdatingId(id);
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
    } catch {
      setDataError('ไม่สามารถลบรายการได้ กรุณาลองใหม่');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCopyContact = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // Export UTF-8 BOM CSV for Excel
  const handleExportCSV = () => {
    const headers = ['รหัสอ้างอิง', 'วันที่นัด', 'ช่วงเวลา', 'นามแฝง', 'ติดต่อ', 'เร่งด่วน', 'สถานะ', 'บันทึกเบื้องต้น', 'เวลาที่ส่งคำขอ'];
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

  // Statistics
  const stats = useMemo(() => {
    return {
      total: appointments.length,
      pending: appointments.filter((a) => a.status === 'pending').length,
      confirmed: appointments.filter((a) => a.status === 'confirmed').length,
      highRisk: appointments.filter((a) => a.is_high_risk && a.status !== 'completed' && a.status !== 'cancelled').length,
    };
  }, [appointments]);

  // Daily occupancy summary
  const scheduleSummary = useMemo(() => {
    const map: Record<string, number> = {};
    appointments
      .filter((a) => a.status === 'pending' || a.status === 'confirmed')
      .forEach((a) => {
        map[a.appointment_date] = (map[a.appointment_date] || 0) + 1;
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
          item.appointment_date.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [appointments, filter, searchQuery]);

  const statusMeta: Record<AppointmentStatus, { label: string; bg: string; text: string }> = {
    pending: { label: 'รอยืนยัน', bg: 'bg-sky-100 dark:bg-sky-500/20', text: 'text-sky-700 dark:text-sky-300' },
    confirmed: { label: 'ยืนยันคิวแล้ว', bg: 'bg-emerald-100 dark:bg-emerald-500/20', text: 'text-emerald-700 dark:text-emerald-300' },
    completed: { label: 'เสร็จสิ้น', bg: 'bg-slate-100 dark:bg-slate-600/30', text: 'text-slate-600 dark:text-slate-300' },
    cancelled: { label: 'ยกเลิกแล้ว', bg: 'bg-rose-100 dark:bg-rose-500/20', text: 'text-rose-600 dark:text-rose-300' },
  };

  if (checkingAuth) {
    return (
      <div className="w-full min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-v-blue dark:text-sky-300" />
      </div>
    );
  }

  // LOGIN VIEW (When not authenticated)
  if (!sessionEmail) {
    return (
      <div className="w-full max-w-md mx-auto flex flex-col space-y-5 pb-24 lg:pb-10 pt-6 px-4 animate-fadeIn">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white dark:bg-v-night-surface border border-slate-200 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-v-blue dark:text-sky-300">Staff Portal</span>
          <div className="w-9" />
        </div>

        <div className="bg-white dark:bg-v-night-surface rounded-squircle-lg p-6 border border-slate-100 dark:border-v-night-border shadow-cute dark:shadow-cute-night space-y-5">
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <Mascot state="listening" size={84} />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-v-sky/40 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 text-[11px] font-bold">
              <Lock className="w-3.5 h-3.5" /> เจ้าหน้าที่ศูนย์ศุภระ NMU
            </div>
            <h2 className="text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2]">เข้าสู่ระบบจัดการนัดหมาย</h2>
            <p className="text-xs text-v-slate dark:text-slate-300">
              ลงชื่อเข้าใช้ด้วยบัญชีเจ้าหน้าที่เพื่อตรวจสอบและยืนยันคิวรับคำปรึกษา
            </p>
          </div>

          {!isSupabaseConfigured ? (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-xs text-rose-700 dark:text-rose-300 space-y-1.5">
              <p className="font-bold">ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase</p>
              <p>กรุณาตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY ก่อนเข้าใช้งานระบบ Admin ครับ</p>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] block mb-1">
                  อีเมลเจ้าหน้าที่
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@nmu.ac.th"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-v-night-border bg-white dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] focus:outline-none focus:border-v-blue dark:focus:border-sky-400"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] block mb-1">
                  รหัสผ่าน
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-v-night-border bg-white dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] focus:outline-none focus:border-v-blue dark:focus:border-sky-400"
                />
              </div>

              {loginError && (
                <p className="text-xs text-v-rose dark:text-rose-300 font-medium flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {loginError}
                </p>
              )}

              <Button type="submit" variant="primary" size="lg" fullWidth disabled={loginLoading}>
                {loginLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> กำลังตรวจสอบ...
                  </>
                ) : (
                  'เข้าสู่ระบบ'
                )}
              </Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // AUTHENTICATED ADMIN DASHBOARD VIEW
  return (
    <div className="w-full flex flex-col space-y-5 pb-24 lg:pb-10 pt-3 md:pt-5 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Admin Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-v-night-surface p-4 md:p-5 rounded-squircle border border-slate-100 dark:border-v-night-border shadow-card">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-v-sky/50 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2]">
              ระบบจัดการนัดหมาย ศูนย์ศุภระ NMU
            </h2>
            <p className="text-[11px] text-v-slate-muted dark:text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300" /> เข้าสู่ระบบโดย: {sessionEmail}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchAppointments} disabled={loadingData}>
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} /> รีเฟรช
          </Button>
          <Button variant="mint" size="sm" onClick={handleExportCSV} disabled={filteredAppointments.length === 0}>
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="text-v-rose dark:text-rose-300">
            <LogOut className="w-3.5 h-3.5" /> ออกจากระบบ
          </Button>
        </div>
      </div>

      {/* 2. KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-v-night-surface p-4 rounded-2xl border border-slate-100 dark:border-v-night-border shadow-card">
          <span className="text-[11px] text-v-slate-muted dark:text-slate-400 font-medium">นัดหมายทั้งหมด</span>
          <p className="text-2xl font-bold text-v-slate-dark dark:text-[#FFFBF2] mt-1">{stats.total}</p>
        </div>

        <div className="bg-white dark:bg-v-night-surface p-4 rounded-2xl border border-v-sky dark:border-sky-400/30 shadow-card">
          <span className="text-[11px] text-v-blue dark:text-sky-300 font-bold">รอยืนยันคิว</span>
          <p className="text-2xl font-bold text-v-blue dark:text-sky-300 mt-1">{stats.pending}</p>
        </div>

        <div className="bg-white dark:bg-v-night-surface p-4 rounded-2xl border border-v-mint/30 dark:border-emerald-400/30 shadow-card">
          <span className="text-[11px] text-v-mint dark:text-emerald-300 font-bold">ยืนยันนัดแล้ว</span>
          <p className="text-2xl font-bold text-v-mint dark:text-emerald-300 mt-1">{stats.confirmed}</p>
        </div>

        <div className="bg-white dark:bg-v-night-surface p-4 rounded-2xl border border-v-rose/30 dark:border-rose-400/30 shadow-card">
          <span className="text-[11px] text-v-rose dark:text-rose-300 font-bold">เคสเร่งด่วน (High Risk)</span>
          <p className="text-2xl font-bold text-v-rose dark:text-rose-300 mt-1">{stats.highRisk}</p>
        </div>
      </div>

      {/* 3. Active Schedule Overview + Filter & Search */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Schedule Summary Sidebar */}
        <div className="lg:col-span-4 bg-white dark:bg-v-night-surface p-4 rounded-2xl border border-slate-100 dark:border-v-night-border shadow-card space-y-3">
          <h3 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-v-blue dark:text-sky-300" /> สรุปคิวนัดหมายรายวัน (ที่ยังเปิดอยู่)
          </h3>
          {scheduleSummary.length === 0 ? (
            <p className="text-xs text-v-slate-muted dark:text-slate-400">ยังไม่มีคิวนัดหมายที่เปิดอยู่</p>
          ) : (
            <div className="space-y-2">
              {scheduleSummary.map(([dateLabel, count]) => (
                <div
                  key={dateLabel}
                  onClick={() => setSearchQuery(dateLabel)}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-v-night-elevated border border-slate-100 dark:border-v-night-border text-xs cursor-pointer hover:border-v-sky dark:hover:border-sky-400/50 transition-colors"
                >
                  <span className="font-semibold text-v-slate-dark dark:text-[#FFFBF2]">{dateLabel}</span>
                  <span className="px-2 py-0.5 rounded-full bg-v-sky/50 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 font-bold text-[11px]">
                    {count} คิว
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Main Appointment Queue */}
        <div className="lg:col-span-8 space-y-3">
          {/* Search + Filter Controls */}
          <div className="bg-white dark:bg-v-night-surface p-3.5 rounded-2xl border border-slate-100 dark:border-v-night-border shadow-card space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหารหัส BK-..., นามแฝง, LINE ID/เบอร์โทร, หรือวันที่..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-v-night-border bg-slate-50 dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] focus:outline-none focus:border-v-blue"
              />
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
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all border ${
                    filter === tab.id
                      ? 'bg-v-blue dark:bg-sky-500 text-white border-v-blue dark:border-sky-500 shadow-xs'
                      : 'bg-slate-50 dark:bg-v-night-elevated text-v-slate dark:text-slate-300 border-slate-200 dark:border-v-night-border hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {dataError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-xs text-rose-600 dark:text-rose-300">
              {dataError}
            </div>
          )}

          {/* Appointments List */}
          {loadingData ? (
            <div className="bg-white dark:bg-v-night-surface rounded-2xl p-10 flex justify-center border border-slate-100 dark:border-v-night-border">
              <Loader2 className="w-6 h-6 animate-spin text-v-blue dark:text-sky-300" />
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="bg-white dark:bg-v-night-surface rounded-2xl p-10 text-center border border-slate-100 dark:border-v-night-border space-y-2">
              <p className="text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">ไม่พบรายการนัดหมาย</p>
              <p className="text-xs text-v-slate-muted dark:text-slate-400">ลองเปลี่ยนตัวกรอง หรือกดปุ่มรีเฟรชด้านบน</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAppointments.map((appt) => {
                const meta = statusMeta[appt.status];
                const isUpdating = updatingId === appt.id;

                return (
                  <div
                    key={appt.id}
                    className={`bg-white dark:bg-v-night-surface rounded-2xl p-4 border shadow-card space-y-3 transition-colors ${
                      appt.is_high_risk && appt.status !== 'completed' && appt.status !== 'cancelled'
                        ? 'border-v-rose/50 dark:border-rose-400/50'
                        : 'border-slate-100 dark:border-v-night-border'
                    }`}
                  >
                    {/* Card Top Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-v-night-border pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-v-blue dark:text-sky-300 bg-v-sky/30 dark:bg-sky-500/15 px-2.5 py-0.5 rounded-md">
                          {appt.ref_code}
                        </span>
                        {appt.is_high_risk && (
                          <span className="text-[10px] font-bold bg-v-pastel-rose dark:bg-rose-500/20 text-v-rose dark:text-rose-300 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> เคสเร่งด่วน
                          </span>
                        )}
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${meta.bg} ${meta.text}`}>
                          {meta.label}
                        </span>
                      </div>

                      <span className="text-[10px] text-v-slate-muted dark:text-slate-400">
                        ส่งคำขอ: {new Date(appt.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-2 text-v-slate-dark dark:text-[#FFFBF2]">
                        <Calendar className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0" />
                        <span className="font-bold">{appt.appointment_date}</span>
                        <span className="text-v-slate-muted">•</span>
                        <Clock className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300 shrink-0" />
                        <span className="font-semibold">{appt.time_slot}</span>
                      </div>

                      <div className="flex items-center gap-2 text-v-slate-dark dark:text-[#FFFBF2]">
                        <User className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0" />
                        <span>นามแฝง: <span className="font-bold">{appt.nickname}</span></span>
                      </div>
                    </div>

                    {/* Contact + Copy */}
                    <div className="flex items-center justify-between bg-slate-50 dark:bg-v-night-elevated px-3 py-2 rounded-xl border border-slate-100 dark:border-v-night-border text-xs">
                      <div className="flex items-center gap-2 text-v-slate-dark dark:text-slate-200 truncate">
                        <Phone className="w-3.5 h-3.5 text-v-blue dark:text-sky-300 shrink-0" />
                        <span className="truncate font-medium">ติดต่อ: {appt.contact}</span>
                      </div>
                      <button
                        onClick={() => handleCopyContact(appt.id, appt.contact)}
                        className="text-[11px] font-bold text-v-blue dark:text-sky-300 hover:underline flex items-center gap-1 shrink-0 ml-2"
                      >
                        {copiedId === appt.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-v-mint" /> คัดลอกแล้ว
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> คัดลอก
                          </>
                        )}
                      </button>
                    </div>

                    {/* Note from user */}
                    {appt.note && (
                      <div className="text-xs text-v-slate dark:text-slate-300 bg-v-cream dark:bg-v-night-bg/40 p-2.5 rounded-xl border border-slate-100 dark:border-v-night-border leading-relaxed">
                        <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2]">ข้อความเบื้องต้น: </span>
                        {appt.note}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      {appt.status === 'pending' && (
                        <>
                          <Button
                            variant="mint"
                            size="sm"
                            disabled={isUpdating}
                            onClick={() => handleUpdateStatus(appt.id, 'confirmed')}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> ยืนยันนัด
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isUpdating}
                            onClick={() => handleUpdateStatus(appt.id, 'cancelled')}
                            className="text-v-rose dark:text-rose-300 border-rose-200 dark:border-rose-400/30"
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
                            <CheckCircle2 className="w-3.5 h-3.5" /> เสร็จสิ้นการปรึกษา
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isUpdating}
                            onClick={() => handleUpdateStatus(appt.id, 'cancelled')}
                            className="text-v-rose dark:text-rose-300 border-rose-200 dark:border-rose-400/30"
                          >
                            <XCircle className="w-3.5 h-3.5" /> ยกเลิกคิว
                          </Button>
                        </>
                      )}

                      {(appt.status === 'completed' || appt.status === 'cancelled') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isUpdating}
                          onClick={() => handleDelete(appt.id)}
                          className="text-slate-400 hover:text-v-rose"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> ลบรายการ
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
