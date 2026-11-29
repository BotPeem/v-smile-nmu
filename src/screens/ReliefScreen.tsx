import { BreathingCircle } from '../components/BreathingCircle';
import { Wind, ArrowLeft, Heart, Sparkles } from 'lucide-react';

interface ReliefScreenProps {
  onBack?: () => void;
}

export function ReliefScreen({ onBack }: ReliefScreenProps) {
  return (
    <div className="w-full flex flex-col space-y-4 pb-24 pt-2 px-4 animate-fadeIn">
      {/* 1. Top Bar */}
      <div className="flex items-center justify-between">
        {onBack ? (
          <button 
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-v-slate hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : <div className="w-9" />}

        <div className="text-center">
          <h2 className="text-base font-bold text-v-slate-dark flex items-center justify-center gap-1.5">
            <Wind className="w-4 h-4 text-v-mint" /> กล่องฝึกหายใจคลายเครียด
          </h2>
          <p className="text-[10px] text-v-slate-muted">Box Breathing 4-4-4-4 Technique</p>
        </div>

        <div className="w-9" />
      </div>

      {/* 2. Central Breathing Arena */}
      <div className="bg-white rounded-squircle p-5 border border-slate-100 shadow-cute flex flex-col items-center">
        <BreathingCircle />
      </div>

      {/* 3. Guide Card: How Box Breathing Works (Simple & Clear) */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-card space-y-3">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-xl bg-v-pastel-mint text-v-mint flex items-center justify-center font-bold text-xs shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-xs font-bold text-v-slate-dark">
            เทคนิค Box Breathing (4-4-4-4) ช่วยอะไรคุณได้บ้าง?
          </h3>
        </div>

        <p className="text-xs text-v-slate leading-relaxed">
          เป็นเทคนิคการปรับจังหวะลมหายใจที่ใช้ในทางการแพทย์และหน่วยกู้ภัยสากล ช่วยกระตุ้นระบบประสาทพาราซิมพาเทติก (Parasympathetic) ให้ทำงาน ส่งผลให้:
        </p>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-start space-x-2">
            <span className="text-base">🫀</span>
            <div className="text-[11px] leading-tight">
              <span className="font-bold text-v-slate-dark block">ลดอัตราชีพจร</span>
              <span className="text-v-slate-muted">หัวใจเต้นช้าลงและสงบ</span>
            </div>
          </div>

          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-start space-x-2">
            <span className="text-base">🧠</span>
            <div className="text-[11px] leading-tight">
              <span className="font-bold text-v-slate-dark block">คืนสมาธิทันที</span>
              <span className="text-v-slate-muted">ลดความคิดฟุ้งซ่านและกังวล</span>
            </div>
          </div>
        </div>

        {/* Pro Tip */}
        <div className="bg-gradient-to-r from-v-sun to-white p-2.5 rounded-xl border border-v-yellow/30 text-[11px] text-v-slate flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5 text-v-yellow shrink-0 fill-v-yellow" />
          <span><span className="font-bold text-v-slate-dark">คำแนะนำ:</span> เพียงทำต่อเนื่อง 3–5 รอบ จะรู้สึกเบาสบายและผ่อนคลายขึ้นอย่างเห็นได้ชัดครับ</span>
        </div>
      </div>
    </div>
  );
}
