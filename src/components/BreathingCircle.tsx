import { useState, useEffect, useRef } from 'react';
import { BreathingRigPhase } from './NongFukuBreathingRig';
import { NongFukuRivePlayer } from './NongFukuRivePlayer';
import { Play, Pause, RotateCcw, CheckCircle2, Minus, Plus, Sparkles } from 'lucide-react';

export type BreathingMode = '4-4-4-4' | '4-7-8';

export interface BreathPhaseConfig {
  id: string;
  rigPhase: Exclude<BreathingRigPhase, 'idle' | 'complete'>;
  durationSec: number;
  shortLabel: string;
  label: string;
  sub: string;
  color: string;
  softBg: string;
}

export interface BreathingModeConfig {
  id: BreathingMode;
  shortName: string;
  badge: string;
  patternText: string;
  title: string;
  description: string;
  benefits: [
    { title: string; sub: string; bg: string; iconColor: string },
    { title: string; sub: string; bg: string; iconColor: string },
  ];
  tip: string;
  phases: BreathPhaseConfig[];
}

export const BREATHING_MODES: Record<BreathingMode, BreathingModeConfig> = {
  '4-4-4-4': {
    id: '4-4-4-4',
    shortName: '4-4-4-4',
    badge: 'Box Breathing 4-4-4-4',
    patternText: '4 - 4 - 4 - 4',
    title: 'วิธีฝึก Box Breathing (4-4-4-4)',
    description:
      'เทคนิคการหายใจสี่เหลี่ยมที่ใช้ในทางการแพทย์ ช่วยปรับสมดุลระบบประสาท ลดความตึงเครียด และคืนสมาธิให้กลับมาสงบนิ่งอย่างเป็นธรรมชาติ',
    benefits: [
      { title: 'ลดอัตราชีพจร', sub: 'หัวใจเต้นสงบลง', bg: 'bg-k-coral-soft', iconColor: 'text-k-coral' },
      { title: 'คืนสมาธิทันที', sub: 'ลดความฟุ้งซ่าน', bg: 'bg-k-blue-soft', iconColor: 'text-k-blue' },
    ],
    tip: '1 รอบใช้เวลา 16 วินาที แนะนำฝึกต่อเนื่อง 3–5 รอบ (ประมาณ 1 นาที) เพื่อให้น้องฟุกุช่วยพาใจกลับมาสมดุลครับ',
    phases: [
      {
        id: 'inhale',
        rigPhase: 'inhale',
        durationSec: 4,
        shortLabel: 'สูดเข้า',
        label: 'ค่อย ๆ สูดลมหายใจเข้า...',
        sub: 'สูดลมหายใจลึก ๆ ทางจมูกจนเต็มปอด (4 วินาที)',
        color: '#1EC98F',
        softBg: '#E6FAF3',
      },
      {
        id: 'hold1',
        rigPhase: 'hold',
        durationSec: 4,
        shortLabel: 'กลั้นไว้',
        label: 'กลั้นหายใจเบา ๆ...',
        sub: 'ค้างไว้เบา ๆ หลับตาพริ้มให้ร่างกายและใจสงบ (4 วินาที)',
        color: '#6E8CEF',
        softBg: '#EEF2FF',
      },
      {
        id: 'exhale',
        rigPhase: 'exhale',
        durationSec: 4,
        shortLabel: 'ผ่อนออก',
        label: 'ผ่อนลมหายใจออกช้า ๆ...',
        sub: 'ปล่อยไหล่ลงและผ่อนความตึงเครียดทั้งหมดออกช้า ๆ (4 วินาที)',
        color: '#4DAEF5',
        softBg: '#EAF6FF',
      },
      {
        id: 'rest',
        rigPhase: 'rest',
        durationSec: 4,
        shortLabel: 'พักนิ่ง',
        label: 'พักใจสักครู่...',
        sub: 'รับรู้ความเบาสบายและโยกตัวผ่อนคลายก่อนเริ่มรอบถัดไป (4 วินาที)',
        color: '#F2A91B',
        softBg: '#FFF8E6',
      },
    ],
  },
  '4-7-8': {
    id: '4-7-8',
    shortName: '4-7-8',
    badge: '4-7-8 Relaxing Breath',
    patternText: '4 - 7 - 8',
    title: 'วิธีฝึกหายใจแบบ 4-7-8',
    description:
      'เทคนิคการหายใจเพื่อความผ่อนคลายลึก (Relaxing Breath) ที่เน้นการผ่อนลมหายใจออกยาวกว่าเข้า ช่วยกระตุ้นระบบประสาทพาราซิมพาเทติก คลายกังวล และหลับง่ายขึ้น',
    benefits: [
      { title: 'คลายกังวลฉับพลัน', sub: 'ลดอาการใจสั่นตื่นตระหนก', bg: 'bg-k-coral-soft', iconColor: 'text-k-coral' },
      { title: 'ช่วยให้หลับง่ายขึ้น', sub: 'เหมาะทำก่อนนอนหรือพักใจ', bg: 'bg-k-blue-soft', iconColor: 'text-k-blue' },
    ],
    tip: '1 รอบใช้เวลา 19 วินาที แนะนำฝึกต่อเนื่อง 3–5 รอบ โดยเฉพาะตอนเครียดจัด คิดวนไม่หยุด หรือก่อนเข้านอนครับ',
    phases: [
      {
        id: 'inhale',
        rigPhase: 'inhale',
        durationSec: 4,
        shortLabel: 'สูดเข้า',
        label: 'ค่อย ๆ สูดลมหายใจเข้า...',
        sub: 'สูดลมหายใจเข้าทางจมูกอย่างนุ่มนวลและเงียบ ๆ (4 วินาที)',
        color: '#1EC98F',
        softBg: '#E6FAF3',
      },
      {
        id: 'hold',
        rigPhase: 'hold',
        durationSec: 7,
        shortLabel: 'กลั้นไว้',
        label: 'กลั้นหายใจเบา ๆ...',
        sub: 'ค้างลมหายใจไว้นิ่ง ๆ หลับตาพริ้มอย่างสบาย (7 วินาที)',
        color: '#6E8CEF',
        softBg: '#EEF2FF',
      },
      {
        id: 'exhale',
        rigPhase: 'exhale',
        durationSec: 8,
        shortLabel: 'ผ่อนออกยาว',
        label: 'ผ่อนลมหายใจออกช้า ๆ...',
        sub: 'ค่อย ๆ เป่าลมหายใจออกทางปากยาว ๆ ปล่อยความล้าทั้งหมด (8 วินาที)',
        color: '#4DAEF5',
        softBg: '#EAF6FF',
      },
    ],
  },
};

type CyclePreset = '3' | '5' | 'custom';

interface BreathingCircleProps {
  mode: BreathingMode;
  onPhaseChange?: (phaseIndex: number, hasStarted: boolean) => void;
}

export function BreathingCircle({ mode, onPhaseChange }: BreathingCircleProps) {
  const modeConfig = BREATHING_MODES[mode];
  const phases = modeConfig.phases;

  // Manual-start ONLY: never auto-count on open!
  const [hasStarted, setHasStarted] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [phaseProgress, setPhaseProgress] = useState(0); // 0..1
  const [cycleCount, setCycleCount] = useState(1);

  // Cycle selector: 3 รอบ (default), 5 รอบ, กำหนดเอง
  const [cyclePreset, setCyclePreset] = useState<CyclePreset>('3');
  const [customCycles, setCustomCycles] = useState<number>(4);
  const [completedGoal, setCompletedGoal] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const goalCycles = cyclePreset === '3' ? 3 : cyclePreset === '5' ? 5 : customCycles;

  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const phaseIdxRef = useRef(0);
  const cycleRef = useRef(1);
  const shakeTimerRef = useRef<number | null>(null);

  // Detect OS prefers-reduced-motion accessibility preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (ev: MediaQueryListEvent) => setReducedMotion(ev.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Reset cleanly whenever user switches between 4-4-4-4 and 4-7-8
  useEffect(() => {
    setIsActive(false);
    setHasStarted(false);
    setPhaseIndex(0);
    setPhaseProgress(0);
    setCycleCount(1);
    setCompletedGoal(false);
    setIsShaking(false);
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    phaseIdxRef.current = 0;
    cycleRef.current = 1;
    if (shakeTimerRef.current) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
  }, [mode]);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    onPhaseChange?.(phaseIndex, hasStarted && !completedGoal);
  }, [phaseIndex, hasStarted, completedGoal, onPhaseChange]);

  // 60fps precise phase engine supporting variable durations (4s, 7s, 8s)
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
      const delta = Math.min(120, now - lastFrameRef.current); // clamp background-tab jumps
      lastFrameRef.current = now;
      elapsedRef.current += delta;

      let activePhaseDurationMs = phases[phaseIdxRef.current].durationSec * 1000;

      while (elapsedRef.current >= activePhaseDurationMs) {
        elapsedRef.current -= activePhaseDurationMs;
        const nextIdx = (phaseIdxRef.current + 1) % phases.length;

        if (nextIdx === 0) {
          // Completed a full round!
          if (cycleRef.current >= goalCycles) {
            // Trigger Completion Pose: Feather Shake (สลัดขน) celebration!
            setIsActive(false);
            setCompletedGoal(true);
            setPhaseProgress(1);
            setIsShaking(true);
            if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
            shakeTimerRef.current = window.setTimeout(() => {
              setIsShaking(false);
            }, 1150);
            return;
          }
          cycleRef.current += 1;
          setCycleCount(cycleRef.current);
        }

        phaseIdxRef.current = nextIdx;
        setPhaseIndex(nextIdx);
        activePhaseDurationMs = phases[nextIdx].durationSec * 1000;
      }

      setPhaseProgress(elapsedRef.current / activePhaseDurationMs);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isActive, goalCycles, phases]);

  const currentPhase = phases[phaseIndex] ?? phases[0];

  const handleStart = () => {
    if (completedGoal) {
      // Restart smoothly for another session
      elapsedRef.current = 0;
      lastFrameRef.current = null;
      phaseIdxRef.current = 0;
      cycleRef.current = 1;
      setPhaseIndex(0);
      setPhaseProgress(0);
      setCycleCount(1);
      setCompletedGoal(false);
      setIsShaking(false);
    }
    setHasStarted(true);
    setIsActive(true);
  };

  const handleToggle = () => {
    if (!hasStarted || completedGoal) {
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
    setIsShaking(false);
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    phaseIdxRef.current = 0;
    cycleRef.current = 1;
  };

  const secondsLeft = Math.max(1, Math.ceil((1 - phaseProgress) * currentPhase.durationSec));
  const rigPhase: BreathingRigPhase = completedGoal
    ? 'complete'
    : hasStarted
      ? currentPhase.rigPhase
      : 'idle';

  const activeColor = completedGoal
    ? '#1EC98F'
    : hasStarted
      ? currentPhase.color
      : '#1EC98F';

  const activeSoft = completedGoal
    ? '#E6FAF3'
    : hasStarted
      ? currentPhase.softBg
      : '#FAF3E3';

  // Outer 60fps progress ring metrics
  const radius = 122;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = completedGoal
    ? 0
    : hasStarted
      ? circumference * (1 - phaseProgress)
      : circumference;

  const totalCycleSeconds = phases.reduce((acc, p) => acc + p.durationSec, 0);

  return (
    <div className="w-full flex flex-col items-center space-y-5">
      {/* 1. Cycle Goal Selector: 3 รอบ (Default) | 5 รอบ | กำหนดเอง */}
      <div className="flex flex-col items-center gap-2.5">
        <div
          role="radiogroup"
          aria-label="เลือกจำนวนรอบการฝึกหายใจ"
          className="flex items-center gap-1 bg-k-surface p-1 rounded-full border border-k-border"
        >
          {(
            [
              { id: '3', label: '3 รอบ' },
              { id: '5', label: '5 รอบ' },
              { id: 'custom', label: 'กำหนดเอง' },
            ] as const
          ).map((g) => {
            const isSelected = cyclePreset === g.id;
            return (
              <button
                key={g.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setCyclePreset(g.id);
                  setCompletedGoal(false);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition-all ${
                  isSelected
                    ? 'bg-k-ink text-white shadow-xs'
                    : 'text-k-slate hover:text-k-ink'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>

        {/* Clean Warm-Cream Custom Round Stepper (shown when "กำหนดเอง" is selected) */}
        {cyclePreset === 'custom' && (
          <div className="inline-flex items-center gap-2 bg-k-cream border-2 border-k-border rounded-full px-2.5 py-1 shadow-xs animate-fadeIn">
            <button
              type="button"
              onClick={() => setCustomCycles((c) => Math.max(1, c - 1))}
              disabled={customCycles <= 1}
              aria-label="ลดจำนวนรอบ"
              className="w-7 h-7 rounded-full bg-white border border-k-border text-k-ink flex items-center justify-center hover:border-k-ink/40 disabled:opacity-35 transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="min-w-[74px] text-center text-xs font-extrabold text-k-ink tabular-nums">
              {customCycles} รอบ
            </span>
            <button
              type="button"
              onClick={() => setCustomCycles((c) => Math.min(20, c + 1))}
              disabled={customCycles >= 20}
              aria-label="เพิ่มจำนวนรอบ"
              className="w-7 h-7 rounded-full bg-white border border-k-border text-k-ink flex items-center justify-center hover:border-k-ink/40 disabled:opacity-35 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 2. Disney-Style Biologically-Inspired Nong Fuku Breathing Arena + 60fps SVG Ring */}
      <div className="relative w-72 h-72 sm:w-[300px] sm:h-[300px] flex items-center justify-center my-1">
        {/* Background Soft Ring & Smooth 60fps Progress Arc */}
        <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 280 280">
          <circle
            cx="140"
            cy="140"
            r={radius}
            fill="none"
            stroke="#F2E9D5"
            strokeWidth="10"
          />
          <circle
            cx="140"
            cy="140"
            r={radius}
            fill="none"
            stroke={activeColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: hasStarted ? 'stroke 0.45s ease-in-out' : 'stroke 0.3s ease',
            }}
          />
        </svg>

        {/* Inner Soft Backdrop Disc (does NOT distort the owl—keeps owl feet planted!) */}
        <div
          className="relative w-[224px] h-[224px] sm:w-[236px] sm:h-[236px] rounded-full border-2 flex flex-col items-center justify-center shadow-card-clean overflow-visible"
          style={{
            backgroundColor: activeSoft,
            borderColor: `${activeColor}45`,
            transition: 'background-color 0.6s ease-in-out, border-color 0.5s ease-in-out',
          }}
        >
          {/* Native Rive Skeletal & Mesh Nong Fuku Breathing Animation */}
          <div className="-mt-4">
            <NongFukuRivePlayer
              mode={mode}
              phase={rigPhase}
              progress={phaseProgress}
              isActive={isActive}
              hasStarted={hasStarted}
              completedGoal={completedGoal}
              isShaking={isShaking}
              reducedMotion={reducedMotion}
              size={208}
            />
          </div>

          {/* Crisp Floating Countdown / Pattern Pill under Perch */}
          <div
            className="-mt-5 relative z-10 px-3.5 py-0.5 rounded-full bg-white border-2 shadow-xs text-center transition-colors duration-300"
            style={{ borderColor: `${activeColor}55` }}
          >
            {completedGoal ? (
              <span className="text-xs font-extrabold text-k-mint-deep inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> ครบ {goalCycles} รอบแล้ว!
              </span>
            ) : hasStarted ? (
              <span className="text-base font-extrabold tabular-nums" style={{ color: activeColor }}>
                {secondsLeft} วินาที
              </span>
            ) : (
              <span className="text-xs font-extrabold text-k-mint-deep tracking-wider">
                {modeConfig.patternText}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Live Phase Status Text */}
      <div className="text-center space-y-1 min-h-[72px]">
        {completedGoal ? (
          <>
            <h3 className="text-xl font-extrabold text-k-mint-deep">
              เก่งมากครับ! ใจเบาสบายขึ้นแล้วนะ
            </h3>
            <p className="text-xs sm:text-sm text-k-slate font-medium">
              น้องฟุกุสลัดขนไล่ความเครียดออกให้หมดแล้ว พักสักครู่หรือฝึกต่อได้ตามสบายเลยครับ
            </p>
          </>
        ) : hasStarted ? (
          <>
            <h3 className="text-xl font-extrabold transition-colors duration-300" style={{ color: activeColor }}>
              {currentPhase.label}
            </h3>
            <p className="text-xs sm:text-sm text-k-slate font-medium">{currentPhase.sub}</p>
            <span className="inline-block text-[11px] font-bold text-k-ink bg-k-surface border border-k-border px-3 py-0.5 rounded-full mt-1 tabular-nums">
              รอบที่ {cycleCount} / {goalCycles} • โหมด {modeConfig.shortName} ({totalCycleSeconds} วิ/รอบ)
            </span>
          </>
        ) : (
          <>
            <h3 className="text-lg font-extrabold text-k-ink">
              พร้อมฝึกหายใจไปกับน้องฟุกุหรือยังครับ?
            </h3>
            <p className="text-xs sm:text-sm text-k-slate max-w-sm">
              เลือกโหมด {modeConfig.shortName} และจำนวน {goalCycles} รอบไว้แล้ว อ่านขั้นตอนให้สบายใจแล้วกดเริ่มเมื่อพร้อมครับ
            </p>
          </>
        )}
      </div>

      {/* Gentle Celebration Banner once goal met */}
      {completedGoal && (
        <div className="w-full max-w-sm bg-k-mint-soft border-2 border-k-mint/40 rounded-2xl px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-extrabold text-k-mint-deep animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>ฝึกหายใจโหมด {modeConfig.shortName} ครบ {goalCycles} รอบเรียบร้อยแล้ว!</span>
        </div>
      )}

      {/* 4. Dynamic Phase Pill Strip (4 pills for 4-4-4-4, 3 pills for 4-7-8) */}
      <div
        className="grid gap-2 w-full max-w-sm"
        style={{ gridTemplateColumns: `repeat(${phases.length}, minmax(0, 1fr))` }}
      >
        {phases.map((p, idx) => {
          const isCurrent = hasStarted && !completedGoal && phaseIndex === idx;
          return (
            <div
              key={p.id}
              className={`py-2 px-1.5 rounded-xl text-center border-2 transition-all text-[11px] font-extrabold ${
                isCurrent
                  ? 'bg-k-ink border-k-ink text-white shadow-sm scale-[1.03]'
                  : 'bg-k-surface border-transparent text-k-muted'
              }`}
            >
              <span className="block leading-tight">
                {idx + 1}. {p.shortLabel}
              </span>
              <span className={`text-[10px] font-bold ${isCurrent ? 'text-white/75' : 'text-k-muted/80'}`}>
                {p.durationSec} วิ
              </span>
            </div>
          );
        })}
      </div>

      {/* 5. Primary Manual Controls */}
      <div className="flex items-center gap-3 pt-1">
        {!hasStarted || completedGoal ? (
          <button
            type="button"
            onClick={handleStart}
            className="px-8 py-3.5 rounded-full bg-k-mint text-white font-extrabold text-sm sm:text-base shadow-cta-mint flex items-center gap-2 hover:bg-k-mint-deep active:scale-95 transition-all"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>{completedGoal ? 'ฝึกต่ออีกรอบ' : 'เริ่มฝึกหายใจ'}</span>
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
              className="w-11 h-11 rounded-full bg-white border-2 border-k-border text-k-ink flex items-center justify-center hover:bg-k-surface active:scale-95 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
