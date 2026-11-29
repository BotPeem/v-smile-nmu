import React, { useState, useEffect, useMemo } from 'react';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Phone, Building, Video, CheckCircle, ArrowLeft, ShieldCheck, MapPin, Calendar, User, Clock, Loader2, AlertCircle } from 'lucide-react';

interface BookingScreenProps {
  onBack?: () => void;
  isHighRisk?: boolean;
}

const THAI_DAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

function getUpcomingWeekdays(count = 4): string[] {
  const result: string[] = [];
  const d = new Date();
  d.setDate(d.getDate() + 1); // Start from tomorrow
  while (result.length < count) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      result.push(`${THAI_DAYS[day]} ${d.getDate()} ${THAI_MONTHS[d.getMonth()]}`);
    }
    d.setDate(d.getDate() + 1);
  }
  return result;
}

export function BookingScreen({ onBack, isHighRisk = false }: BookingScreenProps) {
  const dates = useMemo(() => getUpcomingWeekdays(4), []);
  const slots = useMemo(() => ['09:00 - 10:00', '10:30 - 11:30', '13:30 - 14:30', '15:00 - 16:00'], []);

  const [channel, setChannel] = useState<'onsite' | 'online'>('onsite');
  const [selectedDate, setSelectedDate] = useState(dates[0]);
  const [selectedSlot, setSelectedSlot] = useState(slots[0]);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [nickname, setNickname] = useState('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [bookingSuccessCode, setBookingSuccessCode] = useState<string | null>(null);

  // Fetch already booked slots from Supabase when date or channel changes
  useEffect(() => {
    let active = true;
    async function fetchBookedSlots() {
      if (!supabase) return;
      setLoadingSlots(true);
      try {
        const { data, error } = await supabase.rpc('get_booked_slots', {
          target_date: selectedDate,
          target_channel: channel,
        });
        if (!error && Array.isArray(data) && active) {
          const taken = data.map((row: { time_slot: string }) => row.time_slot);
          setBookedSlots(taken);
          // Auto-select first available slot if current selection is taken
          if (taken.includes(selectedSlot)) {
            const available = slots.find((s) => !taken.includes(s));
            if (available) setSelectedSlot(available);
          }
        }
      } catch {
        // Ignore network errors silently during slot check
      } finally {
        if (active) setLoadingSlots(false);
      }
    }
    fetchBookedSlots();
    return () => { active = false; };
  }, [selectedDate, channel, slots]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || !contact.trim() || bookedSlots.includes(selectedSlot)) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const refCode = `BK-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      if (supabase) {
        const { error } = await supabase.from('appointments').insert([
          {
            ref_code: refCode,
            channel,
            appointment_date: selectedDate,
            time_slot: selectedSlot,
            nickname: nickname.trim(),
            contact: contact.trim(),
            note: note.trim(),
            is_high_risk: isHighRisk,
            status: 'pending',
          },
        ]);

        if (error) {
          throw new Error(error.message);
        }

        setBookedSlots((prev) => [...prev, selectedSlot]);
      }

      // Save receipt locally on device
      localStorage.setItem(
        'v_smile_last_booking',
        JSON.stringify({
          refCode,
          channel,
          date: selectedDate,
          slot: selectedSlot,
          nickname: nickname.trim(),
          createdAt: new Date().toISOString(),
        })
      );

      setBookingSuccessCode(refCode);
    } catch {
      setSubmitError('ไม่สามารถส่งคำขอได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง หรือติดต่อศูนย์ศุภระโดยตรงครับ');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full flex flex-col space-y-5 pb-24 lg:pb-10 pt-2 md:pt-5 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Header */}
      <div className="flex items-center justify-between">
        {onBack ? (
          <button 
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white dark:bg-v-night-surface border border-slate-200 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-v-night-elevated transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : <div className="w-9" />}

        <div className="text-center">
          <h2 className="text-base md:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2]">นัดหมายรับคำปรึกษา</h2>
          <p className="text-[10px] md:text-xs text-v-blue dark:text-sky-300 font-medium">ศูนย์ศุภระ ม.นวมินทราธิราช</p>
        </div>

        <div className="w-9" />
      </div>

      {/* 2. Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left Column: Soft Crisis Triage & Location Info */}
        <div className="md:col-span-5 space-y-4">
          <div className={`w-full rounded-2xl p-4 md:p-5 border transition-all ${
            isHighRisk 
              ? 'bg-gradient-to-br from-v-pastel-rose via-[#FFF5F6] to-white dark:from-rose-500/20 dark:via-[#2C2440] dark:to-v-night-surface border-v-rose/40 dark:border-rose-400/40 shadow-cute' 
              : 'bg-gradient-to-br from-[#FFF5F5] to-white dark:from-rose-500/15 dark:to-v-night-surface border-v-rose/20 dark:border-rose-400/25'
          }`}>
            <div className="flex items-center space-x-3 mb-3">
              <div className="shrink-0 -my-1">
                <Mascot state="gentle_alert" size={72} />
              </div>
              <div>
                <h4 className="text-xs md:text-sm font-bold text-v-rose dark:text-rose-300 leading-tight">
                  หากคุณรู้สึกไม่ไหว หรือต้องการคนรับฟังทันที
                </h4>
                <p className="text-[11px] md:text-xs text-v-slate dark:text-slate-300 mt-1 leading-relaxed">
                  สามารถโทรติดต่อสายด่วนสุขภาพจิตได้ฟรีตลอด 24 ชั่วโมง:
                </p>
              </div>
            </div>

            {/* Dual Hotline 1-Tap Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2">
              <a
                href="tel:1323"
                className="py-2.5 px-3 rounded-xl bg-v-rose dark:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all text-center hover:bg-[#e11d48]"
              >
                <Phone className="w-3.5 h-3.5 fill-white" /> โทร 1323 (ฟรี 24 ชม.)
              </a>

              <a
                href="tel:022443000"
                className="py-2.5 px-3 rounded-xl bg-white dark:bg-v-night-elevated border border-v-rose dark:border-rose-400 text-v-rose dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all text-center hover:bg-rose-50 dark:hover:bg-rose-500/10"
              >
                <Building className="w-3.5 h-3.5" /> โทรศูนย์ศุภระ NMU
              </a>
            </div>
          </div>

          {/* Center Hours Info */}
          <div className="hidden md:block bg-white dark:bg-v-night-surface rounded-2xl p-4 border border-slate-100 dark:border-v-night-border shadow-card space-y-2.5 text-xs text-v-slate dark:text-slate-300">
            <h4 className="font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5">
              <Building className="w-4 h-4 text-v-blue dark:text-sky-300" /> ข้อมูลสถานที่ให้บริการ
            </h4>
            <div className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300 shrink-0 mt-0.5" />
              <span>อาคารวิทยบริการ ชั้น 2 มหาวิทยาลัยนวมินทราธิราช</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-v-blue dark:text-sky-300 shrink-0" />
              <span>จันทร์ - ศุกร์ เวลา 08:30 - 16:30 น.</span>
            </div>
          </div>
        </div>

        {/* Right Column: Booking Form */}
        <form onSubmit={handleSubmit} className="md:col-span-7 bg-white dark:bg-v-night-surface rounded-squircle p-5 md:p-6 border border-slate-100 dark:border-v-night-border shadow-card space-y-4 transition-colors">
          {/* Channel Selection */}
          <div className="space-y-1.5">
            <label className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] block">
              เลือกรูปแบบการรับคำปรึกษา:
            </label>
            <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-v-night-elevated p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setChannel('onsite')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  channel === 'onsite'
                    ? 'bg-white dark:bg-sky-500 text-v-blue dark:text-white shadow-sm'
                    : 'text-v-slate dark:text-slate-300 hover:text-v-slate-dark dark:hover:text-white'
                }`}
              >
                <Building className="w-3.5 h-3.5" /> ที่ศูนย์ศุภระ (On-site)
              </button>

              <button
                type="button"
                onClick={() => setChannel('online')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  channel === 'online'
                    ? 'bg-white dark:bg-sky-500 text-v-blue dark:text-white shadow-sm'
                    : 'text-v-slate dark:text-slate-300 hover:text-v-slate-dark dark:hover:text-white'
                }`}
              >
                <Video className="w-3.5 h-3.5" /> วิดีโอคอล (Online)
              </button>
            </div>
          </div>

          {/* Date Selector Chips */}
          <div className="space-y-1.5">
            <label className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] block">เลือกวันที่สะดวก:</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {dates.map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setSelectedDate(d)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                    selectedDate === d
                      ? 'bg-v-sky/40 dark:bg-sky-500/25 border-v-blue dark:border-sky-400 text-v-blue dark:text-sky-300 font-bold shadow-xs'
                      : 'bg-slate-50 dark:bg-v-night-elevated border-slate-200 dark:border-v-night-border text-v-slate dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#333B63]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Time Slot Chips */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">เลือกรอบเวลา:</label>
              {loadingSlots && (
                <span className="text-[10px] text-v-blue dark:text-sky-300 flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> กำลังตรวจสอบคิวว่าง...
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {slots.map((s) => {
                const isTaken = bookedSlots.includes(s);
                const isSelected = selectedSlot === s && !isTaken;
                return (
                  <button
                    type="button"
                    key={s}
                    disabled={isTaken}
                    onClick={() => setSelectedSlot(s)}
                    className={`py-2 px-2.5 rounded-xl text-xs transition-all border text-center flex items-center justify-center gap-1.5 ${
                      isTaken
                        ? 'bg-slate-100 dark:bg-v-night-bg/60 border-slate-200 dark:border-v-night-border text-slate-400 dark:text-slate-500 line-through cursor-not-allowed'
                        : isSelected
                          ? 'bg-v-sky/40 dark:bg-sky-500/25 border-v-blue dark:border-sky-400 text-v-blue dark:text-sky-300 font-bold shadow-xs'
                          : 'bg-slate-50 dark:bg-v-night-elevated border-slate-200 dark:border-v-night-border text-v-slate dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#333B63] font-medium'
                    }`}
                  >
                    <span>{s}</span>
                    {isTaken && <span className="text-[10px] no-underline text-rose-400">(เต็ม)</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Anonymous Contact Inputs */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-v-night-border">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] block mb-1">
                  ชื่อเล่น / นามแฝง: <span className="text-v-rose">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="เช่น น้องยิ้ม, มาร์ช, สายลม"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-v-night-border bg-white dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] placeholder:text-slate-400 focus:outline-none focus:border-v-blue dark:focus:border-sky-400 focus:ring-1 focus:ring-v-blue"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] block mb-1">
                  LINE ID หรือ เบอร์โทรศัพท์: <span className="text-v-rose">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="สำหรับส่งลิงก์ยืนยันนัดหมาย"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-v-night-border bg-white dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] placeholder:text-slate-400 focus:outline-none focus:border-v-blue dark:focus:border-sky-400 focus:ring-1 focus:ring-v-blue"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] block mb-1">
                สิ่งที่อยากเล่าให้ผู้เชี่ยวชาญฟังเบื้องต้น (ไม่บังคับ):
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="เช่น รู้สึกนอนไม่หลับมา 2 สัปดาห์ เครียดเรื่องโปรเจกต์..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-v-night-border bg-white dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] placeholder:text-slate-400 focus:outline-none focus:border-v-blue dark:focus:border-sky-400 focus:ring-1 focus:ring-v-blue resize-none"
              />
            </div>
          </div>

          {submitError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={isSubmitting || bookedSlots.includes(selectedSlot)}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> กำลังส่งคำขอนัดหมาย...
              </>
            ) : (
              'ยืนยันส่งคำขอนัดหมาย'
            )}
          </Button>

          {!isSupabaseConfigured && (
            <p className="text-[10px] text-center text-v-slate-muted dark:text-slate-400">
              เชื่อมต่อฐานข้อมูล Supabase ได้ทันทีผ่านการตั้งค่า Environment Variables
            </p>
          )}
        </form>
      </div>

      {/* Confirmation Success Modal */}
      {bookingSuccessCode && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white dark:bg-v-night-surface rounded-squircle-lg max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-slate-200 dark:border-v-night-border">
            <div className="w-14 h-14 rounded-full bg-v-pastel-mint dark:bg-emerald-500/20 text-v-mint dark:text-emerald-300 mx-auto flex items-center justify-center">
              <CheckCircle className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-base font-bold text-v-slate-dark dark:text-[#FFFBF2]">ส่งคำขอนัดหมายเรียบร้อยแล้ว</h3>
              <p className="text-xs text-v-slate dark:text-slate-300 mt-1">
                รหัสอ้างอิงของคุณคือ: <span className="font-bold text-v-blue dark:text-sky-300 text-sm">{bookingSuccessCode}</span>
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-v-night-elevated p-3.5 rounded-2xl text-left text-xs space-y-1.5 text-v-slate dark:text-slate-300 border border-slate-100 dark:border-v-night-border">
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-v-blue dark:text-sky-300 shrink-0" />
                <span><span className="font-semibold text-v-slate-dark dark:text-[#FFFBF2]">สถานที่:</span> {channel === 'onsite' ? 'ศูนย์ศุภระ อาคารวิทยบริการ ชั้น 2' : 'Private Video Call'}</span>
              </p>
              <p className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-v-blue dark:text-sky-300 shrink-0" />
                <span><span className="font-semibold text-v-slate-dark dark:text-[#FFFBF2]">วัน-เวลา:</span> {selectedDate} ({selectedSlot})</span>
              </p>
              <p className="flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300 shrink-0" />
                <span><span className="font-semibold text-v-slate-dark dark:text-[#FFFBF2]">นามแฝง:</span> {nickname}</span>
              </p>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-v-mint dark:text-emerald-300 font-medium">
              <ShieldCheck className="w-4 h-4" /> เจ้าหน้าที่จะติดต่อยืนยันตามช่องทางที่ระบุ
            </div>

            <Button
              variant="primary"
              size="md"
              fullWidth
              onClick={() => setBookingSuccessCode(null)}
            >
              รับทราบ / กลับสู่หน้าหลัก
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
