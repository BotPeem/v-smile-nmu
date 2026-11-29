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
  const [hasStarted, setHasStarted] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cycleCount, setCycleCount] = useState(1);

  const currentPhase = PHASES[phaseIndex];

  useEffect(() => {
    if (!isActive) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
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

  const handleStart = () => {
    setHasStarted(true);
    setIsActive(true);
  };

  const handleToggle = () => {
    if (!hasStarted) {
      handleStart();
    } else {
      setIsActive(!isActive);
    }
  };

  const handleReset = () => {
    setIsActive(false);
    setHasStarted(false);
    setPhaseIndex(0);
    setSecondsLeft(4);
    setCycleCount(1);
  };

  const activeScale = hasStarted ? currentPhase.scaleClass : 'scale-100';
  const activeColor = hasStarted ? currentPhase.color : '#10B981';
  const activeBg = hasStarted ? currentPhase.bgColor : '#D1FAE5';

  return (
    <div className="w-full flex flex-col items-center space-y-5">
      {/* Dynamic Animated Breathing Circle */}
      <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center my-2">
        {/* Outer Glow Halo */}
        <div 
          className={`absolute inset-0 rounded-full transition-all duration-1000 opacity-35 dark:opacity-25 blur-xl ${activeScale}`}
          style={{ backgroundColor: activeBg }}
        />

        {/* Concentric Outer Circle */}
        <div 
          className={`absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full border-4 border-dashed transition-all duration-1000 flex items-center justify-center ${activeScale}`}
          style={{ borderColor: activeColor, backgroundColor: `${activeBg}33` }}
        />

        {/* Inner Solid Circle with Mascot */}
        <div 
          className={`relative w-44 h-44 sm:w-48 sm:h-48 rounded-full bg-white dark:bg-v-night-elevated shadow-cute border-2 transition-all duration-1000 flex flex-col items-center justify-center ${activeScale}`}
          style={{ borderColor: activeColor }}
        >
          <Mascot state="breathing" size={88} animate={false} />
          
          {hasStarted ? (
            <div 
              className="text-2xl font-black transition-colors -mt-2"
              style={{ color: activeColor }}
            >
              {secondsLeft}s
            </div>
          ) : (
            <div className="text-xs font-bold text-v-mint dark:text-emerald-300 -mt-1">
              4 - 4 - 4 - 4
            </div>
          )}
        </div>
      </div>

      {/* Instructional Text */}
      <div className="text-center space-y-1 min-h-[68px]">
        {hasStarted ? (
          <>
            <h3 
              className="text-lg font-bold transition-colors"
              style={{ color: activeColor }}
            >
              {currentPhase.label}
            </h3>
            <p className="text-xs text-v-slate dark:text-slate-300">{currentPhase.sub}</p>
            <span className="inline-block text-[11px] font-semibold text-v-slate-muted dark:text-slate-300 bg-slate-100 dark:bg-v-night-elevated px-2.5 py-0.5 rounded-full mt-1">
              รอบที่ {cycleCount} • จังหวะ 4-4-4-4
            </span>
          </>
        ) : (
          <>
            <h3 className="text-base sm:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2]">
              พร้อมเริ่มฝึกหายใจแล้วหรือยังครับ?
            </h3>
            <p className="text-xs text-v-slate dark:text-slate-300">
              อ่านขั้นตอนและประโยชน์ให้เรียบร้อย แล้วกดปุ่ม "เริ่มฝึกหายใจ" ด้านล่างได้เลย
            </p>
          </>
        )}
      </div>

      {/* 4-Phase Step Indicators */}
      <div className="grid grid-cols-4 gap-1.5 w-full max-w-sm">
        {PHASES.map((p, idx) => {
          const isCurrent = hasStarted && phaseIndex === idx;
          return (
            <div
              key={p.phase}
              className={`py-2 px-1 rounded-xl text-center border transition-all ${
                isCurrent
                  ? 'bg-white dark:bg-v-night-elevated border-v-mint dark:border-emerald-400 text-v-mint dark:text-emerald-300 font-bold shadow-sm scale-105'
                  : 'bg-slate-50/70 dark:bg-v-night-elevated/50 border-slate-100 dark:border-v-night-border text-v-slate-muted dark:text-slate-400 text-[11px]'
              }`}
            >
              <div className="text-[10px]">
                {idx + 1}. {p.phase === 'inhale' ? 'สูดเข้า' : p.phase === 'hold1' ? 'กลั้นไว้' : p.phase === 'exhale' ? 'ผ่อนออก' : 'นิ่งสบาย'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Controls */}
      <div className="flex items-center space-x-3 pt-1">
        {!hasStarted ? (
          <button
            onClick={handleStart}
            className="px-8 py-3 rounded-full bg-v-mint dark:bg-emerald-500 text-white font-bold text-sm shadow-md flex items-center gap-2 hover:bg-[#059669] dark:hover:bg-emerald-400 active:scale-95 transition-all"
          >
            <Play className="w-4 h-4 fill-white" /> เริ่มฝึกหายใจ
          </button>
        ) : (
          <>
            <button
              onClick={handleToggle}
              className="px-6 py-2.5 rounded-full bg-v-mint dark:bg-emerald-500 text-white font-bold text-sm shadow-sm flex items-center gap-2 hover:bg-[#059669] dark:hover:bg-emerald-400 active:scale-95 transition-all"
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
              className="p-2.5 rounded-full bg-white dark:bg-v-night-elevated border border-slate-200 dark:border-v-night-border text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#333B63] active:scale-95 transition-all"
              title="เริ่มใหม่"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
