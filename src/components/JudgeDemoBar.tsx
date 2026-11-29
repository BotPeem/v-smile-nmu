import { useState } from 'react';
import { AssessmentResult } from '../types/assessment';
import { Sparkles, Sliders, Smartphone, Monitor } from 'lucide-react';

interface JudgeDemoBarProps {
  onLoadPreset: (result: AssessmentResult) => void;
  isMobileFrame: boolean;
  onToggleFrame: () => void;
}

export function JudgeDemoBar({ onLoadPreset, isMobileFrame, onToggleFrame }: JudgeDemoBarProps) {
  const [isOpen, setIsOpen] = useState(false);

  const applyPreset = (type: 'normal' | 'moderate' | 'crisis') => {
    const now = new Date();
    const dateFormatted = `${now.getDate()} พ.ย. ${now.getFullYear() + 543}`;
    const randNum = Math.floor(1000 + Math.random() * 9000);

    let preset: AssessmentResult;

    if (type === 'normal') {
      preset = {
        cardId: `#V-${randNum}`,
        timestamp: dateFormatted,
        isFullCheckup: true,
        overallTriage: 'normal',
        affirmation: 'สุขภาพใจของคุณอยู่ในเกณฑ์ดีเยี่ยมเลย! ขอให้รักษาพลังบวกและรอยยิ้มนี้ต่อไปนะครับ ✨',
        needsCrisisHotline: false,
        dimensions: [
          { key: 'st5', name: 'ความเครียด (ST-5)', rawScore: 2, maxScore: 15, percentage: 15, statusText: 'เครียดน้อย/ปกติ', severity: 'normal', badgeColor: '#10B981' },
          { key: 'who5', name: 'สุขภาวะ (WHO-5)', rawScore: 22, maxScore: 25, percentage: 88, statusText: 'สุขภาวะดีเยี่ยม', severity: 'normal', badgeColor: '#10B981' },
          { key: 'cbi', name: 'ภาวะหมดไฟ (CBI)', rawScore: 4, maxScore: 24, percentage: 16, statusText: 'พลังใจเต็มเปี่ยม', severity: 'normal', badgeColor: '#10B981' },
          { key: 'gad7', name: 'ความกังวล (GAD-7)', rawScore: 2, maxScore: 21, percentage: 10, statusText: 'กังวลน้อยมาก', severity: 'normal', badgeColor: '#10B981' },
        ]
      };
    } else if (type === 'moderate') {
      preset = {
        cardId: `#V-${randNum}`,
        timestamp: dateFormatted,
        isFullCheckup: true,
        overallTriage: 'moderate',
        affirmation: 'ใจของคุณกำลังส่งสัญญาณเตือนว่าเริ่มเหนื่อยแล้ว การได้พูดคุยกับผู้เชี่ยวชาญศูนย์ศุภระจะช่วยให้เบาใจขึ้นมากครับ 🤝',
        needsCrisisHotline: false,
        dimensions: [
          { key: 'st5', name: 'ความเครียด (ST-5)', rawScore: 7, maxScore: 15, percentage: 46, statusText: 'เครียดปานกลาง', severity: 'mild', badgeColor: '#F59E0B' },
          { key: 'who5', name: 'สุขภาวะ (WHO-5)', rawScore: 13, maxScore: 25, percentage: 52, statusText: 'สมดุลปานกลาง', severity: 'mild', badgeColor: '#F59E0B' },
          { key: 'cbi', name: 'ภาวะหมดไฟ (CBI)', rawScore: 14, maxScore: 24, percentage: 58, statusText: 'หมดไฟปานกลาง', severity: 'moderate', badgeColor: '#F97316' },
          { key: 'gad7', name: 'ความกังวล (GAD-7)', rawScore: 8, maxScore: 21, percentage: 38, statusText: 'กังวลเล็กน้อย', severity: 'mild', badgeColor: '#F59E0B' },
        ]
      };
    } else {
      // Crisis / High Risk
      preset = {
        cardId: `#V-${randNum}`,
        timestamp: dateFormatted,
        isFullCheckup: true,
        overallTriage: 'severe',
        affirmation: 'ตอนนี้คุณอาจจะรู้สึกหนักหนาเกินรับไหวคนเดียว ไม่ต้องทนแบกไว้นะครับ ศูนย์ศุภระและสายด่วน 1323 พร้อมรับฟังคุณเสมอ 🌸',
        needsCrisisHotline: true,
        dimensions: [
          { key: 'st5', name: 'ความเครียด (ST-5)', rawScore: 12, maxScore: 15, percentage: 80, statusText: 'เครียดระดับวิกฤต', severity: 'severe', badgeColor: '#F43F5E' },
          { key: 'who5', name: 'สุขภาวะ (WHO-5)', rawScore: 6, maxScore: 25, percentage: 24, statusText: 'เสี่ยงซึมเศร้าสูง', severity: 'severe', badgeColor: '#F43F5E' },
          { key: 'cbi', name: 'ภาวะหมดไฟ (CBI)', rawScore: 20, maxScore: 24, percentage: 83, statusText: 'หมดไฟรุนแรง', severity: 'severe', badgeColor: '#F43F5E' },
          { key: 'gad7', name: 'ความกังวล (GAD-7)', rawScore: 16, maxScore: 21, percentage: 76, statusText: 'กังวลรุนแรง', severity: 'severe', badgeColor: '#F43F5E' },
        ]
      };
    }

    onLoadPreset(preset);
    setIsOpen(false);
  };

  return (
    <div className="fixed top-2 right-2 z-50">
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="px-2.5 py-1.5 rounded-full bg-slate-900/90 text-white text-[11px] font-bold shadow-lg backdrop-blur-sm flex items-center gap-1.5 hover:bg-black transition-all border border-slate-700"
          title="แถบทดสอบสำหรับกรรมการประกวด"
        >
          <Sliders className="w-3.5 h-3.5 text-v-yellow" />
          <span>Demo Bar</span>
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3.5 space-y-3 animate-fadeIn text-xs text-v-slate-dark">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="font-bold flex items-center gap-1 text-v-blue">
                <Sparkles className="w-3.5 h-3.5 text-v-yellow" /> โหมดนำเสนอประกวด
              </span>
              <button 
                onClick={onToggleFrame} 
                className="text-[10px] text-v-slate bg-slate-100 px-2 py-0.5 rounded-md hover:bg-slate-200 flex items-center gap-1"
                title="สลับโหมดมุมมอง"
              >
                {isMobileFrame ? <Monitor className="w-3 h-3" /> : <Smartphone className="w-3 h-3" />}
                {isMobileFrame ? 'เต็มจอ' : 'จอมือถือ'}
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] text-v-slate-muted">จำลองผลลัพธ์เพื่อทดสอบ Flow ใน 5 วินาที:</p>
              
              <button
                onClick={() => applyPreset('normal')}
                className="w-full text-left p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-[11px] flex items-center justify-between transition-colors border border-emerald-200/60"
              >
                <span>🟢 จำลอง: สุขภาวะปกติ/สดใส</span>
                <span className="text-[9px] bg-white px-1.5 py-0.5 rounded text-emerald-700">ปกติ</span>
              </button>

              <button
                onClick={() => applyPreset('moderate')}
                className="w-full text-left p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-[11px] flex items-center justify-between transition-colors border border-amber-200/60"
              >
                <span>🟡 จำลอง: เครียดปานกลาง</span>
                <span className="text-[9px] bg-white px-1.5 py-0.5 rounded text-amber-700">เฝ้าระวัง</span>
              </button>

              <button
                onClick={() => applyPreset('crisis')}
                className="w-full text-left p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold text-[11px] flex items-center justify-between transition-colors border border-rose-200/60"
              >
                <span>🔴 จำลอง: วิกฤต/โทรสายด่วน</span>
                <span className="text-[9px] bg-white px-1.5 py-0.5 rounded text-rose-700">Crisis</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
