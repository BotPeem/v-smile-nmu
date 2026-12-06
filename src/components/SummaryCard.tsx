import { AssessmentResult, DimensionKey, DimensionScore } from '../types/assessment';
import { DIMENSIONS_INFO } from '../data/assessments';
import { Mascot, MascotState } from './Mascot';
import {
  ShieldCheck,
  QrCode,
  Building2,
  Heart,
  MapPin,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  HeartHandshake,
  Zap,
  Sun,
  BatteryCharging,
  MessageCircleHeart,
} from 'lucide-react';

interface SummaryCardProps {
  result: AssessmentResult;
}

const TRIAGE_META: Record<
  AssessmentResult['overallTriage'],
  {
    label: string;
    sublabel: string;
    icon: typeof CheckCircle2;
    mascotState: MascotState;
    topBarClass: string;
    bannerClass: string;
    iconBgClass: string;
    titleClass: string;
  }
> = {
  normal: {
    label: 'เกณฑ์ปกติ • สุขภาพใจแข็งแรง',
    sublabel: 'รักษาสมดุลการพักผ่อนและพลังบวกนี้ต่อไปนะครับ',
    icon: CheckCircle2,
    mascotState: 'welcome',
    topBarClass: 'from-emerald-400 via-v-mint to-teal-400',
    bannerClass:
      'bg-emerald-50/85 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-400/35',
    iconBgClass: 'bg-v-mint dark:bg-emerald-500 text-white',
    titleClass: 'text-emerald-800 dark:text-emerald-200',
  },
  mild: {
    label: 'เฝ้าระวังเล็กน้อย • มีความล้าสะสมบางส่วน',
    sublabel: 'ลองพักผ่อนให้เพียงพอ หรือแวะฝึกหายใจ Box Breathing 4-4-4-4',
    icon: Sparkles,
    mascotState: 'listening',
    topBarClass: 'from-amber-400 via-v-yellow to-sky-400',
    bannerClass:
      'bg-v-sun/70 dark:bg-v-night-elevated border-v-yellow/35 dark:border-amber-300/45',
    iconBgClass: 'bg-v-yellow dark:bg-amber-400 text-white dark:text-v-night-bg',
    titleClass: 'text-amber-900 dark:text-amber-200',
  },
  moderate: {
    label: 'ควรได้รับคำปรึกษา • ใจเริ่มส่งสัญญาณเหนื่อย',
    sublabel: 'การได้พูดคุยกับนักจิตวิทยาศูนย์ศุภระจะช่วยให้เบาใจขึ้นมากครับ',
    icon: AlertCircle,
    mascotState: 'caring_hug',
    topBarClass: 'from-orange-400 via-orange-500 to-rose-400',
    bannerClass:
      'bg-orange-50/90 dark:bg-v-night-elevated border-orange-200 dark:border-orange-300/45',
    iconBgClass: 'bg-orange-500 dark:bg-orange-400 text-white dark:text-v-night-bg',
    titleClass: 'text-orange-900 dark:text-orange-200',
  },
  severe: {
    label: 'ควรได้รับการดูแลเร่งด่วน • มีทีมพร้อมรับฟังเสมอ',
    sublabel: 'คุณไม่ต้องแบกรับไว้คนเดียวนะครับ ศูนย์ศุภระและสายด่วน 1323 พร้อมช่วยทันที',
    icon: HeartHandshake,
    mascotState: 'gentle_alert',
    topBarClass: 'from-rose-400 via-v-rose to-pink-500',
    bannerClass:
      'bg-v-pastel-rose/75 dark:bg-rose-500/15 border-v-rose/30 dark:border-rose-400/40',
    iconBgClass: 'bg-v-rose dark:bg-rose-500 text-white',
    titleClass: 'text-rose-900 dark:text-rose-200',
  },
};

const SEVERITY_STYLES: Record<
  DimensionScore['severity'],
  {
    pillClass: string;
    barClass: string;
  }
> = {
  normal: {
    pillClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/35',
    barClass: 'bg-emerald-500 dark:bg-emerald-400',
  },
  mild: {
    pillClass:
      'bg-amber-50 text-amber-900 border-amber-200 dark:bg-v-night-surface dark:text-amber-200 dark:border-amber-300/50',
    barClass: 'bg-amber-500 dark:bg-amber-300',
  },
  moderate: {
    pillClass:
      'bg-orange-50 text-orange-900 border-orange-200 dark:bg-v-night-surface dark:text-orange-200 dark:border-orange-300/50',
    barClass: 'bg-orange-500 dark:bg-orange-400',
  },
  severe: {
    pillClass:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-400/40',
    barClass: 'bg-rose-500 dark:bg-rose-400',
  },
};

const DIMENSION_UI: Record<
  DimensionKey,
  {
    icon: typeof Zap;
    iconClass: string;
    scaleNote: string;
  }
> = {
  st5: {
    icon: Zap,
    iconClass: 'text-amber-600 dark:text-amber-300',
    scaleNote: 'คะแนน 0–15 • ค่ายิ่งต่ำยิ่งผ่อนคลาย',
  },
  who5: {
    icon: Sun,
    iconClass: 'text-emerald-600 dark:text-emerald-300',
    scaleNote: 'คะแนน 0–25 • ค่ายิ่งสูงยิ่งสุขภาวะทางใจดี',
  },
  cbi: {
    icon: BatteryCharging,
    iconClass: 'text-orange-600 dark:text-orange-300',
    scaleNote: 'สัดส่วน 0–100% • ค่ายิ่งต่ำยิ่งมีพลังใจ',
  },
  gad7: {
    icon: MessageCircleHeart,
    iconClass: 'text-sky-600 dark:text-sky-300',
    scaleNote: 'คะแนน 0–21 • ค่ายิ่งต่ำยิ่งสงบ',
  },
};

export function SummaryCard({ result }: SummaryCardProps) {
  const triage = TRIAGE_META[result.overallTriage];
  const TriageIcon = triage.icon;
  const mascotState: MascotState = result.needsCrisisHotline ? 'gentle_alert' : triage.mascotState;

  return (
    <article
      id="v-smile-summary-card"
      aria-label="การ์ดสรุปผลสุขภาวะทางใจ V-Smile"
      className="w-full bg-white dark:bg-v-night-surface rounded-squircle-lg border-2 border-v-sky/65 dark:border-sky-400/30 shadow-cute dark:shadow-cute-night relative overflow-hidden transition-colors"
    >
      {/* Top Triage Accent Bar */}
      <div className={`h-2 w-full bg-gradient-to-r ${triage.topBarClass}`} />

      <div className="p-5 md:p-6 space-y-4">
        {/* 1. Header Meta Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-v-night-border pb-3">
          <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-v-sun dark:bg-sky-500/20 text-amber-900 dark:text-sky-200 border border-v-yellow/35 dark:border-sky-400/30 inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 shrink-0" /> ศูนย์ศุภระ ม.นวมินทราธิราช
          </span>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-bold tabular-nums px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-v-night-elevated text-v-slate-dark dark:text-[#FFFBF2] border border-slate-200/70 dark:border-v-night-border">
              {result.cardId}
            </span>
            <span className="text-v-slate-muted dark:text-slate-400 font-medium">
              {result.timestamp}
            </span>
          </div>
        </div>

        {/* 2. Overall Triage Summary Badge */}
        <div className={`rounded-2xl p-3.5 border flex items-start gap-3 ${triage.bannerClass}`}>
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${triage.iconBgClass}`}>
            <TriageIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-v-slate-muted dark:text-slate-400">
              สรุประดับการคัดกรองเบื้องต้น
            </p>
            <h3 className={`text-sm font-bold leading-snug mt-0.5 ${triage.titleClass}`}>
              {triage.label}
            </h3>
            <p className="text-[11px] md:text-xs text-v-slate dark:text-slate-300 mt-0.5 leading-relaxed">
              {triage.sublabel}
            </p>
          </div>
        </div>

        {/* 3. Mascot Encouragement Card */}
        <div className="flex items-center gap-3.5 bg-gradient-to-r from-v-pastel-rose/75 via-[#FFF7F8] to-white dark:from-rose-500/15 dark:via-[#292341] dark:to-v-night-elevated p-3.5 rounded-2xl border border-v-rose/20 dark:border-rose-400/25 shadow-sm">
          <div className="shrink-0 -my-1">
            <Mascot state={mascotState} size={74} />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-rose-700 dark:text-rose-300 mb-1 flex items-center gap-1">
              <span>น้อง V-Smile ขอมอบกำลังใจ</span>
              <Heart className="w-3.5 h-3.5 fill-current shrink-0" />
            </h4>
            <p className="text-xs md:text-sm text-v-slate-dark dark:text-[#FFFBF2] leading-relaxed font-medium">
              {result.affirmation}
            </p>
          </div>
        </div>

        {/* 4. 4-Dimension Visual Score Meters */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
              ผลการประเมินสุขภาวะทางใจ
            </h4>
            <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-v-sky/30 dark:bg-sky-500/20 text-v-blue dark:text-sky-300">
              {result.isFullCheckup ? 'ประเมินครบ 4 มิติ' : 'ประเมินเฉพาะมิติ'}
            </span>
          </div>

          <div className="space-y-2.5">
            {result.dimensions.map((dim) => {
              const scoreText =
                dim.key === 'cbi' ? `${dim.percentage}%` : `${dim.rawScore}/${dim.maxScore}`;
              const sevStyle = SEVERITY_STYLES[dim.severity];
              const dimUi = DIMENSION_UI[dim.key];
              const DimIcon = dimUi.icon;
              const info = DIMENSIONS_INFO[dim.key];

              return (
                <div
                  key={dim.key}
                  className="p-3.5 rounded-2xl bg-slate-50/85 dark:bg-v-night-elevated/85 border border-slate-100 dark:border-v-night-border space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <DimIcon className={`w-4 h-4 shrink-0 ${dimUi.iconClass}`} />
                      <span className="text-xs sm:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                        {dim.name}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white dark:bg-v-night-surface text-v-slate-muted dark:text-slate-300 border border-slate-200/70 dark:border-v-night-border">
                        {info.name}
                      </span>
                    </div>

                    <span
                      className={`font-bold px-2.5 py-0.5 rounded-full text-[11px] border tabular-nums ${sevStyle.pillClass}`}
                    >
                      {scoreText} • {dim.statusText}
                    </span>
                  </div>

                  {/* Meter Bar with subtle quartile guide ticks */}
                  <div className="w-full h-2.5 bg-slate-200/80 dark:bg-v-night-bg rounded-full overflow-hidden relative">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${sevStyle.barClass}`}
                      style={{ width: `${Math.max(6, dim.percentage)}%` }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 grid grid-cols-4"
                    >
                      <span className="border-r border-white/40 dark:border-v-night-surface/50" />
                      <span className="border-r border-white/40 dark:border-v-night-surface/50" />
                      <span className="border-r border-white/40 dark:border-v-night-surface/50" />
                      <span />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] text-v-slate-muted dark:text-slate-400">
                    <span>{dimUi.scaleNote}</span>
                    <span className="font-semibold tabular-nums">{dim.percentage}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. Footer: Clinic Location + PDPA Trust + Reference Stamp */}
        <div className="bg-slate-50 dark:bg-v-night-elevated p-3.5 rounded-2xl border border-slate-100 dark:border-v-night-border space-y-2.5">
          <div className="flex items-start gap-2 text-[11px] text-v-slate-dark dark:text-[#FFFBF2]">
            <MapPin className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0 mt-0.5" />
            <span className="font-semibold leading-snug">
              ยื่นการ์ดนี้ได้ที่ ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-v-night-border text-[10px] text-v-slate dark:text-slate-300">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0" />
              <div className="leading-tight min-w-0">
                <span className="font-bold text-v-blue dark:text-sky-300">Client-Side Only</span>
                <p className="text-v-slate-muted dark:text-slate-400">
                  ไม่มีการบันทึกประวัติสุขภาพส่วนตัวตามมาตรฐาน PDPA
                </p>
              </div>
            </div>

            <div className="w-9 h-9 rounded-xl bg-v-slate-dark dark:bg-v-night-bg border border-slate-700/50 dark:border-v-night-border text-white flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
