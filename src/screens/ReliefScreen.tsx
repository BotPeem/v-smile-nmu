import { useState, useCallback } from 'react';
import {
  BreathingCircle,
  BreathingMode,
  BREATHING_MODES,
} from '../components/BreathingCircle';
import { Wind, ArrowLeft, Heart, Activity, Brain, MoonStar, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ReliefScreenProps {
  onBack?: () => void;
}

export function ReliefScreen({ onBack }: ReliefScreenProps) {
  const { isEn, t } = useLanguage();
  const [mode, setMode] = useState<BreathingMode>('4-4-4-4');
  const [activePhase, setActivePhase] = useState(0);
  const [started, setStarted] = useState(false);

  const modeConfig = BREATHING_MODES[mode];

  const handlePhaseChange = useCallback((idx: number, isStarted: boolean) => {
    setActivePhase(idx);
    setStarted(isStarted);
  }, []);

  const handleSwitchMode = (nextMode: BreathingMode) => {
    setMode(nextMode);
    setActivePhase(0);
    setStarted(false);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-28 lg:pb-16 pt-2 space-y-6">
      {/* Kodomamo Soft Mint Banner Header */}
      <div className="rounded-squircle-lg bg-[#35C293] dot-texture-light text-white p-5 sm:p-7 flex items-center justify-between gap-4 shadow-card-clean">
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
              {isEn
                ? mode === '4-4-4-4'
                  ? 'Box Breathing • 4-4-4-4'
                  : 'Relaxing Breath • 4-7-8'
                : modeConfig.badge}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
              <Wind className="w-5 h-5" />{' '}
              {t('มุมพักใจ · ฝึกหายใจคลายเครียด', 'Calm Corner · Guided Breathing')}
            </h1>
          </div>
        </div>
      </div>

      {/* Responsive 2-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left: Biologically-Inspired Nong Fuku Breathing Arena */}
        <div className="md:col-span-7 bg-white rounded-squircle-lg p-6 sm:p-8 border-2 border-k-border shadow-card-clean flex flex-col items-center">
          <BreathingCircle mode={mode} onPhaseChange={handlePhaseChange} />
        </div>

        {/* Right: Mode Switcher (4-4-4-4 / 4-7-8) + Synced Step-by-Step Guide */}
        <div className="md:col-span-5 bg-white rounded-squircle-lg p-6 border-2 border-k-border shadow-card-clean space-y-5">
          {/* Interactive Mode Switcher placed right at top of Guide Panel */}
          <div className="space-y-2">
            <span className="text-[11px] font-extrabold text-k-muted block">
              {t('เลือกโหมดการฝึกหายใจ', 'Choose breathing rhythm')}
            </span>
            <div
              role="tablist"
              aria-label={t('โหมดการฝึกหายใจ', 'Breathing mode')}
              className="grid grid-cols-2 gap-1.5 bg-k-surface p-1.5 rounded-2xl border border-k-border"
            >
              {(
                [
                  {
                    id: '4-4-4-4',
                    label: 'Box 4-4-4-4',
                    sub: t('ปรับสมดุล & สมาธิ', 'Balance & Focus'),
                  },
                  {
                    id: '4-7-8',
                    label: t('โหมด 4-7-8', '4-7-8 Mode'),
                    sub: t('คลายกังวล & หลับง่าย', 'Calm & Sleep'),
                  },
                ] as const
              ).map((tab) => {
                const isActive = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSwitchMode(tab.id)}
                    className={`py-2 px-3 rounded-xl text-left transition-all active:scale-[0.98] ${
                      isActive
                        ? 'bg-k-ink text-white shadow-sm'
                        : 'bg-transparent text-k-ink hover:bg-white/80'
                    }`}
                  >
                    <span className="block text-xs font-extrabold leading-tight">
                      {tab.label}
                    </span>
                    <span
                      className={`block text-[10px] font-semibold mt-0.5 ${
                        isActive ? 'text-k-mint' : 'text-k-muted'
                      }`}
                    >
                      {tab.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Mode Title & Clinical Description */}
          <div>
            <h2 className="text-base font-extrabold text-k-ink">
              {isEn
                ? mode === '4-4-4-4'
                  ? 'Box Breathing (4-4-4-4)'
                  : '4-7-8 Relaxing Breath'
                : modeConfig.title}
            </h2>
            <p className="text-xs sm:text-sm text-k-slate mt-1 leading-relaxed">
              {isEn
                ? mode === '4-4-4-4'
                  ? 'An even 4-second rhythm used to steady your nervous system, ease racing thoughts, and restore focus before exams or clinical rounds.'
                  : 'A deeply calming cadence with an extended 8-second exhale to ease anxiety and help your mind wind down before sleep.'
                : modeConfig.description}
            </p>
          </div>

          {/* Synced Step-by-Step Guide (4 steps for 4-4-4-4, 3 steps for 4-7-8) */}
          <div className="space-y-2">
            {modeConfig.phases.map((step, idx) => {
              const isCurr = started && activePhase === idx;
              return (
                <div
                  key={`${mode}-${step.id}`}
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
                    <p className="text-xs font-extrabold">
                      {step.shortLabel} ({step.durationSec} วินาที)
                    </p>
                    <p
                      className={`text-[11px] leading-snug ${
                        isCurr ? 'text-white/80' : 'text-k-muted'
                      }`}
                    >
                      {step.sub.replace(/\s*\(\d+\s*วินาที\)$/, '')}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mode-Specific Benefits */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className={`${modeConfig.benefits[0].bg} p-3 rounded-2xl flex items-start gap-2`}>
              {mode === '4-4-4-4' ? (
                <Activity className={`w-4 h-4 ${modeConfig.benefits[0].iconColor} shrink-0 mt-0.5`} />
              ) : (
                <ShieldCheck className={`w-4 h-4 ${modeConfig.benefits[0].iconColor} shrink-0 mt-0.5`} />
              )}
              <div className="text-[11px] leading-tight">
                <span className="font-extrabold text-k-ink block">
                  {modeConfig.benefits[0].title}
                </span>
                <span className="text-k-slate">{modeConfig.benefits[0].sub}</span>
              </div>
            </div>
            <div className={`${modeConfig.benefits[1].bg} p-3 rounded-2xl flex items-start gap-2`}>
              {mode === '4-4-4-4' ? (
                <Brain className={`w-4 h-4 ${modeConfig.benefits[1].iconColor} shrink-0 mt-0.5`} />
              ) : (
                <MoonStar className={`w-4 h-4 ${modeConfig.benefits[1].iconColor} shrink-0 mt-0.5`} />
              )}
              <div className="text-[11px] leading-tight">
                <span className="font-extrabold text-k-ink block">
                  {modeConfig.benefits[1].title}
                </span>
                <span className="text-k-slate">{modeConfig.benefits[1].sub}</span>
              </div>
            </div>
          </div>

          {/* Synced Warm Tip Card */}
          <div className="bg-[#FFEDB5] border-2 border-k-yellow/70 p-3.5 rounded-2xl text-xs text-k-ink flex items-start gap-2 leading-relaxed">
            <Heart className="w-4 h-4 text-[#9A6300] shrink-0 mt-0.5 fill-k-yellow" />
            <span>
              <strong>คำแนะนำ:</strong> {modeConfig.tip}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
