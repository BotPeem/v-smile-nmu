import { useState, useEffect, useRef } from 'react';
import { Mascot } from './Mascot';
import { Play, Pause, RotateCcw, Sparkles, CheckCircle2, Check, Target } from 'lucide-react';

export type BreathPhase = 'inhale' | 'hold1' | 'exhale' | 'hold2';

export interface BreathingStateSnapshot {
  hasStarted: boolean;
  isActive: boolean;
  phaseIndex: number;
  completedCycles: number;
}

interface BreathingCircleProps {
  onStateChange?: (snapshot: BreathingStateSnapshot) => void;
}

interface PhaseConfig {
  phase: BreathPhase;
  shortLabel: string;
  label: string;
  sub: string;
  color: string;
  bgColor: string;
  stepActiveClasses: string;
  barColorClass: string;
}

const PHASE_DURATION_MS = 4000;
const RING_RADIUS = 114;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const PHASES: PhaseConfig[] = [
  {
    phase: 'inhale',
    shortLabel: 'สูดเข้า',
    label: 'หายใจเข้าช้าๆ...',
    sub: 'สูดลมหายใจลึกๆ ทางจมูก รับความผ่อนคลาย',
    color: '#10B981',
    bgColor: '#D1FAE5',
    stepActiveClasses:
      'bg-v-pastel-mint/75 dark:bg-emerald-500/20 border-v-mint dark:border-emerald-400 text-emerald-800 dark:text-emerald-200',
    barColorClass: 'bg-v-mint dark:bg-emerald-400',
  },
  {
    phase: 'hold1',
    shortLabel: 'กลั้นไว้',
    label: 'กลั้นหายใจนิ่งๆ...',
    sub: 'รักษาความสงบและจังหวะนิ่งๆ ไว้ภายในใจ',
    color: '#0284C7',
    bgColor: '#BAE6FD',
    stepActiveClasses:
      'bg-v-sky/50 dark:bg-sky-500/20 border-v-blue dark:border-sky-400 text-sky-800 dark:text-sky-200',
    barColorClass: 'bg-v-blue dark:bg-sky-400',
  },
  {
    phase: 'exhale',
    shortLabel: 'ผ่อนออก',
    label: 'ผ่อนลมหายใจออก...',
    sub: 'ค่อยๆ ปล่อยวางความตึงเครียดออกไปช้าๆ',
    color: '#F59E0B',
    bgColor: '#FEF3C7',
    stepActiveClasses:
      'bg-v-sun/85 dark:bg-v-night-elevated border-v-yellow dark:border-amber-300/80 text-amber-800 dark:text-amber-200',
    barColorClass: 'bg-v-yellow dark:bg-amber-300',
  },
  {
    phase: 'hold2',
    shortLabel: 'พักนิ่ง',
    label: 'พักนิ่งสบายๆ...',
    sub: 'รับรู้ความโปร่งโล่งเบาสบายก่อนเริ่มรอบใหม่',
    color: '#8B5CF6',
    bgColor: '#EDE9FE',
    stepActiveClasses:
      'bg-violet-100/80 dark:bg-violet-500/20 border-violet-500 dark:border-violet-400 text-violet-800 dark:text-violet-200',
    barColorClass: 'bg-violet-500 dark:bg-violet-400',
  },
];

type GoalOption = 3 | 5 | null;

export function BreathingCircle({ onStateChange }: BreathingCircleProps) {
  // Manual-start ONLY: always initialize paused & unstarted
  const [hasStarted, setHasStarted] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [goalCycles, setGoalCycles] = useState<GoalOption>(3);

  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  // Smooth 60fps requestAnimationFrame loop when active
  useEffect(() => {
    if (!isActive) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      if (lastFrameRef.current !== null) {
        const dt = Math.min(now - lastFrameRef.current, 100);
        elapsedRef.current += dt;
        setElapsedMs(elapsedRef.current);
      }
      lastFrameRef.current = now;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [isActive]);

  const totalPhasesCompleted = Math.floor(elapsedMs / PHASE_DURATION_MS);
  const phaseIndex = hasStarted ? totalPhasesCompleted % 4 : 0;
  const completedCycles = hasStarted ? Math.floor(totalPhasesCompleted / 4) : 0;
  const currentCycle = completedCycles + 1;
  const phaseProgress = hasStarted ? (elapsedMs % PHASE_DURATION_MS) / PHASE_DURATION_MS : 0;
  const secondsLeft = hasStarted
    ? Math.max(1, Math.min(4, Math.ceil(4 - phaseProgress * 4)))
    : 4;

  const currentPhase = PHASES[phaseIndex];
  const goalReached = hasStarted && goalCycles !== null && completedCycles >= goalCycles;

  // Notify parent screen cleanly only when discrete phase/active state changes
  useEffect(() => {
    onStateChange?.({ hasStarted, isActive, phaseIndex, completedCycles });
  }, [hasStarted, isActive, phaseIndex, completedCycles, onStateChange]);

  // Smooth organic scale driven directly by cosine ease along the 4s curve (only when started!)
  const computeOrganicScale = (): number => {
    if (!hasStarted) return 1;
    const ease = 0.5 - 0.5 * Math.cos(Math.PI * phaseProgress);
    if (phaseIndex === 0) return 0.88 + 0.20 * ease; // Inhale: 0.88 -> 1.08
    if (phaseIndex === 1) return 1.08; // Hold full
    if (phaseIndex === 2) return 1.08 - 0.20 * ease; // Exhale: 1.08 -> 0.88
    return 0.88; // Hold empty rest
  };

  const organicScale = computeOrganicScale();
  const activeColor = hasStarted ? currentPhase.color : '#10B981';
  const activeBg = hasStarted ? currentPhase.bgColor : '#D1FAE5';

  // SVG progress ring geometry
  const ringOffset = RING_CIRCUMFERENCE * (1 - phaseProgress);
  const tipAngleRad = -Math.PI / 2 + phaseProgress * 2 * Math.PI;
  const tipX = 130 + RING_RADIUS * Math.cos(tipAngleRad);
  const tipY = 130 + RING_RADIUS * Math.sin(tipAngleRad);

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
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    setElapsedMs(0);
  };

  const goalOptions: { value: GoalOption; label: string }[] = [
    { value: 3, label: '3 รอบ' },
    { value: 5, label: '5 รอบ' },
    { value: null, label: 'อิสระ' },
  ];

  return (
    <div className="w-full flex flex-col items-center space-y-5">
      {/* 1. Optional Quick Cycle Goal Selector */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-100 dark:border-v-night-border">
        <span className="text-xs font-semibold text-v-slate dark:text-slate-300 flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300" />
          เป้าหมายการฝึก
        </span>
        <div
          className="inline-flex items-center p-1 rounded-full bg-slate-100/90 dark:bg-v-night-elevated border border-slate-200/70 dark:border-v-night-border"
          role="group"
          aria-label="เลือกจำนวนรอบเป้าหมาย"
        >
          {goalOptions.map((opt) => {
            const isSelected = goalCycles === opt.value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setGoalCycles(opt.value)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-mint ${
                  isSelected
                    ? 'bg-white dark:bg-emerald-500 text-emerald-700 dark:text-white shadow-sm'
                    : 'text-v-slate-muted dark:text-slate-300 hover:text-v-slate-dark dark:hover:text-[#FFFBF2]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Breathing Circle Arena with Synchronized SVG Progress Ring */}
      <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center my-1">
        {/* Ambient Organic Halo (only scales once started) */}
        <div
          aria-hidden="true"
          className="absolute w-48 h-48 sm:w-56 sm:h-56 rounded-full blur-2xl opacity-45 dark:opacity-25 pointer-events-none"
          style={{
            backgroundColor: activeBg,
            transform: `scale(${organicScale})`,
            transition: hasStarted ? 'background-color 500ms ease' : 'transform 300ms ease',
          }}
        />

        {/* Continuous 4-Second SVG Progress Ring */}
        <svg
          viewBox="0 0 260 260"
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          aria-hidden="true"
        >
          {/* Base Track Ring */}
          <circle
            cx="130"
            cy="130"
            r={RING_RADIUS}
            fill="none"
            className="stroke-slate-100 dark:stroke-v-night-elevated"
            strokeWidth="8"
          />

          {/* Subtle Inner Dashed Halo */}
          <circle
            cx="130"
            cy="130"
            r={RING_RADIUS - 12}
            fill="none"
            stroke={activeColor}
            strokeWidth="1.5"
            strokeDasharray="4 6"
            opacity={hasStarted ? 0.35 : 0.2}
          />

          {/* 4-Second Quadrant Tick Marks (12, 3, 6, 9 o'clock) */}
          {[0, 90, 180, 270].map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const x = 130 + RING_RADIUS * Math.cos(rad);
            const y = 130 + RING_RADIUS * Math.sin(rad);
            return (
              <circle
                key={deg}
                cx={x}
                cy={y}
                r="2.5"
                className="fill-slate-300 dark:fill-slate-500"
              />
            );
          })}

          {/* Animated Phase Progress Arc */}
          <circle
            cx="130"
            cy="130"
            r={RING_RADIUS}
            fill="none"
            stroke={activeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={hasStarted ? ringOffset : RING_CIRCUMFERENCE}
            transform="rotate(-90 130 130)"
            style={{
              transition: 'stroke 400ms ease',
            }}
          />

          {/* Smooth Leading Glow Dot on Active Ring */}
          {hasStarted && (
            <g>
              <circle cx={tipX} cy={tipY} r="9" fill={activeColor} opacity="0.24" />
              <circle
                cx={tipX}
                cy={tipY}
                r="5"
                fill="#FFFFFF"
                stroke={activeColor}
                strokeWidth="3"
              />
            </g>
          )}
        </svg>

        {/* Inner Organic Breathing Orb with Mascot */}
        <div
          className="relative w-[164px] h-[164px] sm:w-[184px] sm:h-[184px] rounded-full bg-white dark:bg-v-night-elevated shadow-cute dark:shadow-cute-night border-2 flex flex-col items-center justify-center select-none"
          style={{
            borderColor: activeColor,
            transform: `scale(${organicScale})`,
            transition: hasStarted ? 'border-color 400ms ease' : 'transform 300ms ease',
          }}
        >
          <Mascot state="breathing" size={82} animate={false} />

          {hasStarted ? (
            <div className="flex flex-col items-center -mt-2">
              <span
                className="text-2xl sm:text-3xl font-black tabular-nums leading-none"
                style={{ color: activeColor }}
              >
                {secondsLeft}s
              </span>
              {!isActive && (
                <span className="mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-v-night-surface text-v-slate-muted dark:text-slate-300">
                  พักชั่วคราว
                </span>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center -mt-1">
              <span className="text-xs font-extrabold tracking-wider text-v-mint dark:text-emerald-300">
                4 - 4 - 4 - 4
              </span>
              <span className="text-[10px] font-medium text-v-slate-muted dark:text-slate-400">
                พร้อมเริ่มเมื่อกดปุ่ม
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 3. Phase Instruction & Cycle Progress Dots */}
      <div className="text-center space-y-2 min-h-[82px] flex flex-col items-center justify-center">
        {hasStarted ? (
          <>
            <h3
              className="text-lg sm:text-xl font-bold transition-colors"
              style={{ color: activeColor }}
            >
              {isActive ? currentPhase.label : `${currentPhase.shortLabel} (หยุดพักชั่วคราว)`}
            </h3>
            <p className="text-xs sm:text-sm text-v-slate dark:text-slate-300 max-w-sm">
              {currentPhase.sub}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-v-slate dark:text-slate-200 bg-slate-100 dark:bg-v-night-elevated px-3 py-1 rounded-full border border-slate-200/70 dark:border-v-night-border">
                รอบที่ {currentCycle}
                {goalCycles !== null ? ` / ${goalCycles}` : ''} • จังหวะ 4-4-4-4
              </span>

              {goalCycles !== null && (
                <div className="flex items-center gap-1.5" aria-label={`สำเร็จแล้ว ${completedCycles} จาก ${goalCycles} รอบ`}>
                  {Array.from({ length: goalCycles }).map((_, idx) => {
                    const isDone = idx < completedCycles;
                    const isCurrentRound = idx === completedCycles;
                    return (
                      <span
                        key={idx}
                        className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                          isDone
                            ? 'bg-v-mint dark:bg-emerald-400 scale-110'
                            : isCurrentRound
                            ? 'bg-v-blue/40 dark:bg-sky-400/50 ring-2 ring-v-blue/30 dark:ring-sky-400/30'
                            : 'bg-slate-200 dark:bg-v-night-border'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <h3 className="text-base sm:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2]">
              พร้อมเริ่มฝึกหายใจแล้วหรือยังครับ?
            </h3>
            <p className="text-xs sm:text-sm text-v-slate dark:text-slate-300 max-w-md leading-relaxed">
              นั่งในท่าที่สบาย อ่านขั้นตอนทั้ง 4 จังหวะให้เรียบร้อย แล้วกดปุ่ม{' '}
              <span className="font-bold text-emerald-700 dark:text-emerald-300">&quot;เริ่มฝึกหายใจ&quot;</span>{' '}
              เมื่อคุณพร้อมได้เลย
            </p>
          </>
        )}
      </div>

      {/* 4. Non-Interrupting Goal Celebration Banner */}
      {goalReached && (
        <div
          role="status"
          className="w-full max-w-md p-3.5 rounded-2xl bg-gradient-to-r from-v-pastel-mint/80 via-[#F2FBF7] to-white dark:from-emerald-500/20 dark:via-v-night-elevated dark:to-v-night-surface border border-v-mint/35 dark:border-emerald-400/35 flex items-start gap-2.5 animate-fadeIn"
        >
          <div className="w-7 h-7 rounded-xl bg-v-mint dark:bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> เยี่ยมมาก! ฝึกครบเป้าหมาย {goalCycles} รอบแล้ว
            </p>
            <p className="text-[11px] text-v-slate dark:text-slate-300 leading-relaxed mt-0.5">
              ใจค่อยๆ เบาและนิ่งขึ้นแล้วใช่ไหมครับ คุณสามารถฝึกต่อเนื่องหรือกดพักได้ตามจังหวะที่สบายใจเลย
            </p>
          </div>
        </div>
      )}

      {/* 5. 4-Phase Step Progression Pills */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2 w-full max-w-md">
        {PHASES.map((p, idx) => {
          const isCurrent = hasStarted && phaseIndex === idx;
          const isDoneInRound = hasStarted && idx < phaseIndex;
          return (
            <div
              key={p.phase}
              className={`relative overflow-hidden py-2.5 px-1.5 rounded-xl text-center border transition-all duration-200 ${
                isCurrent
                  ? `${p.stepActiveClasses} font-bold shadow-sm -translate-y-0.5`
                  : isDoneInRound
                  ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-400/25 text-emerald-700 dark:text-emerald-300 font-semibold'
                  : 'bg-slate-50/80 dark:bg-v-night-elevated/60 border-slate-100 dark:border-v-night-border text-v-slate-muted dark:text-slate-400'
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-[10px] sm:text-[11px] leading-tight">
                {isDoneInRound ? (
                  <Check className="w-3 h-3 stroke-[3] shrink-0" />
                ) : (
                  <span className="font-bold">{idx + 1}.</span>
                )}
                <span>{p.shortLabel}</span>
              </div>
              <div className="text-[9px] opacity-75 mt-0.5">4 วิ</div>

              {/* Mini continuous progress bar at bottom of active phase pill */}
              {isCurrent && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/5 dark:bg-white/10">
                  <div
                    className={`h-full ${p.barColorClass}`}
                    style={{ width: `${Math.round(phaseProgress * 100)}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 6. Manual Start / Pause / Reset Controls */}
      <div className="flex items-center justify-center gap-3 pt-1">
        {!hasStarted ? (
          <button
            type="button"
            onClick={handleStart}
            className="px-8 py-3.5 rounded-full bg-v-mint dark:bg-emerald-500 text-white font-bold text-sm shadow-md flex items-center gap-2 hover:bg-[#059669] dark:hover:bg-emerald-400 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-mint focus-visible:ring-offset-2 dark:focus-visible:ring-offset-v-night-surface"
          >
            <Play className="w-4 h-4 fill-white" /> เริ่มฝึกหายใจ
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={handleToggle}
              className="px-7 py-3 rounded-full bg-v-mint dark:bg-emerald-500 text-white font-bold text-sm shadow-sm flex items-center gap-2 hover:bg-[#059669] dark:hover:bg-emerald-400 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-mint"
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
              aria-label="เริ่มฝึกหายใจใหม่"
              className="px-4 py-3 rounded-full bg-white dark:bg-v-night-elevated border border-slate-200 dark:border-v-night-border text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#333B63] active:scale-95 transition-all inline-flex items-center gap-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue"
              title="เริ่มใหม่"
            >
              <RotateCcw className="w-4 h-4" />
              <span>เริ่มใหม่</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
