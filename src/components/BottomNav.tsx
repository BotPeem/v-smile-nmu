import { Home, Stethoscope, Wind, Calendar, HelpCircle } from 'lucide-react';

export type TabType = 'home' | 'assessment' | 'relief' | 'summary' | 'booking' | 'faq' | 'admin';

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
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 flex justify-center pb-3 pt-1 px-4 pointer-events-none">
      <div className="max-w-lg w-full bg-white/95 dark:bg-v-night-surface/95 backdrop-blur-md rounded-full border border-slate-200/80 dark:border-v-night-border shadow-lg px-2 py-1.5 flex items-center justify-around pointer-events-auto transition-colors duration-300">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id || (tab.id === 'assessment' && currentTab === 'summary');

          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 sm:px-4 rounded-full transition-all duration-200 active:scale-95 ${
                isActive 
                  ? 'text-v-blue dark:text-sky-300 font-bold' 
                  : 'text-v-slate-muted dark:text-slate-400 hover:text-v-slate dark:hover:text-slate-200 font-medium'
              }`}
            >
              <div className={`p-1 rounded-full transition-colors ${isActive ? 'bg-v-sky dark:bg-sky-500/20 text-v-blue dark:text-sky-300' : ''}`}>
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
