import { Home, Stethoscope, Wind, Calendar, HelpCircle } from 'lucide-react';

export type TabType = 'home' | 'assessment' | 'relief' | 'summary' | 'booking' | 'faq' | 'admin';

export interface BottomNavProps {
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
    <nav
      aria-label="เมนูนำทางด้านล่าง"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 flex justify-center pb-safe pt-1.5 px-3 sm:px-5 pointer-events-none"
    >
      <div className="max-w-lg w-full bg-white/95 dark:bg-v-night-surface/95 backdrop-blur-xl rounded-full border border-slate-200/80 dark:border-v-night-border/90 shadow-nav-float dark:shadow-nav-float-night px-1.5 py-1.5 flex items-center justify-around gap-0.5 pointer-events-auto transition-colors duration-300">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            currentTab === tab.id || (tab.id === 'assessment' && currentTab === 'summary');

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex-1 min-h-[48px] flex flex-col items-center justify-center py-1 px-1 rounded-full transition-all duration-200 active:scale-95 ${
                isActive
                  ? 'text-v-blue dark:text-sky-300 font-bold'
                  : 'text-v-slate dark:text-slate-300 hover:text-v-slate-dark dark:hover:text-[#FFFBF2] font-medium'
              }`}
            >
              <div
                className={`px-3 py-1 rounded-full transition-all duration-200 flex items-center justify-center ${
                  isActive
                    ? 'bg-v-sky/75 dark:bg-sky-500/25 text-v-blue dark:text-sky-300 shadow-[0_2px_10px_-2px_rgba(2,132,199,0.28)] dark:shadow-[0_0_14px_-2px_rgba(56,189,248,0.35)] ring-1 ring-v-blue/15 dark:ring-sky-400/35'
                    : 'group-hover:bg-slate-100/80 dark:group-hover:bg-v-night-elevated/70'
                }`}
              >
                <Icon className={`w-[18px] h-[18px] sm:w-5 sm:h-5 transition-transform duration-200 ${isActive ? 'scale-105' : ''}`} />
              </div>
              <span className="text-[10px] sm:text-[11px] leading-tight mt-0.5 whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
