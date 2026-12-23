import { useState, useEffect, useRef } from 'react';
import { Mascot } from './Mascot';
import { Play, Pause, RotateCcw, CheckCircle2 } from 'lucide-react';

export type BreathPhase = 'inhale' | 'hold1' | 'exhale' | 'hold2';

interface BreathingCircleProps {
  onPhaseChange?: (phaseIndex: number, hasStarted: boolean) => void;
}

interface PhaseConfig {
  phase: BreathPhase;
  shortLabel: string;
  label: string;
  sub: string;
  color: string;
  softBg: string;
}

const PHASE_DURATION_MS = 4000;

export const BREATH_PHASES: PhaseConfig[] = [
  {
    phase: 'inhale',
    shortLabel: 'สูดเข้า',
    label: 'หายใจเข้าช้าๆ...',
    sub: 'สูดลมหายใจลึกๆ ทางจมูกจนเต็มปอด',
    color: '#1EC98F',
    softBg: '#E6FAF3',
  },
  {
    phase: 'hold1',
    shortLabel: 'กลั้นไว้',
    label: 'กลั้นหายใจนิ่งๆ...',
    sub: 'ค้างไว้เบาๆ ให้ร่างกายและใจสงบ',
    color: '#5272FF',
    softBg: '#EEF2FF',
  },
  {
    phase: 'exhale',
    shortLabel: 'ผ่อนออก',
    label: 'ผ่อนลมหายใจออก...',
    sub: 'ค่อยๆ ปล่อยความตึงเครียดทั้งหมดออกช้าๆ',
    color: '#FF5E78',
    softBg: '#FFF0F3',
  },
  {
    phase: 'hold2',
    shortLabel: 'พักนิ่ง',
    label: 'พักนิ่งสบายๆ...',
    sub: 'รับรู้ความเบาสบายก่อนเริ่มรอบถัดไป',
    color: '#FFBC2C',
    softBg: '#FFF8E6',
  },
];

export function BreathingCircle({ onPhaseChange }: BreathingCircleProps) {
  // Manual-start ONLY: never auto-count on open!
  const [hasStarted, setHasStarted] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [phaseProgress, setPhaseProgress] = useState(0); // 0 to 1
  const [cycleCount, setCycleCount] = useState(1);
  const [goalCycles, setGoalCycles] = useState<number>(3); // 3, 5, or 0 (unlimited)
  const [completedGoal, setCompletedGoal] = useState(false);

  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const phaseIdxRef = useRef(0);
  const cycleRef = useRef(1);

  const currentPhase = BREATH_PHASES[phaseIndex];

  useEffect(() => {
    onPhaseChange?.(phaseIndex, hasStarted);
  }, [phaseIndex, hasStarted, onPhaseChange]);

  useEffect(() => {
    if (!isActive) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = now - lastFrameRef.current;
      lastFrameRef.current = now;
      elapsedRef.current += delta;

      while (elapsedRef.current >= PHASE_DURATION_MS) {
        elapsedRef.current -= PHASE_DURATION_MS;
        const nextIdx = (phaseIdxRef.current + 1) % 4;
        phaseIdxRef.current = nextIdx;
        setPhaseIndex(nextIdx);
        if (nextIdx === 0) {
          if (goalCycles > 0 && cycleRef.current >= goalCycles) {
            setCompletedGoal(true);
          }
          cycleRef.current += 1;
          setCycleCount(cycleRef.current);
        }
      }

      setPhaseProgress(elapsedRef.current / PHASE_DURATION_MS);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isActive, goalCycles]);

  const handleStart = () => {
    setHasStarted(true);
    setIsActive(true);
  };

  const handleToggle = () => {
    if (!hasStarted) {
      handleStart();
    } else {
      setIsActive((prev) => !prev);
    }
  };

  const handleReset = () => {
    setIsActive(false);
    setHasStarted(false);
    setPhaseIndex(0);
    setPhaseProgress(0);
    setCycleCount(1);
    setCompletedGoal(false);
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    phaseIdxRef.current = 0;
    cycleRef.current = 1;
  };

  const secondsLeft = Math.max(1, Math.ceil((1 - phaseProgress) * 4));

  // Smooth organic scale only after user starts
  const ease = 0.5 - 0.5 * Math.cos(Math.PI * phaseProgress);
  let dynamicScale = 1;
  if (hasStarted) {
    if (phaseIndex === 0) dynamicScale = 0.94 + ease * 0.16; // inhale expand
    else if (phaseIndex === 1) dynamicScale = 1.1; // hold full
    else if (phaseIndex === 2) dynamicScale = 1.1 - ease * 0.16; // exhale contract
    else dynamicScale = 0.94; // hold rest
  }

  const activeColor = hasStarted ? currentPhase.color : '#1EC98F';
  const activeSoft = hasStarted ? currentPhase.softBg : '#E6FAF3';

  // SVG Ring metrics
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = hasStarted ? circumference * (1 - phaseProgress) : circumference;

  return (
    <div className="w-full flex flex-col items-center space-y-5">
      {/* Cycle Goal Selector */}
      <div className="flex items-center gap-1.5 bg-k-surface p-1 rounded-full border border-k-border">
        {[
          { val: 3, label: '3 รอบ (แนะนำ)' },
          { val: 5, label: '5 รอบ' },
          { val: 0, label: 'อิสระ' },
        ].map((g) => (
          <button
            key={g.val}
            type="button"
            onClick={() => {
              setGoalCycles(g.val);
              setCompletedGoal(false);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              goalCycles === g.val
                ? 'bg-k-ink text-white shadow-xs'
                : 'text-k-slate hover:text-k-ink'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {/* Breathing Circle + 60fps SVG Progress Ring */}
      <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center my-1">
        <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 260 260">
          <circle
            cx="130"
            cy="130"
            r={radius}
            fill="none"
            stroke="#EEF2F6"
            strokeWidth="10"
          />
          <circle
            cx="130"
            cy="130"
            r={radius}
            fill="none"
            stroke={activeColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>

        {/* Soft expanding inner circle */}
        <div
          className="relative w-44 h-44 sm:w-48 sm:h-48 rounded-full border-4 flex flex-col items-center justify-center shadow-card-clean"
          style={{
            backgroundColor: activeSoft,
            borderColor: activeColor,
            transform: `scale(${dynamicScale})`,
            transition: hasStarted ? 'border-color 0.35s ease, background-color 0.35s ease' : 'transform 0.3s ease',
          }}
        >
          <Mascot mood="breathing" size={96} animate={false} />
          {hasStarted ? (
            <span className="text-2xl font-extrabold -mt-1" style={{ color: activeColor }}>
              {secondsLeft}s
            </span>
          ) : (
            <span className="text-xs font-extrabold text-k-mint-deep mt-1">4 - 4 - 4 - 4</span>
          )}
        </div>
      </div>

      {/* Status Text */}
      <div className="text-center space-y-1 min-h-[68px]">
        {hasStarted ? (
          <>
            <h3 className="text-xl font-extrabold" style={{ color: activeColor }}>
              {currentPhase.label}
            </h3>
            <p className="text-xs sm:text-sm text-k-slate font-medium">{currentPhase.sub}</p>
            <span className="inline-block text-[11px] font-bold text-k-ink bg-k-surface border border-k-border px-3 py-0.5 rounded-full mt-1">
              รอบที่ {cycleCount}{goalCycles > 0 ? ` / ${goalCycles}` : ''} • จังหวะ 4 วินาที
            </span>
          </>
        ) : (
          <>
            <h3 className="text-lg font-extrabold text-k-ink">
              พร้อมเริ่มฝึกหายใจแล้วหรือยังครับ?
            </h3>
            <p className="text-xs sm:text-sm text-k-slate max-w-sm">
              อ่านขั้นตอนให้สบายใจก่อน แล้วกดปุ่ม "เริ่มฝึกหายใจ" ด้านล่างเมื่อคุณพร้อม
            </p>
          </>
        )}
      </div>

      {/* Gentle Celebration Banner once goal met (does not interrupt breathing) */}
      {completedGoal && (
        <div className="w-full max-w-sm bg-k-mint-soft border border-k-mint/40 rounded-2xl px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-k-mint-deep animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>ครบเป้าหมาย {goalCycles} รอบแล้ว เก่งมากครับ! ฝึกต่อหรือพักได้เลย</span>
        </div>
      )}

      {/* 4-Phase Pill Strip */}
      <div className="grid grid-cols-4 gap-2 w-full max-w-sm">
        {BREATH_PHASES.map((p, idx) => {
          const isCurrent = hasStarted && phaseIndex === idx;
          return (
            <div
              key={p.phase}
              className={`py-2 px-1 rounded-xl text-center border-2 transition-all text-[11px] font-bold ${
                isCurrent
                  ? 'bg-k-ink border-k-ink text-white shadow-sm scale-105'
                  : 'bg-k-surface border-transparent text-k-muted'
              }`}
            >
              {idx + 1}. {p.shortLabel}
            </div>
          );
        })}
      </div>

      {/* Primary Manual Controls */}
      <div className="flex items-center gap-3 pt-1">
        {!hasStarted ? (
          <button
            type="button"
            onClick={handleStart}
            className="px-8 py-3.5 rounded-full bg-k-mint text-white font-extrabold text-sm sm:text-base shadow-cta-mint flex items-center gap-2 hover:bg-k-mint-deep active:scale-95 transition-all"
          >
            <Play className="w-4 h-4 fill-white" /> เริ่มฝึกหายใจ
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={handleToggle}
              className="px-7 py-3 rounded-full bg-k-ink text-white font-bold text-sm shadow-cta-dark flex items-center gap-2 hover:bg-[#333336] active:scale-95 transition-all"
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
              type="button"
              onClick={handleReset}
              aria-label="เริ่มใหม่"
              title="เริ่มใหม่"
              className="w-11 h-11 rounded-full bg-k-surface border border-k-border text-k-ink flex items-center justify-center hover:bg-gray-200/70 active:scale-95 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
