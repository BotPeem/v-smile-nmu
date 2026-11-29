import { AssessmentResult } from '../types/assessment';
import { Mascot } from './Mascot';
import { ShieldCheck, QrCode, Building2, Heart } from 'lucide-react';

interface SummaryCardProps {
  result: AssessmentResult;
}

export function SummaryCard({ result }: SummaryCardProps) {
  return (
    <div 
      id="v-smile-summary-card" 
      className="w-full bg-white dark:bg-v-night-surface rounded-squircle-lg p-5 border-2 border-v-sky/60 dark:border-sky-400/30 shadow-cute dark:shadow-cute-night space-y-4 relative overflow-hidden transition-colors"
    >
      {/* 1. Header Meta Row */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-v-night-border pb-2.5">
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-v-sun dark:bg-amber-400/20 text-v-yellow dark:text-amber-300 border border-v-yellow/30 dark:border-amber-400/30 inline-flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" /> ศูนย์ศุภระ ม.นวมินทราธิราช
        </span>
        <span className="text-xs font-semibold text-v-slate-muted dark:text-slate-400">
          {result.cardId} • {result.timestamp}
        </span>
      </div>

      {/* 2. Mascot Hug & Encouragement */}
      <div className="flex items-center space-x-3 bg-gradient-to-r from-v-pastel-rose via-[#FFF5F6] to-white dark:from-rose-500/15 dark:via-[#2C2440] dark:to-v-night-elevated p-3 rounded-2xl border border-v-rose/20 dark:border-rose-400/25 shadow-xs">
        <div className="shrink-0 -my-1">
          <Mascot state="caring_hug" size={72} />
        </div>
        <div className="flex-1">
          <h4 className="text-xs font-bold text-v-rose dark:text-rose-300 mb-0.5 flex items-center gap-1">
            น้อง V-Smile ขอมอบกำลังใจ <Heart className="w-3.5 h-3.5 fill-current" />
          </h4>
          <p className="text-xs text-v-slate dark:text-slate-200 leading-relaxed">
            {result.affirmation}
          </p>
        </div>
      </div>

      {/* 3. 4-Dimension Metric Bars */}
      <div className="space-y-3 pt-1">
        <h4 className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2]">ผลการประเมินสุขภาวะทางใจ:</h4>
        <div className="space-y-2.5">
          {result.dimensions.map((dim) => {
            const scoreText = dim.key === 'cbi' ? `${dim.percentage}%` : `${dim.rawScore}/${dim.maxScore}`;

            return (
              <div key={dim.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2]">{dim.name}</span>
                  <span 
                    className="font-bold px-2 py-0.5 rounded-full text-[11px]"
                    style={{ backgroundColor: `${dim.badgeColor}22`, color: dim.badgeColor }}
                  >
                    {scoreText} ({dim.statusText})
                  </span>
                </div>

                {/* Progress Meter Bar */}
                <div className="w-full h-2.5 bg-slate-100 dark:bg-v-night-elevated rounded-full overflow-hidden">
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
      <div className="flex items-center justify-between bg-slate-50 dark:bg-v-night-elevated p-2.5 rounded-xl border border-slate-100 dark:border-v-night-border text-[10px] text-v-slate dark:text-slate-300">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0" />
          <div className="leading-tight">
            <span className="font-bold text-v-blue dark:text-sky-300">Client-Side Only</span>
            <p className="text-v-slate-muted dark:text-slate-400">ไม่มีการบันทึกประวัติสุขภาพส่วนตัวตาม PDPA</p>
          </div>
        </div>

        <div className="w-8 h-8 rounded-lg bg-v-slate-dark dark:bg-v-night-bg text-white flex items-center justify-center shrink-0">
          <QrCode className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
