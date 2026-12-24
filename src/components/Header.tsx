import { useState, useEffect } from 'react';
import { ArrowRight, Calendar } from 'lucide-react';
import { TabType } from './BottomNav';
import { useLanguage } from '../contexts/LanguageContext';
import { ThaiFlagCircle, EnglishDualFlagCircles } from './FlagIcons';

interface HeaderProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export function Header({ currentTab, onSelectTab }: HeaderProps) {
  const { lang, setLang, t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const textLinks: { id: TabType; label: string }[] = [
    { id: 'home', label: t('หน้าแรก', 'Home') },
    { id: 'relief', label: t('มุมพักใจ', 'Calm Corner') },
    { id: 'faq', label: t('คำถามที่พบบ่อย', 'FAQ') },
  ];

  const isAssessmentActive = currentTab === 'assessment' || currentTab === 'summary';
  const isBookingActive = currentTab === 'booking';

  const renderLangToggle = (compact = false) => (
    <div
      role="group"
      aria-label={t('สลับภาษาไทย / อังกฤษ', 'Switch Thai / English language')}
      className="inline-flex items-center rounded-xl bg-k-surface p-0.5 border border-k-border shrink-0"
    >
      <button
        type="button"
        onClick={() => setLang('th')}
        aria-pressed={lang === 'th'}
        title="ภาษาไทย"
        className={`inline-flex items-center gap-1 rounded-lg font-extrabold transition-all ${
          compact ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-1 text-[11px]'
        } ${
          lang === 'th'
            ? 'bg-white text-k-ink shadow-xs'
            : 'text-k-muted hover:text-k-ink'
        }`}
      >
        <ThaiFlagCircle className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span>TH</span>
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        title="English"
        className={`inline-flex items-center gap-1 rounded-lg font-extrabold transition-all ${
          compact ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-1 text-[11px]'
        } ${
          lang === 'en'
            ? 'bg-white text-k-ink shadow-xs'
            : 'text-k-muted hover:text-k-ink'
        }`}
      >
        <span className={compact ? 'scale-75 -mx-1' : 'scale-90 -mx-0.5'}>
          <EnglishDualFlagCircles />
        </span>
        <span>EN</span>
      </button>
    </div>
  );

  return (
    <header className="fixed top-0 left-0 right-0 z-40 pointer-events-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 lg:pt-4 flex items-center justify-between gap-3">
        {/* Left: Airy NMU-Smile Brand Logo */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`pointer-events-auto inline-flex items-center gap-2.5 rounded-2xl px-3 py-2 transition-all duration-200 active:scale-95 ${
            scrolled
              ? 'bg-white/95 backdrop-blur-md shadow-pill-nav border border-black/[0.04]'
              : 'bg-transparent border border-transparent hover:bg-white/80'
          }`}
          aria-label={t('NMU-Smile หน้าแรก', 'NMU-Smile Home')}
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
              {t('ศูนย์ศุภร ม.นวมินทราธิราช', 'Suphorn Center · NMU')}
            </span>
          </div>
        </button>

        {/* Right (Desktop / Laptop): Kodomamo-style Floating White Pill Navbar */}
        <nav
          aria-label={t('เมนูหลัก', 'Main navigation')}
          className="hidden lg:flex pointer-events-auto items-center gap-1.5 bg-white rounded-2xl px-3 py-2 shadow-pill-nav border border-black/[0.04]"
        >
          <div className="flex items-center gap-1 pr-1.5">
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

          {/* Language Switcher: Thai / English ONLY */}
          <div className="pl-1.5 border-l border-k-border">{renderLangToggle(false)}</div>

          {/* 2 Prioritized CTA Buttons: Screening FIRST (Prominent), Booking SECOND */}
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
              <span>{t('ตรวจสุขภาพใจ', 'Mental Check-up')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('booking')}
              aria-current={isBookingActive ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 border ${
                isBookingActive
                  ? 'bg-k-blue text-white border-k-blue'
                  : 'bg-k-surface text-k-ink border-k-border hover:bg-[#E9DFC9]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{t('นัดหมาย', 'Book')}</span>
            </button>
          </div>
        </nav>

        {/* Right (Mobile / iPad): Compact Floating Language + Quick Action Pill */}
        <div className="flex lg:hidden pointer-events-auto items-center gap-1.5 bg-white/95 backdrop-blur-md rounded-2xl p-1.5 shadow-pill-nav border border-black/[0.05]">
          {renderLangToggle(true)}
          <button
            type="button"
            onClick={() => onSelectTab('assessment')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-k-ink text-white text-xs font-bold active:scale-95 transition-transform"
          >
            <span>{t('ตรวจสุขภาพใจ', 'Check-up')}</span>
            <ArrowRight className="w-3.5 h-3.5 text-k-mint" />
          </button>
        </div>
      </div>
    </header>
  );
}
