import { Home, Stethoscope, Wind, Calendar, HelpCircle } from 'lucide-react';

export type TabType = 'home' | 'assessment' | 'relief' | 'summary' | 'booking' | 'faq';

interface BottomNavProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export function BottomNav({ currentTab, onSelectTab }: BottomNavProps) {
  const tabs = [
    { id: 'home' as TabType, label: 'หน้าแรก', icon: Home },
    { id: 'assessment' as TabType, label: 'ประเมิน 4D', icon: Stethoscope },
    { id: 'relief' as TabType, label: 'ฝึกหายใจ', icon: Wind },
    { id: 'booking' as TabType, label: 'นัดหมาย', icon: Calendar },
    { id: 'faq' as TabType, label: 'สิทธิ & FAQ', icon: HelpCircle },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 flex justify-center pb-3 pt-1 px-4 pointer-events-none">
      <div className="max-w-md w-full bg-white/95 backdrop-blur-md rounded-full border border-slate-200/80 shadow-lg px-2 py-1.5 flex items-center justify-around pointer-events-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id || (tab.id === 'assessment' && currentTab === 'summary');

          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-full transition-all duration-200 active:scale-95 ${
                isActive 
                  ? 'text-v-blue font-bold' 
                  : 'text-v-slate-muted hover:text-v-slate font-medium'
              }`}
            >
              <div className={`p-1 rounded-full transition-colors ${isActive ? 'bg-v-sky text-v-blue' : ''}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] mt-0.5">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
