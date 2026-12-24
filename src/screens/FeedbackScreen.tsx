import React, { useState, useEffect } from 'react';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import { useLanguage } from '../contexts/LanguageContext';
import {
  ShieldCheck,
  Lock,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MessageSquareHeart,
  Sparkles,
  ArrowLeft,
  EyeOff,
} from 'lucide-react';

interface FeedbackScreenProps {
  token: string | null;
  isPreviewAccess?: boolean;
  onBackToHome: () => void;
}

const FEEDBACK_CATEGORIES = [
  { id: 'general', label: 'ภาพรวมบริการ' },
  { id: 'counselor', label: 'การรับฟัง / นักจิตวิทยา' },
  { id: 'facility', label: 'สถานที่ / บรรยากาศ' },
  { id: 'booking', label: 'ระบบจองคิว & LINE OA' },
  { id: 'praise', label: 'คำชื่นชม / กำลังใจ' },
] as const;

type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]['id'];

export function FeedbackScreen({
  token,
  isPreviewAccess = false,
  onBackToHome,
}: FeedbackScreenProps) {
  const { t } = useLanguage();
  const [verifying, setVerifying] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>('general');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Verify the signed card invite token — direct navigation from main web without card token is blocked
  useEffect(() => {
    let active = true;

    async function verifyCardAccess() {
      if (isPreviewAccess) {
        if (active) {
          setIsAuthorized(true);
          setVerifying(false);
        }
        return;
      }

      if (!token || !token.trim()) {
        if (active) {
          setIsAuthorized(false);
          setVerifying(false);
        }
        return;
      }

      try {
        const res = await fetch(`/api/feedback/submit?token=${encodeURIComponent(token.trim())}`);
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const json = await res.json();
          if (active) {
            setIsAuthorized(Boolean(res.ok && json?.valid));
            setVerifying(false);
          }
          return;
        }
        // Outside Vercel API (local Vite preview): check structural signature format `hex.timestamp.sig`
        const parts = token.trim().split('.');
        const looksValid =
          parts.length === 3 &&
          /^[0-9a-f]{12,32}$/i.test(parts[0]) &&
          Number(parts[1]) > Date.now() &&
          parts[2].length >= 16;
        if (active) {
          setIsAuthorized(looksValid);
          setVerifying(false);
        }
      } catch {
        if (active) {
          setIsAuthorized(false);
          setVerifying(false);
        }
      }
    }

    verifyCardAccess();
    return () => {
      active = false;
    };
  }, [token, isPreviewAccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMsg = message.trim();
    if (cleanMsg.length < 2) {
      setSubmitError('กรุณาพิมพ์ข้อเสนอแนะอย่างน้อย 2 ตัวอักษรครับ');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      if (isPreviewAccess) {
        await new Promise((r) => setTimeout(r, 350));
        setSubmitted(true);
        return;
      }

      const res = await fetch('/api/feedback/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: token?.trim(),
          category,
          message: cleanMsg,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ส่งข้อเสนอแนะได้ในขณะนี้ครับ');
      }
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || 'ไม่สามารถส่งข้อเสนอแนะได้ กรุณาลองใหม่อีกครั้งครับ');
      }
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการส่งข้อเสนอแนะ กรุณาลองใหม่ครับ'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (verifying) {
    return (
      <div className="w-full min-h-[65vh] flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="w-7 h-7 animate-spin text-k-mint" />
        <span className="text-xs font-bold text-k-muted">กำลังตรวจสอบลิงก์จากการ์ดประเมิน...</span>
      </div>
    );
  }

  // Strictly block direct web access without the LINE Review Reply Card link
  if (!isAuthorized) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-12 pb-24">
        <div className="bg-white rounded-squircle-lg border-2 border-k-border shadow-card-clean p-7 text-center space-y-5">
          <div className="flex justify-center">
            <Mascot mood="okay" size={96} animate={false} />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-k-surface text-k-slate text-[11px] font-extrabold border border-k-border">
            <Lock className="w-3.5 h-3.5 text-k-blue" /> เข้าถึงได้เฉพาะจากการ์ดหลังรีวิว
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold text-k-ink">
              หน้านี้ไม่สามารถเข้าจากหน้าเว็บหลักได้ครับ
            </h1>
            <p className="text-xs text-k-slate leading-relaxed font-medium">
              แบบฟอร์มเขียนข้อเสนอแนะแบบไม่ระบุตัวตนจะเปิดให้เข้าถึงได้เฉพาะจากการแตะปุ่มบนการ์ดตอบกลับหลังประเมินความพึงพอใจในแชท LINE OA ของ NMU-Smile เท่านั้นครับ
            </p>
          </div>
          <Button variant="dark" size="md" fullWidth onClick={onBackToHome}>
            <ArrowLeft className="w-4 h-4" /> กลับหน้าหลัก NMU-Smile
          </Button>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-10 pb-24 animate-fadeIn">
        <div className="bg-white rounded-squircle-lg border-2 border-k-mint/45 shadow-card-lift p-7 text-center space-y-5">
          <div className="flex justify-center">
            <div className="relative">
              <Mascot mood="happy" size={106} animate={false} />
              <div className="w-9 h-9 rounded-full bg-k-mint text-white flex items-center justify-center absolute -bottom-1 -right-1 border-2 border-white shadow-sm">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-k-mint-soft text-k-mint-deep text-[11px] font-extrabold">
              <Sparkles className="w-3.5 h-3.5" /> ส่งข้อเสนอแนะเรียบร้อยแล้ว
            </span>
            <h1 className="text-xl font-extrabold text-k-ink">
              ขอบคุณสำหรับเสียงสะท้อนของคุณนะครับ!
            </h1>
            <p className="text-xs sm:text-sm text-k-slate leading-relaxed font-medium">
              ข้อความของคุณถูกส่งถึงทีมศูนย์ศุภรแบบ<strong>ไม่ระบุตัวตน 100%</strong> เรียบร้อยแล้ว น้องฟุกุและพี่ ๆ จะนำไปปรับปรุงบริการให้ดียิ่งขึ้นเสมอครับ
            </p>
          </div>

          {isPreviewAccess && (
            <div className="rounded-2xl bg-k-yellow-soft border border-k-yellow/60 p-3 text-[11px] font-bold text-k-yellow-deep">
              นี่คือโหมดตัวอย่างจากการ์ดในหน้า Admin (ไม่ได้บันทึกลงฐานข้อมูลจริง)
            </div>
          )}

          <Button variant="primary" size="lg" fullWidth onClick={onBackToHome}>
            กลับหน้าหลัก NMU-Smile
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-5 animate-fadeIn">
      {/* Header Banner */}
      <div className="rounded-squircle-lg bg-[#35C293] dot-texture-light text-white p-5 sm:p-6 flex items-center justify-between gap-4 shadow-card-clean">
        <div className="space-y-1 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-k-ink text-white text-[10px] font-extrabold">
            <EyeOff className="w-3 h-3 text-k-mint" /> ไม่ระบุตัวตน 100% • ศูนย์ศุภร NMU
          </span>
          <h1 className="text-lg sm:text-xl font-extrabold flex items-center gap-2 leading-tight">
            <MessageSquareHeart className="w-5 h-5 shrink-0" />{' '}
            {t('กล่องรับฟังข้อเสนอแนะ', 'Anonymous Feedback Box')}
          </h1>
          <p className="text-xs text-white/95 font-medium">
            {t(
              'บอกเล่าสิ่งที่ประทับใจหรือสิ่งที่อยากให้ศูนย์ศุภรพัฒนาเพิ่มเติมได้อย่างสบายใจ',
              'Share what you appreciated or how Suphorn Center can improve — completely anonymously.'
            )}
          </p>
        </div>
        <div className="hidden sm:block shrink-0">
          <Mascot mood="happy" size={76} animate={false} />
        </div>
      </div>

      {isPreviewAccess && (
        <div className="rounded-2xl bg-k-yellow-soft border-2 border-k-yellow/60 px-4 py-3 flex items-center justify-between gap-2 text-xs text-k-yellow-deep font-extrabold">
          <span>โหมดทดสอบหน้าข้อเสนอแนะ (เปิดจากตัวอย่างการ์ดในหน้า Admin)</span>
          <button
            type="button"
            onClick={onBackToHome}
            className="underline text-k-ink shrink-0"
          >
            ปิดตัวอย่าง
          </button>
        </div>
      )}

      {/* Prominent Zero-Data-Collection Guarantee Card */}
      <div className="rounded-squircle bg-k-mint-soft/85 border-2 border-k-mint/45 p-4 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-k-mint text-white flex items-center justify-center shrink-0 shadow-xs">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="space-y-1 text-xs">
          <h2 className="font-extrabold text-k-mint-deep text-sm">
            รับรองว่าจะไม่มีการเก็บข้อมูลของผู้เสนอแนะ 100%
          </h2>
          <p className="text-k-ink/85 leading-relaxed font-medium">
            หน้านี้ <strong>ไม่บันทึกชื่อ นามแฝง เบอร์โทรศัพท์ บัญชี LINE ID รหัสอ้างอิงนัดหมาย หรือข้อมูลส่วนตัวใด ๆ ทั้งสิ้น</strong> ระบบจะบันทึกเฉพาะข้อความข้อเสนอแนะที่คุณพิมพ์ เพื่อนำไปพัฒนาคุณภาพบริการของศูนย์ศุภรเท่านั้นครับ
          </p>
        </div>
      </div>

      {/* Anonymous Feedback Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-squircle-lg p-5 sm:p-6 border-2 border-k-border shadow-card-clean space-y-5"
      >
        <div className="space-y-2">
          <label className="text-xs font-extrabold text-k-ink block">
            หัวข้อที่อยากเสนอแนะ
          </label>
          <div className="flex flex-wrap gap-2">
            {FEEDBACK_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-extrabold border-2 transition-all active:scale-95 ${
                    active
                      ? 'bg-k-ink border-k-ink text-white shadow-xs'
                      : 'bg-k-surface border-transparent text-k-slate hover:bg-white hover:border-k-border'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="anonymous-feedback-input" className="text-xs font-extrabold text-k-ink">
              ข้อเสนอแนะหรือความรู้สึกเพิ่มเติม <span className="text-k-coral">*</span>
            </label>
            <span className="text-[10px] font-bold text-k-muted tabular-nums">
              {message.length} / 1,500
            </span>
          </div>
          <textarea
            id="anonymous-feedback-input"
            rows={5}
            maxLength={1500}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="พิมพ์สิ่งที่ประทับใจ หรือข้อเสนอแนะที่อยากให้ศูนย์ศุภรปรับปรุงได้เลยครับ (กรุณาหลีกเลี่ยงการใส่ชื่อหรือข้อมูลที่ระบุตัวตนของคุณในข้อความ)..."
            className="w-full p-4 rounded-2xl border-2 border-k-border bg-k-surface text-xs sm:text-sm font-medium text-k-ink placeholder:text-k-muted focus:bg-white focus:border-k-mint focus:outline-none resize-none leading-relaxed transition-all"
          />
        </div>

        {submitError && (
          <div className="p-3 rounded-2xl bg-k-coral-soft border border-k-coral/40 text-xs font-bold text-k-coral-deep flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          disabled={submitting || message.trim().length < 2}
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> กำลังส่งข้อเสนอแนะ...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" /> ส่งข้อเสนอแนะแบบไม่ระบุตัวตน
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
