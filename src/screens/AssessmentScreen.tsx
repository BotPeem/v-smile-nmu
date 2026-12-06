import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DimensionKey,
  DIMENSIONS_INFO,
  getQuestionsForDimension,
  calculateAssessmentResult,
} from '../data/assessments';
import { AssessmentResult } from '../types/assessment';
import { Mascot, MascotState } from '../components/Mascot';
import { Button } from '../components/Button';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  ShieldCheck,
  Sparkles,
  Zap,
  Sun,
  BatteryCharging,
  MessageCircleHeart,
  HeartHandshake,
  PhoneCall,
  X,
  Check,
  Keyboard,
} from 'lucide-react';

interface AssessmentScreenProps {
  dimension?: DimensionKey;
  onComplete: (result: AssessmentResult) => void;
  onBack: () => void;
}

const FULL_DIMENSIONS: DimensionKey[] = ['st5', 'who5', 'cbi', 'gad7'];

const DIMENSION_META: Record<
  DimensionKey,
  {
    icon: typeof Zap;
    shortLabel: string;
    code: string;
    guidance: string;
    timeframeHint: string;
  }
> = {
  st5: {
    icon: Zap,
    shortLabel: 'ความเครียด',
    code: 'ST-5',
    guidance: 'ตอบตามความรู้สึกจริงในช่วง 2 สัปดาห์ที่ผ่านมาได้เลยนะครับ ไม่มีถูกหรือผิด น้องคอยรับฟังอยู่ตรงนี้เสมอ',
    timeframeHint: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
  },
  who5: {
    icon: Sun,
    shortLabel: 'สุขภาวะ',
    code: 'WHO-5',
    guidance: 'มิตินี้ถามถึงความรู้สึกด้านบวกในช่วง 2 สัปดาห์ที่ผ่านมา ลองนึกถึงช่วงเวลาที่คุณรู้สึกสบายใจหรือมีพลังดูนะครับ',
    timeframeHint: 'ในช่วง 2 สัปดาห์ที่ผ่านมา (คำถามเชิงบวก)',
  },
  cbi: {
    icon: BatteryCharging,
    shortLabel: 'หมดไฟ',
    code: 'CBI',
    guidance: 'ลองสำรวจความเหนื่อยล้าทางกายและใจจากการเรียนหรือการทำงานดูนะครับ เหนื่อยแค่ไหนบอกตามตรงได้เลย',
    timeframeHint: 'ความถี่ของความเหนื่อยล้าที่เกิดขึ้น',
  },
  gad7: {
    icon: MessageCircleHeart,
    shortLabel: 'ความกังวล',
    code: 'GAD-7',
    guidance: 'มิติสุดท้ายแล้วนะครับ ค่อยๆ สำรวจความกังวลในช่วง 2 สัปดาห์ที่ผ่านมา เก่งมากที่ดูแลใจตัวเองมาถึงตรงนี้',
    timeframeHint: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
  },
};

export function AssessmentScreen({ dimension, onComplete, onBack }: AssessmentScreenProps) {
  const questions = useMemo(() => getQuestionsForDimension(dimension), [dimension]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Reset cleanly if target dimension changes while mounted
  useEffect(() => {
    setCurrentIndex(0);
    setAnswers({});
    setShowExitConfirm(false);
  }, [dimension]);

  const safeIndex = Math.min(currentIndex, questions.length - 1);
  const currentQ = questions[safeIndex];
  const selectedScore = answers[currentQ.id];
  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round(((safeIndex + 1) / questions.length) * 100);
  const isFull4D = !dimension;

  // Compute current dimension item position (e.g. "ข้อ 2/5 ในมิตินี้")
  const dimensionQuestions = useMemo(
    () => questions.filter((q) => q.dimension === currentQ.dimension),
    [questions, currentQ.dimension]
  );
  const indexWithinDimension = dimensionQuestions.findIndex((q) => q.id === currentQ.id) + 1;
  const currentDimOrder = FULL_DIMENSIONS.indexOf(currentQ.dimension) + 1;
  const currentDimMeta = DIMENSION_META[currentQ.dimension];

  const isSensitiveCrisisItem = currentQ.id === 'st5_5';
  const isHighBurnoutItem = currentQ.id === 'cbi_3' && selectedScore !== undefined && selectedScore >= 3;

  const mascotState: MascotState = isSensitiveCrisisItem
    ? 'gentle_alert'
    : isHighBurnoutItem
    ? 'caring_hug'
    : 'listening';

  const handleSelectOption = useCallback(
    (score: number) => {
      setAnswers((prev) => ({
        ...prev,
        [currentQ.id]: score,
      }));
    },
    [currentQ.id]
  );

  const handleRequestExit = useCallback(() => {
    if (answeredCount === 0) {
      onBack();
    } else {
      setShowExitConfirm(true);
    }
  }, [answeredCount, onBack]);

  const handleNext = useCallback(() => {
    if (selectedScore === undefined) return;
    if (safeIndex < questions.length - 1) {
      setCurrentIndex(safeIndex + 1);
    } else {
      const finalResult = calculateAssessmentResult(answers, dimension);
      onComplete(finalResult);
    }
  }, [selectedScore, safeIndex, questions.length, answers, dimension, onComplete]);

  const handlePrev = useCallback(() => {
    if (safeIndex > 0) {
      setCurrentIndex(safeIndex - 1);
    } else {
      handleRequestExit();
    }
  }, [safeIndex, handleRequestExit]);

  // Keyboard shortcuts for ergonomic desktop/tablet completion
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showExitConfirm) {
        if (e.key === 'Escape') {
          setShowExitConfirm(false);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      // Numeric keys 1..6 map directly to options
      if (/^[1-6]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < currentQ.options.length) {
          e.preventDefault();
          handleSelectOption(currentQ.options[idx].score);
        }
        return;
      }

      if (e.key === 'ArrowRight' && selectedScore !== undefined) {
        e.preventDefault();
        handleNext();
        return;
      }

      if (e.key === 'ArrowLeft' && safeIndex > 0) {
        e.preventDefault();
        handlePrev();
        return;
      }

      if (
        e.key === 'Enter' &&
        selectedScore !== undefined &&
        (!target || !target.dataset.navAction)
      ) {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showExitConfirm, currentQ.options, selectedScore, safeIndex, handleSelectOption, handleNext, handlePrev]);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col space-y-4 pb-28 lg:pb-12 pt-2 md:pt-5 px-4 md:px-6 animate-fadeIn">
      {/* 1. Header with Back and Safe Exit */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          data-nav-action="true"
          onClick={handlePrev}
          aria-label={safeIndex > 0 ? 'ย้อนกลับข้อก่อนหน้า' : 'กลับหน้าหลัก'}
          className="w-10 h-10 rounded-full bg-white dark:bg-v-night-surface border border-slate-200 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-v-night-elevated active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="text-center min-w-0">
          <h1 className="text-sm sm:text-base font-bold text-v-slate-dark dark:text-[#FFFBF2] truncate">
            {isFull4D ? 'แบบประเมินสุขภาวะทางใจ 4 มิติ' : `ประเมินเฉพาะด้าน: ${DIMENSIONS_INFO[dimension].title}`}
          </h1>
          <p className="text-[11px] md:text-xs text-v-slate-muted dark:text-slate-400">
            {isFull4D
              ? `มิติที่ ${currentDimOrder}/4 • ${currentQ.dimensionName}`
              : `${currentQ.dimensionName} • ${DIMENSIONS_INFO[dimension].time}`}
          </p>
        </div>

        <button
          type="button"
          data-nav-action="true"
          onClick={handleRequestExit}
          className="text-xs text-v-slate-muted dark:text-slate-300 hover:text-v-rose dark:hover:text-rose-300 font-semibold px-3 py-1.5 rounded-full hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-rose"
        >
          ออก
        </button>
      </div>

      {/* 2. Dimension Step Pills (Full 4D) & Overall Progress Tracker */}
      <div className="bg-white dark:bg-v-night-surface rounded-squircle p-4 border border-slate-100 dark:border-v-night-border shadow-card space-y-3 transition-colors">
        {isFull4D && (
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2" aria-label="ขั้นตอนทั้ง 4 มิติ">
            {FULL_DIMENSIONS.map((dimKey, idx) => {
              const meta = DIMENSION_META[dimKey];
              const Icon = meta.icon;
              const isActive = currentQ.dimension === dimKey;
              const dimQs = questions.filter((q) => q.dimension === dimKey);
              const isCompleted =
                !isActive &&
                idx < currentDimOrder - 1 &&
                dimQs.every((q) => answers[q.id] !== undefined);

              return (
                <div
                  key={dimKey}
                  aria-current={isActive ? 'step' : undefined}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 rounded-xl border text-center transition-all duration-200 ${
                    isActive
                      ? 'bg-v-sky/30 dark:bg-sky-500/20 border-v-blue dark:border-sky-400 text-v-blue dark:text-sky-200 shadow-sm'
                      : isCompleted
                      ? 'bg-v-pastel-mint/60 dark:bg-emerald-500/15 border-v-mint/40 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-50/80 dark:bg-v-night-elevated/60 border-slate-100 dark:border-v-night-border text-v-slate-muted dark:text-slate-400'
                  }`}
                >
                  {isCompleted ? (
                    <span className="w-4 h-4 rounded-full bg-v-mint dark:bg-emerald-400 text-white dark:text-v-night-bg flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  ) : (
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <div className="leading-tight min-w-0">
                    <span className="block text-[10px] sm:text-[11px] font-bold truncate">
                      {meta.code}
                    </span>
                    <span className="hidden sm:block text-[9px] opacity-85 truncate">
                      {meta.shortLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Question Progress Header & Smooth Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-v-blue dark:text-sky-300 flex items-center gap-1.5 min-w-0 truncate">
              <currentDimMeta.icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{currentQ.dimensionName}</span>
              {isFull4D && (
                <span className="text-[11px] font-medium text-v-slate-muted dark:text-slate-400 shrink-0">
                  ({indexWithinDimension}/{dimensionQuestions.length})
                </span>
              )}
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-v-slate dark:text-slate-300 font-semibold">
                ข้อที่ {safeIndex + 1} / {questions.length}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-v-sky/30 dark:bg-sky-500/20 text-v-blue dark:text-sky-300">
                {progressPercent}%
              </span>
            </div>
          </div>

          <div
            className="w-full h-2.5 bg-slate-100 dark:bg-v-night-elevated rounded-full overflow-hidden relative"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="ความคืบหน้าการทำแบบประเมิน"
          >
            <div
              className="h-full bg-gradient-to-r from-v-blue via-[#0EA5E9] to-[#38BDF8] dark:from-sky-500 dark:to-sky-300 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3. Mascot Companion Speech Bubble */}
      <div className="flex items-center gap-3 bg-gradient-to-r from-v-cream via-[#FFFDF9] to-white dark:from-v-night-elevated dark:to-v-night-surface p-3 md:p-4 rounded-2xl border border-v-sky/45 dark:border-sky-400/25 shadow-sm transition-colors">
        <div className="shrink-0 -my-1">
          <Mascot state={mascotState} size={70} />
        </div>
        <div className="flex-1 bg-white dark:bg-v-night-bg/65 p-3 rounded-xl border border-slate-100 dark:border-v-night-border shadow-sm">
          <p className="text-xs md:text-sm text-v-slate dark:text-slate-200 leading-relaxed">
            {isSensitiveCrisisItem
              ? 'คำถามข้อนี้อาจละเอียดอ่อนหน่อยนะครับ ตอบตามความจริงได้เลย น้องและทีมศูนย์ศุภระอยู่เคียงข้างคุณเสมอครับ'
              : currentDimMeta.guidance}
          </p>
        </div>
      </div>

      {/* 4. Animated Question & Options Block (keyed on question ID for smooth transition feedback) */}
      <div key={currentQ.id} className="space-y-3.5 animate-fadeIn">
        {/* Question Card */}
        <div className="bg-white dark:bg-v-night-surface rounded-squircle-lg p-5 md:p-6 border border-slate-100 dark:border-v-night-border shadow-cute dark:shadow-cute-night space-y-2.5 transition-colors">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-v-sky/35 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 text-[11px] font-bold">
              คำถามข้อที่ {safeIndex + 1}
            </span>
            <span className="text-[11px] text-v-slate-muted dark:text-slate-400 font-medium">
              {currentDimMeta.timeframeHint}
            </span>
          </div>
          <h2 className="text-base sm:text-lg md:text-xl font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug">
            {currentQ.text}
          </h2>
        </div>

        {/* Gentle Reassurance Banner for Sensitive Item (ST-5 item 5) */}
        {isSensitiveCrisisItem && (
          <div
            role="note"
            aria-label="ข้อความให้กำลังใจและช่องทางช่วยเหลือเร่งด่วน"
            className="rounded-2xl p-4 bg-gradient-to-r from-v-pastel-rose/75 via-[#FFF6F7] to-white dark:from-rose-500/15 dark:via-[#2B223C] dark:to-v-night-surface border border-v-rose/30 dark:border-rose-400/35 space-y-2.5 animate-fadeIn"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-v-rose/15 dark:bg-rose-500/25 text-v-rose dark:text-rose-300 flex items-center justify-center shrink-0 mt-0.5">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <p className="text-xs md:text-sm font-bold text-rose-800 dark:text-rose-200">
                  คุณไม่ได้ต้องเผชิญเรื่องนี้คนเดียวนะครับ
                </p>
                <p className="text-[11px] md:text-xs text-v-slate dark:text-slate-300 leading-relaxed">
                  หากช่วงนี้รู้สึกหนักหนาเกินรับไหว สามารถโทรคุยกับผู้เชี่ยวชาญที่เป็นความลับได้ทันที หรือทำแบบประเมินต่อเพื่อรับการ์ดนัดหมายศูนย์ศุภระได้เลย
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pl-10">
              <a
                href="tel:1323"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-v-rose dark:bg-rose-500 text-white text-[11px] font-bold shadow-sm hover:bg-rose-600 transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5" /> สายด่วนสุขภาพจิต 1323 (24 ชม.)
              </a>
              <a
                href="tel:022443000"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-v-night-elevated text-v-slate-dark dark:text-[#FFFBF2] border border-rose-200 dark:border-rose-400/30 text-[11px] font-semibold hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5 text-v-rose dark:text-rose-300" /> ศูนย์ศุภระ 02-244-3000
              </a>
            </div>
          </div>
        )}

        {/* Warm Care Nudge on High Burnout Sensitivity (CBI item 3 >= 3) */}
        {isHighBurnoutItem && (
          <div className="rounded-2xl p-3.5 bg-v-sun/60 dark:bg-sky-500/15 border border-v-yellow/35 dark:border-sky-400/30 flex items-center gap-2.5 animate-fadeIn">
            <HeartHandshake className="w-4 h-4 text-amber-700 dark:text-sky-300 shrink-0" />
            <p className="text-xs text-v-slate-dark dark:text-slate-200 leading-relaxed">
              รู้สึกเหนื่อยล้าสะสมมากเลยใช่ไหมครับ หลังทำแบบประเมินเสร็จสามารถพักฝึกหายใจหรือนัดพูดคุยที่ศูนย์ศุภระได้เสมอครับ
            </p>
          </div>
        )}

        {/* Option Pills (Touch & Keyboard Ergonomic) */}
        <div
          role="radiogroup"
          aria-label={currentQ.text}
          className="grid grid-cols-1 md:grid-cols-2 gap-2.5"
        >
          {currentQ.options.map((opt, idx) => {
            const isSelected = selectedScore === opt.score;
            const spanFullOnDesktop = currentQ.options.length === 5 && idx === 4;
            return (
              <button
                key={opt.score}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectOption(opt.score)}
                className={`group w-full min-h-[56px] p-3.5 md:p-4 rounded-2xl border-2 text-left transition-all duration-200 flex items-center justify-between gap-3 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-v-blue ${
                  spanFullOnDesktop ? 'md:col-span-2' : ''
                } ${
                  isSelected
                    ? 'bg-v-sky/25 dark:bg-sky-500/20 border-v-blue dark:border-sky-400 text-v-slate-dark dark:text-[#FFFBF2] shadow-sm font-bold'
                    : 'bg-white dark:bg-v-night-surface border-slate-200/90 dark:border-v-night-border text-v-slate dark:text-slate-200 hover:border-v-sky dark:hover:border-sky-400/50 hover:bg-slate-50/70 dark:hover:bg-v-night-elevated/70 font-medium'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-v-blue dark:bg-sky-400 text-white dark:text-v-night-bg'
                        : 'bg-slate-100 dark:bg-v-night-elevated text-v-slate-muted dark:text-slate-400 group-hover:bg-v-sky/30 dark:group-hover:bg-sky-500/20 group-hover:text-v-blue dark:group-hover:text-sky-300'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-xs sm:text-sm leading-snug">{opt.label}</span>
                </div>

                <div className="shrink-0">
                  {isSelected ? (
                    <CheckCircle2 className="w-5 h-5 text-v-blue dark:text-sky-300 fill-v-blue/15 dark:fill-sky-400/20" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-v-sky dark:group-hover:text-sky-400/60 transition-colors" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Navigation Buttons */}
      <div className="flex items-center gap-3 pt-2">
        <Button
          type="button"
          data-nav-action="true"
          variant="outline"
          size="md"
          onClick={handlePrev}
          className="w-1/3"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{safeIndex === 0 ? 'หน้าหลัก' : 'ก่อนหน้า'}</span>
        </Button>

        <Button
          type="button"
          data-nav-action="true"
          variant="primary"
          size="md"
          onClick={handleNext}
          disabled={selectedScore === undefined}
          className="w-2/3"
        >
          {safeIndex === questions.length - 1 ? (
            <>
              <Sparkles className="w-4 h-4" /> ดูการ์ดสรุปผล
            </>
          ) : (
            <>
              ข้อถัดไป <ArrowRight className="w-4 h-4" />
            </>
          )}
        </Button>
      </div>

      {/* 6. Privacy Note & Subtle Desktop Keyboard Hint */}
      <div className="flex flex-col items-center gap-1 pt-1 text-center">
        <p className="text-[11px] md:text-xs text-v-slate-muted dark:text-slate-400 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300 shrink-0" />
          ประมวลผลบนเบราว์เซอร์ของคุณทันที ไม่มีการบันทึกประวัติส่วนตัว
        </p>
        <p className="hidden md:flex items-center justify-center gap-1.5 text-[11px] text-v-slate-muted/80 dark:text-slate-500">
          <Keyboard className="w-3.5 h-3.5" />
          ทางลัดคีย์บอร์ด: กดเลข 1–{currentQ.options.length} เพื่อเลือกคำตอบ และกด Enter เพื่อไปข้อถัดไป
        </p>
      </div>

      {/* 7. Safe Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-confirm-title"
          onClick={() => setShowExitConfirm(false)}
        >
          <div
            className="bg-white dark:bg-v-night-surface rounded-squircle-lg max-w-sm w-full p-5 md:p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-v-night-border relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowExitConfirm(false)}
              aria-label="ปิดหน้าต่าง"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-100 dark:bg-v-night-elevated flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#333B63] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center text-center space-y-2 pt-1">
              <Mascot state="listening" size={72} animate={false} />
              <h3 id="exit-confirm-title" className="text-base font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                ต้องการออกจากแบบประเมินหรือไม่?
              </h3>
              <p className="text-xs md:text-sm text-v-slate dark:text-slate-300 leading-relaxed">
                คุณตอบไปแล้ว <span className="font-bold text-v-blue dark:text-sky-300">{answeredCount} จาก {questions.length} ข้อ</span> หากออกตอนนี้ คำตอบจะถูกล้างทันทีเพื่อความเป็นส่วนตัว
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Button
                type="button"
                variant="outline"
                size="md"
                fullWidth
                onClick={onBack}
                className="border-rose-200 dark:border-rose-400/35 text-v-rose dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15"
              >
                กลับหน้าหลัก
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                fullWidth
                onClick={() => setShowExitConfirm(false)}
              >
                ทำต่อให้เสร็จ
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
