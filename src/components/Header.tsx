import { useState } from 'react';
import { Volume2, VolumeX, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  onLogoClick?: () => void;
}

export function Header({ onLogoClick }: HeaderProps) {
  const [muted, setMuted] = useState(true);

  const toggleSound = () => {
    setMuted(!muted);
  };

  return (
    <header className="w-full flex items-center justify-between py-3 px-4 bg-white/90 backdrop-blur-md sticky top-0 z-30 border-b border-slate-100 shadow-xs">
      {/* Brand logo & NMU Center Tag */}
      <div 
        onClick={onLogoClick} 
        className="flex items-center space-x-2.5 cursor-pointer active:scale-95 transition-transform"
      >
        <div className="w-9 h-9 rounded-full bg-v-sun flex items-center justify-center text-xl shadow-xs border border-v-yellow/30">
          ☁️
        </div>
        <div>
          <div className="flex items-center space-x-1.5">
            <span className="font-bold text-lg text-v-blue tracking-tight">V-Smile</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-v-sky text-v-blue flex items-center gap-1 border border-v-blue/15">
              <ShieldCheck className="w-3 h-3 text-v-blue" /> ศูนย์ศุภระ NMU
            </span>
          </div>
          <p className="text-[10px] text-v-slate -mt-0.5 font-medium">Digital Front Door เพื่อสุขภาวะทางใจ ม.นวมินทราธิราช</p>
        </div>
      </div>

      {/* Audio Ambient Toggle Button */}
      <button 
        onClick={toggleSound}
        title={muted ? "เปิดเสียงบรรยากาศผ่อนคลาย" : "ปิดเสียง"}
        className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
          muted 
            ? 'bg-slate-100 text-slate-400 hover:bg-slate-200' 
            : 'bg-v-sun text-v-yellow shadow-sm border border-v-yellow/40'
        }`}
      >
        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>
    </header>
  );
}
