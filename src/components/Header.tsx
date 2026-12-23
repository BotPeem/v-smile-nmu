import { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, ArrowRight, Calendar } from 'lucide-react';
import { TabType } from './BottomNav';

interface HeaderProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export function Header({ currentTab, onSelectTab }: HeaderProps) {
  const [ambientOn, setAmbientOn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const audioRef = useRef<{
    ctx: AudioContext;
    master: GainNode;
    oscillators: OscillatorNode[];
    noiseSource: AudioBufferSourceNode;
  } | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Gentle 0-baht Web Audio API ambient breeze + warm chord pad
  const toggleAmbient = () => {
    if (ambientOn) {
      const node = audioRef.current;
      if (node) {
        const now = node.ctx.currentTime;
        node.master.gain.cancelScheduledValues(now);
        node.master.gain.setTargetAtTime(0.0001, now, 0.25);
        setTimeout(() => {
          try {
            node.oscillators.forEach((o) => o.stop());
            node.noiseSource.stop();
            node.ctx.close();
          } catch {
            // ignore
          }
          audioRef.current = null;
        }, 700);
      }
      setAmbientOn(false);
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 1.2);
      master.connect(ctx.destination);

      // Soft filtered pink-ish noise breeze
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2) * 0.35;
      }
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.35;
      noiseSource.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(master);
      noiseSource.start();

      // Warm calming Fmaj7 soft pad
      const freqs = [174.61, 220.0, 261.63, 329.63];
      const oscillators: OscillatorNode[] = [];
      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = 0.14;
        osc.connect(g);
        g.connect(master);
        osc.start();
        oscillators.push(osc);
      });

      audioRef.current = { ctx, master, oscillators, noiseSource };
      setAmbientOn(true);
    } catch {
      setAmbientOn(false);
    }
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        try {
          audioRef.current.oscillators.forEach((o) => o.stop());
          audioRef.current.noiseSource.stop();
          audioRef.current.ctx.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const textLinks: { id: TabType; label: string }[] = [
    { id: 'home', label: 'หน้าแรก' },
    { id: 'relief', label: 'ฝึกหายใจ 4-4-4-4' },
    { id: 'faq', label: 'คำถามที่พบบ่อย' },
  ];

  const isAssessmentActive = currentTab === 'assessment' || currentTab === 'summary';
  const isBookingActive = currentTab === 'booking';

  return (
    <header className="fixed top-0 left-0 right-0 z-40 pointer-events-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 lg:pt-4 flex items-center justify-between gap-3">
        {/* Left: Airy NMU-Smile Brand Logo (keeps original cloud icon) */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`pointer-events-auto inline-flex items-center gap-2.5 rounded-2xl px-3 py-2 transition-all duration-200 active:scale-95 ${
            scrolled
              ? 'bg-white/95 backdrop-blur-md shadow-pill-nav border border-black/[0.04]'
              : 'bg-transparent border border-transparent hover:bg-white/80'
          }`}
          aria-label="NMU-Smile หน้าแรก"
        >
          <img
            src="/nmu-smile-icon.png"
            alt="NMU-Smile Logo"
            className="w-9 h-9 rounded-full object-cover shadow-sm border border-k-border/60 shrink-0"
          />
          <div className="text-left leading-tight">
            <span className="block font-extrabold text-base sm:text-lg tracking-tight text-k-ink">
              NMU<span className="text-k-mint">-Smile</span>
            </span>
            <span className="hidden sm:block text-[10px] font-semibold text-k-muted">
              ศูนย์ศุภระ ม.นวมินทราธิราช
            </span>
          </div>
        </button>

        {/* Right (Desktop / Laptop): Kodomamo-style Floating White Pill Navbar */}
        <nav
          aria-label="เมนูหลัก"
          className="hidden lg:flex pointer-events-auto items-center gap-1 bg-white rounded-2xl px-3 py-2 shadow-pill-nav border border-black/[0.04]"
        >
          <div className="flex items-center gap-1 pr-2">
            {textLinks.map((link) => {
              const active = currentTab === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onSelectTab(link.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-3.5 py-2 rounded-xl text-sm font-bold transition-colors ${
                    active
                      ? 'text-k-ink bg-k-surface'
                      : 'text-k-slate hover:text-k-ink hover:bg-k-surface/60'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-k-mint" />
                  )}
                </button>
              );
            })}
          </div>

          {/* 2 Prioritized CTA Buttons: Screening FIRST (Prominent), Booking SECOND (Subtle) */}
          <div className="flex items-center gap-2 pl-2 border-l border-k-border">
            <button
              type="button"
              onClick={() => onSelectTab('assessment')}
              aria-current={isAssessmentActive ? 'page' : undefined}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 ${
                isAssessmentActive
                  ? 'bg-k-mint text-white shadow-cta-mint'
                  : 'bg-k-ink text-white hover:bg-[#333336] shadow-cta-dark'
              }`}
            >
              <span>ตรวจสุขภาพใจ</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('booking')}
              aria-current={isBookingActive ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 border ${
                isBookingActive
                  ? 'bg-k-blue text-white border-k-blue'
                  : 'bg-k-surface text-k-ink border-k-border hover:bg-gray-200/70'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>นัดหมาย</span>
            </button>

            <button
              type="button"
              onClick={toggleAmbient}
              aria-label={ambientOn ? 'ปิดเสียงบรรยากาศผ่อนคลาย' : 'เปิดเสียงบรรยากาศผ่อนคลาย'}
              title={ambientOn ? 'ปิดเสียงผ่อนคลาย' : 'เปิดเสียงบรรยากาศผ่อนคลาย'}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all border ${
                ambientOn
                  ? 'bg-k-mint-soft text-k-mint-deep border-k-mint/40'
                  : 'bg-k-surface text-k-muted border-transparent hover:text-k-ink hover:bg-gray-200/70'
              }`}
            >
              {ambientOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </nav>

        {/* Right (Mobile / iPad): Compact Floating Quick Action Pill */}
        <div className="flex lg:hidden pointer-events-auto items-center gap-1.5 bg-white/95 backdrop-blur-md rounded-2xl p-1.5 shadow-pill-nav border border-black/[0.05]">
          <button
            type="button"
            onClick={() => onSelectTab('assessment')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-k-ink text-white text-xs font-bold active:scale-95 transition-transform"
          >
            <span>ตรวจสุขภาพใจ</span>
            <ArrowRight className="w-3.5 h-3.5 text-k-mint" />
          </button>

          <button
            type="button"
            onClick={toggleAmbient}
            aria-label={ambientOn ? 'ปิดเสียงผ่อนคลาย' : 'เปิดเสียงผ่อนคลาย'}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
              ambientOn
                ? 'bg-k-mint-soft text-k-mint-deep'
                : 'bg-k-surface text-k-muted'
            }`}
          >
            {ambientOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
