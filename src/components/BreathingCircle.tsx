import { useState, useEffect } from 'react';
import { Mascot } from './Mascot';
import { Play, Pause, RotateCcw } from 'lucide-react';

type BreathPhase = 'inhale' | 'hold1' | 'exhale' | 'hold2';

interface PhaseConfig {
  phase: BreathPhase;
  label: string;
  sub: string;
  scaleClass: string;
  color: string;
  bgColor: string;
}

const PHASES: PhaseConfig[] = [
  { phase: 'inhale', label: 'หายใจเข้าช้าๆ...', sub: 'สูดรับพลังบวกและความผ่อนคลาย', scaleClass: 'scale-110', color: '#10B981', bgColor: '#D1FAE5' },
  { phase: 'hold1', label: 'กลั้นหายใจนิ่งๆ...', sub: 'รักษาความสงบไว้ภายในจิตใจ', scaleClass: 'scale-110', color: '#0284C7', bgColor: '#BAE6FD' },
  { phase: 'exhale', label: 'ผ่อนลมหายใจออก...', sub: 'ปล่อยวางความตึงเครียดทั้งหมด', scaleClass: 'scale-90', color: '#F59E0B', bgColor: '#FEF3C7' },
  { phase: 'hold2', label: 'พักนิ่งสบายๆ...', sub: 'รับรู้ความว่างและปลอดโปร่ง', scaleClass: 'scale-95', color: '#8B5CF6', bgColor: '#EDE9FE' },
];

export function BreathingCircle() {
  const [isActive, setIsActive] = useState(true);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cycleCount, setCycleCount] = useState(1);

  const currentPhase = PHASES[phaseIndex];

  useEffect(() => {
    if (!isActive) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          // Switch to next phase
          setPhaseIndex((currIdx) => {
            const nextIdx = (currIdx + 1) % 4;
            if (nextIdx === 0) {
              setCycleCount((c) => c + 1);
            }
            return nextIdx;
          });
          return 4;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive]);

  const handleToggle = () => setIsActive(!isActive);

  const handleReset = () => {
    setIsActive(false);
    setPhaseIndex(0);
    setSecondsLeft(4);
    setCycleCount(1);
  };

  return (
    <div className="w-full flex flex-col items-center space-y-5">
      {/* Dynamic Animated Breathing Circle */}
      <div className="relative w-64 h-64 flex items-center justify-center my-2">
        {/* Outer Glow Halo */}
        <div 
          className={`absolute inset-0 rounded-full transition-all duration-1000 opacity-40 blur-xl ${currentPhase.scaleClass}`}
          style={{ backgroundColor: currentPhase.bgColor }}
        />

        {/* Concentric Outer Circle */}
        <div 
          className={`absolute w-56 h-56 rounded-full border-4 border-dashed transition-all duration-1000 flex items-center justify-center ${currentPhase.scaleClass}`}
          style={{ borderColor: currentPhase.color, backgroundColor: `${currentPhase.bgColor}55` }}
        />

        {/* Inner Solid Circle with Mascot */}
        <div 
          className={`relative w-44 h-44 rounded-full bg-white shadow-cute border-2 transition-all duration-1000 flex flex-col items-center justify-center ${currentPhase.scaleClass}`}
          style={{ borderColor: currentPhase.color }}
        >
          <Mascot state="breathing" size={88} animate={false} />
          
          {/* Big countdown digit */}
          <div 
            className="text-2xl font-black transition-colors -mt-2"
            style={{ color: currentPhase.color }}
          >
            {secondsLeft}s
          </div>
        </div>
      </div>

      {/* Instructional Text */}
      <div className="text-center space-y-1">
        <h3 
          className="text-lg font-bold transition-colors"
          style={{ color: currentPhase.color }}
        >
          {currentPhase.label}
        </h3>
        <p className="text-xs text-v-slate">{currentPhase.sub}</p>
        <span className="inline-block text-[11px] font-semibold text-v-slate-muted bg-slate-100 px-2.5 py-0.5 rounded-full mt-1">
          รอบที่ {cycleCount} • จังหวะ 4-4-4-4
        </span>
      </div>

      {/* 4-Phase Step Indicators */}
      <div className="grid grid-cols-4 gap-1.5 w-full max-w-xs">
        {PHASES.map((p, idx) => {
          const isCurrent = phaseIndex === idx;
          return (
            <div
              key={p.phase}
              className={`py-1.5 px-1 rounded-xl text-center border transition-all ${
                isCurrent
                  ? 'bg-white border-v-mint text-v-mint font-bold shadow-sm scale-105'
                  : 'bg-slate-50/70 border-slate-100 text-v-slate-muted text-[11px]'
              }`}
            >
              <div className="text-[10px]">{idx + 1}. {p.phase === 'inhale' ? 'สูดเข้า' : p.phase === 'hold1' ? 'กลั้นไว้' : p.phase === 'exhale' ? 'ผ่อนออก' : 'นิ่งสบาย'}</div>
            </div>
          );
        })}
      </div>

      {/* Controls */}
      <div className="flex items-center space-x-3 pt-1">
        <button
          onClick={handleToggle}
          className="px-6 py-2.5 rounded-full bg-v-mint text-white font-bold text-sm shadow-sm flex items-center gap-2 hover:bg-[#059669] active:scale-95 transition-all"
        >
          {isActive ? (
            <>
              <Pause className="w-4 h-4 fill-white" /> พักชั่วคราว
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-white" /> ทำต่อ
            </>
          )}
        </button>

        <button
          onClick={handleReset}
          className="p-2.5 rounded-full bg-white border border-slate-200 text-v-slate hover:bg-slate-50 active:scale-95 transition-all"
          title="เริ่มใหม่"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
