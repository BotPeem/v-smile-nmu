import { useState } from 'react';
import { Volume2, VolumeX, ShieldCheck, Moon, Sun, Home, Stethoscope, Wind, Calendar, HelpCircle, Cloud, Lock } from 'lucide-react';
import { TabType } from './BottomNav';

interface HeaderProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export function Header({ currentTab, onSelectTab, isDarkMode, onToggleDarkMode }: HeaderProps) {
  const [muted, setMuted] = useState(true);

  const navItems: { id: TabType; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'หน้าแรก', icon: Home },
    { id: 'assessment', label: 'ประเมิน 4 มิติ', icon: Stethoscope },
    { id: 'relief', label: 'ฝึกหายใจ', icon: Wind },
    { id: 'booking', label: 'นัดหมาย', icon: Calendar },
    { id: 'faq', label: 'สิทธิ & FAQ', icon: HelpCircle },
  ];

  return (
    <header className="w-full bg-white/90 dark:bg-v-night-surface/90 backdrop-blur-md sticky top-0 z-30 border-b border-slate-100 dark:border-v-night-border transition-colors duration-300">
      <div className="max-w-6xl mx-auto flex items-center justify-between py-3 px-4 md:px-6 lg:px-8">
        {/* Brand logo & NMU Center Tag */}
        <div 
          onClick={() => onSelectTab('home')} 
          className="flex items-center space-x-2.5 cursor-pointer active:scale-95 transition-transform"
        >
          <div className="w-9 h-9 rounded-full bg-v-sky/50 dark:bg-sky-500/20 flex items-center justify-center shadow-xs border border-v-blue/20 dark:border-sky-400/30 text-v-blue dark:text-sky-300 transition-colors">
            <Cloud className="w-5 h-5 fill-white dark:fill-sky-100" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-bold text-lg text-v-blue dark:text-sky-300 tracking-tight">V-Smile</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-v-sky/70 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 flex items-center gap-1 border border-v-blue/15 dark:border-sky-400/30">
                <ShieldCheck className="w-3 h-3" /> ศูนย์ศุภระ NMU
              </span>
            </div>
            <p className="text-[10px] text-v-slate dark:text-slate-300 -mt-0.5 font-medium hidden sm:block">
              Digital Front Door เพื่อสุขภาวะทางใจ ม.นวมินทราธิราช
            </p>
          </div>
        </div>

        {/* Desktop / Laptop Top Navigation Bar */}
        <nav className="hidden lg:flex items-center space-x-1 bg-slate-100/80 dark:bg-v-night-elevated p-1 rounded-full border border-slate-200/60 dark:border-v-night-border">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id || (item.id === 'assessment' && currentTab === 'summary');
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-white dark:bg-sky-500 text-v-blue dark:text-white shadow-sm'
                    : 'text-v-slate dark:text-slate-300 hover:text-v-slate-dark dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Harmonious Night/Day Mode Toggle + Audio Toggle */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onToggleDarkMode}
            title={isDarkMode ? "สลับเป็นโหมดกลางวันสดใส" : "สลับเป็นโหมดกลางคืนอบอุ่น"}
            className={`h-9 px-3 rounded-full flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 border ${
              isDarkMode
                ? 'bg-v-night-elevated text-sky-200 border-v-night-border hover:bg-[#333B63]'
                : 'bg-slate-100 text-v-slate-dark border-slate-200/80 hover:bg-slate-200'
            }`}
          >
            {isDarkMode ? (
              <>
                <Sun className="w-4 h-4 text-sky-300" />
                <span className="hidden sm:inline">Day</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-500" />
                <span className="hidden sm:inline">Night</span>
              </>
            )}
          </button>

          <button 
            onClick={() => setMuted(!muted)}
            title={muted ? "เปิดเสียงบรรยากาศผ่อนคลาย" : "ปิดเสียง"}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all border ${
              muted 
                ? 'bg-slate-100 dark:bg-v-night-elevated text-slate-400 dark:text-slate-400 border-slate-200/60 dark:border-v-night-border hover:bg-slate-200 dark:hover:bg-[#333B63]' 
                : 'bg-v-sky/50 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 shadow-sm border-v-blue/25 dark:border-sky-400/40'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => onSelectTab('admin')}
            title="ระบบจัดการนัดหมาย (สำหรับเจ้าหน้าที่)"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all border ${
              currentTab === 'admin'
                ? 'bg-v-blue dark:bg-sky-500 text-white border-v-blue dark:border-sky-400 shadow-sm'
                : 'bg-slate-100 dark:bg-v-night-elevated text-slate-400 dark:text-slate-400 border-slate-200/60 dark:border-v-night-border hover:text-v-blue dark:hover:text-sky-300'
            }`}
          >
            <Lock className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
