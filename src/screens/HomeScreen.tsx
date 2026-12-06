import { useState } from 'react';
import { Mascot, MascotState } from '../components/Mascot';
import { DimensionKey, DIMENSIONS_INFO } from '../data/assessments';
import {
  ShieldCheck,
  Sparkles,
  Wind,
  Calendar,
  ArrowRight,
  Heart,
  Smile,
  Meh,
  BatteryLow,
  Frown,
  CloudRain,
  Zap,
  Sun,
  BatteryCharging,
  MessageCircleHeart,
  Clock,
  Lock,
  MapPin,
  ChevronRight,
  Check,
} from 'lucide-react';

interface HomeScreenProps {
  onStartAssessment: (dimension?: DimensionKey) => void;
  onOpenRelief: () => void;
  onOpenBooking: () => void;
}

interface MoodOption {
  id: string;
  icon: typeof Smile;
  label: string;
  mascotState: MascotState;
  iconColor: string;
  activeBg: string;
  activeBorder: string;
  response: string;
  ctaLabel: string;
  ctaAction: 'assessment' | 'relief' | 'booking';
}

export function HomeScreen({ onStartAssessment, onOpenRelief, onOpenBooking }: HomeScreenProps) {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);

  const moods: MoodOption[] = [
    {
      id: 'happy',
      icon: Smile,
      label: 'สดใส',
      mascotState: 'welcome',
      iconColor: 'text-amber-500 dark:text-amber-300',
      activeBg: 'bg-v-sun/90 dark:bg-sky-500/20',
      activeBorder: 'border-v-yellow dark:border-amber-300/70',
      response: 'ดีใจด้วยนะที่มีวันที่สดใส! ขอให้เก็บพลังบวกและรอยยิ้มนี้ไว้ได้ทั้งวันเลยนะครับ',
      ctaLabel: 'เช็กสุขภาวะ 4 มิติ',
      ctaAction: 'assessment',
    },
    {
      id: 'okay',
      icon: Meh,
      label: 'พอไหว',
      mascotState: 'welcome',
      iconColor: 'text-emerald-500 dark:text-emerald-300',
      activeBg: 'bg-v-pastel-mint/80 dark:bg-emerald-500/20',
      activeBorder: 'border-v-mint dark:border-emerald-400/70',
      response: 'สู้ๆ นะครับ ค่อยๆ ก้าวไปทีละนิดในจังหวะของตัวเองก็เก่งมากแล้วครับ',
      ctaLabel: 'เช็กใจประจำวัน',
      ctaAction: 'assessment',
    },
    {
      id: 'tired',
      icon: BatteryLow,
      label: 'หมดไฟ',
      mascotState: 'listening',
      iconColor: 'text-sky-500 dark:text-sky-300',
      activeBg: 'bg-v-sky/50 dark:bg-sky-500/20',
      activeBorder: 'border-v-blue dark:border-sky-400/70',
      response: 'เหนื่อยก็หยุดพักได้นะครับ อย่าลืมใจดีกับร่างกายและหัวใจตัวเองให้มากๆ นะ',
      ctaLabel: 'พักหายใจ 4-4-4-4',
      ctaAction: 'relief',
    },
    {
      id: 'stressed',
      icon: Frown,
      label: 'เครียด',
      mascotState: 'breathing',
      iconColor: 'text-orange-500 dark:text-orange-300',
      activeBg: 'bg-orange-50 dark:bg-indigo-500/25',
      activeBorder: 'border-orange-400 dark:border-orange-300/70',
      response: 'สูดลมหายใจลึกๆ นะครับ ลองแวะฝึก Box Breathing ให้ใจค่อยๆ เบาลงก่อนได้นะ',
      ctaLabel: 'เปิดกล่องฝึกหายใจ',
      ctaAction: 'relief',
    },
    {
      id: 'sad',
      icon: CloudRain,
      label: 'ไม่โอเค',
      mascotState: 'caring_hug',
      iconColor: 'text-rose-500 dark:text-rose-300',
      activeBg: 'bg-v-pastel-rose/90 dark:bg-rose-500/20',
      activeBorder: 'border-v-rose dark:border-rose-400/70',
      response: 'น้อง V-Smile ขอกอดแน่นๆ นะครับ คุณไม่ได้อยู่คนเดียว ศูนย์ศุภระพร้อมรับฟังเสมอ',
      ctaLabel: 'นัดคุยกับศูนย์ศุภระ',
      ctaAction: 'booking',
    },
  ];

  const dimensionMeta: Record<
    DimensionKey,
    {
      icon: typeof Zap;
      color: string;
      bg: string;
      badgeBg: string;
      hoverBorder: string;
      shortDesc: string;
    }
  > = {
    st5: {
      icon: Zap,
      color: 'text-amber-600 dark:text-amber-300',
      bg: 'bg-amber-50 dark:bg-v-night-elevated',
      badgeBg: 'bg-amber-100/80 text-amber-800 dark:bg-v-night-elevated dark:text-amber-200 dark:border dark:border-amber-300/35',
      hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-300/55',
      shortDesc: 'แบบประเมินความเครียด กรมสุขภาพจิต',
    },
    cbi: {
      icon: BatteryCharging,
      color: 'text-orange-600 dark:text-orange-300',
      bg: 'bg-orange-50 dark:bg-v-night-elevated',
      badgeBg: 'bg-orange-100/80 text-orange-800 dark:bg-v-night-elevated dark:text-orange-200 dark:border dark:border-orange-300/35',
      hoverBorder: 'hover:border-orange-300 dark:hover:border-orange-300/55',
      shortDesc: 'วัดระดับความเหนื่อยล้าและภาวะหมดไฟ',
    },
    who5: {
      icon: Sun,
      color: 'text-emerald-600 dark:text-emerald-300',
      bg: 'bg-emerald-50 dark:bg-emerald-400/15',
      badgeBg: 'bg-emerald-100/80 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-200',
      hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-400/50',
      shortDesc: 'ดัชนีสุขภาวะทางใจ องค์การอนามัยโลก',
    },
    gad7: {
      icon: MessageCircleHeart,
      color: 'text-sky-600 dark:text-sky-300',
      bg: 'bg-sky-50 dark:bg-sky-400/15',
      badgeBg: 'bg-sky-100/80 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200',
      hoverBorder: 'hover:border-sky-300 dark:hover:border-sky-400/50',
      shortDesc: 'คัดกรองความวิตกกังวลฉบับสากล',
    },
  };

  const currentMoodObj = moods.find((m) => m.id === selectedMood);
  const dimensionKeys: DimensionKey[] = ['st5', 'cbi', 'who5', 'gad7'];

  const handleMoodCta = (action: MoodOption['ctaAction']) => {
    if (action === 'relief') onOpenRelief();
    else if (action === 'booking') onOpenBooking();
    else onStartAssessment();
  };

  return (
    <div className="w-full flex flex-col space-y-6 pb-28 lg:pb-12 pt-3 md:pt-6 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Top Row: Hero Greeting + Daily Mood Check-in */}
      <section aria-label="ต้อนรับและสำรวจอารมณ์ประจำวัน" className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 items-stretch">
        {/* Hero Greeting Card */}
        <div className="lg:col-span-7 bg-gradient-to-br from-v-sun/90 via-[#FFFDF2] to-white dark:from-[#262E52] dark:via-[#222845] dark:to-v-night-surface rounded-squircle-lg p-5 md:p-6 lg:p-7 border-2 border-v-yellow/30 dark:border-sky-400/25 shadow-cute dark:shadow-cute-night relative overflow-hidden flex flex-col justify-center transition-colors">
          {/* Subtle decorative ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-v-sky/25 dark:bg-sky-400/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-8 w-36 h-36 rounded-full bg-v-yellow/15 dark:bg-indigo-400/10 blur-2xl"
          />
          {/* Cozy Twilight subtle stars (dark mode only) */}
          <div aria-hidden="true" className="hidden dark:block pointer-events-none absolute top-4 right-8 w-1.5 h-1.5 rounded-full bg-sky-200/60" />
          <div aria-hidden="true" className="hidden dark:block pointer-events-none absolute top-9 right-16 w-1 h-1 rounded-full bg-amber-200/50" />
          <div aria-hidden="true" className="hidden dark:block pointer-events-none absolute bottom-6 right-12 w-1.5 h-1.5 rounded-full bg-indigo-200/40" />

          <div className="relative flex items-center gap-3.5 md:gap-5">
            <div className="shrink-0 -ml-1">
              <Mascot state={currentMoodObj?.mascotState ?? 'welcome'} size={98} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-v-mint/25 dark:border-emerald-400/30 shadow-sm">
                  <ShieldCheck className="w-3.5 h-3.5" /> ไม่ระบุตัวตน 100%
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-v-night-elevated text-v-slate dark:text-slate-300 text-[11px] font-medium border border-slate-200/70 dark:border-v-night-border">
                  ศูนย์ศุภระ ม.นวมินทราธิราช
                </span>
              </div>

              <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug tracking-tight">
                สวัสดีครับ! วันนี้ใจเป็นอย่างไรบ้าง?
              </h1>
              <p className="text-xs sm:text-sm text-v-slate dark:text-slate-300 mt-1.5 leading-relaxed">
                พื้นที่ปลอดภัยไร้การตัดสิน ให้คุณสำรวจสุขภาวะทางใจและผ่อนคลายได้ทุกเมื่อโดยไม่ต้องบอกชื่อ
              </p>
            </div>
          </div>

          {currentMoodObj && (
            <div
              key={currentMoodObj.id}
              className="relative mt-4 p-3.5 rounded-2xl bg-white/95 dark:bg-v-night-elevated border border-v-yellow/35 dark:border-sky-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-fadeIn shadow-sm"
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-v-cream dark:bg-v-night-surface border border-slate-100 dark:border-v-night-border flex items-center justify-center shrink-0">
                  <currentMoodObj.icon className={`w-4 h-4 ${currentMoodObj.iconColor}`} />
                </div>
                <p className="text-xs md:text-sm font-medium text-v-slate-dark dark:text-[#FFFBF2] leading-relaxed">
                  {currentMoodObj.response}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleMoodCta(currentMoodObj.ctaAction)}
                className="self-start sm:self-center shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-v-sky/35 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 hover:bg-v-sky/60 dark:hover:bg-sky-500/30 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue"
              >
                {currentMoodObj.ctaLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Daily Mood Pulse Micro Check-in */}
        <div className="lg:col-span-5 bg-white dark:bg-v-night-surface rounded-squircle-lg p-4 md:p-5 lg:p-6 border border-slate-100 dark:border-v-night-border shadow-card flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm md:text-base font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-v-rose fill-v-rose/20 shrink-0" />
              <span>วันนี้คุณรู้สึกอย่างไร?</span>
            </h2>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-50 dark:bg-v-night-elevated text-v-slate-muted dark:text-slate-300 border border-slate-100 dark:border-v-night-border shrink-0">
              {currentMoodObj ? `เลือก: ${currentMoodObj.label}` : 'แตะบอกอารมณ์'}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5 sm:gap-2 my-auto" role="group" aria-label="เลือกอารมณ์ประจำวัน">
            {moods.map((m) => {
              const Icon = m.icon;
              const isSelected = selectedMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedMood(isSelected ? null : m.id)}
                  className={`relative flex flex-col items-center justify-center min-h-[68px] py-2.5 px-1 rounded-2xl transition-all duration-200 active:scale-95 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue ${
                    isSelected
                      ? `${m.activeBg} ${m.activeBorder} text-v-slate-dark dark:text-[#FFFBF2] shadow-sm -translate-y-0.5`
                      : 'bg-slate-50/75 dark:bg-v-night-elevated/75 border-slate-100 dark:border-v-night-border text-v-slate dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-v-night-elevated hover:border-slate-200 dark:hover:border-sky-400/30'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-v-mint dark:bg-emerald-400 text-white dark:text-v-night-bg flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                  <Icon className={`w-6 h-6 mb-1 transition-transform duration-200 ${isSelected ? 'scale-110' : ''} ${m.iconColor}`} />
                  <span className="text-[10px] sm:text-[11px] font-semibold leading-tight">{m.label}</span>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-v-slate-muted dark:text-slate-400 mt-3.5 text-center leading-relaxed">
            เช็กอินอารมณ์ชั่วคราวบนหน้าจอ ไม่มีการบันทึกเก็บไว้ในระบบ
          </p>
        </div>
      </section>

      {/* 2. Hybrid Assessment Selector */}
      <section aria-label="แบบประเมินสุขภาวะทางใจ" className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-sm md:text-base font-bold text-v-slate-dark dark:text-[#FFFBF2]">
              เครื่องมือคัดกรองสุขภาวะทางใจ
            </h2>
            <p className="text-[11px] md:text-xs text-v-slate-muted dark:text-slate-400">
              เลือกประเมินครบทั้ง 4 มิติ หรือเช็กเฉพาะด้านที่คุณกังวล
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-v-sky/30 dark:bg-sky-500/15 text-v-blue dark:text-sky-300 border border-v-sky/50 dark:border-sky-400/25">
            <Sparkles className="w-3.5 h-3.5" /> แบบประเมินมาตรฐานทางการแพทย์
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 items-stretch">
          {/* Primary Full 4D Assessment Hero Card */}
          <button
            type="button"
            onClick={() => onStartAssessment()}
            className="lg:col-span-5 text-left w-full bg-gradient-to-br from-v-blue via-[#0369A1] to-[#075985] dark:from-[#1D4ED8] dark:via-[#1E40AF] dark:to-[#312E81] rounded-squircle-lg p-5 md:p-6 text-white shadow-cute dark:shadow-cute-night hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 active:scale-[0.99] relative overflow-hidden group flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue focus-visible:ring-offset-2 dark:focus-visible:ring-offset-v-night-bg"
          >
            {/* Subtle decorative glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-sky-300/20 blur-2xl group-hover:scale-110 transition-transform duration-500"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -left-8 w-32 h-32 rounded-full bg-amber-300/15 blur-2xl"
            />

            <div className="relative space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/20 text-white backdrop-blur-sm border border-white/15">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" /> แนะนำ
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-black/15 text-sky-100">
                  <Clock className="w-3 h-3" /> 23 ข้อ • ~4 นาที
                </span>
              </div>

              <div>
                <h3 className="text-base md:text-lg font-bold tracking-tight leading-snug">
                  ประเมินสุขภาพใจครบ 4 มิติ
                </h3>
                <p className="text-xs md:text-sm text-sky-100/95 leading-relaxed mt-1.5">
                  คัดกรองครอบคลุมทุกด้านในครั้งเดียว พร้อมรับการ์ดสรุปผล (Pre-Visit Summary Card) สำหรับใช้พูดคุยกับนักจิตวิทยา
                </p>
              </div>

              {/* 4 Dimension Pills Preview */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(['st5', 'who5', 'cbi', 'gad7'] as DimensionKey[]).map((key) => (
                  <span
                    key={key}
                    className="text-[10px] md:text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-white/15 border border-white/15 text-white/95"
                  >
                    {DIMENSIONS_INFO[key].name}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative flex items-center justify-between gap-2 pt-4 mt-4 border-t border-white/20">
              <span className="text-xs md:text-sm font-bold text-white">
                เริ่มประเมินครบ 4 มิติ
              </span>
              <span className="w-9 h-9 rounded-full bg-white text-v-blue flex items-center justify-center shadow-sm group-hover:translate-x-1 transition-transform shrink-0">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </button>

          {/* 2x2 Grid for Specific Individual Dimensions */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-v-slate dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-v-blue dark:text-sky-300" />
                หรือเลือกเช็กด่วนเฉพาะมิติที่กังวล (~1 นาที)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 md:gap-3.5 flex-1">
              {dimensionKeys.map((key) => {
                const info = DIMENSIONS_INFO[key];
                const meta = dimensionMeta[key];
                const Icon = meta.icon;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onStartAssessment(key)}
                    className={`group text-left bg-white dark:bg-v-night-surface rounded-squircle p-3.5 md:p-4 border border-slate-100 dark:border-v-night-border shadow-card ${meta.hoverBorder} hover:shadow-md hover:-translate-y-0.5 cursor-pointer active:scale-[0.98] transition-all duration-200 flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className={`w-10 h-10 md:w-11 md:h-11 rounded-xl ${meta.bg} ${meta.color} border border-slate-100/80 dark:border-white/10 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.badgeBg}`}>
                        {info.name}
                      </span>
                    </div>

                    <div className="space-y-0.5 min-w-0">
                      <h3 className="text-xs sm:text-sm md:text-[15px] font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug">
                        {info.title}
                      </h3>
                      <p className="hidden sm:block text-[11px] text-v-slate-muted dark:text-slate-400 line-clamp-1">
                        {meta.shortDesc}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100/80 dark:border-v-night-border/70">
                      <span className="text-[10px] md:text-xs font-medium text-v-slate-muted dark:text-slate-400">
                        {info.count} ข้อ • {info.time}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-500 group-hover:text-v-blue dark:group-hover:text-sky-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Quick Relief & Supara Booking Shortcuts */}
      <section aria-label="เมนูลัดผ่อนคลายและนัดหมาย" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
        <button
          type="button"
          onClick={onOpenRelief}
          className="group bg-gradient-to-br from-v-pastel-mint/70 via-[#F4FBF8] to-white dark:from-emerald-500/15 dark:via-v-night-surface dark:to-v-night-surface p-4 md:p-5 rounded-squircle border border-v-mint/25 dark:border-emerald-400/30 shadow-card flex items-center justify-between gap-3 text-left active:scale-[0.98] transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-mint"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-v-mint dark:bg-emerald-500 text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform">
              <Wind className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm md:text-base font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug">
                กล่องฝึกหายใจคลายเครียด
              </h3>
              <p className="text-[11px] md:text-xs text-emerald-700 dark:text-emerald-300 font-medium mt-0.5">
                Box Breathing 4-4-4-4 • ผ่อนคลายได้ทันที
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          type="button"
          onClick={onOpenBooking}
          className="group bg-gradient-to-br from-v-sun/75 via-[#FFFDF5] to-white dark:from-sky-500/15 dark:via-v-night-surface dark:to-v-night-surface p-4 md:p-5 rounded-squircle border border-v-yellow/30 dark:border-sky-400/30 shadow-card flex items-center justify-between gap-3 text-left active:scale-[0.98] transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-v-yellow dark:bg-sky-500 text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform">
              <Calendar className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm md:text-base font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug">
                นัดหมายปรึกษานักจิตวิทยา
              </h3>
              <p className="text-[11px] md:text-xs text-amber-700 dark:text-sky-300 font-medium mt-0.5 truncate">
                ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ (On-site)
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-700 dark:text-sky-300 shrink-0 group-hover:translate-x-1 transition-transform" />
        </button>
      </section>

      {/* 4. PDPA Trust & Clinic Location Strip */}
      <footer className="pt-1">
        <div className="bg-white/80 dark:bg-v-night-surface/90 rounded-2xl px-4 py-3 border border-slate-100 dark:border-v-night-border shadow-card flex flex-col md:flex-row items-center justify-center md:justify-between gap-2 text-[11px] md:text-xs text-v-slate dark:text-slate-300">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300 shrink-0" />
              ประมวลผลบนอุปกรณ์คุณเท่านั้น ตามมาตรฐาน PDPA
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Lock className="w-3.5 h-3.5 text-v-blue dark:text-sky-300 shrink-0" />
              ไม่ต้องเข้าสู่ระบบ ไม่เก็บชื่อจริง
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-v-slate-muted dark:text-slate-400 text-center">
            <MapPin className="w-3.5 h-3.5 text-v-rose dark:text-rose-300 shrink-0" />
            ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช
          </span>
        </div>
      </footer>
    </div>
  );
}
