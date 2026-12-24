import { useState, useEffect, useCallback } from 'react';
import { AssessmentResult } from '../types/assessment';
import { SummaryCard } from '../components/SummaryCard';
import { generateCardCanvas } from '../utils/exportCard';
import { Button } from '../components/Button';
import { useLanguage } from '../contexts/LanguageContext';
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
  Wind,
} from 'lucide-react';

interface SummaryCardScreenProps {
  result: AssessmentResult;
  onProceedToBooking: () => void;
  onOpenRelief?: () => void;
  onBackToHome: () => void;
}

export function SummaryCardScreen({
  result,
  onProceedToBooking,
  onOpenRelief,
  onBackToHome,
}: SummaryCardScreenProps) {
  const { t } = useLanguage();
  const [modalImage, setModalImage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const triggerPngDownload = useCallback(
    (dataUrl: string) => {
      const link = document.createElement('a');
      link.download = `NMU-Smile-Summary-${result.cardId.replace('#', '')}.png`;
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
        const file = new File([blob], `NMU-Smile-${result.cardId.replace('#', '')}.png`, {
          type: 'image/png',
        });
        await navigator.share({
          title: 'การ์ดสรุปสุขภาวะทางใจ NMU-Smile',
          text: `ผลการประเมินสุขภาวะทางใจ NMU-Smile ม.นวมินทราธิราช (${result.cardId})`,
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

  const bannerBg = result.needsCrisisHotline ? 'bg-k-coral' : 'bg-k-mint';

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-28 lg:pb-16 pt-2 space-y-6">
      {/* 1. Kodomamo Color-Blocked Banner Header */}
      <div
        className={`rounded-squircle-lg ${bannerBg} dot-texture-light text-white p-5 sm:p-7 flex items-center justify-between gap-4 shadow-card-clean`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBackToHome}
            aria-label="กลับหน้าแรก"
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div className="min-w-0">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-k-ink text-white text-[10px] font-extrabold mb-1 whitespace-nowrap">
              Summary Card • {result.cardId}
            </span>
            <h1 className="text-base sm:text-2xl font-extrabold leading-tight">
              {t('การ์ดสรุปผลสุขภาวะทางใจ', 'Mental Wellness Summary Card')}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={handleShare}
          aria-label="แชร์การ์ดสรุปผล"
          title="แชร์การ์ดสรุปผล"
          className="w-10 h-10 rounded-full bg-white text-k-ink hover:bg-k-surface flex items-center justify-center shrink-0 shadow-sm active:scale-95 transition-all"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* 2. Responsive 2-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left: Rendered Pre-Visit Summary Card */}
        <div className="md:col-span-7">
          <SummaryCard result={result} />
        </div>

        {/* Right: Crisis Support (if needed), Reference ID Copy, Actions & Next Steps */}
        <div className="md:col-span-5 space-y-4">
          {result.needsCrisisHotline && (
            <section
              aria-label="ช่องทางช่วยเหลือและรับฟังเร่งด่วน"
              className="rounded-squircle-lg p-5 bg-k-coral-soft border-2 border-k-coral/40 shadow-card-clean space-y-3.5"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-k-coral text-white flex items-center justify-center shrink-0 shadow-sm">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-extrabold text-k-coral-deep">
                    มีคนพร้อมรับฟังคุณเสมอนะครับ
                  </h2>
                  <p className="text-xs text-k-slate leading-relaxed font-medium">
                    หากตอนนี้รู้สึกหนักใจหรือเหนื่อยล้าเกินรับไหว สามารถโทรพูดคุยกับผู้เชี่ยวชาญที่เป็นความลับได้ทันที
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2">
                <a
                  href="tel:1323"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-k-coral text-white text-xs font-extrabold shadow-sm hover:bg-k-coral-deep active:scale-95 transition-all"
                >
                  <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                  <span>สายด่วน 1323 (24 ชม.)</span>
                </a>
                <a
                  href="tel:0639467477"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white text-k-coral-deep border-2 border-k-coral/35 text-xs font-extrabold hover:bg-white/80 active:scale-95 transition-all"
                >
                  <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                  <span>ศูนย์ศุภร 063-946-7477</span>
                </a>
                <a
                  href="tel:0639467988"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white text-k-coral-deep border-2 border-k-coral/35 text-xs font-extrabold hover:bg-white/80 active:scale-95 transition-all sm:col-span-2 md:col-span-1 lg:col-span-2"
                >
                  <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                  <span>Hot line ศูนย์ศุภร 063-946-7988</span>
                </a>
              </div>
            </section>
          )}

          {/* Actions & Guidance Card */}
          <div className="space-y-4 bg-white p-5 sm:p-6 rounded-squircle-lg border-2 border-k-border shadow-card-clean">
            {/* Reference ID + 1-Click Copy Strip */}
            <div className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-k-surface border border-k-border">
              <div className="min-w-0">
                <span className="block text-[10px] font-bold text-k-muted">
                  รหัสอ้างอิงการ์ดของคุณ
                </span>
                <span className="text-sm font-extrabold tabular-nums text-k-ink">
                  {result.cardId}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyCardId}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border transition-all active:scale-95 ${
                  copiedId
                    ? 'bg-k-mint text-white border-k-mint'
                    : 'bg-white border-k-border text-k-ink hover:border-k-ink/40'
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
              <h2 className="text-xs sm:text-sm font-extrabold text-k-ink">
                {t('บันทึกผลและไปต่อที่การนัดหมาย', 'Save Card & Continue to Booking')}
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2.5">
                <Button type="button" variant="outline" size="md" onClick={handleDownload}>
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{t('บันทึก PNG', 'Save PNG')}</span>
                </Button>

                <Button type="button" variant="primary" size="md" onClick={handleShare}>
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>{t('ส่งเข้า LINE', 'Share to LINE')}</span>
                </Button>
              </div>

              {/* Next-step CTA: Book On-site at Supara Center */}
              <Button
                type="button"
                variant="blue"
                size="lg"
                fullWidth
                onClick={onProceedToBooking}
              >
                <Calendar className="w-5 h-5 shrink-0" />
                <span>นำการ์ดไปนัดหมายศูนย์ศุภร</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Button>

              {onOpenRelief && (
                <Button
                  type="button"
                  variant="subtle"
                  size="md"
                  fullWidth
                  onClick={onOpenRelief}
                >
                  <Wind className="w-4 h-4 text-k-mint-deep shrink-0" />
                  <span>ฝึกหายใจกับน้องฟุกุ (4-4-4-4)</span>
                </Button>
              )}
            </div>

            {/* Clear 3-Step Next-Step Guidance */}
            <div className="p-4 rounded-2xl bg-k-surface border border-k-border space-y-2.5">
              <h3 className="text-xs font-extrabold text-k-ink flex items-center gap-1.5">
                <ClipboardCheck className="w-4 h-4 text-k-blue shrink-0" />
                <span>ขั้นตอนการใช้งานการ์ดนี้</span>
              </h3>
              <ol className="space-y-2 text-xs text-k-slate leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-k-ink text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>บันทึกภาพการ์ด PNG ไว้ในเครื่อง หรือคัดลอกรหัส {result.cardId}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-k-ink text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>เลือกวันและเวลาที่สะดวกเพื่อนัดพบนักจิตวิทยา (On-site)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-k-ink text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>ยื่นการ์ดนี้ให้เจ้าหน้าที่ เพื่อเริ่มพูดคุยได้ทันทีโดยลดขั้นตอนซักประวัติ</span>
                </li>
              </ol>

              <div className="pt-2.5 border-t border-k-border flex items-start gap-1.5 text-[11px] text-k-slate font-semibold">
                <MapPin className="w-3.5 h-3.5 text-k-coral shrink-0 mt-0.5" />
                <a
                  href="https://maps.app.goo.gl/X3fiPzpkw4ECQNEUA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-k-blue hover:underline transition-colors"
                >
                  ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Responsive PNG Preview & LINE Fallback Modal */}
      {modalImage && (
        <div
          className="fixed inset-0 z-50 bg-k-ink/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-labelledby="png-preview-title"
          onClick={() => setModalImage(null)}
        >
          <div
            className="bg-white rounded-squircle-lg max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border-2 border-k-border relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalImage(null)}
              aria-label="ปิดหน้าต่างตัวอย่างการ์ด"
              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-k-surface flex items-center justify-center text-k-ink hover:bg-gray-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center pt-1 px-6">
              <h3
                id="png-preview-title"
                className="text-sm sm:text-base font-extrabold text-k-ink flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 text-k-mint shrink-0" />
                <span>การ์ดสรุปผลของคุณพร้อมแล้ว</span>
              </h3>
              <p className="text-xs text-k-blue-deep font-bold mt-1">
                บนมือถือหรือ LINE แตะค้างที่รูปภาพเพื่อ &quot;บันทึกรูป&quot; หรือ &quot;แชร์&quot; ได้ทันที
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden border-2 border-k-border bg-k-surface">
              <img
                src={modalImage}
                alt={`การ์ดสรุปผลสุขภาวะทางใจ NMU-Smile ${result.cardId}`}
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
