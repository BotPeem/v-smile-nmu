import { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Phone, Sparkles, ArrowLeft } from 'lucide-react';
import { Header } from './components/Header';
import { BottomNav, TabType } from './components/BottomNav';
import { Mascot } from './components/Mascot';
import { Button } from './components/Button';
import { HomeScreen } from './screens/HomeScreen';
import { AssessmentScreen } from './screens/AssessmentScreen';
import { ReliefScreen } from './screens/ReliefScreen';
import { SummaryCardScreen } from './screens/SummaryCardScreen';
import { BookingScreen } from './screens/BookingScreen';
import { FAQScreen } from './screens/FAQScreen';
import { AdminScreen } from './screens/AdminScreen';
import { DimensionKey } from './data/assessments';
import { AssessmentResult } from './types/assessment';

function getInitialTab(): TabType {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab')?.toLowerCase();
    const validTabs: TabType[] = ['home', 'assessment', 'relief', 'summary', 'booking', 'faq', 'admin'];
    if (tabParam && validTabs.includes(tabParam as TabType)) {
      return tabParam as TabType;
    }
    const hash = window.location.hash.toLowerCase();
    const path = window.location.pathname.toLowerCase();
    if (hash === '#admin' || path === '/admin') {
      return 'admin';
    }
  }
  return 'home';
}

function scrollPageToTop() {
  if (typeof window === 'undefined') return;
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
}

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>(getInitialTab);
  const [selectedDimension, setSelectedDimension] = useState<DimensionKey | undefined>(undefined);
  const [lastResult, setLastResult] = useState<AssessmentResult | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('v_smile_night_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDarkMode ? '#171B2E' : '#FFFDF9');
    }
    try {
      localStorage.setItem('v_smile_night_mode', String(isDarkMode));
    } catch {
      // Ignore storage restrictions in private browsing
    }
  }, [isDarkMode]);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash.toLowerCase() === '#admin') {
        setCurrentTab('admin');
        scrollPageToTop();
      } else if (currentTab === 'admin') {
        setCurrentTab('home');
        scrollPageToTop();
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [currentTab]);

  const handleStartAssessment = useCallback((dimension?: DimensionKey) => {
    setSelectedDimension(dimension);
    setCurrentTab('assessment');
    scrollPageToTop();
  }, []);

  const handleAssessmentComplete = useCallback((result: AssessmentResult) => {
    setLastResult(result);
    setCurrentTab('summary');
    scrollPageToTop();
  }, []);

  const handleSelectTab = useCallback((tab: TabType) => {
    if (tab === 'assessment') {
      setSelectedDimension(undefined);
    }
    if (tab === 'admin') {
      window.history.replaceState(null, '', '#admin');
    } else if (window.location.hash.toLowerCase() === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setCurrentTab(tab);
    scrollPageToTop();
  }, []);

  const pageTransitionKey =
    currentTab === 'assessment'
      ? `assessment-${selectedDimension ?? 'full'}`
      : currentTab;

  return (
    <div className="relative min-h-screen bg-v-cream dark:bg-v-night-bg flex flex-col selection:bg-v-sky selection:text-v-blue dark:selection:bg-sky-500/35 dark:selection:text-sky-100 transition-colors duration-300">
      {/* Skip-to-content link for keyboard & screen reader accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-v-blue focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      {/* Soft Cozy Ambient Backdrop (Warm Pastel Daylight / Starry Twilight Night) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Daylight gentle sky & sunlight glow */}
        <div className="absolute -top-28 -left-24 w-[28rem] h-[28rem] rounded-full bg-v-sky/25 dark:bg-sky-400/[0.06] blur-3xl transition-colors duration-500" />
        <div className="absolute -top-20 right-[-6rem] w-[26rem] h-[26rem] rounded-full bg-v-sun/45 dark:bg-indigo-400/[0.07] blur-3xl transition-colors duration-500" />
        <div className="hidden md:block absolute bottom-[-8rem] left-1/3 w-[24rem] h-[24rem] rounded-full bg-v-pastel-mint/30 dark:bg-emerald-400/[0.04] blur-3xl transition-colors duration-500" />

        {/* Cozy Starry Twilight subtle starlight specks (visible in Night Mode only) */}
        <svg
          className="hidden dark:block absolute inset-0 w-full h-full opacity-55"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="8%" cy="14%" r="1.2" fill="#FFFBF2" opacity="0.6" />
          <circle cx="19%" cy="28%" r="1" fill="#BAE6FD" opacity="0.5" />
          <circle cx="34%" cy="11%" r="1.3" fill="#FEF3C7" opacity="0.55" />
          <circle cx="52%" cy="18%" r="0.9" fill="#FFFBF2" opacity="0.45" />
          <circle cx="68%" cy="9%" r="1.4" fill="#BAE6FD" opacity="0.5" />
          <circle cx="83%" cy="22%" r="1.1" fill="#FEF3C7" opacity="0.6" />
          <circle cx="92%" cy="12%" r="1.2" fill="#FFFBF2" opacity="0.5" />
          <circle cx="12%" cy="62%" r="1" fill="#BAE6FD" opacity="0.35" />
          <circle cx="88%" cy="56%" r="1.2" fill="#FFFBF2" opacity="0.4" />
          <circle cx="76%" cy="78%" r="1" fill="#FEF3C7" opacity="0.35" />
          <circle cx="24%" cy="84%" r="1.1" fill="#BAE6FD" opacity="0.35" />
        </svg>
      </div>

      {/* Global Full-Width Responsive Header (Top Nav on Desktop, Compact on Mobile/iPad) */}
      <Header
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode((prev) => !prev)}
      />

      {/* Responsive Container: Phone (full) / iPad (max-w-3xl+) / Laptop & Desktop (max-w-6xl) */}
      <main id="main-content" className="relative flex-1 w-full max-w-6xl mx-auto">
        <div key={pageTransitionKey} className="animate-pageEnter">
          {currentTab === 'home' && (
            <HomeScreen
              onStartAssessment={handleStartAssessment}
              onOpenRelief={() => handleSelectTab('relief')}
              onOpenBooking={() => handleSelectTab('booking')}
            />
          )}

          {currentTab === 'assessment' && (
            <AssessmentScreen
              dimension={selectedDimension}
              onComplete={handleAssessmentComplete}
              onBack={() => handleSelectTab('home')}
            />
          )}

          {currentTab === 'relief' && (
            <ReliefScreen onBack={() => handleSelectTab('home')} />
          )}

          {currentTab === 'summary' && lastResult && (
            <SummaryCardScreen
              result={lastResult}
              onProceedToBooking={() => handleSelectTab('booking')}
              onBackToHome={() => handleSelectTab('home')}
            />
          )}

          {currentTab === 'summary' && !lastResult && (
            <div className="w-full max-w-lg mx-auto py-12 px-4 pb-28 lg:pb-16">
              <div className="bg-white dark:bg-v-night-surface rounded-squircle-lg p-6 sm:p-8 border border-slate-100 dark:border-v-night-border shadow-cute dark:shadow-cute-night text-center space-y-4">
                <div className="flex justify-center">
                  <Mascot state="listening" size={92} />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-base sm:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                    ยังไม่มีการ์ดสรุปผลในรอบนี้
                  </h2>
                  <p className="text-xs sm:text-sm text-v-slate dark:text-slate-300 leading-relaxed">
                    เพื่อความเป็นส่วนตัวสูงสุด ผลการประเมินจะไม่ถูกจัดเก็บไว้บนเซิร์ฟเวอร์ คุณสามารถเริ่มประเมินสุขภาวะทางใจเพื่อสร้างการ์ดสรุปผลใหม่ได้ทันทีครับ
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => handleStartAssessment()}
                    className="w-full sm:w-auto"
                  >
                    <Sparkles className="w-4 h-4" /> เริ่มประเมิน 4 มิติ
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => handleSelectTab('home')}
                    className="w-full sm:w-auto"
                  >
                    <ArrowLeft className="w-4 h-4" /> กลับสู่หน้าแรก
                  </Button>
                </div>
              </div>
            </div>
          )}

          {currentTab === 'booking' && (
            <BookingScreen
              onBack={() => handleSelectTab('home')}
              isHighRisk={lastResult?.needsCrisisHotline ?? false}
            />
          )}

          {currentTab === 'faq' && <FAQScreen />}

          {currentTab === 'admin' && (
            <AdminScreen onBack={() => handleSelectTab('home')} />
          )}
        </div>
      </main>

      {/* Lightweight Desktop Footer with PDPA & 1323 Quick Reminder */}
      <footer className="hidden lg:block relative w-full border-t border-slate-200/60 dark:border-v-night-border/80 bg-white/65 dark:bg-v-night-surface/65 backdrop-blur-md transition-colors duration-300 mt-auto">
        <div className="max-w-6xl mx-auto px-8 py-3.5 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-v-slate dark:text-slate-300 min-w-0">
            <ShieldCheck className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0" />
            <span className="truncate">
              <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2]">V-Smile</span>
              {' • '}ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช
              {' • '}ประมวลผลบนเครื่องตามมาตรฐาน PDPA
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="tel:1323"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-v-pastel-rose/70 dark:bg-rose-500/15 border border-v-rose/25 dark:border-rose-400/30 text-v-rose dark:text-rose-300 font-bold hover:bg-v-pastel-rose dark:hover:bg-rose-500/25 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" /> สายด่วนสุขภาพจิต 1323 (ฟรี 24 ชม.)
            </a>
            <button
              type="button"
              onClick={() => handleSelectTab('faq')}
              className="text-v-slate dark:text-slate-300 hover:text-v-blue dark:hover:text-sky-300 font-semibold transition-colors"
            >
              สิทธิและความลับ
            </button>
          </div>
        </div>
      </footer>

      {/* Bottom Navigation (Mobile & iPad only — hidden on Desktop where Top Nav is shown) */}
      <BottomNav currentTab={currentTab} onSelectTab={handleSelectTab} />
    </div>
  );
}
