import { BreathingCircle } from '../components/BreathingCircle';
import { Wind, ArrowLeft, Heart, Sparkles, Activity, Brain } from 'lucide-react';

interface ReliefScreenProps {
  onBack?: () => void;
}

export function ReliefScreen({ onBack }: ReliefScreenProps) {
  return (
    <div className="w-full flex flex-col space-y-5 pb-24 lg:pb-10 pt-2 md:pt-4 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Top Bar */}
      <div className="flex items-center justify-between">
        {onBack ? (
          <button 
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white dark:bg-v-night-surface border border-slate-200 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-v-night-elevated transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : <div className="w-9" />}

        <div className="text-center">
          <h2 className="text-base md:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center justify-center gap-1.5">
            <Wind className="w-4 h-4 md:w-5 md:h-5 text-v-mint dark:text-emerald-400" /> กล่องฝึกหายใจคลายเครียด
          </h2>
          <p className="text-[10px] md:text-xs text-v-slate-muted dark:text-slate-400">Box Breathing 4-4-4-4 Technique</p>
        </div>

        <div className="w-9" />
      </div>

      {/* 2. Responsive 2-Column Layout on Tablet/Desktop */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left: Central Breathing Arena */}
        <div className="md:col-span-7 bg-white dark:bg-v-night-surface rounded-squircle p-5 md:p-8 border border-slate-100 dark:border-v-night-border shadow-cute dark:shadow-cute-night flex flex-col items-center transition-colors">
          <BreathingCircle />
        </div>

        {/* Right: Guide Card & Instructions */}
        <div className="md:col-span-5 bg-white dark:bg-v-night-surface rounded-squircle p-5 md:p-6 border border-slate-100 dark:border-v-night-border shadow-card space-y-4 transition-colors">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-v-pastel-mint dark:bg-emerald-500/20 text-v-mint dark:text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
              วิธีฝึกและประโยชน์ของ Box Breathing (4-4-4-4)
            </h3>
          </div>

          <p className="text-xs md:text-sm text-v-slate dark:text-slate-300 leading-relaxed">
            เทคนิคการปรับจังหวะลมหายใจที่ใช้ในทางการแพทย์และหน่วยกู้ภัยสากล ช่วยกระตุ้นระบบประสาทพาราซิมพาเทติก (Parasympathetic) ให้ร่างกายผ่อนคลายลงอย่างรวดเร็ว:
          </p>

          {/* 4-Step Clear Breakdown */}
          <div className="space-y-2 bg-slate-50 dark:bg-v-night-elevated p-3.5 rounded-2xl border border-slate-100 dark:border-v-night-border text-xs text-v-slate dark:text-slate-200">
            <p className="font-bold text-v-slate-dark dark:text-[#FFFBF2] mb-1">จังหวะทั้ง 4 ขั้นตอน:</p>
            <div className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-v-mint/20 text-v-mint dark:text-emerald-300 flex items-center justify-center font-bold text-[10px]">1</span> สูดลมหายใจเข้าลึกๆ ทางจมูก (4 วินาที)</div>
            <div className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-v-blue/20 text-v-blue dark:text-sky-300 flex items-center justify-center font-bold text-[10px]">2</span> กลั้นหายใจไว้เบาๆ ให้ท้องนิ่ง (4 วินาที)</div>
            <div className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-v-yellow/20 text-v-yellow dark:text-amber-300 flex items-center justify-center font-bold text-[10px]">3</span> ค่อยๆ ผ่อนลมหายใจออกช้าๆ (4 วินาที)</div>
            <div className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-600 dark:text-purple-300 flex items-center justify-center font-bold text-[10px]">4</span> พักนิ่งสบายๆ ก่อนเริ่มรอบใหม่ (4 วินาที)</div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="bg-slate-50 dark:bg-v-night-elevated p-3 rounded-xl border border-slate-100 dark:border-v-night-border flex items-start space-x-2">
              <Activity className="w-4 h-4 text-v-rose dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-tight">
                <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2] block">ลดอัตราชีพจร</span>
                <span className="text-v-slate-muted dark:text-slate-400">หัวใจเต้นช้าลงและสงบ</span>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-v-night-elevated p-3 rounded-xl border border-slate-100 dark:border-v-night-border flex items-start space-x-2">
              <Brain className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-tight">
                <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2] block">คืนสมาธิทันที</span>
                <span className="text-v-slate-muted dark:text-slate-400">ลดความคิดฟุ้งซ่าน</span>
              </div>
            </div>
          </div>

          {/* Pro Tip */}
          <div className="bg-gradient-to-r from-v-sun to-white dark:from-amber-500/15 dark:to-v-night-elevated p-3 rounded-xl border border-v-yellow/30 dark:border-amber-400/30 text-[11px] text-v-slate dark:text-slate-200 flex items-center gap-2">
            <Heart className="w-4 h-4 text-v-yellow dark:text-amber-300 shrink-0 fill-v-yellow dark:fill-amber-300" />
            <span><span className="font-bold text-v-slate-dark dark:text-amber-200">คำแนะนำ:</span> เพียงทำต่อเนื่อง 3–5 รอบ จะรู้สึกเบาสบายและผ่อนคลายขึ้นอย่างเห็นได้ชัดครับ</span>
          </div>
        </div>
      </div>
    </div>
  );
}
