import { useState, useCallback } from 'react';
import { BreathingCircle, BREATH_PHASES } from '../components/BreathingCircle';
import { Wind, ArrowLeft, Heart, Activity, Brain } from 'lucide-react';

interface ReliefScreenProps {
  onBack?: () => void;
}

export function ReliefScreen({ onBack }: ReliefScreenProps) {
  const [activePhase, setActivePhase] = useState(0);
  const [started, setStarted] = useState(false);

  const handlePhaseChange = useCallback((idx: number, isStarted: boolean) => {
    setActivePhase(idx);
    setStarted(isStarted);
  }, []);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-28 lg:pb-16 pt-2 space-y-6">
      {/* Kodomamo Mint Color-Blocked Banner Header */}
      <div className="rounded-squircle-lg bg-k-mint dot-texture-light text-white p-5 sm:p-7 flex items-center justify-between gap-4 shadow-card-clean">
        <div className="flex items-center gap-3.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="กลับหน้าแรก"
              className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
          )}
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-k-ink text-white text-[10px] font-extrabold mb-1">
              Box Breathing 4-4-4-4
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
              <Wind className="w-5 h-5" /> กล่องฝึกหายใจคลายเครียด
            </h1>
          </div>
        </div>
      </div>

      {/* Responsive 2-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left: Breathing Circle Arena */}
        <div className="md:col-span-7 bg-white rounded-squircle-lg p-6 sm:p-8 border-2 border-k-border shadow-card-clean flex flex-col items-center">
          <BreathingCircle onPhaseChange={handlePhaseChange} />
        </div>

        {/* Right: Synced Step-by-Step Guide */}
        <div className="md:col-span-5 bg-white rounded-squircle-lg p-6 border-2 border-k-border shadow-card-clean space-y-5">
          <div>
            <h2 className="text-base font-extrabold text-k-ink">
              วิธีฝึก Box Breathing (4-4-4-4)
            </h2>
            <p className="text-xs sm:text-sm text-k-slate mt-1 leading-relaxed">
              เทคนิคการหายใจสี่เหลี่ยมที่ใช้ในทางการแพทย์ ช่วยกระตุ้นระบบประสาทผ่อนคลายให้หัวใจสงบลงอย่างเป็นธรรมชาติ
            </p>
          </div>

          <div className="space-y-2">
            {BREATH_PHASES.map((step, idx) => {
              const isCurr = started && activePhase === idx;
              return (
                <div
                  key={step.phase}
                  className={`p-3 rounded-2xl border-2 flex items-center gap-3 transition-all ${
                    isCurr
                      ? 'bg-k-ink text-white border-k-ink shadow-sm'
                      : 'bg-k-surface border-transparent text-k-ink'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0"
                    style={{
                      backgroundColor: isCurr ? step.color : step.softBg,
                      color: isCurr ? '#FFFFFF' : '#1D1D1F',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold">{step.shortLabel} (4 วินาที)</p>
                    <p className={`text-[11px] leading-snug ${isCurr ? 'text-white/80' : 'text-k-muted'}`}>
                      {step.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-k-coral-soft p-3 rounded-2xl flex items-start gap-2">
              <Activity className="w-4 h-4 text-k-coral shrink-0 mt-0.5" />
              <div className="text-[11px] leading-tight">
                <span className="font-extrabold text-k-ink block">ลดอัตราชีพจร</span>
                <span className="text-k-slate">หัวใจเต้นสงบลง</span>
              </div>
            </div>
            <div className="bg-k-blue-soft p-3 rounded-2xl flex items-start gap-2">
              <Brain className="w-4 h-4 text-k-blue shrink-0 mt-0.5" />
              <div className="text-[11px] leading-tight">
                <span className="font-extrabold text-k-ink block">คืนสมาธิทันที</span>
                <span className="text-k-slate">ลดความฟุ้งซ่าน</span>
              </div>
            </div>
          </div>

          <div className="bg-k-yellow-soft border border-k-yellow/40 p-3.5 rounded-2xl text-xs text-k-ink flex items-start gap-2 leading-relaxed">
            <Heart className="w-4 h-4 text-k-yellow-deep shrink-0 mt-0.5 fill-k-yellow" />
            <span>
              <strong>คำแนะนำ:</strong> ทำต่อเนื่อง 3–5 รอบ (ประมาณ 1 นาที) จะช่วยให้ร่างกายผ่อนคลายลงอย่างเห็นได้ชัดครับ
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
