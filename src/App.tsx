import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { BottomNav, TabType } from './components/BottomNav';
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
    const validTabs: TabType[] = ['home', 'assessment', 'relief', 'booking', 'faq', 'admin'];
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

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>(getInitialTab);
  const [selectedDimension, setSelectedDimension] = useState<DimensionKey | undefined>(undefined);
  const [lastResult, setLastResult] = useState<AssessmentResult | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('v_smile_night_mode');
    return saved === 'true';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('v_smile_night_mode', String(isDarkMode));
  }, [isDarkMode]);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash.toLowerCase() === '#admin') {
        setCurrentTab('admin');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleStartAssessment = (dimension?: DimensionKey) => {
    setSelectedDimension(dimension);
    setCurrentTab('assessment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAssessmentComplete = (result: AssessmentResult) => {
    setLastResult(result);
    setCurrentTab('summary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tab: TabType) => {
    if (tab === 'assessment') {
      setSelectedDimension(undefined);
    }
    if (tab === 'admin') {
      window.history.replaceState(null, '', '#admin');
    } else if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-v-cream dark:bg-v-night-bg flex flex-col selection:bg-v-sky selection:text-v-blue transition-colors duration-300">
      {/* Global Full-Width Responsive Header (Top Nav on Desktop, Compact on Mobile/iPad) */}
      <Header 
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
      />

      {/* Responsive Container: Phone (full) / iPad (max-w-3xl) / Laptop & Desktop (max-w-6xl) */}
      <main className="flex-1 w-full max-w-6xl mx-auto">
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

        {currentTab === 'booking' && (
          <BookingScreen
            onBack={() => handleSelectTab('home')}
            isHighRisk={lastResult?.needsCrisisHotline ?? false}
          />
        )}

        {currentTab === 'faq' && (
          <FAQScreen />
        )}

        {currentTab === 'admin' && (
          <AdminScreen onBack={() => handleSelectTab('home')} />
        )}
      </main>

      {/* Bottom Navigation (Mobile & iPad only — hidden on Desktop where Top Nav is shown) */}
      <BottomNav 
        currentTab={currentTab} 
        onSelectTab={handleSelectTab} 
      />
    </div>
  );
}
