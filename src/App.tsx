import { useState } from 'react';
import { Header } from './components/Header';
import { BottomNav, TabType } from './components/BottomNav';
import { HomeScreen } from './screens/HomeScreen';
import { AssessmentScreen } from './screens/AssessmentScreen';
import { ReliefScreen } from './screens/ReliefScreen';
import { SummaryCardScreen } from './screens/SummaryCardScreen';
import { BookingScreen } from './screens/BookingScreen';
import { FAQScreen } from './screens/FAQScreen';
import { DimensionKey } from './data/assessments';
import { AssessmentResult } from './types/assessment';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [selectedDimension, setSelectedDimension] = useState<DimensionKey | undefined>(undefined);
  const [lastResult, setLastResult] = useState<AssessmentResult | null>(null);

  // Navigation handlers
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
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col items-center justify-start selection:bg-v-sky selection:text-v-blue">
      {/* Centered Modern Container */}
      <div className="w-full max-w-md bg-v-cream min-h-screen flex flex-col relative shadow-sm border-x border-slate-200/60">
        {/* Global App Header */}
        <Header onLogoClick={() => handleSelectTab('home')} />

        {/* Dynamic Screen Viewport */}
        <main className="flex-1 overflow-y-auto">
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
        </main>

        {/* Bottom Navigation */}
        <BottomNav 
          currentTab={currentTab} 
          onSelectTab={handleSelectTab} 
        />
      </div>
    </div>
  );
}
