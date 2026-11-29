import { useState } from 'react';
import { AssessmentResult } from '../types/assessment';
import { SummaryCard } from '../components/SummaryCard';
import { generateCardCanvas } from '../utils/exportCard';
import { Button } from '../components/Button';
import { Download, Share2, Calendar, ArrowLeft, X, Sparkles, Info, ArrowRight } from 'lucide-react';

interface SummaryCardScreenProps {
  result: AssessmentResult;
  onProceedToBooking: () => void;
  onBackToHome: () => void;
}

export function SummaryCardScreen({ result, onProceedToBooking, onBackToHome }: SummaryCardScreenProps) {
  const [modalImage, setModalImage] = useState<string | null>(null);

  const handleDownload = () => {
    const canvas = generateCardCanvas(result);
    const dataUrl = canvas.toDataURL('image/png');

    const link = document.createElement('a');
    link.download = `V-Smile-Summary-${result.cardId}.png`;
    link.href = dataUrl;
    link.click();

    setModalImage(dataUrl);
  };

  const handleShare = async () => {
    const canvas = generateCardCanvas(result);
    const dataUrl = canvas.toDataURL('image/png');

    if (navigator.share) {
      try {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], `V-Smile-${result.cardId}.png`, { type: 'image/png' });
        await navigator.share({
          title: 'การ์ดสรุปสุขภาวะทางใจ V-Smile',
          text: `ผลการประเมินสุขภาวะทางใจ V-Smile ม.นวมินทราธิราช (${result.cardId})`,
          files: [file]
        });
        return;
      } catch {
        // Fallback to modal
      }
    }
    setModalImage(dataUrl);
  };

  return (
    <div className="w-full flex flex-col space-y-5 pb-24 lg:pb-10 pt-2 md:pt-5 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Header */}
      <div className="flex items-center justify-between">
        <button 
          onClick={onBackToHome}
          className="w-9 h-9 rounded-full bg-white dark:bg-v-night-surface border border-slate-200 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-v-night-elevated transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="text-center">
          <h2 className="text-base md:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2]">การ์ดสรุปผลสุขภาวะทางใจ</h2>
          <p className="text-[10px] md:text-xs text-v-slate-muted dark:text-slate-400">Pre-Visit Summary Card</p>
        </div>

        <button 
          onClick={handleShare}
          className="w-9 h-9 rounded-full bg-v-sky/40 dark:bg-sky-500/20 border border-v-sky dark:border-sky-400/30 flex items-center justify-center text-v-blue dark:text-sky-300 hover:bg-v-sky transition-colors"
          title="แชร์"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* 2. Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left: The Rendered Summary Card */}
        <div className="md:col-span-7">
          <SummaryCard result={result} />
        </div>

        {/* Right: Actions & Usage Info */}
        <div className="md:col-span-5 space-y-3.5 bg-white dark:bg-v-night-surface p-4 md:p-5 rounded-squircle border border-slate-100 dark:border-v-night-border shadow-card transition-colors">
          <h3 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
            บันทึกผลและนัดหมาย
          </h3>

          {/* Action Buttons Row */}
          <div className="grid grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2.5">
            <Button
              variant="outline"
              size="md"
              onClick={handleDownload}
              className="bg-v-sky/20 dark:bg-sky-500/15 border-v-sky dark:border-sky-400/40 text-v-blue dark:text-sky-300 hover:bg-v-sky/30"
            >
              <Download className="w-4 h-4" /> บันทึกการ์ด (PNG)
            </Button>

            <Button
              variant="mint"
              size="md"
              onClick={handleShare}
            >
              <Share2 className="w-4 h-4" /> ส่งเข้า LINE
            </Button>
          </div>

          {/* Primary CTA: นัดหมายศูนย์ศุภระ */}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={onProceedToBooking}
            className="shadow-md flex items-center justify-center gap-2"
          >
            <Calendar className="w-5 h-5" /> นำการ์ดนี้ไปนัดหมายศูนย์ศุภระ <ArrowRight className="w-4 h-4" />
          </Button>

          {/* Notice on how to use */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-v-night-elevated border border-slate-100 dark:border-v-night-border flex items-start gap-2.5">
            <Info className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0 mt-0.5" />
            <p className="text-[11px] md:text-xs text-v-slate dark:text-slate-300 leading-relaxed">
              <span className="font-bold text-v-slate-dark dark:text-[#FFFBF2]">วิธีใช้งาน:</span> เซฟรูปภาพนี้ไว้ในอุปกรณ์ของคุณ หรือยื่นหน้านี้ให้เจ้าหน้าที่ศูนย์ศุภระดู ช่วยลดเวลาในการซักประวัติและเริ่มต้นพูดคุยได้สบายใจขึ้นครับ
            </p>
          </div>
        </div>
      </div>

      {/* 3. In-App Browser Fallback Modal */}
      {modalImage && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white dark:bg-v-night-surface rounded-squircle-lg max-w-sm w-full p-5 space-y-4 shadow-2xl border border-slate-200 dark:border-v-night-border relative">
            <button
              onClick={() => setModalImage(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-100 dark:bg-v-night-elevated flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center pt-1">
              <h3 className="text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center justify-center gap-1.5">
                <Sparkles className="w-4 h-4 text-v-yellow dark:text-amber-300" /> การ์ดสรุปผลของคุณพร้อมแล้ว
              </h3>
              <p className="text-xs text-v-blue dark:text-sky-300 font-semibold mt-1">
                แตะค้างที่รูปภาพด้านล่าง เพื่อ "บันทึกรูป" หรือ "แชร์"
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-v-night-border shadow-inner">
              <img 
                src={modalImage} 
                alt="V-Smile Summary Card" 
                className="w-full h-auto object-contain select-auto"
              />
            </div>

            <Button
              variant="outline"
              size="md"
              fullWidth
              onClick={() => setModalImage(null)}
            >
              ปิดหน้าต่าง
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
