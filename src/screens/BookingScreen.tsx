import React, { useState } from 'react';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import { Phone, Building, Video, CheckCircle, ArrowLeft, ShieldCheck, MapPin, Calendar, User, Clock } from 'lucide-react';

interface BookingScreenProps {
  onBack?: () => void;
  isHighRisk?: boolean;
}

export function BookingScreen({ onBack, isHighRisk = false }: BookingScreenProps) {
  const [channel, setChannel] = useState<'onsite' | 'online'>('onsite');
  const [selectedDate, setSelectedDate] = useState('จ. 28 พ.ย.');
  const [selectedSlot, setSelectedSlot] = useState('09:00 - 10:00');
  const [nickname, setNickname] = useState('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [bookingSuccessCode, setBookingSuccessCode] = useState<string | null>(null);

  const dates = ['จ. 28 พ.ย.', 'อ. 29 พ.ย.', 'พ. 30 พ.ย.', 'พฤ. 1 ธ.ค.'];
  const slots = ['09:00 - 10:00', '10:30 - 11:30', '13:30 - 14:30', '15:00 - 16:00'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || !contact.trim()) return;

    const refCode = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
    const bookingData = {
      refCode,
      channel,
      date: selectedDate,
      slot: selectedSlot,
      nickname,
      contact,
      note,
      createdAt: new Date().toISOString()
    };

    localStorage.setItem('v_smile_last_booking', JSON.stringify(bookingData));
    setBookingSuccessCode(refCode);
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

          {/* Center Hours Info (Desktop/Tablet helpful context) */}
          <div className="hidden md:block bg-white dark:bg-v-night-surface rounded-2xl p-4 border border-slate-100 dark:border-v-night-border shadow-card space-y-2.5 text-xs text-v-slate dark:text-slate-300">
            <h4 className="font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5">
              <Building className="w-4 h-4 text-v-blue dark:text-sky-300" /> ข้อมูลสถานที่ให้บริการ
            </h4>
            <div className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300 shrink-0 mt-0.5" />
              <span>อาคารวิทยบริการ ชั้น 2 มหาวิทยาลัยนวมินทราธิราช</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-v-yellow dark:text-amber-300 shrink-0" />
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
            <label className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] block">เลือกรอบเวลา:</label>
            <div className="grid grid-cols-2 gap-2">
              {slots.map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setSelectedSlot(s)}
                  className={`py-2 px-2.5 rounded-xl text-xs transition-all border text-center ${
                    selectedSlot === s
                      ? 'bg-v-sun dark:bg-amber-400/20 border-v-yellow dark:border-amber-400 text-v-slate-dark dark:text-amber-300 font-bold shadow-xs'
                      : 'bg-slate-50 dark:bg-v-night-elevated border-slate-200 dark:border-v-night-border text-v-slate dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#333B63] font-medium'
                  }`}
                >
                  {s}
                </button>
              ))}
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

          {/* Submit Button — Clean Text Without Emoji */}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
          >
            ยืนยันส่งคำขอนัดหมาย
          </Button>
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
                <Calendar className="w-3.5 h-3.5 text-v-yellow dark:text-amber-300 shrink-0" />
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
