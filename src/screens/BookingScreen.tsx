import React, { useState } from 'react';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import { Phone, Building, Video, CheckCircle, ArrowLeft, ShieldCheck } from 'lucide-react';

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
    <div className="w-full flex flex-col space-y-4 pb-24 pt-2 px-4 animate-fadeIn">
      {/* 1. Header */}
      <div className="flex items-center justify-between">
        {onBack ? (
          <button 
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-v-slate hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : <div className="w-9" />}

        <div className="text-center">
          <h2 className="text-base font-bold text-v-slate-dark">นัดหมายรับคำปรึกษา</h2>
          <p className="text-[10px] text-v-blue font-medium">ศูนย์ศุภระ ม.นวมินทราธิราช 🏥</p>
        </div>

        <div className="w-9" />
      </div>

      {/* 2. Soft Crisis Alert Banner (Prominent Call to Action) */}
      <div className={`w-full rounded-2xl p-4 border transition-all ${
        isHighRisk 
          ? 'bg-gradient-to-br from-v-pastel-rose via-[#FFF5F6] to-white border-v-rose/40 shadow-cute' 
          : 'bg-gradient-to-br from-[#FFF5F5] to-white border-v-rose/20'
      }`}>
        <div className="flex items-center space-x-3 mb-2.5">
          <div className="shrink-0 -my-1">
            <Mascot state="gentle_alert" size={68} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-v-rose leading-tight">
              หากคุณรู้สึกไม่ไหว หรือต้องการคนรับฟังทันที
            </h4>
            <p className="text-[11px] text-v-slate mt-0.5 leading-relaxed">
              สามารถโทรติดต่อสายด่วนสุขภาพจิตได้ฟรีตลอด 24 ชั่วโมง:
            </p>
          </div>
        </div>

        {/* Dual Hotline 1-Tap Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <a
            href="tel:1323"
            className="py-2.5 px-3 rounded-xl bg-v-rose text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all text-center"
          >
            <Phone className="w-3.5 h-3.5 fill-white" /> โทร 1323 (ฟรี 24 ชม.)
          </a>

          <a
            href="tel:022443000"
            className="py-2.5 px-3 rounded-xl bg-white border border-v-rose text-v-rose text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all text-center"
          >
            <Building className="w-3.5 h-3.5" /> โทรศูนย์ศุภระ NMU
          </a>
        </div>
      </div>

      {/* 3. Booking Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-squircle p-5 border border-slate-100 shadow-card space-y-4">
        {/* Channel Selection */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-v-slate-dark block">เลือกรูปแบบการรับคำปรึกษา:</label>
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setChannel('onsite')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                channel === 'onsite'
                  ? 'bg-white text-v-blue shadow-sm'
                  : 'text-v-slate hover:text-v-slate-dark'
              }`}
            >
              <Building className="w-3.5 h-3.5" /> ที่ศูนย์ศุภระ (On-site)
            </button>

            <button
              type="button"
              onClick={() => setChannel('online')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                channel === 'online'
                  ? 'bg-white text-v-blue shadow-sm'
                  : 'text-v-slate hover:text-v-slate-dark'
              }`}
            >
              <Video className="w-3.5 h-3.5" /> วิดีโอคอล (Online)
            </button>
          </div>
        </div>

        {/* Date Selector Chips */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-v-slate-dark block">เลือกวันที่สะดวก:</label>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {dates.map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => setSelectedDate(d)}
                className={`py-2 px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border shrink-0 ${
                  selectedDate === d
                    ? 'bg-v-sky/40 border-v-blue text-v-blue font-bold shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-v-slate hover:bg-slate-100'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Time Slot Chips */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-v-slate-dark block">เลือกรอบเวลา:</label>
          <div className="grid grid-cols-2 gap-2">
            {slots.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => setSelectedSlot(s)}
                className={`py-2 px-2.5 rounded-xl text-xs transition-all border text-center ${
                  selectedSlot === s
                    ? 'bg-v-sun border-v-yellow text-v-slate-dark font-bold shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-v-slate hover:bg-slate-100 font-medium'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Anonymous Contact Inputs */}
        <div className="space-y-2.5 pt-1 border-t border-slate-100">
          <div>
            <label className="text-xs font-bold text-v-slate-dark block mb-1">
              ชื่อเล่น / นามแฝง: <span className="text-v-rose">*</span>
            </label>
            <input
              type="text"
              required
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="เช่น น้องยิ้ม, มาร์ช, สายลม"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-v-slate-dark focus:outline-none focus:border-v-blue focus:ring-1 focus:ring-v-blue"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-v-slate-dark block mb-1">
              LINE ID หรือ เบอร์โทรศัพท์: <span className="text-v-rose">*</span>
            </label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="สำหรับส่งลิงก์ยืนยันนัดหมายเท่านั้น"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-v-slate-dark focus:outline-none focus:border-v-blue focus:ring-1 focus:ring-v-blue"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-v-slate-dark block mb-1">
              สิ่งที่อยากเล่าให้ผู้เชี่ยวชาญฟังเบื้องต้น (ไม่บังคับ):
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น รู้สึกนอนไม่หลับมา 2 สัปดาห์ เครียดเรื่องโปรเจกต์..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-v-slate-dark focus:outline-none focus:border-v-blue focus:ring-1 focus:ring-v-blue resize-none"
            />
          </div>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
        >
          ยืนยันส่งคำขอนัดหมาย ✨
        </Button>
      </form>

      {/* Confirmation Success Modal */}
      {bookingSuccessCode && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-squircle-lg max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-v-pastel-mint text-v-mint mx-auto flex items-center justify-center">
              <CheckCircle className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-base font-bold text-v-slate-dark">ส่งคำขอนัดหมายเรียบร้อยแล้ว!</h3>
              <p className="text-xs text-v-slate mt-1">
                รหัสอ้างอิงของคุณคือ: <span className="font-bold text-v-blue text-sm">{bookingSuccessCode}</span>
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl text-left text-xs space-y-1 text-v-slate border border-slate-100">
              <p>📍 <span className="font-semibold text-v-slate-dark">สถานที่:</span> {channel === 'onsite' ? 'ศูนย์ศุภระ อาคารวิทยบริการ ชั้น 2' : 'Private Video Call'}</p>
              <p>📅 <span className="font-semibold text-v-slate-dark">วัน-เวลา:</span> {selectedDate} ({selectedSlot})</p>
              <p>👤 <span className="font-semibold text-v-slate-dark">นามแฝง:</span> {nickname}</p>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-v-mint font-medium">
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
