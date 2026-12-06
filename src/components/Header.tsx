import { useState, useRef, useEffect } from 'react';
import { Volume2, VolumeX, ShieldCheck, Moon, Sun, Home, Stethoscope, Wind, Calendar, HelpCircle, Lock } from 'lucide-react';
import { TabType } from './BottomNav';

export interface HeaderProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

interface AmbientAudioEngine {
  ctx: AudioContext;
  masterGain: GainNode;
}

function createAmbientAudioEngine(): AmbientAudioEngine | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);

    // Layer 1: Gentle warm pink-noise breeze/rain (4s seamless loop)
    const bufferSize = ctx.sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.025;
      b6 = white * 0.115926;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(420, ctx.currentTime);
    noiseFilter.Q.setValueAtTime(0.65, ctx.currentTime);

    // Subtle breathing modulation for the breeze filter
    const breezeLfo = ctx.createOscillator();
    breezeLfo.type = 'sine';
    breezeLfo.frequency.setValueAtTime(0.08, ctx.currentTime);
    const breezeLfoGain = ctx.createGain();
    breezeLfoGain.gain.setValueAtTime(95, ctx.currentTime);
    breezeLfo.connect(breezeLfoGain);
    breezeLfoGain.connect(noiseFilter.frequency);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28, ctx.currentTime);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    noiseSource.start();
    breezeLfo.start();

    // Layer 2: Whisper-quiet cozy warm Fmaj9 ambient pad
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(520, ctx.currentTime);

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.036, ctx.currentTime);

    const padLfo = ctx.createOscillator();
    padLfo.type = 'sine';
    padLfo.frequency.setValueAtTime(0.055, ctx.currentTime);
    const padLfoGain = ctx.createGain();
    padLfoGain.gain.setValueAtTime(0.01, ctx.currentTime);
    padLfo.connect(padLfoGain);
    padLfoGain.connect(padGain.gain);

    padFilter.connect(padGain);
    padGain.connect(masterGain);

    const chordNotes = [
      { freq: 174.61, detune: -1.8 }, // F3
      { freq: 261.63, detune: 1.4 },  // C4
      { freq: 329.63, detune: -1.0 }, // E4
      { freq: 392.0, detune: 1.8 },   // G4
    ];

    chordNotes.forEach(({ freq, detune }) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.detune.setValueAtTime(detune, ctx.currentTime);
      osc.connect(padFilter);
      osc.start();
    });

    padLfo.start();

    return { ctx, masterGain };
  } catch {
    return null;
  }
}

export function Header({ currentTab, onSelectTab, isDarkMode, onToggleDarkMode }: HeaderProps) {
  const [muted, setMuted] = useState(true);
  const audioEngineRef = useRef<AmbientAudioEngine | null>(null);
  const suspendTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (suspendTimeoutRef.current !== null) {
        window.clearTimeout(suspendTimeoutRef.current);
      }
      if (audioEngineRef.current) {
        audioEngineRef.current.ctx.close().catch(() => {});
        audioEngineRef.current = null;
      }
    };
  }, []);

  const handleToggleAudio = async () => {
    if (suspendTimeoutRef.current !== null) {
      window.clearTimeout(suspendTimeoutRef.current);
      suspendTimeoutRef.current = null;
    }

    if (muted) {
      if (!audioEngineRef.current) {
        audioEngineRef.current = createAmbientAudioEngine();
      }
      const engine = audioEngineRef.current;
      if (engine) {
        try {
          if (engine.ctx.state === 'suspended') {
            await engine.ctx.resume();
          }
          const now = engine.ctx.currentTime;
          engine.masterGain.gain.cancelScheduledValues(now);
          engine.masterGain.gain.setValueAtTime(Math.max(0.0001, engine.masterGain.gain.value), now);
          engine.masterGain.gain.exponentialRampToValueAtTime(0.65, now + 0.9);
        } catch {
          // Graceful visual fallback if audio output is restricted
        }
      }
      setMuted(false);
    } else {
      const engine = audioEngineRef.current;
      if (engine) {
        try {
          const now = engine.ctx.currentTime;
          engine.masterGain.gain.cancelScheduledValues(now);
          engine.masterGain.gain.setValueAtTime(Math.max(0.0001, engine.masterGain.gain.value), now);
          engine.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
          suspendTimeoutRef.current = window.setTimeout(() => {
            engine.ctx.suspend().catch(() => {});
          }, 420);
        } catch {
          // Ignore audio suspension error
        }
      }
      setMuted(true);
    }
  };

  const navItems: { id: TabType; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'หน้าแรก', icon: Home },
    { id: 'assessment', label: 'ประเมิน 4 มิติ', icon: Stethoscope },
    { id: 'relief', label: 'ฝึกหายใจ', icon: Wind },
    { id: 'booking', label: 'นัดหมาย', icon: Calendar },
    { id: 'faq', label: 'สิทธิ & FAQ', icon: HelpCircle },
  ];

  return (
    <header className="w-full bg-white/90 dark:bg-v-night-surface/90 backdrop-blur-xl sticky top-0 z-30 border-b border-slate-200/60 dark:border-v-night-border/90 shadow-[0_1px_12px_rgba(15,23,42,0.03)] dark:shadow-[0_2px_16px_rgba(5,8,20,0.35)] transition-colors duration-300">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 py-2.5 sm:py-3 px-3.5 sm:px-6 lg:px-8">
        {/* Brand logo & NMU Center Tag */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          aria-label="V-Smile ศูนย์ศุภระ ม.นวมินทราธิราช — กลับสู่หน้าแรก"
          className="group flex items-center space-x-2.5 text-left cursor-pointer active:scale-[0.98] transition-transform rounded-2xl py-0.5 pr-1 min-w-0"
        >
          <div className="relative shrink-0">
            <img
              src="/v-smile-icon.png"
              alt="V-Smile Icon"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shadow-xs ring-2 ring-v-sky/50 dark:ring-sky-400/30 group-hover:ring-v-blue/50 dark:group-hover:ring-sky-300/60 transition-all"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-base sm:text-lg text-v-blue dark:text-sky-300 tracking-tight leading-none">
                V-Smile
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-v-sky/65 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 inline-flex items-center gap-1 border border-v-blue/15 dark:border-sky-400/30 whitespace-nowrap">
                <ShieldCheck className="w-3 h-3 shrink-0" /> ศูนย์ศุภระ NMU
              </span>
            </div>
            <p className="text-[10px] text-v-slate dark:text-slate-300 mt-0.5 font-medium hidden sm:block truncate">
              Digital Front Door เพื่อสุขภาวะทางใจ ม.นวมินทราธิราช
            </p>
          </div>
        </button>

        {/* Desktop / Laptop Top Navigation Pill Bar */}
        <nav
          aria-label="เมนูหลัก"
          className="hidden lg:flex items-center gap-1 bg-slate-100/85 dark:bg-v-night-elevated/90 p-1 rounded-full border border-slate-200/70 dark:border-v-night-border shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)]"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              currentTab === item.id || (item.id === 'assessment' && currentTab === 'summary');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 active:scale-95 ${
                  isActive
                    ? 'bg-white dark:bg-gradient-to-b dark:from-sky-500 dark:to-[#0284C7] text-v-blue dark:text-white shadow-[0_2px_10px_-2px_rgba(2,132,199,0.22),0_1px_2px_rgba(15,23,42,0.05)] dark:shadow-[0_4px_14px_-2px_rgba(14,165,233,0.45)] ring-1 ring-v-sky/75 dark:ring-sky-300/35'
                    : 'text-v-slate dark:text-slate-300 hover:text-v-slate-dark dark:hover:text-[#FFFBF2] hover:bg-white/60 dark:hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 transition-transform duration-200 ${isActive ? 'scale-105' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Harmonious Day/Night Toggle + Cozy Ambient Audio + Staff Lock */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={isDarkMode ? 'สลับเป็นโหมดกลางวันสดใส' : 'สลับเป็นโหมดกลางคืนอบอุ่น'}
            aria-pressed={isDarkMode}
            title={isDarkMode ? 'สลับเป็นโหมดกลางวันสดใส' : 'สลับเป็นโหมดกลางคืนอบอุ่น'}
            className={`h-9 px-2.5 sm:px-3 rounded-full flex items-center justify-center gap-1.5 text-xs font-bold transition-all duration-200 active:scale-95 border ${
              isDarkMode
                ? 'bg-v-night-elevated text-[#FFFBF2] border-v-night-border hover:bg-v-night-hover hover:border-sky-400/40 shadow-xs'
                : 'bg-slate-100/90 text-v-slate-dark border-slate-200/80 hover:bg-v-sky/30 hover:border-v-sky hover:text-v-blue shadow-xs'
            }`}
          >
            {isDarkMode ? (
              <>
                <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="hidden sm:inline">Day</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-500 shrink-0" />
                <span className="hidden sm:inline">Night</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleAudio}
            aria-label={muted ? 'เปิดเสียงบรรยากาศผ่อนคลาย' : 'ปิดเสียงบรรยากาศผ่อนคลาย'}
            aria-pressed={!muted}
            title={muted ? 'เปิดเสียงบรรยากาศผ่อนคลาย (Ambient Rain & Pad)' : 'ปิดเสียงบรรยากาศ'}
            className={`relative h-9 rounded-full flex items-center justify-center gap-1.5 transition-all duration-200 active:scale-95 border ${
              muted
                ? 'w-9 bg-slate-100/90 dark:bg-v-night-elevated text-slate-500 dark:text-slate-400 border-slate-200/70 dark:border-v-night-border hover:bg-slate-200/80 hover:text-v-slate-dark dark:hover:bg-v-night-hover dark:hover:text-slate-200'
                : 'w-9 sm:w-auto sm:px-3 bg-v-sky/55 dark:bg-sky-500/25 text-v-blue dark:text-sky-300 shadow-[0_2px_10px_-2px_rgba(2,132,199,0.28)] dark:shadow-[0_0_14px_-2px_rgba(56,189,248,0.3)] border-v-blue/30 dark:border-sky-400/45'
            }`}
          >
            {muted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <>
                <Volume2 className="w-4 h-4 shrink-0" />
                {/* Soft live indicator dot on mobile */}
                <span
                  aria-hidden="true"
                  className="sm:hidden absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-v-mint dark:bg-emerald-400 ring-2 ring-white dark:ring-v-night-surface animate-pulse"
                />
                {/* Crisp miniature audio visualizer bars on sm+ */}
                <span aria-hidden="true" className="hidden sm:inline-flex items-end gap-[2px] h-3">
                  <span className="w-[2px] h-full rounded-full bg-current animate-sound-bar" style={{ animationDelay: '0ms' }} />
                  <span className="w-[2px] h-full rounded-full bg-current animate-sound-bar" style={{ animationDelay: '220ms' }} />
                  <span className="w-[2px] h-full rounded-full bg-current animate-sound-bar" style={{ animationDelay: '440ms' }} />
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('admin')}
            aria-label="ระบบจัดการนัดหมาย (สำหรับเจ้าหน้าที่)"
            aria-current={currentTab === 'admin' ? 'page' : undefined}
            title="ระบบจัดการนัดหมาย (สำหรับเจ้าหน้าที่)"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 border ${
              currentTab === 'admin'
                ? 'bg-gradient-to-b from-[#0EA5E9] to-[#0284C7] dark:from-sky-500 dark:to-[#0284C7] text-white border-v-blue dark:border-sky-400 shadow-sm'
                : 'bg-slate-100/90 dark:bg-v-night-elevated text-slate-500 dark:text-slate-400 border-slate-200/70 dark:border-v-night-border hover:text-v-blue hover:border-v-sky dark:hover:text-sky-300 dark:hover:bg-v-night-hover'
            }`}
          >
            <Lock className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
