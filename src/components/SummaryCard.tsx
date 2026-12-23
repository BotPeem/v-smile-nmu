import { AssessmentResult, DimensionKey, DimensionScore } from '../types/assessment';
import { DIMENSIONS_INFO, CLINICAL_DISCLAIMER } from '../data/assessments';
import { Mascot, MascotColor } from './Mascot';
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
  ClipboardCheck,
  Activity,
  ShieldAlert,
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
    mascotColor: MascotColor;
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
    mascotColor: 'mint',
    topBarClass: 'bg-k-mint',
    bannerClass: 'bg-k-mint-soft border-k-mint/40',
    iconBgClass: 'bg-k-mint text-white',
    titleClass: 'text-k-mint-deep',
  },
  mild: {
    label: 'เฝ้าระวังเล็กน้อย • มีความล้าสะสมบางส่วน',
    sublabel: 'ลองพักผ่อนให้เพียงพอ หรือแวะฝึกหายใจ Box Breathing 4-4-4-4',
    icon: Sparkles,
    mascotColor: 'yellow',
    topBarClass: 'bg-k-yellow',
    bannerClass: 'bg-k-yellow-soft border-k-yellow/50',
    iconBgClass: 'bg-k-yellow text-k-ink',
    titleClass: 'text-k-yellow-deep',
  },
  moderate: {
    label: 'ควรได้รับคำปรึกษา • ใจเริ่มส่งสัญญาณเหนื่อย',
    sublabel: 'การได้พูดคุยกับนักจิตวิทยาศูนย์ศุภระจะช่วยให้เบาใจขึ้นมากครับ',
    icon: AlertCircle,
    mascotColor: 'coral',
    topBarClass: 'bg-k-coral',
    bannerClass: 'bg-k-coral-soft border-k-coral/40',
    iconBgClass: 'bg-k-coral text-white',
    titleClass: 'text-k-coral-deep',
  },
  severe: {
    label: 'ควรได้รับการดูแลเร่งด่วน • มีทีมพร้อมรับฟังเสมอ',
    sublabel: 'คุณไม่ต้องแบกรับไว้คนเดียวนะครับ ศูนย์ศุภระและสายด่วน 1323 พร้อมช่วยทันที',
    icon: HeartHandshake,
    mascotColor: 'coral',
    topBarClass: 'bg-k-coral-deep',
    bannerClass: 'bg-k-coral-soft border-k-coral/55',
    iconBgClass: 'bg-k-coral-deep text-white',
    titleClass: 'text-k-coral-deep',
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
    pillClass: 'bg-k-mint-soft text-k-mint-deep border-k-mint/35',
    barClass: 'bg-k-mint',
  },
  mild: {
    pillClass: 'bg-k-yellow-soft text-k-yellow-deep border-k-yellow/45',
    barClass: 'bg-k-yellow',
  },
  moderate: {
    pillClass: 'bg-orange-50 text-orange-800 border-orange-300',
    barClass: 'bg-orange-500',
  },
  severe: {
    pillClass: 'bg-k-coral-soft text-k-coral-deep border-k-coral/40',
    barClass: 'bg-k-coral',
  },
};

const DIMENSION_UI: Record<
  DimensionKey,
  {
    icon: typeof Zap;
    iconBg: string;
    iconClass: string;
    scaleNote: string;
  }
> = {
  q2: {
    icon: ClipboardCheck,
    iconBg: 'bg-k-mint-soft',
    iconClass: 'text-k-mint-deep',
    scaleNote: 'คัดกรองเบื้องต้น 0–2 ข้อ • 0 = ปกติ, ≥1 = แนะนำทำ 9Q',
  },
  q9: {
    icon: Activity,
    iconBg: 'bg-k-blue-soft',
    iconClass: 'text-k-blue-deep',
    scaleNote: 'คะแนน 0–27 • <7 ปกติ, 7–12 น้อย, 13–18 ปานกลาง, ≥19 รุนแรง',
  },
  q8: {
    icon: ShieldAlert,
    iconBg: 'bg-k-coral-soft',
    iconClass: 'text-k-coral-deep',
    scaleNote: 'คะแนน 0–52 • 0 ไม่มีแนวโน้ม, 1–8 น้อย, 9–16 ปานกลาง, ≥17 รุนแรง',
  },
  st5: {
    icon: Zap,
    iconBg: 'bg-k-yellow-soft',
    iconClass: 'text-k-yellow-deep',
    scaleNote: 'คะแนน 0–15 • 0–4 น้อย, 5–7 ปานกลาง, 8–15 มากถึงมากที่สุด',
  },
  who5: {
    icon: Sun,
    iconBg: 'bg-k-mint-soft',
    iconClass: 'text-k-mint-deep',
    scaleNote: 'คะแนน 0–25 • ค่ายิ่งสูงยิ่งสุขภาวะทางใจดี',
  },
  cbi: {
    icon: BatteryCharging,
    iconBg: 'bg-k-coral-soft',
    iconClass: 'text-k-coral-deep',
    scaleNote: 'สัดส่วน 0–100% • ค่ายิ่งต่ำยิ่งมีพลังใจ',
  },
  gad7: {
    icon: MessageCircleHeart,
    iconBg: 'bg-k-blue-soft',
    iconClass: 'text-k-blue-deep',
    scaleNote: 'คะแนน 0–21 • ค่ายิ่งต่ำยิ่งสงบ',
  },
};

export function SummaryCard({ result }: SummaryCardProps) {
  const triage = TRIAGE_META[result.overallTriage];
  const TriageIcon = triage.icon;
  const mascotColor: MascotColor = result.needsCrisisHotline ? 'coral' : triage.mascotColor;

  return (
    <article
      id="nmu-smile-summary-card"
      aria-label="การ์ดสรุปผลสุขภาวะทางใจ NMU-Smile"
      className="w-full bg-white rounded-squircle-lg border-2 border-k-border shadow-card-clean relative overflow-hidden"
    >
      {/* Top Triage Color-Block Bar */}
      <div className={`h-2.5 w-full ${triage.topBarClass}`} />

      <div className="p-5 sm:p-6 space-y-4">
        {/* 1. Header Meta Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-k-border pb-3.5">
          <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-k-ink text-white inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-k-mint shrink-0" />
            NMU-Smile • ศูนย์ศุภระ
          </span>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-extrabold tabular-nums px-2.5 py-0.5 rounded-lg bg-k-surface text-k-ink border border-k-border">
              {result.cardId}
            </span>
            <span className="text-k-muted font-semibold">{result.timestamp}</span>
          </div>
        </div>

        {/* 2. Overall Triage Summary Badge */}
        <div className={`rounded-2xl p-4 border-2 flex items-start gap-3 ${triage.bannerClass}`}>
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${triage.iconBgClass}`}
          >
            <TriageIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-k-muted">
              สรุประดับการคัดกรองเบื้องต้น
            </p>
            <h3 className={`text-sm sm:text-base font-extrabold leading-snug mt-0.5 ${triage.titleClass}`}>
              {triage.label}
            </h3>
            <p className="text-xs text-k-slate mt-0.5 leading-relaxed font-medium">
              {triage.sublabel}
            </p>
          </div>
        </div>

        {/* 3. Mascot Encouragement Banner */}
        <div className="flex items-center gap-3.5 bg-k-surface p-4 rounded-2xl border border-k-border">
          <div className="shrink-0">
            <Mascot color={mascotColor} size={78} animate={false} />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-extrabold text-k-coral-deep mb-1 flex items-center gap-1">
              <span>น้องฟุกุ (NMU-Smile) ขอมอบกำลังใจ</span>
              <Heart className="w-3.5 h-3.5 fill-current shrink-0" />
            </h4>
            <p className="text-xs sm:text-sm text-k-ink leading-relaxed font-semibold">
              {result.affirmation}
            </p>
          </div>
        </div>

        {/* 4. 4-Dimension Visual Score Meters */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs sm:text-sm font-extrabold text-k-ink">
              ผลการประเมินสุขภาวะทางใจ
            </h4>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-k-blue-soft text-k-blue-deep">
              {result.pathwayLabel ??
                (result.dimensions.length > 1
                  ? `Clinical Pathway • ${result.dimensions.length} ชุด`
                  : 'ตรวจด่วนเฉพาะด้าน')}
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
                  className="p-3.5 rounded-2xl bg-k-surface border border-k-border space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${dimUi.iconBg} ${dimUi.iconClass}`}
                      >
                        <DimIcon className="w-4 h-4" />
                      </span>
                      <span className="text-xs sm:text-sm font-extrabold text-k-ink">
                        {dim.name}
                      </span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-white text-k-slate border border-k-border">
                        {info.name}
                      </span>
                    </div>

                    <span
                      className={`font-extrabold px-2.5 py-0.5 rounded-full text-[11px] border tabular-nums ${sevStyle.pillClass}`}
                    >
                      {scoreText} • {dim.statusText}
                    </span>
                  </div>

                  {/* Meter Bar with subtle quartile ticks */}
                  <div className="w-full h-2.5 bg-gray-200 rounded-full overflow-hidden relative">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${sevStyle.barClass}`}
                      style={{ width: `${Math.max(6, dim.percentage)}%` }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 grid grid-cols-4"
                    >
                      <span className="border-r border-white/60" />
                      <span className="border-r border-white/60" />
                      <span className="border-r border-white/60" />
                      <span />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-k-muted">
                    <span>{dimUi.scaleNote}</span>
                    <span className="font-bold text-k-slate tabular-nums">{dim.percentage}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. Footer: Clinic Location + PDPA Trust + Reference Stamp */}
        <div className="bg-k-surface p-4 rounded-2xl border border-k-border space-y-3">
          <div className="flex items-start gap-2 text-xs text-k-ink">
            <MapPin className="w-4 h-4 text-k-blue shrink-0 mt-0.5" />
            <a
              href="https://maps.app.goo.gl/X3fiPzpkw4ECQNEUA"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold leading-snug hover:text-k-blue hover:underline transition-colors"
            >
              ยื่นการ์ดนี้ได้ที่ ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช
            </a>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-k-border text-[11px] text-k-slate">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-k-mint-deep shrink-0" />
              <div className="leading-tight min-w-0">
                <span className="font-extrabold text-k-ink">{CLINICAL_DISCLAIMER}</span>
                <p className="text-k-muted">
                  คำนวณบนอุปกรณ์ 100% (Client-Side Only) ไม่มีบันทึกประวัติส่วนตัวตามมาตรฐาน PDPA
                </p>
              </div>
            </div>

            <div className="w-9 h-9 rounded-xl bg-k-ink text-white flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
