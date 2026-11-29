import { useState } from 'react';
import { AssessmentResult } from '../types/assessment';
import { SummaryCard } from '../components/SummaryCard';
import { generateCardCanvas } from '../utils/exportCard';
import { Button } from '../components/Button';
import { Download, Share2, Calendar, ArrowLeft, X, Sparkles } from 'lucide-react';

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

    // Trigger normal download
    const link = document.createElement('a');
    link.download = `V-Smile-Summary-${result.cardId}.png`;
    link.href = dataUrl;
    link.click();

    // Also open modal for in-app browser safety (LINE / iOS)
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
    <div className="w-full flex flex-col space-y-4 pb-24 pt-2 px-4 animate-fadeIn">
      {/* 1. Header */}
      <div className="flex items-center justify-between">
        <button 
          onClick={onBackToHome}
          className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-v-slate hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="text-center">
          <h2 className="text-base font-bold text-v-slate-dark">การ์ดสรุปผลสุขภาวะทางใจ</h2>
          <p className="text-[10px] text-v-slate-muted">Pre-Visit Summary Card</p>
        </div>

        <button 
          onClick={handleShare}
          className="w-9 h-9 rounded-full bg-v-sky/40 border border-v-sky flex items-center justify-center text-v-blue hover:bg-v-sky transition-colors"
          title="แชร์"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* 2. The Rendered Summary Card */}
      <SummaryCard result={result} />

      {/* 3. Action Buttons Row */}
      <div className="grid grid-cols-2 gap-2.5">
        <Button
          variant="outline"
          size="md"
          onClick={handleDownload}
          className="bg-v-sky/20 border-v-sky text-v-blue hover:bg-v-sky/30"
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

      {/* 4. Primary CTA: นัดหมายศูนย์ศุภระ */}
      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={onProceedToBooking}
        className="shadow-md flex items-center justify-center gap-2"
      >
        <Calendar className="w-5 h-5" /> นำผลการ์ดนี้ไปนัดหมายศูนย์ศุภระ →
      </Button>

      {/* Notice on how to use */}
      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
        <p className="text-[11px] text-v-slate leading-relaxed">
          💡 <span className="font-bold text-v-slate-dark">วิธีใช้งาน:</span> เซฟรูปภาพนี้ไว้ในโทรศัพท์ หรือยื่นหน้านี้ให้เจ้าหน้าที่ศูนย์ศุภระดู ช่วยลดเวลาในการซักประวัติและเริ่มต้นพูดคุยได้สบายใจขึ้นครับ
        </p>
      </div>

      {/* 5. In-App Browser Fallback Modal */}
      {modalImage && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-squircle-lg max-w-sm w-full p-5 space-y-4 shadow-2xl relative">
            <button
              onClick={() => setModalImage(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-v-slate hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center pt-1">
              <h3 className="text-sm font-bold text-v-slate-dark flex items-center justify-center gap-1.5">
                <Sparkles className="w-4 h-4 text-v-yellow" /> การ์ดสรุปผลของคุณพร้อมแล้ว!
              </h3>
              <p className="text-xs text-v-blue font-semibold mt-1">
                👉 แตะค้างที่รูปภาพด้านล่าง เพื่อ "บันทึกรูป" หรือ "แชร์"
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-inner">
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
