import { useState } from 'react';
import { Mascot } from '../components/Mascot';
import { DimensionKey, DIMENSIONS_INFO } from '../data/assessments';
import { ShieldCheck, Sparkles, Wind, Calendar, ArrowRight, Heart } from 'lucide-react';

interface HomeScreenProps {
  onStartAssessment: (dimension?: DimensionKey) => void;
  onOpenRelief: () => void;
  onOpenBooking: () => void;
}

export function HomeScreen({ onStartAssessment, onOpenRelief, onOpenBooking }: HomeScreenProps) {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);

  const moods = [
    { id: 'happy', emoji: '😊', label: 'สดใส', response: 'ดีใจด้วยนะที่มีวันที่สดใส! ขอให้ยิ้มได้ทั้งวันเลย ✨' },
    { id: 'okay', emoji: '😐', label: 'พอไหว', response: 'สู้ๆ นะครับ ค่อยๆ ก้าวไปทีละนิดก็เก่งมากแล้ว 🌿' },
    { id: 'tired', emoji: '🥱', label: 'หมดไฟ', response: 'เหนื่อยก็พักได้นะ อย่าลืมใจดีกับตัวเองให้มากๆ 🔋' },
    { id: 'stressed', emoji: '😣', label: 'เครียด', response: 'สูดหายใจลึกๆ นะครับ ลองแวะฝึกหายใจในกล่องผ่อนคลายดูสิ 🫧' },
    { id: 'sad', emoji: '🥺', label: 'ไม่โอเค', response: 'น้อง V-Smile ขอกอดแน่นๆ นะ คุณไม่ได้อยู่คนเดียวนะครับ 💛' },
  ];

  const currentMoodObj = moods.find(m => m.id === selectedMood);
  const dimensionKeys: DimensionKey[] = ['st5', 'cbi', 'who5', 'gad7'];

  return (
    <div className="w-full flex flex-col space-y-4 pb-20 pt-2 px-4">
      {/* 1. Hero Greeting Card */}
      <div className="w-full bg-gradient-to-br from-v-sun via-[#FFFDF0] to-white rounded-squircle-lg p-4 border-2 border-v-yellow/30 shadow-cute relative overflow-hidden">
        <div className="flex items-center space-x-3">
          <div className="shrink-0 -ml-1">
            <Mascot state="welcome" size={88} />
          </div>
          <div className="flex-1">
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 text-v-mint text-[10px] font-bold border border-v-mint/20 mb-1">
              <ShieldCheck className="w-3 h-3 text-v-mint" /> Anonymous 100%
            </div>
            <h2 className="text-base font-bold text-v-slate-dark leading-tight">
              สวัสดีครับ! ใจเป็นอย่างไรบ้าง?
            </h2>
            <p className="text-xs text-v-slate mt-0.5 leading-relaxed">
              พื้นที่ปลอดภัย ไร้การตัดสิน เช็กสุขภาพใจได้โดยไม่ต้องบอกชื่อ
            </p>
          </div>
        </div>

        {/* Mood response toast if selected */}
        {currentMoodObj && (
          <div className="mt-3 p-2.5 rounded-xl bg-white border border-v-yellow/40 flex items-center gap-2 animate-fadeIn text-xs text-v-slate-dark shadow-sm">
            <span className="text-base">{currentMoodObj.emoji}</span>
            <span className="font-medium text-v-blue">{currentMoodObj.response}</span>
          </div>
        )}
      </div>

      {/* 2. Daily Mood Pulse Micro Check-in */}
      <div className="w-full bg-white rounded-squircle p-3.5 border border-slate-100 shadow-card">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-v-slate-dark flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-v-rose" /> วันนี้คุณรู้สึกอย่างไร?
          </span>
          <span className="text-[10px] text-v-slate-muted">แตะเพื่อบันทึกอารมณ์</span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {moods.map((m) => {
            const isSelected = selectedMood === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setSelectedMood(m.id)}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all duration-200 active:scale-95 border ${
                  isSelected
                    ? 'bg-v-sun border-v-yellow text-v-slate-dark shadow-sm scale-105'
                    : 'bg-slate-50/60 border-slate-100 text-v-slate hover:bg-slate-100'
                }`}
              >
                <span className="text-xl mb-0.5">{m.emoji}</span>
                <span className="text-[10px] font-medium">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Hybrid Assessment Selector */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-v-slate-dark">เครื่องมือคัดกรองสุขภาวะทางใจ</span>
          <span className="text-[10px] font-semibold text-v-blue">มาตรฐานทางการแพทย์</span>
        </div>

        {/* Primary Full 4D Assessment Card */}
        <div 
          onClick={() => onStartAssessment()}
          className="w-full bg-gradient-to-r from-v-blue to-[#0284C7] rounded-squircle p-4 text-white shadow-sm cursor-pointer hover:shadow-md transition-all active:scale-[0.99] relative overflow-hidden group"
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <span className="text-lg">🌟</span>
              <h3 className="text-sm font-bold tracking-tight">ประเมินสุขภาพใจครบ 4 มิติ</h3>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
              เพียง 4 นาที
            </span>
          </div>

          <p className="text-xs text-blue-100 leading-relaxed mb-3 pr-4">
            วัดครบทั้ง 4 ด้าน: ความเครียด (ST-5), สุขภาวะ (WHO-5), หมดไฟ (CBI), และความกังวล (GAD-7) พร้อมรับการ์ดสรุปผล
          </p>

          <div className="flex items-center justify-between pt-1 border-t border-white/15">
            <span className="text-[11px] font-medium text-white/90">
              รับ Pre-Visit Summary Card ยื่นศูนย์ศุภระ
            </span>
            <span className="w-7 h-7 rounded-full bg-white text-v-blue flex items-center justify-center font-bold text-xs shadow-sm group-hover:translate-x-1 transition-transform">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        {/* 2x2 Grid for Specific Individual Dimensions */}
        <div>
          <p className="text-[11px] text-v-slate-muted px-1 mb-2">หรือเลือกเช็กด่วนเฉพาะมิติที่กังวล (~1 นาที):</p>
          <div className="grid grid-cols-2 gap-2">
            {dimensionKeys.map((key) => {
              const info = DIMENSIONS_INFO[key];
              return (
                <div
                  key={key}
                  onClick={() => onStartAssessment(key)}
                  className="bg-white rounded-2xl p-3 border border-slate-100 shadow-card hover:border-v-sky cursor-pointer active:scale-95 transition-all flex items-center space-x-2.5"
                >
                  <div className="w-9 h-9 rounded-xl bg-v-cream border border-slate-100 flex items-center justify-center text-lg shrink-0">
                    {info.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-v-slate-dark truncate">{info.title}</h4>
                    <p className="text-[10px] text-v-slate-muted">{info.count} ข้อ • {info.time}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Quick Relief & Booking Shortcuts */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          onClick={onOpenRelief}
          className="bg-gradient-to-br from-v-pastel-mint to-white p-3 rounded-2xl border border-v-mint/20 shadow-sm flex items-center space-x-2.5 text-left active:scale-95 transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-v-mint text-white flex items-center justify-center shadow-sm shrink-0">
            <Wind className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-v-slate-dark">กล่องผ่อนคลาย</h4>
            <p className="text-[10px] text-v-mint font-medium">ฝึกหายใจ 4-4-4-4</p>
          </div>
        </button>

        <button
          onClick={onOpenBooking}
          className="bg-gradient-to-br from-v-sun to-white p-3 rounded-2xl border border-v-yellow/20 shadow-sm flex items-center space-x-2.5 text-left active:scale-95 transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-v-yellow text-white flex items-center justify-center shadow-sm shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-v-slate-dark">นัดหมายปรึกษา</h4>
            <p className="text-[10px] text-v-yellow font-medium">ศูนย์ศุภระ NMU</p>
          </div>
        </button>
      </div>

      {/* 5. Footer Trust & Privacy Stamp */}
      <div className="text-center pt-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-v-slate text-[11px] font-medium">
          <Sparkles className="w-3 h-3 text-v-yellow" /> ข้อมูลประมวลผลบนเครื่อง ปลอดภัยตามมาตรฐาน PDPA
        </div>
      </div>
    </div>
  );
}
