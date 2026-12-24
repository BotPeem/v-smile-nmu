import { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Phone, Sparkles, ArrowLeft, Lock, MapPin } from 'lucide-react';
import { Header } from './components/Header';
import { BottomNav, TabType } from './components/BottomNav';
import { Mascot } from './components/Mascot';
import { Button } from './components/Button';
import { CreamOrganicBackdrop } from './components/CreamOrganicBackdrop';
import { HomeScreen } from './screens/HomeScreen';
import { AssessmentScreen } from './screens/AssessmentScreen';
import { ReliefScreen } from './screens/ReliefScreen';
import { SummaryCardScreen } from './screens/SummaryCardScreen';
import { BookingScreen } from './screens/BookingScreen';
import { FAQScreen } from './screens/FAQScreen';
import { AdminScreen } from './screens/AdminScreen';
import { FeedbackScreen } from './screens/FeedbackScreen';
import { DimensionKey } from './data/assessments';
import { AssessmentResult } from './types/assessment';
import { initLineLiff } from './lib/liff';
import { initQrAttribution, trackQrConversion } from './lib/qrAttribution';
import { logAnonymousScreening } from './lib/screeningTelemetry';
import { useLanguage } from './contexts/LanguageContext';

const VALID_TABS: TabType[] = [
  'home',
  'assessment',
  'relief',
  'summary',
  'booking',
  'faq',
  'admin',
  'feedback',
];

function extractTabFromPathOrQuery(pathname: string, search: string, hash: string): TabType | null {
  const params = new URLSearchParams(search);
  const tabParam = params.get('tab')?.toLowerCase();
  if (tabParam && VALID_TABS.includes(tabParam as TabType)) {
    return tabParam as TabType;
  }

  if (params.get('reschedule') || params.get('booking_id')) {
    return 'booking';
  }

  const cleanPath = pathname.toLowerCase().replace(/\/+$/, '');
  const pathMap: Record<string, TabType> = {
    '/assessment': 'assessment',
    '/check': 'assessment',
    '/booking': 'booking',
    '/reschedule': 'booking',
    '/relief': 'relief',
    '/breathing': 'relief',
    '/faq': 'faq',
    '/admin': 'admin',
    '/feedback': 'feedback',
  };
  if (pathMap[cleanPath]) {
    return pathMap[cleanPath];
  }

  const cleanHash = hash.toLowerCase();
  if (cleanHash === '#admin') return 'admin';
  if (cleanHash === '#assessment') return 'assessment';
  if (cleanHash === '#booking') return 'booking';
  if (cleanHash === '#relief') return 'relief';
  if (cleanHash === '#faq') return 'faq';

  return null;
}

/**
 * Resolves the target tab from direct query/path/hash OR LINE LIFF's `?liff.state=...` wrapper.
 * Fixes the classic LIFF Rich Menu issue where `?tab=...` arrives encoded inside `liff.state` on frame 1.
 */
function resolveTabFromWindow(): TabType {
  if (typeof window === 'undefined') return 'home';

  const direct = extractTabFromPathOrQuery(
    window.location.pathname,
    window.location.search,
    window.location.hash
  );
  if (direct) return direct;

  // Unwrap LINE LIFF's `liff.state` parameter (e.g. `?liff.state=%3Ftab%3Dbooking` or `%2Fbooking`)
  const params = new URLSearchParams(window.location.search);
  const liffState = params.get('liff.state');
  if (liffState) {
    try {
      const decoded = decodeURIComponent(liffState);
      const fakeUrl = new URL(decoded.startsWith('/') || decoded.startsWith('?') ? decoded : `/${decoded}`, 'https://liff.local');
      const fromLiff = extractTabFromPathOrQuery(fakeUrl.pathname, fakeUrl.search, fakeUrl.hash);
      if (fromLiff) return fromLiff;
    } catch {
      // ignore malformed liff.state
    }
  }

  return 'home';
}

function resolveFeedbackTokenFromWindow(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const directToken = params.get('token');
  if (directToken) return directToken;

  const liffState = params.get('liff.state');
  if (liffState) {
    try {
      const decoded = decodeURIComponent(liffState);
      const fakeUrl = new URL(
        decoded.startsWith('/') || decoded.startsWith('?') ? decoded : `/${decoded}`,
        'https://liff.local'
      );
      return fakeUrl.searchParams.get('token');
    } catch {
      return null;
    }
  }
  return null;
}

function scrollPageToTop() {
  if (typeof window === 'undefined') return;
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
}

export default function App() {
  const { lang, t } = useLanguage();
  const [currentTab, setCurrentTab] = useState<TabType>(resolveTabFromWindow);
  const [selectedDimension, setSelectedDimension] = useState<DimensionKey | undefined>(undefined);
  const [lastResult, setLastResult] = useState<AssessmentResult | null>(null);
  const [feedbackToken, setFeedbackToken] = useState<string | null>(resolveFeedbackTokenFromWindow);
  const [feedbackPreviewMode, setFeedbackPreviewMode] = useState(false);

  // Record physical QR code scan attribution on landing (?qr=<code>)
  useEffect(() => {
    void initQrAttribution();
  }, []);

  // Pre-initialize LINE LIFF at app startup and re-sync tab after LIFF unwraps `liff.state`
  useEffect(() => {
    let active = true;
    initLineLiff().then(() => {
      if (!active) return;
      const resolvedAfterLiff = resolveTabFromWindow();
      const tokenAfterLiff = resolveFeedbackTokenFromWindow();
      if (tokenAfterLiff) setFeedbackToken(tokenAfterLiff);
      if (resolvedAfterLiff !== 'home') {
        setCurrentTab((prev) => (prev === 'home' ? resolvedAfterLiff : prev));
      }
    });

    const handlePopState = () => {
      setCurrentTab(resolveTabFromWindow());
      setFeedbackToken(resolveFeedbackTokenFromWindow());
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      active = false;
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    // Ensure light theme is always active (Dark mode intentionally removed for mental wellness clarity)
    document.documentElement.classList.remove('dark');
    try {
      localStorage.removeItem('v_smile_night_mode');
    } catch {
      // ignore
    }
  }, []);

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

  const handleAssessmentComplete = useCallback(
    (result: AssessmentResult) => {
      setLastResult(result);
      setCurrentTab('summary');
      scrollPageToTop();
      // Silent 100% anonymous screening telemetry + QR conversion attribution
      void logAnonymousScreening(result, lang);
      void trackQrConversion('assessment');
    },
    [lang]
  );

  const handleSelectTab = useCallback((tab: TabType) => {
    if (tab !== 'feedback') {
      setFeedbackPreviewMode(false);
    }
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

  const isFullBleedPage = currentTab === 'home';
  const isPrivateFeedbackPage = currentTab === 'feedback';

  return (
    <div className="relative min-h-screen bg-k-cream text-k-ink flex flex-col selection:bg-k-mint-soft selection:text-k-ink">
      {/* Skip-to-content link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-k-ink focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        {t('ข้ามไปยังเนื้อหาหลัก', 'Skip to main content')}
      </a>

      {/* Airy Floating Header (Hidden on private card-only Feedback page) */}
      {!isPrivateFeedbackPage && <Header currentTab={currentTab} onSelectTab={handleSelectTab} />}

      {/* Main Content */}
      <main
        id="main-content"
        className={`relative flex-1 w-full bg-k-cream ${
          isFullBleedPage ? '' : isPrivateFeedbackPage ? 'pt-6 sm:pt-10' : 'pt-20 sm:pt-24'
        }`}
      >
        {!isFullBleedPage && <CreamOrganicBackdrop variant="subpage" />}
        <div key={pageTransitionKey} className="relative animate-pageEnter">
          {currentTab === 'home' && (
            <HomeScreen
              onStartAssessment={handleStartAssessment}
              onOpenRelief={() => handleSelectTab('relief')}
              onOpenBooking={() => handleSelectTab('booking')}
              onOpenFaq={() => handleSelectTab('faq')}
            />
          )}

          {currentTab === 'assessment' && (
            <AssessmentScreen
              dimension={selectedDimension}
              onComplete={handleAssessmentComplete}
              onBookDirect={(partialResult) => {
                setLastResult(partialResult);
                handleSelectTab('booking');
              }}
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
              onOpenRelief={() => handleSelectTab('relief')}
              onBackToHome={() => handleSelectTab('home')}
            />
          )}

          {currentTab === 'summary' && !lastResult && (
            <div className="w-full max-w-lg mx-auto py-12 px-4 pb-28 lg:pb-16">
              <div className="bg-white rounded-squircle-lg p-7 sm:p-9 border-2 border-k-border shadow-card-clean text-center space-y-5">
                <div className="flex justify-center">
                  <Mascot color="mint" size={110} />
                </div>
                <div className="space-y-2">
                  <h2 className="text-lg sm:text-xl font-extrabold text-k-ink">
                    {t('ยังไม่มีการ์ดสรุปผลในรอบนี้', 'No Summary Card Yet')}
                  </h2>
                  <p className="text-xs sm:text-sm text-k-slate leading-relaxed">
                    {t(
                      'เพื่อความเป็นส่วนตัวสูงสุด คะแนนประเมินจะไม่ถูกเชื่อมโยงกับตัวตนของคุณ คุณสามารถเริ่มคัดกรองมาตรฐาน (2Q → 9Q → 8Q → ST-5) เพื่อสร้างการ์ดสรุปผลใบใหม่ได้ทันทีครับ',
                      'For maximum privacy, your personal identity is never stored with your screening. Start the standard check-up (2Q → 9Q → 8Q → ST-5) to generate a new Summary Card anytime.'
                    )}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => handleStartAssessment()}
                    className="w-full sm:w-auto"
                  >
                    <Sparkles className="w-4 h-4" />{' '}
                    {t('เริ่มคัดกรองมาตรฐาน (2Q → 9Q → 8Q → ST-5)', 'Start Standard Check-up (2Q → 9Q → 8Q → ST-5)')}
                  </Button>
                  <Button
                    variant="subtle"
                    size="lg"
                    onClick={() => handleSelectTab('home')}
                    className="w-full sm:w-auto"
                  >
                    <ArrowLeft className="w-4 h-4" /> {t('กลับหน้าแรก', 'Back to Home')}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {currentTab === 'booking' && (
            <BookingScreen
              onBack={() => handleSelectTab('home')}
              isHighRisk={lastResult?.needsCrisisHotline ?? false}
              lastResult={lastResult}
            />
          )}

          {currentTab === 'faq' && (
            <FAQScreen onOpenAdmin={() => handleSelectTab('admin')} />
          )}

          {currentTab === 'admin' && (
            <AdminScreen
              onBack={() => handleSelectTab('home')}
              onOpenFeedbackPreview={() => {
                setFeedbackPreviewMode(true);
                setCurrentTab('feedback');
                scrollPageToTop();
              }}
            />
          )}

          {currentTab === 'feedback' && (
            <FeedbackScreen
              token={feedbackToken}
              isPreviewAccess={feedbackPreviewMode}
              onBackToHome={() => {
                setFeedbackPreviewMode(false);
                if (typeof window !== 'undefined' && window.location.search.includes('feedback')) {
                  window.history.replaceState(null, '', window.location.pathname);
                }
                handleSelectTab('home');
              }}
            />
          )}
        </div>
      </main>

      {/* Seamless Warm Cream Footer (Hidden on private card-only Feedback page) */}
      {!isPrivateFeedbackPage && (
      <footer className="relative z-10 w-full bg-k-cream border-t border-k-border/70 mt-auto pb-24 lg:pb-0">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <img
                src="/nmu-smile-icon.png"
                alt="NMU-Smile"
                className="w-8 h-8 rounded-full border border-k-border object-cover"
              />
              <span className="font-extrabold text-base text-k-ink">
                NMU<span className="text-k-mint">-Smile</span>
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-k-mint-soft text-k-mint-deep">
                {t('ไม่ระบุตัวตน 100%', '100% Anonymous')}
              </span>
            </div>
            <p className="text-xs text-k-slate flex items-start gap-1.5 leading-relaxed">
              <MapPin className="w-3.5 h-3.5 text-k-blue shrink-0 mt-0.5" />
              <a
                href="https://maps.app.goo.gl/X3fiPzpkw4ECQNEUA"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-k-blue hover:underline transition-colors"
              >
                {t(
                  'ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช',
                  'Suphorn Center, Floor B3, Dipangkorn Rasmijoti Bldg., Navamindradhiraj University'
                )}
              </a>
            </p>
            <p className="text-[11px] text-k-muted flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-k-mint-deep shrink-0" />
              <span>
                {t(
                  'ไม่ระบุตัวตนตามมาตรฐาน พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA)',
                  'Privacy-first anonymous wellness screening · Compliant with Thailand PDPA'
                )}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="tel:1323"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-k-coral text-white text-xs font-bold hover:bg-k-coral-deep transition-colors shadow-sm"
            >
              <Phone className="w-3.5 h-3.5" />{' '}
              {t('สายด่วนสุขภาพจิต 1323 (24 ชม.)', 'Mental Health Hotline 1323 (24/7)')}
            </a>
            <button
              type="button"
              onClick={() => handleSelectTab('faq')}
              className="px-3.5 py-2 rounded-full bg-white border border-k-border text-xs font-bold text-k-ink hover:bg-gray-100 transition-colors"
            >
              {t('สิทธิและความลับ', 'Privacy & Rights')}
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('admin')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-k-border text-xs font-semibold text-k-muted hover:text-k-ink hover:border-k-ink/30 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" /> {t('สำหรับเจ้าหน้าที่', 'Staff Portal')}
            </button>
          </div>
        </div>
      </footer>
      )}

      {/* Mobile & iPad Bottom Navigation (Hidden on private card-only Feedback page) */}
      {!isPrivateFeedbackPage && <BottomNav currentTab={currentTab} onSelectTab={handleSelectTab} />}
    </div>
  );
}
