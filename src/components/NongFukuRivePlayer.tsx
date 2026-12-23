import { useEffect, useState } from 'react';
import {
  useRive,
  Layout,
  Fit,
  Alignment,
  RuntimeLoader,
} from '@rive-app/react-canvas';
import riveWasmUrl from '@rive-app/canvas/rive.wasm?url';
import {
  NongFukuBreathingRig,
  BreathingRigPhase,
} from './NongFukuBreathingRig';

// Self-host the exact matching Rive WASM binary bundled by Vite (zero external CDN dependency)
RuntimeLoader.setWasmUrl(riveWasmUrl);

export type RiveBreathingMode = '4-4-4-4' | '4-7-8';

export interface NongFukuRivePlayerProps {
  mode: RiveBreathingMode;
  phase: BreathingRigPhase;
  /** 0..1 continuous progress within the active phase (used for reduced-motion / fallback) */
  progress: number;
  isActive: boolean;
  hasStarted: boolean;
  completedGoal: boolean;
  isShaking?: boolean;
  reducedMotion?: boolean;
  size?: number;
}

/**
 * Maps React breathing state to the Rive ViewModel `BreathingVM.phase` contract:
 *  0 = Idle        (gentle resting micro-breath)
 *  1 = Inhale      (4s Chest Lift + mint aura + eyes open -> closed)
 *  2 = Hold        (Calm Stillness + closed serene eyes; holds smoothly for 4s or 7s)
 *  3 = Exhale4s    (4s Fluff & Settle + sky aura + breath bubbles & wind wisps)
 *  4 = Rest        (4s Gentle Sway + overlapping scarf lag)
 *  5 = Complete    (2.4s Disney Feather Shake + wing flutter + 4 sparkles + happy smiling eyes)
 *  6 = Exhale8s    (8s slow deep Fluff & Settle for 4-7-8 mode + 2 gentle bubble waves)
 */
function resolveRivePhaseCode(
  phase: BreathingRigPhase,
  mode: RiveBreathingMode
): number {
  switch (phase) {
    case 'inhale':
      return 1;
    case 'hold':
      return 2;
    case 'exhale':
      return mode === '4-7-8' ? 6 : 3;
    case 'rest':
      return 4;
    case 'complete':
      return 5;
    case 'idle':
    default:
      return 0;
  }
}

interface ActiveRiveCanvasProps {
  phaseCode: number;
  isPaused: boolean;
  size: number;
  onReady: () => void;
  onError: () => void;
}

function ActiveRiveCanvas({
  phaseCode,
  isPaused,
  size,
  onReady,
  onError,
}: ActiveRiveCanvasProps) {
  const [loaded, setLoaded] = useState(false);

  const { rive, RiveComponent } = useRive(
    {
      src: '/animations/nong-fuku-breathing.riv',
      artboard: 'NongFukuBreathing',
      stateMachines: 'State Machine 1',
      autoBind: true,
      autoplay: true,
      layout: new Layout({
        fit: Fit.Contain,
        alignment: Alignment.Center,
      }),
      onLoad: () => {
        setLoaded(true);
        onReady();
      },
      onLoadError: () => {
        onError();
      },
    },
    {
      shouldResizeCanvasToContainer: true,
      useDevicePixelRatio: true,
    }
  );

  // Sync ViewModel `BreathingVM.phase` whenever Rive loads or phase/mode changes
  useEffect(() => {
    if (!rive || !loaded) return;

    let vmi = rive.viewModelInstance;
    if (!vmi) {
      const vm =
        rive.viewModelByName('BreathingVM') ?? rive.defaultViewModel();
      const defaultInst = vm?.defaultInstance() ?? null;
      if (defaultInst) {
        rive.bindViewModelInstance(defaultInst);
        vmi = defaultInst;
      }
    }

    const phaseProp = vmi?.number('phase');
    if (phaseProp) {
      phaseProp.value = phaseCode;
    }
  }, [rive, loaded, phaseCode]);

  // Honor manual Pause / Resume cleanly without losing the current pose
  useEffect(() => {
    if (!rive || !loaded) return;
    if (isPaused) {
      rive.pause();
    } else {
      rive.play();
    }
  }, [rive, loaded, isPaused]);

  return (
    <RiveComponent
      className="w-full h-full pointer-events-none select-none"
      style={{ width: size, height: size }}
      aria-label="น้องฟุกุช่วยฝึกหายใจ (Rive Animation)"
    />
  );
}

/**
 * Native Rive Player for Nong Fuku Breathing Animation (`/animations/nong-fuku-breathing.riv`).
 * Automatically respects `prefers-reduced-motion: reduce` and falls back seamlessly to
 * `NongFukuBreathingRig` while loading or if Canvas/WASM cannot initialize.
 */
export function NongFukuRivePlayer({
  mode,
  phase,
  progress,
  isActive,
  hasStarted,
  completedGoal,
  isShaking = false,
  reducedMotion = false,
  size = 204,
}: NongFukuRivePlayerProps) {
  const [riveReady, setRiveReady] = useState(false);
  const [riveFailed, setRiveFailed] = useState(false);

  const phaseCode = resolveRivePhaseCode(phase, mode);
  const isPaused = hasStarted && !isActive && !completedGoal;
  const shouldUseFallbackOnly = reducedMotion || riveFailed;

  if (shouldUseFallbackOnly) {
    return (
      <NongFukuBreathingRig
        phase={phase}
        progress={progress}
        isShaking={isShaking}
        reducedMotion={reducedMotion}
        size={Math.round(size * 0.85)}
      />
    );
  }

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      data-rive-player="nong-fuku-breathing"
      data-rive-ready={riveReady ? 'true' : 'false'}
      data-rive-phase={phaseCode}
    >
      {/* Instant visual underlayer while Rive WASM + .riv file initializes (~100ms) */}
      {!riveReady && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <NongFukuBreathingRig
            phase={phase}
            progress={progress}
            isShaking={isShaking}
            reducedMotion={false}
            size={Math.round(size * 0.85)}
          />
        </div>
      )}

      <div
        className={`w-full h-full rounded-full overflow-hidden transition-opacity duration-300 ${
          riveReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <ActiveRiveCanvas
          phaseCode={phaseCode}
          isPaused={isPaused}
          size={size}
          onReady={() => setRiveReady(true)}
          onError={() => setRiveFailed(true)}
        />
      </div>
    </div>
  );
}
