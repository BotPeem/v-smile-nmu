import { useState, useEffect, useCallback } from 'react';
import { AssessmentResult } from '../types/assessment';
import { SummaryCard } from '../components/SummaryCard';
import { generateCardCanvas } from '../utils/exportCard';
import { Button } from '../components/Button';
import {
  Download,
  Share2,
  Calendar,
  ArrowLeft,
  X,
  Sparkles,
  ArrowRight,
  Copy,
  Check,
  PhoneCall,
  HeartHandshake,
  MapPin,
  ClipboardCheck,
} from 'lucide-react';

interface SummaryCardScreenProps {
  result: AssessmentResult;
  onProceedToBooking: () => void;
  onBackToHome: () => void;
}

export function SummaryCardScreen({
  result,
  onProceedToBooking,
  onBackToHome,
}: SummaryCardScreenProps) {
  const [modalImage, setModalImage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const triggerPngDownload = useCallback(
    (dataUrl: string) => {
      const link = document.createElement('a');
      link.download = `V-Smile-Summary-${result.cardId.replace('#', '')}.png`;
      link.href = dataUrl;
      link.click();
    },
    [result.cardId]
  );

  const handleDownload = () => {
    const canvas = generateCardCanvas(result);
    const dataUrl = canvas.toDataURL('image/png');
    triggerPngDownload(dataUrl);
    setModalImage(dataUrl);
  };

  const handleShare = async () => {
    const canvas = generateCardCanvas(result);
    const dataUrl = canvas.toDataURL('image/png');

    if (navigator.share) {
      try {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], `V-Smile-${result.cardId.replace('#', '')}.png`, {
          type: 'image/png',
        });
        await navigator.share({
          title: 'การ์ดสรุปสุขภาวะทางใจ V-Smile',
          text: `ผลการประเมินสุขภาวะทางใจ V-Smile ม.นวมินทราธิราช (${result.cardId})`,
          files: [file],
        });
        return;
      } catch {
        // Fallback smoothly to preview modal
      }
    }
    setModalImage(dataUrl);
  };

  const handleCopyCardId = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(result.cardId);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = result.cardId;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2200);
    } catch {
      setCopiedId(false);
    }
  };

  // Close PNG preview modal on Escape key
  useEffect(() => {
    if (!modalImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalImage]);

  return (
    <div className="w-full flex flex-col space-y-5 pb-28 lg:pb-12 pt-2 md:pt-5 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Top Header Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToHome}
          aria-label="กลับหน้าหลัก"
          className="w-10 h-10 rounded-full bg-white dark:bg-v-night-surface border border-slate-200 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-v-night-elevated active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="text-center">
          <h1 className="text-base md:text-xl font-bold text-v-slate-dark dark:text-[#FFFBF2]">
            การ์ดสรุปผลสุขภาวะทางใจ
          </h1>
          <p className="text-[11px] md:text-xs text-v-slate-muted dark:text-slate-400">
            Pre-Visit Summary Card • พร้อมใช้งานทันที
          </p>
        </div>

        <button
          type="button"
          onClick={handleShare}
          aria-label="แชร์การ์ดสรุปผล"
          className="w-10 h-10 rounded-full bg-v-sky/40 dark:bg-sky-500/20 border border-v-sky dark:border-sky-400/35 flex items-center justify-center text-v-blue dark:text-sky-300 hover:bg-v-sky/70 dark:hover:bg-sky-500/30 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue"
          title="แชร์การ์ดสรุปผล"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* 2. Responsive 2-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left: The Rendered Pre-Visit Summary Card */}
        <div className="md:col-span-7">
          <SummaryCard result={result} />
        </div>

        {/* Right: Soft Crisis Support (if needed), Reference ID Copy, Actions & Next-Step Guide */}
        <div className="md:col-span-5 space-y-4">
          {/* Soft Crisis Hotline Nudge (shown when needsCrisisHotline is true) */}
          {result.needsCrisisHotline && (
            <section
              aria-label="ช่องทางช่วยเหลือและรับฟังเร่งด่วน"
              className="rounded-squircle-lg p-4 md:p-5 bg-gradient-to-br from-v-pastel-rose/85 via-[#FFF6F7] to-white dark:from-rose-500/20 dark:via-[#2B223C] dark:to-v-night-surface border-2 border-v-rose/30 dark:border-rose-400/40 shadow-sm space-y-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-v-rose dark:bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-rose-800 dark:text-rose-200">
                    มีคนพร้อมรับฟังคุณเสมอนะครับ
                  </h2>
                  <p className="text-xs text-v-slate dark:text-slate-300 leading-relaxed">
                    หากตอนนี้รู้สึกหนักใจหรือเหนื่อยล้าเกินรับไหว คุณสามารถโทรพูดคุยกับผู้เชี่ยวชาญที่เป็นความลับได้ทันที
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2">
                <a
                  href="tel:1323"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-v-rose dark:bg-rose-500 text-white text-xs font-bold shadow-sm hover:bg-rose-600 dark:hover:bg-rose-400 active:scale-95 transition-all"
                >
                  <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                  <span>สายด่วน 1323 (24 ชม.)</span>
                </a>
                <a
                  href="tel:022443000"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white dark:bg-v-night-elevated text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-400/35 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-500/15 active:scale-95 transition-all"
                >
                  <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                  <span>ศูนย์ศุภระ 02-244-3000</span>
                </a>
              </div>
            </section>
          )}

          {/* Actions & Next-Step Guidance Card */}
          <div className="space-y-4 bg-white dark:bg-v-night-surface p-5 rounded-squircle-lg border border-slate-100 dark:border-v-night-border shadow-card transition-colors">
            {/* Reference ID + 1-Click Copy Strip */}
            <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-v-night-elevated border border-slate-200/70 dark:border-v-night-border">
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold text-v-slate-muted dark:text-slate-400">
                  รหัสอ้างอิงการ์ดของคุณ
                </span>
                <span className="text-sm font-extrabold tabular-nums text-v-slate-dark dark:text-[#FFFBF2]">
                  {result.cardId}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyCardId}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue ${
                  copiedId
                    ? 'bg-v-pastel-mint dark:bg-emerald-500/20 border-v-mint/40 dark:border-emerald-400/40 text-emerald-800 dark:text-emerald-200'
                    : 'bg-white dark:bg-v-night-surface border-slate-200 dark:border-v-night-border text-v-blue dark:text-sky-300 hover:bg-v-sky/20 dark:hover:bg-sky-500/15'
                }`}
              >
                {copiedId ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> คัดลอกแล้ว
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> คัดลอกรหัส
                  </>
                )}
              </button>
            </div>

            {/* Save & Share Actions */}
            <div className="space-y-2.5">
              <h2 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                บันทึกผลและนัดหมาย
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={handleDownload}
                  className="bg-v-sky/20 dark:bg-sky-500/15 border-v-sky dark:border-sky-400/40 text-v-blue dark:text-sky-300 hover:bg-v-sky/35 dark:hover:bg-sky-500/25"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>บันทึก PNG</span>
                </Button>

                <Button type="button" variant="mint" size="md" onClick={handleShare}>
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>ส่งเข้า LINE</span>
                </Button>
              </div>

              {/* Primary CTA: On-Site Booking at Supara Center */}
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                onClick={onProceedToBooking}
                className="shadow-md flex items-center justify-center gap-2"
              >
                <Calendar className="w-5 h-5 shrink-0" />
                <span>นำการ์ดนี้ไปนัดหมายศูนย์ศุภระ</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Button>
            </div>

            {/* Clear 3-Step Next-Step Guidance */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-v-night-elevated border border-slate-100 dark:border-v-night-border space-y-2.5">
              <h3 className="text-xs font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1.5">
                <ClipboardCheck className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0" />
                <span>ขั้นตอนการใช้งานการ์ดนี้</span>
              </h3>
              <ol className="space-y-1.5 text-[11px] md:text-xs text-v-slate dark:text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-v-sky/50 dark:bg-sky-500/25 text-v-blue dark:text-sky-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>บันทึกภาพการ์ด PNG ไว้ในเครื่อง หรือคัดลอกรหัส {result.cardId}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-v-sky/50 dark:bg-sky-500/25 text-v-blue dark:text-sky-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>เลือกวันและเวลาที่สะดวกเพื่อนัดพบนักจิตวิทยา (On-site)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-v-sky/50 dark:bg-sky-500/25 text-v-blue dark:text-sky-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>ยื่นการ์ดนี้ให้เจ้าหน้าที่ เพื่อเริ่มพูดคุยได้ทันทีโดยลดขั้นตอนซักประวัติ</span>
                </li>
              </ol>

              <div className="pt-2 border-t border-slate-200/70 dark:border-v-night-border flex items-start gap-1.5 text-[11px] text-v-slate-muted dark:text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-v-rose dark:text-rose-300 shrink-0 mt-0.5" />
                <span>ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Smooth Responsive PNG Preview & LINE Fallback Modal */}
      {modalImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-labelledby="png-preview-title"
          onClick={() => setModalImage(null)}
        >
          <div
            className="bg-white dark:bg-v-night-surface rounded-squircle-lg max-w-md w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl border border-slate-200 dark:border-v-night-border relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalImage(null)}
              aria-label="ปิดหน้าต่างตัวอย่างการ์ด"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-100 dark:bg-v-night-elevated flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#333B63] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center pt-1 pr-6 pl-6">
              <h3
                id="png-preview-title"
                className="text-sm md:text-base font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 text-v-yellow dark:text-amber-300 shrink-0" />
                <span>การ์ดสรุปผลของคุณพร้อมแล้ว</span>
              </h3>
              <p className="text-xs text-v-blue dark:text-sky-300 font-semibold mt-1">
                บนมือถือหรือ LINE สามารถแตะค้างที่รูปภาพเพื่อ &quot;บันทึกรูป&quot; หรือ &quot;แชร์&quot; ได้ทันที
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-v-night-border shadow-inner bg-v-cream">
              <img
                src={modalImage}
                alt={`การ์ดสรุปผลสุขภาวะทางใจ V-Smile ${result.cardId}`}
                className="w-full h-auto object-contain select-auto block"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="primary"
                size="md"
                fullWidth
                onClick={() => triggerPngDownload(modalImage)}
              >
                <Download className="w-4 h-4" /> ดาวน์โหลด PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                size="md"
                fullWidth
                onClick={() => setModalImage(null)}
              >
                ปิดหน้าต่าง
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
