import React, { useState, useEffect, useMemo } from 'react';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  Phone,
  PhoneCall,
  Building2,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  MapPin,
  Calendar,
  CalendarCheck,
  User,
  Clock,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  MessageCircle,
  FileText,
  Sparkles,
  RotateCcw,
} from 'lucide-react';

interface BookingScreenProps {
  onBack?: () => void;
  isHighRisk?: boolean;
}

interface WeekdayOption {
  value: string;
  dayShort: string;
  dateNum: string;
  monthShort: string;
}

interface ConfirmedReceipt {
  refCode: string;
  date: string;
  slot: string;
  nickname: string;
  contact: string;
  isHighRisk: boolean;
}

const THAI_DAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const CLINIC_LOCATION = 'ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช';

function getUpcomingWeekdays(count = 4): WeekdayOption[] {
  const result: WeekdayOption[] = [];
  const d = new Date();
  d.setDate(d.getDate() + 1);
  while (result.length < count) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      const dayShort = THAI_DAYS[day];
      const dateNum = String(d.getDate());
      const monthShort = THAI_MONTHS[d.getMonth()];
      result.push({
        value: `${dayShort} ${dateNum} ${monthShort}`,
        dayShort,
        dateNum,
        monthShort,
      });
    }
    d.setDate(d.getDate() + 1);
  }
  return result;
}

export function BookingScreen({ onBack, isHighRisk = false }: BookingScreenProps) {
  const dates = useMemo(() => getUpcomingWeekdays(4), []);
  const slots = useMemo(() => ['09:00 - 10:00', '10:30 - 11:30', '13:30 - 14:30', '15:00 - 16:00'], []);

  const channel = 'onsite' as const;
  const [selectedDate, setSelectedDate] = useState(dates[0].value);
  const [selectedSlot, setSelectedSlot] = useState(slots[0]);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [nickname, setNickname] = useState('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState<{ nickname: boolean; contact: boolean }>({
    nickname: false,
    contact: false,
  });
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<ConfirmedReceipt | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Fetch already booked slots from Supabase when date changes
  useEffect(() => {
    let active = true;
    async function fetchBookedSlots() {
      if (!supabase) return;
      setLoadingSlots(true);
      setBookedSlots([]);
      try {
        const { data, error } = await supabase.rpc('get_booked_slots', {
          target_date: selectedDate,
          target_channel: channel,
        });
        if (!error && Array.isArray(data) && active) {
          const taken = data.map((row: { time_slot: string }) => row.time_slot);
          setBookedSlots(taken);
          setSelectedSlot((prev) => {
            if (taken.includes(prev)) {
              const available = slots.find((s) => !taken.includes(s));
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
    fetchBookedSlots();
    return () => {
      active = false;
    };
  }, [selectedDate, slots]);

  const availableSlotCount = useMemo(
    () => slots.filter((s) => !bookedSlots.includes(s)).length,
    [slots, bookedSlots]
  );
  const allSlotsFull = !loadingSlots && availableSlotCount === 0;
  const isSelectedSlotTaken = bookedSlots.includes(selectedSlot);

  const nicknameError =
    (touched.nickname || attemptedSubmit) && !nickname.trim()
      ? 'กรุณาระบุชื่อเล่นหรือนามแฝงที่อยากให้เจ้าหน้าที่เรียก'
      : null;

  const contactError =
    (touched.contact || attemptedSubmit) && !contact.trim()
      ? 'กรุณาระบุ LINE ID หรือเบอร์โทรศัพท์สำหรับแจ้งยืนยันคิว'
      : null;

  const isStep1Complete = Boolean(selectedDate && selectedSlot && !isSelectedSlotTaken && !allSlotsFull);
  const isStep2Complete = Boolean(nickname.trim() && contact.trim());

  const handleSelectNextDate = () => {
    const currentIndex = dates.findIndex((d) => d.value === selectedDate);
    const nextIndex = (currentIndex + 1) % dates.length;
    setSelectedDate(dates[nextIndex].value);
  };

  const resetFormFields = () => {
    setNickname('');
    setContact('');
    setNote('');
    setTouched({ nickname: false, contact: false });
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
    const nextFree = slots.find((s) => !bookedSlots.includes(s));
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
      // Fallback for older webviews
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

    if (!nickname.trim() || !contact.trim() || isSelectedSlotTaken || allSlotsFull) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    const refCode = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
    const cleanNickname = nickname.trim();
    const cleanContact = contact.trim();
    const cleanNote = note.trim();

    try {
      if (supabase) {
        const { error } = await supabase.from('appointments').insert([
          {
            ref_code: refCode,
            channel,
            appointment_date: selectedDate,
            time_slot: selectedSlot,
            nickname: cleanNickname,
            contact: cleanContact,
            note: cleanNote,
            is_high_risk: isHighRisk,
            status: 'pending',
          },
        ]);

        if (error) {
          throw new Error(error.message);
        }

        setBookedSlots((prev) => (prev.includes(selectedSlot) ? prev : [...prev, selectedSlot]));
      }

      // Save receipt locally on device
      const localRecord = {
        refCode,
        channel,
        date: selectedDate,
        slot: selectedSlot,
        nickname: cleanNickname,
        contact: cleanContact,
        note: cleanNote,
        isHighRisk,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem('v_smile_last_booking', JSON.stringify(localRecord));

      const existingLocal = JSON.parse(localStorage.getItem('v_smile_local_appointments') || '[]');
      localStorage.setItem('v_smile_local_appointments', JSON.stringify([localRecord, ...existingLocal]));

      setConfirmedReceipt({
        refCode,
        date: selectedDate,
        slot: selectedSlot,
        nickname: cleanNickname,
        contact: cleanContact,
        isHighRisk,
      });
    } catch {
      setSubmitError('ไม่สามารถส่งคำขอได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง หรือโทรติดต่อศูนย์ศุภระ 02-244-3000 ได้เลยครับ');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full flex flex-col space-y-5 pb-24 lg:pb-10 pt-2 md:pt-5 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Screen Header */}
      <div className="flex items-center justify-between gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="กลับหน้าหลัก"
            className="w-10 h-10 rounded-full bg-white dark:bg-v-night-surface border border-slate-200 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-v-night-elevated active:scale-95 transition-all shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : (
          <div className="w-10" />
        )}

        <div className="text-center">
          <h2 className="text-base md:text-xl font-bold text-v-slate-dark dark:text-[#FFFBF2] tracking-tight">
            นัดหมายรับคำปรึกษา
          </h2>
          <p className="text-[11px] md:text-xs text-v-blue dark:text-sky-300 font-semibold mt-0.5">
            ศูนย์ศุภระ มหาวิทยาลัยนวมินทราธิราช
          </p>
        </div>

        <div className="w-10" />
      </div>

      {/* 2. Responsive Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left Column: Warm Soft Crisis Triage & Clinic Info */}
        <div className="md:col-span-5 space-y-4">
          {/* Soft Crisis Triage Card — Warm & Reassuring */}
          <div
            className={`w-full rounded-squircle p-4 md:p-5 border transition-all ${
              isHighRisk
                ? 'bg-gradient-to-br from-v-pastel-rose/90 via-[#FFF7F8] to-white dark:from-rose-500/20 dark:via-[#2A233E] dark:to-v-night-surface border-v-rose/45 dark:border-rose-400/45 shadow-cute dark:shadow-cute-night'
                : 'bg-gradient-to-br from-[#FFF5F7] via-[#FFFBF9] to-white dark:from-rose-500/15 dark:via-[#25243D] dark:to-v-night-surface border-v-rose/20 dark:border-rose-400/25 shadow-card'
            }`}
          >
            {isHighRisk && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 dark:bg-rose-500/20 text-v-rose dark:text-rose-200 text-[11px] font-bold border border-v-rose/20 dark:border-rose-400/30 mb-3">
                <Sparkles className="w-3.5 h-3.5" /> เราพร้อมอยู่เคียงข้างและรับฟังคุณเสมอ
              </div>
            )}

            <div className="flex items-center gap-3 mb-3.5">
              <div className="shrink-0 -my-1">
                <Mascot state="gentle_alert" size={76} />
              </div>
              <div>
                <h3 className="text-xs md:text-sm font-bold text-v-rose dark:text-rose-200 leading-snug">
                  หากตอนนี้ใจไม่ไหว หรืออยากมีคนรับฟังทันที
                </h3>
                <p className="text-[11px] md:text-xs text-v-slate dark:text-slate-300 mt-1 leading-relaxed">
                  คุณไม่ได้อยู่คนเดียวนะครับ โทรพูดคุยกับผู้เชี่ยวชาญได้ฟรี ไม่มีค่าใช้จ่าย ตลอด 24 ชั่วโมง
                </p>
              </div>
            </div>

            {/* Dual Hotline 1-Tap Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2.5">
              <a
                href="tel:1323"
                className="py-2.5 px-3.5 rounded-xl bg-v-rose dark:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm hover:bg-[#e11d48] dark:hover:bg-rose-400 active:scale-[0.98] transition-all"
              >
                <PhoneCall className="w-4 h-4 shrink-0" />
                <span className="flex flex-col text-left leading-tight">
                  <span>โทร 1323</span>
                  <span className="text-[10px] font-medium text-rose-100">สายด่วนฟรี 24 ชม.</span>
                </span>
              </a>

              <a
                href="tel:022443000"
                className="py-2.5 px-3.5 rounded-xl bg-white dark:bg-v-night-elevated border border-v-rose/40 dark:border-rose-400/40 text-v-rose dark:text-rose-200 text-xs font-bold flex items-center justify-center gap-2 shadow-xs hover:bg-rose-50 dark:hover:bg-rose-500/15 active:scale-[0.98] transition-all"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span className="flex flex-col text-left leading-tight">
                  <span>02-244-3000</span>
                  <span className="text-[10px] font-medium text-v-slate dark:text-slate-300">ศูนย์ศุภระ NMU</span>
                </span>
              </a>
            </div>
          </div>

          {/* Supara Center Location & Privacy Card */}
          <div className="bg-white dark:bg-v-night-surface rounded-squircle p-4 md:p-5 border border-slate-100 dark:border-v-night-border shadow-card space-y-3.5 transition-colors">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-v-sky/40 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                  สถานที่และเวลาให้บริการ
                </h4>
                <p className="text-[11px] text-v-slate-muted dark:text-slate-400">
                  นัดหมายเข้าพบนักจิตวิทยา ณ ศูนย์ศุภระ (On-site)
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2.5 border-t border-slate-100 dark:border-v-night-border text-xs text-v-slate dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-medium text-v-slate-dark dark:text-[#FFFBF2]">
                  {CLINIC_LOCATION}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0" />
                <span>จันทร์ - ศุกร์ เวลา 08:30 - 16:30 น. (เว้นวันหยุดราชการ)</span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0 mt-0.5" />
                <span>ให้บริการฟรีสำหรับนักศึกษาและบุคลากร NMU และเก็บเป็นความลับ 100% ตามมาตรฐาน PDPA</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Stepped On-Site Booking Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="md:col-span-7 bg-white dark:bg-v-night-surface rounded-squircle p-5 md:p-6 border border-slate-100 dark:border-v-night-border shadow-card space-y-5 transition-colors"
        >
          {/* On-site Location Strip */}
          <div className="bg-v-sky/25 dark:bg-sky-500/15 border border-v-sky/80 dark:border-sky-400/25 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2.5 text-xs text-v-blue dark:text-sky-200 font-semibold">
              <MapPin className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-v-blue dark:text-sky-300" />
              <span className="leading-snug">
                นัดเข้าพบนักจิตวิทยา ณ ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ
              </span>
            </div>
            <span className="inline-flex items-center self-start sm:self-center gap-1 px-2.5 py-0.5 rounded-full bg-v-pastel-mint dark:bg-emerald-500/20 text-v-mint dark:text-emerald-300 text-[10px] font-bold shrink-0">
              <CheckCircle2 className="w-3 h-3" /> ฟรี ไม่มีค่าใช้จ่าย
            </span>
          </div>

          {/* STEP 1: Date & Time Selection */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                    isStep1Complete
                      ? 'bg-v-mint dark:bg-emerald-500 text-white'
                      : 'bg-v-blue dark:bg-sky-500 text-white'
                  }`}
                >
                  {isStep1Complete ? <Check className="w-3.5 h-3.5" /> : '1'}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                    1. เลือกวันและเวลา
                  </h3>
                  <p className="text-[11px] text-v-slate-muted dark:text-slate-400">
                    เลือกวันทำการและช่วงเวลาที่สะดวกเข้าพบ
                  </p>
                </div>
              </div>
              {isSupabaseConfigured && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-v-mint dark:text-emerald-300 bg-v-pastel-mint/60 dark:bg-emerald-500/15 px-2.5 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-v-mint dark:bg-emerald-300" />
                  เช็กคิวว่างอัตโนมัติ
                </span>
              )}
            </div>

            {/* Date Selector Cards */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-v-blue dark:text-sky-300" /> เลือกวันที่สะดวก:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4 gap-2">
                {dates.map((d) => {
                  const isSelected = selectedDate === d.value;
                  return (
                    <button
                      type="button"
                      key={d.value}
                      onClick={() => setSelectedDate(d.value)}
                      aria-pressed={isSelected}
                      className={`py-2.5 px-3 rounded-xl transition-all border flex flex-col items-center justify-center gap-0.5 active:scale-[0.98] ${
                        isSelected
                          ? 'bg-v-sky/35 dark:bg-sky-500/25 border-v-blue dark:border-sky-400 text-v-blue dark:text-sky-200 shadow-xs ring-1 ring-v-blue/20 dark:ring-sky-400/20'
                          : 'bg-slate-50/80 dark:bg-v-night-elevated border-slate-200/80 dark:border-v-night-border text-v-slate dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#333B63]'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-semibold ${
                          isSelected ? 'text-v-blue dark:text-sky-300' : 'text-v-slate-muted dark:text-slate-400'
                        }`}
                      >
                        {d.dayShort}
                      </span>
                      <span className="text-sm font-bold leading-tight">
                        {d.dateNum} {d.monthShort}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time Slot Grid */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-v-blue dark:text-sky-300" /> เลือกรอบเวลา:
                </label>

                {loadingSlots ? (
                  <span className="text-[11px] text-v-blue dark:text-sky-300 font-medium flex items-center gap-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> กำลังตรวจสอบคิวว่าง...
                  </span>
                ) : (
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 ${
                      allSlotsFull
                        ? 'bg-v-pastel-rose dark:bg-rose-500/20 text-v-rose dark:text-rose-300'
                        : 'bg-v-pastel-mint/70 dark:bg-emerald-500/15 text-v-mint dark:text-emerald-300'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        allSlotsFull ? 'bg-v-rose dark:bg-rose-300' : 'bg-v-mint dark:bg-emerald-300'
                      }`}
                    />
                    {allSlotsFull ? 'คิวเต็มทุกช่วงเวลา' : `ว่าง ${availableSlotCount} / ${slots.length} ช่วงเวลา`}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {slots.map((s) => {
                  const isTaken = bookedSlots.includes(s);
                  const isSelected = selectedSlot === s && !isTaken;
                  return (
                    <button
                      type="button"
                      key={s}
                      disabled={isTaken || loadingSlots}
                      onClick={() => setSelectedSlot(s)}
                      aria-pressed={isSelected}
                      className={`py-2.5 px-3.5 rounded-xl text-xs transition-all border flex items-center justify-between gap-2 ${
                        isTaken
                          ? 'bg-slate-100/80 dark:bg-v-night-bg/60 border-slate-200 dark:border-v-night-border text-slate-400 dark:text-slate-500 cursor-not-allowed'
                          : isSelected
                            ? 'bg-v-sky/35 dark:bg-sky-500/25 border-v-blue dark:border-sky-400 text-v-blue dark:text-sky-200 font-bold shadow-xs ring-1 ring-v-blue/20 dark:ring-sky-400/20'
                            : 'bg-slate-50/80 dark:bg-v-night-elevated border-slate-200/80 dark:border-v-night-border text-v-slate-dark dark:text-slate-200 hover:border-v-sky dark:hover:border-sky-400/40 hover:bg-white dark:hover:bg-[#333B63] font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Clock
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isTaken
                              ? 'text-slate-400 dark:text-slate-500'
                              : isSelected
                                ? 'text-v-blue dark:text-sky-300'
                                : 'text-v-slate-muted dark:text-slate-400'
                          }`}
                        />
                        <span className={isTaken ? 'line-through' : ''}>{s} น.</span>
                      </span>

                      {isTaken ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100/80 dark:bg-rose-500/20 text-v-rose dark:text-rose-300">
                          เต็มแล้ว
                        </span>
                      ) : isSelected ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-v-blue dark:bg-sky-400 text-white dark:text-[#171B2E] inline-flex items-center gap-0.5">
                          <Check className="w-3 h-3" /> เลือกอยู่
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-v-pastel-mint/70 dark:bg-emerald-500/15 text-v-mint dark:text-emerald-300">
                          ว่าง
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Helpful Banner When All Slots Are Full */}
              {allSlotsFull && (
                <div className="p-3.5 rounded-2xl bg-v-sun/60 dark:bg-sky-500/15 border border-v-yellow/40 dark:border-sky-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
                  <div className="flex items-start gap-2.5 text-xs text-v-slate-dark dark:text-[#FFFBF2]">
                    <AlertCircle className="w-4 h-4 text-v-yellow dark:text-sky-300 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-bold">คิววันที่ {selectedDate} เต็มครบทุกช่วงเวลาแล้วครับ</p>
                      <p className="text-[11px] text-v-slate dark:text-slate-300">
                        สามารถลองเลือกวันทำการถัดไป หรือโทร 02-244-3000 เพื่อสอบถามคิวเพิ่มเติมได้เลย
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSelectNextDate}
                    className="px-3.5 py-2 rounded-xl bg-white dark:bg-v-night-elevated border border-v-yellow/40 dark:border-sky-400/40 text-xs font-bold text-v-slate-dark dark:text-sky-200 hover:bg-v-sun/40 dark:hover:bg-[#333B63] transition-colors shrink-0 self-start sm:self-center"
                  >
                    เลือกวันถัดไป
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* STEP 2: Anonymous Contact Info */}
          <section className="space-y-3.5 pt-4 border-t border-slate-100 dark:border-v-night-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                    isStep2Complete
                      ? 'bg-v-mint dark:bg-emerald-500 text-white'
                      : 'bg-v-blue dark:bg-sky-500 text-white'
                  }`}
                >
                  {isStep2Complete ? <Check className="w-3.5 h-3.5" /> : '2'}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                    2. ข้อมูลติดต่อแบบไม่ระบุตัวตน
                  </h3>
                  <p className="text-[11px] text-v-slate-muted dark:text-slate-400">
                    ไม่ต้องกรอกชื่อจริงหรือรหัสนักศึกษา ใช้เพื่อยืนยันเวลานัดเท่านั้น
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-v-night-elevated text-v-slate dark:text-slate-300 text-[10px] font-semibold">
                <ShieldCheck className="w-3 h-3 text-v-mint dark:text-emerald-300" /> PDPA Safe
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Nickname Input */}
              <div>
                <label
                  htmlFor="booking-nickname"
                  className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] block mb-1.5"
                >
                  ชื่อเล่น / นามแฝง <span className="text-v-rose">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="booking-nickname"
                    type="text"
                    required
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, nickname: true }))}
                    placeholder="เช่น น้องยิ้ม, มาร์ช, สายลม"
                    aria-invalid={Boolean(nicknameError)}
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border bg-white dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                      nicknameError
                        ? 'border-v-rose dark:border-rose-400 focus:border-v-rose focus:ring-v-rose/20'
                        : 'border-slate-200 dark:border-v-night-border focus:border-v-blue dark:focus:border-sky-400 focus:ring-v-sky/50 dark:focus:ring-sky-400/20'
                    }`}
                  />
                </div>
                {nicknameError ? (
                  <p className="text-[11px] text-v-rose dark:text-rose-300 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" /> {nicknameError}
                  </p>
                ) : (
                  <p className="text-[10px] text-v-slate-muted dark:text-slate-400 mt-1">
                    ใช้เรียกแทนตัวคุณเมื่อเจ้าหน้าที่ติดต่อยืนยัน
                  </p>
                )}
              </div>

              {/* Contact Input */}
              <div>
                <label
                  htmlFor="booking-contact"
                  className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] block mb-1.5"
                >
                  LINE ID หรือ เบอร์โทรศัพท์ <span className="text-v-rose">*</span>
                </label>
                <div className="relative">
                  <MessageCircle className="w-4 h-4 text-slate-400 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="booking-contact"
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, contact: true }))}
                    placeholder="เช่น @lineid หรือ 08x-xxx-xxxx"
                    aria-invalid={Boolean(contactError)}
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border bg-white dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                      contactError
                        ? 'border-v-rose dark:border-rose-400 focus:border-v-rose focus:ring-v-rose/20'
                        : 'border-slate-200 dark:border-v-night-border focus:border-v-blue dark:focus:border-sky-400 focus:ring-v-sky/50 dark:focus:ring-sky-400/20'
                    }`}
                  />
                </div>
                {contactError ? (
                  <p className="text-[11px] text-v-rose dark:text-rose-300 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" /> {contactError}
                  </p>
                ) : (
                  <p className="text-[10px] text-v-slate-muted dark:text-slate-400 mt-1">
                    เห็นได้เฉพาะเจ้าหน้าที่ศูนย์ศุภระเท่านั้น
                  </p>
                )}
              </div>
            </div>

            {/* Optional Note */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="booking-note"
                  className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-v-slate-muted dark:text-slate-400" />
                  สิ่งที่อยากเล่าเบื้องต้น <span className="font-normal text-v-slate-muted dark:text-slate-400">(ไม่บังคับ)</span>
                </label>
                {note.length > 0 && (
                  <span className="text-[10px] text-v-slate-muted dark:text-slate-400 tabular-nums">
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-v-night-border bg-white dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] placeholder:text-slate-400 focus:outline-none focus:border-v-blue dark:focus:border-sky-400 focus:ring-2 focus:ring-v-sky/50 dark:focus:ring-sky-400/20 resize-none transition-all"
              />
            </div>
          </section>

          {/* Real-Time Summary Preview Strip */}
          <div className="rounded-2xl bg-gradient-to-r from-v-sky/20 via-v-cream to-v-pastel-mint/25 dark:from-sky-500/15 dark:via-v-night-elevated dark:to-emerald-500/10 border border-v-sky/70 dark:border-sky-400/25 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-v-blue dark:text-sky-300 flex items-center gap-1.5">
                <CalendarCheck className="w-4 h-4 shrink-0" /> สรุปนัดหมายก่อนส่งคำขอ
              </span>
              {isHighRisk && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-v-pastel-rose dark:bg-rose-500/20 text-v-rose dark:text-rose-200">
                  ดูแลเร่งด่วน
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-v-slate-dark dark:text-[#FFFBF2]">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Calendar className="w-3.5 h-3.5 text-v-blue dark:text-sky-300" />
                {selectedDate}
              </span>
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Clock className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300" />
                {allSlotsFull || isSelectedSlotTaken ? (
                  <span className="text-v-rose dark:text-rose-300 font-semibold">กรุณาเลือกช่วงเวลาที่ว่าง</span>
                ) : (
                  <span>{selectedSlot} น.</span>
                )}
              </span>
              {nickname.trim() && (
                <span className="inline-flex items-center gap-1.5 text-v-slate dark:text-slate-300">
                  <User className="w-3.5 h-3.5 text-v-slate-muted dark:text-slate-400" />
                  <span>{nickname.trim()}</span>
                </span>
              )}
            </div>

            <p className="text-[11px] text-v-slate dark:text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-v-slate-muted dark:text-slate-400 shrink-0" />
              <span>ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ</span>
            </p>
          </div>

          {submitError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={isSubmitting || isSelectedSlotTaken || allSlotsFull || loadingSlots}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> กำลังส่งคำขอนัดหมาย...
              </>
            ) : (
              <>
                <CalendarCheck className="w-4 h-4" /> ยืนยันส่งคำขอนัดหมาย
              </>
            )}
          </Button>
        </form>
      </div>

      {/* Confirmation Receipt Modal */}
      {confirmedReceipt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-receipt-title"
          className="fixed inset-0 z-50 bg-[#12162A]/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="bg-white dark:bg-v-night-surface rounded-squircle-lg max-w-md w-full p-6 text-center space-y-4 shadow-2xl border border-slate-200/80 dark:border-v-night-border animate-scaleIn">
            <div className="flex flex-col items-center">
              <div className="relative">
                <Mascot state="caring_hug" size={76} />
                <div className="w-7 h-7 rounded-full bg-v-mint dark:bg-emerald-500 text-white flex items-center justify-center absolute -bottom-1 -right-1 shadow-sm border-2 border-white dark:border-v-night-surface">
                  <Check className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <h3
                id="booking-receipt-title"
                className="text-base md:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2]"
              >
                ส่งคำขอนัดหมายเรียบร้อยแล้ว
              </h3>
              <p className="text-xs text-v-slate dark:text-slate-300">
                เก็บรหัสอ้างอิงนี้ไว้เพื่อแจ้งเจ้าหน้าที่ในวันเข้าพบนะครับ
              </p>
            </div>

            {/* 1-Click Copy Ref Code Ticket Box */}
            <div className="bg-v-sky/25 dark:bg-sky-500/15 border border-dashed border-v-blue/40 dark:border-sky-400/40 rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="text-left">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-v-slate dark:text-slate-300 block">
                  รหัสอ้างอิงนัดหมาย
                </span>
                <span className="text-lg font-bold text-v-blue dark:text-sky-300 tabular-nums tracking-wide">
                  {confirmedReceipt.refCode}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleCopyRefCode(confirmedReceipt.refCode)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 shrink-0 border ${
                  copiedRef
                    ? 'bg-v-mint dark:bg-emerald-500 text-white border-v-mint dark:border-emerald-500'
                    : 'bg-white dark:bg-v-night-elevated text-v-blue dark:text-sky-300 border-v-blue/25 dark:border-sky-400/30 hover:bg-v-sky/20 dark:hover:bg-[#333B63]'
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
            <div className="bg-slate-50 dark:bg-v-night-elevated p-4 rounded-2xl text-left text-xs space-y-2 text-v-slate dark:text-slate-300 border border-slate-100 dark:border-v-night-border">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0 mt-0.5" />
                <span>
                  <span className="font-semibold text-v-slate-dark dark:text-[#FFFBF2]">สถานที่:</span>{' '}
                  {CLINIC_LOCATION}
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0" />
                <span>
                  <span className="font-semibold text-v-slate-dark dark:text-[#FFFBF2]">วัน-เวลา:</span>{' '}
                  {confirmedReceipt.date} ({confirmedReceipt.slot} น.)
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <User className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0" />
                <span>
                  <span className="font-semibold text-v-slate-dark dark:text-[#FFFBF2]">นามแฝง:</span>{' '}
                  {confirmedReceipt.nickname}
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0" />
                <span className="truncate">
                  <span className="font-semibold text-v-slate-dark dark:text-[#FFFBF2]">ช่องทางติดต่อ:</span>{' '}
                  {confirmedReceipt.contact}
                </span>
              </p>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-v-mint dark:text-emerald-300 font-semibold">
              <ShieldCheck className="w-4 h-4 shrink-0" /> เจ้าหน้าที่จะติดต่อยืนยันคิวตามช่องทางที่ระบุ
            </div>

            {/* Modal Actions: Book Another / Close */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <Button variant="outline" size="md" fullWidth onClick={handleBookAnother}>
                <RotateCcw className="w-3.5 h-3.5" /> จองนัดหมายใหม่
              </Button>
              <Button variant="primary" size="md" fullWidth onClick={handleCloseModal}>
                ปิด / กลับหน้าหลัก
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
