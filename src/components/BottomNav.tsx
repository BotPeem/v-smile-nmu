import { Home, ClipboardCheck, Wind, Calendar, HelpCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export type TabType = 'home' | 'assessment' | 'relief' | 'summary' | 'booking' | 'faq' | 'admin' | 'feedback';

interface BottomNavProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export function BottomNav({ currentTab, onSelectTab }: BottomNavProps) {
  const { t } = useLanguage();
  const tabs: { id: TabType; label: string; icon: typeof Home; featured?: boolean }[] = [
    { id: 'home', label: t('หน้าแรก', 'Home'), icon: Home },
    { id: 'relief', label: t('มุมพักใจ', 'Calm'), icon: Wind },
    { id: 'assessment', label: t('ตรวจใจ', 'Check'), icon: ClipboardCheck, featured: true },
    { id: 'booking', label: t('นัดหมาย', 'Book'), icon: Calendar },
    { id: 'faq', label: t('คำถาม', 'FAQ'), icon: HelpCircle },
  ];

  return (
    <nav
      aria-label={t('แถบนำทางมือถือ', 'Mobile navigation')}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 flex justify-center px-3 pt-1 pb-safe pointer-events-none"
    >
      <div className="max-w-md w-full bg-white/95 backdrop-blur-md rounded-full border border-black/[0.08] shadow-nav-mobile px-2 py-1.5 flex items-center justify-between pointer-events-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            currentTab === tab.id || (tab.id === 'assessment' && currentTab === 'summary');

          if (tab.featured) {
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full font-bold text-xs transition-all active:scale-95 min-h-[44px] ${
                  isActive
                    ? 'bg-k-mint text-white shadow-cta-mint'
                    : 'bg-k-ink text-white hover:bg-[#333336] shadow-cta-dark'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-full transition-all active:scale-95 min-w-[52px] min-h-[44px] ${
                isActive ? 'text-k-ink font-bold' : 'text-k-muted hover:text-k-ink font-medium'
              }`}
            >
              <div
                className={`p-1 rounded-full transition-colors ${
                  isActive ? 'bg-k-mint-soft text-k-mint-deep' : ''
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[10px] mt-0.5 leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
