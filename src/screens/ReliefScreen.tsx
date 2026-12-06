import { useState, useCallback } from 'react';
import { BreathingCircle, BreathingStateSnapshot } from '../components/BreathingCircle';
import { Wind, ArrowLeft, Heart, Sparkles, Activity, Brain, CheckCircle2 } from 'lucide-react';

interface ReliefScreenProps {
  onBack?: () => void;
}

const BOX_STEPS = [
  {
    num: 1,
    title: 'สูดลมหายใจเข้าลึกๆ ทางจมูก',
    duration: '4 วินาที',
    detail: 'ค่อยๆ สูดลมให้ท้องพองออกอย่างผ่อนคลาย',
    badgeClass: 'bg-v-pastel-mint text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    activeRing: 'border-v-mint dark:border-emerald-400 bg-v-pastel-mint/40 dark:bg-emerald-500/15',
  },
  {
    num: 2,
    title: 'กลั้นหายใจไว้เบาๆ ให้ท้องนิ่ง',
    duration: '4 วินาที',
    detail: 'ไม่ต้องเกร็งไหล่หรือลำคอ ปล่อยตัวสบายๆ',
    badgeClass: 'bg-v-sky/60 text-v-blue dark:bg-sky-500/20 dark:text-sky-300',
    activeRing: 'border-v-blue dark:border-sky-400 bg-v-sky/25 dark:bg-sky-500/15',
  },
  {
    num: 3,
    title: 'ค่อยๆ ผ่อนลมหายใจออกช้าๆ',
    duration: '4 วินาที',
    detail: 'ปล่อยลมออกสม่ำเสมอ พร้อมคลายความตึงเครียด',
    badgeClass: 'bg-v-sun text-amber-800 dark:bg-v-night-elevated dark:text-amber-200 dark:border dark:border-amber-300/40',
    activeRing: 'border-v-yellow dark:border-amber-300/80 bg-v-sun/55 dark:bg-v-night-elevated',
  },
  {
    num: 4,
    title: 'พักนิ่งสบายๆ ก่อนเริ่มรอบใหม่',
    duration: '4 วินาที',
    detail: 'หยุดรับรู้ความสงบเบาๆ ก่อนเริ่มต้นรอบถัดไป',
    badgeClass: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
    activeRing: 'border-violet-400 dark:border-violet-400 bg-violet-50/70 dark:bg-violet-500/15',
  },
];

export function ReliefScreen({ onBack }: ReliefScreenProps) {
  const [breathState, setBreathState] = useState<BreathingStateSnapshot>({
    hasStarted: false,
    isActive: false,
    phaseIndex: 0,
    completedCycles: 0,
  });

  const handleStateChange = useCallback((snapshot: BreathingStateSnapshot) => {
    setBreathState(snapshot);
  }, []);

  return (
    <div className="w-full flex flex-col space-y-5 pb-28 lg:pb-12 pt-2 md:pt-5 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Top Header Bar */}
      <div className="flex items-center justify-between gap-2">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="กลับหน้าหลัก"
            className="w-10 h-10 rounded-full bg-white dark:bg-v-night-surface border border-slate-200 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-v-night-elevated active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-mint"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : (
          <div className="w-10" />
        )}

        <div className="text-center">
          <h1 className="text-base md:text-xl font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center justify-center gap-2">
            <Wind className="w-5 h-5 text-v-mint dark:text-emerald-400" />
            <span>กล่องฝึกหายใจคลายเครียด</span>
          </h1>
          <p className="text-[11px] md:text-xs text-v-slate-muted dark:text-slate-400">
            Box Breathing 4-4-4-4 Technique
          </p>
        </div>

        <div className="w-10" />
      </div>

      {/* 2. Responsive Side-by-Side Layout on iPad (md+) & Desktop (lg+) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Central Breathing Arena */}
        <section
          aria-label="พื้นที่ฝึกหายใจ Box Breathing 4-4-4-4"
          className="md:col-span-7 bg-white dark:bg-v-night-surface rounded-squircle-lg p-5 md:p-7 border border-slate-100 dark:border-v-night-border shadow-cute dark:shadow-cute-night flex flex-col items-center justify-center transition-colors"
        >
          <BreathingCircle onStateChange={handleStateChange} />
        </section>

        {/* Right Column: Live-Synced Step Guide & Benefits */}
        <aside
          aria-label="วิธีฝึกและประโยชน์ของ Box Breathing"
          className="md:col-span-5 bg-white dark:bg-v-night-surface rounded-squircle-lg p-5 md:p-6 border border-slate-100 dark:border-v-night-border shadow-card flex flex-col justify-between space-y-4 transition-colors"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-v-pastel-mint dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm md:text-base font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug">
                  วิธีฝึกและประโยชน์ของ Box Breathing (4-4-4-4)
                </h2>
                <p className="text-xs text-v-slate dark:text-slate-300 leading-relaxed mt-1">
                  เทคนิคปรับจังหวะลมหายใจทางการแพทย์ ช่วยกระตุ้นระบบประสาทพาราซิมพาเทติก (Parasympathetic) ให้ร่างกายสงบลงอย่างรวดเร็ว
                </p>
              </div>
            </div>

            {/* 4-Step Live-Synced Breakdown */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                  จังหวะทั้ง 4 ขั้นตอน
                </span>
                {breathState.hasStarted && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-v-pastel-mint dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                    {breathState.isActive ? `กำลังฝึกขั้นที่ ${breathState.phaseIndex + 1}` : 'พักชั่วคราว'}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {BOX_STEPS.map((step, idx) => {
                  const isCurrentStep = breathState.hasStarted && breathState.phaseIndex === idx;
                  const isCompletedStep = breathState.hasStarted && idx < breathState.phaseIndex;
                  return (
                    <div
                      key={step.num}
                      className={`p-3 rounded-2xl border transition-all duration-200 flex items-start gap-3 ${
                        isCurrentStep
                          ? `${step.activeRing} shadow-sm`
                          : 'bg-slate-50/85 dark:bg-v-night-elevated/75 border-slate-100 dark:border-v-night-border'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 ${step.badgeClass}`}
                      >
                        {isCompletedStep ? <CheckCircle2 className="w-3.5 h-3.5" /> : step.num}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug">
                            {step.title}
                          </span>
                          <span className="text-[10px] font-semibold text-v-slate-muted dark:text-slate-400 shrink-0">
                            {step.duration}
                          </span>
                        </div>
                        <p className="text-[11px] text-v-slate-muted dark:text-slate-400 mt-0.5 leading-snug">
                          {step.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Key Clinical Benefits */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-50 dark:bg-v-night-elevated p-3 rounded-xl border border-slate-100 dark:border-v-night-border flex items-start gap-2.5">
                <Activity className="w-4 h-4 text-v-rose dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-snug">
                  <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2] block">
                    ลดอัตราชีพจร
                  </span>
                  <span className="text-v-slate-muted dark:text-slate-400">
                    หัวใจเต้นช้าลงและสงบ
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-v-night-elevated p-3 rounded-xl border border-slate-100 dark:border-v-night-border flex items-start gap-2.5">
                <Brain className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-snug">
                  <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2] block">
                    คืนสมาธิทันที
                  </span>
                  <span className="text-v-slate-muted dark:text-slate-400">
                    ลดความคิดฟุ้งซ่าน
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Gentle Recommendation Banner (Day warm butter / Night cozy twilight sky-emerald — no muddy yellow!) */}
          <div className="bg-gradient-to-r from-v-sun/75 via-[#FFFDF5] to-white dark:from-sky-500/15 dark:via-v-night-elevated dark:to-v-night-elevated p-3.5 rounded-2xl border border-v-yellow/30 dark:border-sky-400/30 text-xs text-v-slate dark:text-slate-200 flex items-start gap-2.5">
            <Heart className="w-4 h-4 text-v-yellow dark:text-sky-300 shrink-0 mt-0.5 fill-v-yellow/30 dark:fill-sky-300/30" />
            <p className="leading-relaxed">
              <span className="font-bold text-amber-800 dark:text-sky-200">คำแนะนำ:</span>{' '}
              เพียงทำต่อเนื่อง 3–5 รอบ จะรู้สึกเบาสบายและผ่อนคลายขึ้นอย่างเห็นได้ชัดครับ
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
