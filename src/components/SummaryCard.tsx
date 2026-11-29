import { AssessmentResult } from '../types/assessment';
import { Mascot } from './Mascot';
import { ShieldCheck, QrCode } from 'lucide-react';

interface SummaryCardProps {
  result: AssessmentResult;
}

export function SummaryCard({ result }: SummaryCardProps) {
  return (
    <div 
      id="v-smile-summary-card" 
      className="w-full bg-white rounded-squircle-lg p-5 border-2 border-v-sky/60 shadow-cute space-y-4 relative overflow-hidden"
    >
      {/* 1. Header Meta Row */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-v-sun text-v-yellow border border-v-yellow/30">
          🏥 ศูนย์ศุภระ ม.นวมินทราธิราช
        </span>
        <span className="text-xs font-semibold text-v-slate-muted">
          {result.cardId} • {result.timestamp}
        </span>
      </div>

      {/* 2. Mascot Hug & Encouragement */}
      <div className="flex items-center space-x-3 bg-gradient-to-r from-v-pastel-rose via-[#FFF5F6] to-white p-3 rounded-2xl border border-v-rose/20 shadow-xs">
        <div className="shrink-0 -my-1">
          <Mascot state="caring_hug" size={72} />
        </div>
        <div className="flex-1">
          <h4 className="text-xs font-bold text-v-rose mb-0.5">น้อง V-Smile ขอมอบกำลังใจ 💛</h4>
          <p className="text-xs text-v-slate leading-relaxed">
            {result.affirmation}
          </p>
        </div>
      </div>

      {/* 3. 4-Dimension Metric Bars */}
      <div className="space-y-3 pt-1">
        <h4 className="text-xs font-bold text-v-slate-dark">ผลการประเมินสุขภาวะทางใจ 4 มิติ:</h4>
        <div className="space-y-2.5">
          {result.dimensions.map((dim) => {
            const scoreText = dim.key === 'cbi' ? `${dim.percentage}%` : `${dim.rawScore}/${dim.maxScore}`;

            return (
              <div key={dim.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-v-slate-dark">{dim.name}</span>
                  <span 
                    className="font-bold px-2 py-0.5 rounded-full text-[11px]"
                    style={{ backgroundColor: `${dim.badgeColor}20`, color: dim.badgeColor }}
                  >
                    {scoreText} ({dim.statusText})
                  </span>
                </div>

                {/* Progress Meter Bar */}
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${Math.max(8, dim.percentage)}%`, 
                      backgroundColor: dim.badgeColor 
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Footer Trust & Mockup QR */}
      <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-[10px] text-v-slate">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-v-mint shrink-0" />
          <div className="leading-tight">
            <span className="font-bold text-v-blue">Client-Side Only</span>
            <p className="text-v-slate-muted">ไม่มีการบันทึกประวัติสุขภาพส่วนตัวตาม PDPA</p>
          </div>
        </div>

        <div className="w-8 h-8 rounded-lg bg-v-slate-dark text-white flex items-center justify-center shrink-0">
          <QrCode className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
