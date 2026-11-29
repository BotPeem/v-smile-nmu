import { useState } from 'react';
import { Mascot } from '../components/Mascot';
import { DimensionKey, DIMENSIONS_INFO } from '../data/assessments';
import { 
  ShieldCheck, Sparkles, Wind, Calendar, ArrowRight, Heart, 
  Smile, Meh, BatteryLow, Frown, CloudRain, Zap, Sun, BatteryCharging, MessageCircleHeart 
} from 'lucide-react';

interface HomeScreenProps {
  onStartAssessment: (dimension?: DimensionKey) => void;
  onOpenRelief: () => void;
  onOpenBooking: () => void;
}

export function HomeScreen({ onStartAssessment, onOpenRelief, onOpenBooking }: HomeScreenProps) {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);

  const moods = [
    { id: 'happy', icon: Smile, label: 'สดใส', iconColor: 'text-amber-500 dark:text-amber-300', response: 'ดีใจด้วยนะที่มีวันที่สดใส! ขอให้ยิ้มได้ทั้งวันเลยนะครับ' },
    { id: 'okay', icon: Meh, label: 'พอไหว', iconColor: 'text-emerald-500 dark:text-emerald-300', response: 'สู้ๆ นะครับ ค่อยๆ ก้าวไปทีละนิดก็เก่งมากแล้ว' },
    { id: 'tired', icon: BatteryLow, label: 'หมดไฟ', iconColor: 'text-sky-500 dark:text-sky-300', response: 'เหนื่อยก็พักได้นะ อย่าลืมใจดีกับตัวเองให้มากๆ นะครับ' },
    { id: 'stressed', icon: Frown, label: 'เครียด', iconColor: 'text-orange-500 dark:text-orange-300', response: 'สูดหายใจลึกๆ นะครับ ลองแวะฝึกหายใจในกล่องผ่อนคลายดูได้นะ' },
    { id: 'sad', icon: CloudRain, label: 'ไม่โอเค', iconColor: 'text-rose-500 dark:text-rose-300', response: 'น้อง V-Smile ขอกอดแน่นๆ นะ คุณไม่ได้อยู่คนเดียวนะครับ' },
  ];

  const dimensionIcons: Record<DimensionKey, { icon: typeof Zap; color: string; bg: string }> = {
    st5: { icon: Zap, color: 'text-amber-500 dark:text-amber-300', bg: 'bg-amber-50 dark:bg-amber-500/15' },
    cbi: { icon: BatteryCharging, color: 'text-orange-500 dark:text-orange-300', bg: 'bg-orange-50 dark:bg-orange-500/15' },
    who5: { icon: Sun, color: 'text-emerald-500 dark:text-emerald-300', bg: 'bg-emerald-50 dark:bg-emerald-500/15' },
    gad7: { icon: MessageCircleHeart, color: 'text-sky-500 dark:text-sky-300', bg: 'bg-sky-50 dark:bg-sky-500/15' },
  };

  const currentMoodObj = moods.find(m => m.id === selectedMood);
  const dimensionKeys: DimensionKey[] = ['st5', 'cbi', 'who5', 'gad7'];

  return (
    <div className="w-full flex flex-col space-y-5 pb-24 lg:pb-10 pt-3 md:pt-5 px-4 md:px-6 lg:px-8">
      {/* Top Row: Hero + Mood Pulse (2 columns on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* 1. Hero Greeting Card */}
        <div className="lg:col-span-7 bg-gradient-to-br from-v-sun via-[#FFFDF0] to-white dark:from-[#322C4D] dark:via-[#262B47] dark:to-v-night-surface rounded-squircle-lg p-5 md:p-6 border-2 border-v-yellow/30 dark:border-amber-400/30 shadow-cute dark:shadow-cute-night relative overflow-hidden flex flex-col justify-center transition-colors">
          <div className="flex items-center space-x-3 md:space-x-5">
            <div className="shrink-0 -ml-1">
              <Mascot state="welcome" size={96} />
            </div>
            <div className="flex-1">
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-emerald-500/20 text-v-mint dark:text-emerald-300 text-[11px] font-bold border border-v-mint/20 dark:border-emerald-400/30 mb-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Anonymous 100%
              </div>
              <h2 className="text-base md:text-xl font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-tight">
                สวัสดีครับ! วันนี้ใจเป็นอย่างไรบ้าง?
              </h2>
              <p className="text-xs md:text-sm text-v-slate dark:text-slate-300 mt-1 leading-relaxed">
                พื้นที่ปลอดภัย ไร้การตัดสิน เช็กสุขภาวะทางใจได้โดยไม่ต้องบอกชื่อ
              </p>
            </div>
          </div>

          {currentMoodObj && (
            <div className="mt-3.5 p-3 rounded-xl bg-white dark:bg-v-night-elevated border border-v-yellow/40 dark:border-amber-400/30 flex items-center gap-2.5 animate-fadeIn text-xs md:text-sm text-v-slate-dark dark:text-[#FFFBF2] shadow-sm">
              <currentMoodObj.icon className={`w-5 h-5 shrink-0 ${currentMoodObj.iconColor}`} />
              <span className="font-medium text-v-blue dark:text-sky-300">{currentMoodObj.response}</span>
            </div>
          )}
        </div>

        {/* 2. Daily Mood Pulse Micro Check-in */}
        <div className="lg:col-span-5 bg-white dark:bg-v-night-surface rounded-squircle p-4 md:p-5 border border-slate-100 dark:border-v-night-border shadow-card flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-v-rose fill-v-rose/20" /> วันนี้คุณรู้สึกอย่างไร?
            </span>
            <span className="text-[11px] text-v-slate-muted dark:text-slate-400">แตะบอกอารมณ์</span>
          </div>

          <div className="grid grid-cols-5 gap-1.5 md:gap-2 my-auto">
            {moods.map((m) => {
              const Icon = m.icon;
              const isSelected = selectedMood === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedMood(m.id)}
                  className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl transition-all duration-200 active:scale-95 border ${
                    isSelected
                      ? 'bg-v-sun dark:bg-amber-400/20 border-v-yellow dark:border-amber-400 text-v-slate-dark dark:text-[#FFFBF2] shadow-sm scale-105'
                      : 'bg-slate-50/60 dark:bg-v-night-elevated/70 border-slate-100 dark:border-v-night-border text-v-slate dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-v-night-elevated'
                  }`}
                >
                  <Icon className={`w-6 h-6 mb-1 ${m.iconColor}`} />
                  <span className="text-[10px] md:text-[11px] font-medium">{m.label}</span>
                </button>
              );
            })}
          </div>

          <p className="text-[10px] text-v-slate-muted dark:text-slate-400 mt-3 text-center">
            บันทึกความรู้สึกชั่วคราวเพื่อให้กำลังใจตัวเองในแต่ละวัน
          </p>
        </div>
      </div>

      {/* 3. Hybrid Assessment Selector */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">เครื่องมือคัดกรองสุขภาวะทางใจ</span>
          <span className="text-[11px] font-semibold text-v-blue dark:text-sky-300">แบบประเมินมาตรฐานทางการแพทย์</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Primary Full 4D Assessment Card */}
          <div 
            onClick={() => onStartAssessment()}
            className="lg:col-span-5 bg-gradient-to-br from-v-blue to-[#0369A1] dark:from-sky-600 dark:to-indigo-700 rounded-squircle p-5 text-white shadow-sm cursor-pointer hover:shadow-md transition-all active:scale-[0.99] relative overflow-hidden group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                  <h3 className="text-sm md:text-base font-bold tracking-tight">ประเมินสุขภาพใจครบ 4 มิติ</h3>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
                  เพียง 4 นาที
                </span>
              </div>

              <p className="text-xs md:text-sm text-blue-100 leading-relaxed mb-4 pr-2">
                วัดครบทั้ง 4 ด้าน: ความเครียด (ST-5), สุขภาวะ (WHO-5), หมดไฟ (CBI), และความกังวล (GAD-7) พร้อมรับการ์ดสรุปผล
              </p>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-white/15">
              <span className="text-[11px] md:text-xs font-medium text-white/95">
                รับ Pre-Visit Summary Card ยื่นศูนย์ศุภระ
              </span>
              <span className="w-8 h-8 rounded-full bg-white text-v-blue flex items-center justify-center font-bold text-xs shadow-sm group-hover:translate-x-1 transition-transform">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* 2x2 Grid for Specific Individual Dimensions */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <p className="text-[11px] md:text-xs text-v-slate-muted dark:text-slate-400 px-1 mb-2 lg:hidden">
              หรือเลือกเช็กด่วนเฉพาะมิติที่กังวล (~1 นาที):
            </p>
            <div className="grid grid-cols-2 gap-2.5 md:gap-3 h-full">
              {dimensionKeys.map((key) => {
                const info = DIMENSIONS_INFO[key];
                const iconMeta = dimensionIcons[key];
                const Icon = iconMeta.icon;
                return (
                  <div
                    key={key}
                    onClick={() => onStartAssessment(key)}
                    className="bg-white dark:bg-v-night-surface rounded-2xl p-3.5 md:p-4 border border-slate-100 dark:border-v-night-border shadow-card hover:border-v-sky dark:hover:border-sky-400/50 cursor-pointer active:scale-95 transition-all flex items-center space-x-3"
                  >
                    <div className={`w-10 h-10 md:w-11 md:h-11 rounded-xl ${iconMeta.bg} ${iconMeta.color} border border-slate-100/50 dark:border-white/5 flex items-center justify-center shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] truncate">{info.title}</h4>
                      <p className="text-[10px] md:text-xs text-v-slate-muted dark:text-slate-400">{info.count} ข้อ • {info.time}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Quick Relief & Booking Shortcuts */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <button
          onClick={onOpenRelief}
          className="bg-gradient-to-br from-v-pastel-mint to-white dark:from-emerald-500/15 dark:to-v-night-surface p-3.5 md:p-4 rounded-2xl border border-v-mint/20 dark:border-emerald-400/30 shadow-sm flex items-center space-x-3 text-left active:scale-95 transition-all hover:shadow-md"
        >
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-v-mint dark:bg-emerald-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <Wind className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">กล่องฝึกหายใจ</h4>
            <p className="text-[10px] md:text-xs text-v-mint dark:text-emerald-300 font-medium">ผ่อนคลาย Box Breathing 4-4-4-4</p>
          </div>
        </button>

        <button
          onClick={onOpenBooking}
          className="bg-gradient-to-br from-v-sun to-white dark:from-amber-500/15 dark:to-v-night-surface p-3.5 md:p-4 rounded-2xl border border-v-yellow/20 dark:border-amber-400/30 shadow-sm flex items-center space-x-3 text-left active:scale-95 transition-all hover:shadow-md"
        >
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-v-yellow dark:bg-amber-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">นัดหมายปรึกษา</h4>
            <p className="text-[10px] md:text-xs text-v-yellow dark:text-amber-300 font-medium">ศูนย์ศุภระ ม.นวมินทราธิราช</p>
          </div>
        </button>
      </div>

      {/* 5. Footer Trust & Privacy Stamp */}
      <div className="text-center pt-2">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-v-night-surface border border-transparent dark:border-v-night-border text-v-slate dark:text-slate-300 text-[11px] font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300" /> ข้อมูลประมวลผลบนเครื่องของคุณเท่านั้น ปลอดภัยตามมาตรฐาน PDPA
        </div>
      </div>
    </div>
  );
}
