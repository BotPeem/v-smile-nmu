import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DimensionKey,
  DIMENSIONS_INFO,
  CLINICAL_DISCLAIMER,
  getQuestionsForDimension,
  calculateRawScore,
  calculateAssessmentResult,
} from '../data/assessments';
import {
  PathwayStep,
  PathwayState,
  getNextClinicalStep,
} from '../utils/clinicalPathway';
import { AssessmentResult } from '../types/assessment';
import { Mascot, FukuMood } from '../components/Mascot';
import { Button } from '../components/Button';
import { useLanguage } from '../contexts/LanguageContext';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  ShieldCheck,
  Sparkles,
  Phone,
  Building,
  Check,
  HeartHandshake,
  X,
  Calendar,
  MapPin,
  AlertTriangle,
} from 'lucide-react';

interface AssessmentScreenProps {
  dimension?: DimensionKey;
  onComplete: (result: AssessmentResult) => void;
  onBookDirect?: (partialResult: AssessmentResult) => void;
  onBack: () => void;
}

const CLINIC_MAPS_URL = 'https://maps.app.goo.gl/X3fiPzpkw4ECQNEUA';

const PATHWAY_STEPS_ORDER: PathwayStep[] = ['2Q', '9Q', '8Q', 'ST5'];

const STEP_TO_DIMENSION: Record<Exclude<PathwayStep, 'SUMMARY'>, DimensionKey> = {
  '2Q': 'q2',
  '9Q': 'q9',
  '8Q': 'q8',
  ST5: 'st5',
};

const STEP_LABELS: Record<Exclude<PathwayStep, 'SUMMARY'>, string> = {
  '2Q': '2Q',
  '9Q': '9Q',
  '8Q': '8Q',
  ST5: 'ST-5',
};

const DIM_THEME: Record<
  DimensionKey,
  { mood: FukuMood; bannerBg: string; badgeText: string; hint: string }
> = {
  q2: {
    mood: 'okay',
    bannerBg: 'bg-k-mint',
    badgeText: 'bg-k-mint-soft text-k-mint-deep',
    hint: 'เริ่มคัดกรองเบื้องต้นเพียง 2 คำถาม (2Q) หากปกติระบบจะข้ามไปประเมินความเครียด ST-5 ทันทีครับ',
  },
  q9: {
    mood: 'tired',
    bannerBg: 'bg-k-blue',
    badgeText: 'bg-k-blue-soft text-k-blue-deep',
    hint: 'ประเมินภาวะซึมเศร้ามาตรฐานกรมสุขภาพจิต 9 คำถาม (9Q) ตอบตามความรู้สึกจริงในช่วง 2 สัปดาห์ที่ผ่านมาได้เลยครับ',
  },
  q8: {
    mood: 'sad',
    bannerBg: 'bg-k-coral',
    badgeText: 'bg-k-coral-soft text-k-coral-deep',
    hint: 'แบบประเมิน 8Q เพื่อดูแลความปลอดภัยของคุณอย่างใกล้ชิด คำตอบเป็นความลับ 100% และมีทีมพร้อมรับฟังเสมอครับ',
  },
  st5: {
    mood: 'stressed',
    bannerBg: 'bg-k-mint',
    badgeText: 'bg-k-yellow-soft text-k-yellow-deep',
    hint: 'แบบประเมินความเครียด 5 คำถาม (ST-5) นึกถึงอาการในช่วง 2–4 สัปดาห์ที่ผ่านมาแล้วเลือกข้อที่ตรงใจที่สุดครับ',
  },
  who5: {
    mood: 'happy',
    bannerBg: 'bg-k-mint',
    badgeText: 'bg-k-mint-soft text-k-mint-deep',
    hint: 'คำถามเชิงบวกสายนุ่มนวล 5 ข้อ สำรวจความสดชื่นและพลังใจในช่วง 2 สัปดาห์ที่ผ่านมาครับ',
  },
  cbi: {
    mood: 'tired',
    bannerBg: 'bg-k-coral',
    badgeText: 'bg-k-coral-soft text-k-coral-deep',
    hint: 'เจาะลึกความเหนื่อยล้าสะสมจากการเรียนหรือการทำงาน ไม่มีคำตอบถูกหรือผิดนะครับ',
  },
  gad7: {
    mood: 'stressed',
    bannerBg: 'bg-k-blue',
    badgeText: 'bg-k-blue-soft text-k-blue-deep',
    hint: 'เจาะลึกอาการคิดวนหรือความวิตกกังวลในช่วง 2 สัปดาห์ที่ผ่านมา ค่อย ๆ ตอบตามความรู้สึกได้เลยครับ',
  },
};

interface SafetyModalState {
  sourceStep: '9Q' | '8Q';
  nextStep: PathwayStep;
  reason?: string;
  eightQScore?: number;
  nineQItem9Score?: number;
}

export function AssessmentScreen({
  dimension,
  onComplete,
  onBookDirect,
  onBack,
}: AssessmentScreenProps) {
  const { isEn, t } = useLanguage();
  const isClinicalPathway = !dimension;

  const [pathwayStep, setPathwayStep] = useState<Exclude<PathwayStep, 'SUMMARY'>>('2Q');
  const [stepHistory, setStepHistory] = useState<Exclude<PathwayStep, 'SUMMARY'>[]>(['2Q']);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [safetyModal, setSafetyModal] = useState<SafetyModalState | null>(null);

  const activeDimension: DimensionKey = isClinicalPathway
    ? STEP_TO_DIMENSION[pathwayStep]
    : dimension!;

  const questions = useMemo(
    () => getQuestionsForDimension(activeDimension, answers),
    [activeDimension, answers]
  );

  const safeIndex = Math.min(currentIndex, Math.max(0, questions.length - 1));
  const currentQ = questions[safeIndex] ?? questions[0];
  const selectedScore = currentQ ? answers[currentQ.id] : undefined;
  const progressPercent = Math.round(((safeIndex + 1) / Math.max(1, questions.length)) * 100);
  const theme = DIM_THEME[activeDimension];

  const handleSelectOption = useCallback(
    (score: number) => {
      if (!currentQ) return;
      setAnswers((prev) => {
        const next = { ...prev, [currentQ.id]: score };
        // Clean conditional 8Q item 3.1 if item 3 is changed back to "ไม่มี" (0)
        if (currentQ.id === 'q8_3' && score === 0) {
          delete next['q8_3b'];
        }
        return next;
      });
    },
    [currentQ]
  );

  // Build completed clinical dimensions list in canonical clinical order
  const getCompletedClinicalDims = useCallback(
    (includeCurrentStep = true): DimensionKey[] => {
      const stepsSet = new Set<Exclude<PathwayStep, 'SUMMARY'>>(stepHistory);
      if (includeCurrentStep) stepsSet.add(pathwayStep);
      const ordered: DimensionKey[] = [];
      for (const st of PATHWAY_STEPS_ORDER) {
        if (st !== 'SUMMARY' && stepsSet.has(st)) {
          ordered.push(STEP_TO_DIMENSION[st]);
        }
      }
      return ordered;
    },
    [pathwayStep, stepHistory]
  );

  const advanceToStep = useCallback((next: PathwayStep, currentAnswers: Record<string, number>) => {
    if (next === 'SUMMARY') {
      const dims = getCompletedClinicalDims(true);
      onComplete(calculateAssessmentResult(currentAnswers, dims));
      return;
    }
    setPathwayStep(next);
    setStepHistory((prev) => (prev.includes(next) ? prev : [...prev, next]));
    setCurrentIndex(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [getCompletedClinicalDims, onComplete]);

  const handleNext = useCallback(() => {
    if (!currentQ || answers[currentQ.id] === undefined) return;

    // Recompute questions with current answers (handles dynamic 8Q item 3.1 insertion cleanly)
    const liveQuestions = getQuestionsForDimension(activeDimension, answers);
    if (safeIndex < liveQuestions.length - 1) {
      setCurrentIndex(safeIndex + 1);
      return;
    }

    // Mode B: Quick-Check single dimension finished
    if (!isClinicalPathway && dimension) {
      onComplete(calculateAssessmentResult(answers, [dimension]));
      return;
    }

    // Mode A: Clinical Pathway step finished -> compute next step via getNextClinicalStep
    const state: PathwayState = {
      twoQPositiveCount: calculateRawScore(answers, 'q2'),
      nineQScore: calculateRawScore(answers, 'q9'),
      nineQItem9Score: answers['q9_9'] ?? 0,
      eightQScore: calculateRawScore(answers, 'q8'),
      st5Score: calculateRawScore(answers, 'st5'),
    };

    const decision = getNextClinicalStep(pathwayStep, state);

    // Mandatory Safety Trigger: Immediate Alert Modal before moving on (do NOT wait for ST-5!)
    if (decision.triggerUrgentSafetyCard && (pathwayStep === '9Q' || pathwayStep === '8Q')) {
      setSafetyModal({
        sourceStep: pathwayStep,
        nextStep: decision.nextStep,
        reason: decision.reason,
        eightQScore: state.eightQScore,
        nineQItem9Score: state.nineQItem9Score,
      });
      return;
    }

    advanceToStep(decision.nextStep, answers);
  }, [
    activeDimension,
    advanceToStep,
    answers,
    currentQ,
    dimension,
    isClinicalPathway,
    onComplete,
    pathwayStep,
    safeIndex,
  ]);

  const handlePrev = useCallback(() => {
    if (safeIndex > 0) {
      setCurrentIndex(safeIndex - 1);
      return;
    }

    if (isClinicalPathway && stepHistory.length > 1) {
      const prevHistory = stepHistory.slice(0, -1);
      const prevStep = prevHistory[prevHistory.length - 1];
      const prevQs = getQuestionsForDimension(STEP_TO_DIMENSION[prevStep], answers);
      setStepHistory(prevHistory);
      setPathwayStep(prevStep);
      setCurrentIndex(Math.max(0, prevQs.length - 1));
      return;
    }

    if (Object.keys(answers).length > 0) {
      setShowExitConfirm(true);
    } else {
      onBack();
    }
  }, [answers, isClinicalPathway, onBack, safeIndex, stepHistory]);

  const handleRequestExit = () => {
    if (Object.keys(answers).length > 0) {
      setShowExitConfirm(true);
    } else {
      onBack();
    }
  };

  const handleUrgentBookNow = useCallback(() => {
    const dims = isClinicalPathway ? getCompletedClinicalDims(true) : [activeDimension];
    const partialResult = calculateAssessmentResult(answers, dims);
    setSafetyModal(null);
    if (onBookDirect) {
      onBookDirect(partialResult);
    } else {
      onComplete(partialResult);
    }
  }, [activeDimension, answers, getCompletedClinicalDims, isClinicalPathway, onBookDirect, onComplete]);

  const handleContinueAfterSafety = useCallback(() => {
    if (!safetyModal) return;
    const targetNext = safetyModal.nextStep;
    setSafetyModal(null);
    advanceToStep(targetNext, answers);
  }, [advanceToStep, answers, safetyModal]);

  // Keyboard shortcuts (1-6 choose option, Enter for next)
  useEffect(() => {
    if (!currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (safetyModal) return;
      if (showExitConfirm) {
        if (e.key === 'Escape') setShowExitConfirm(false);
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= currentQ.options.length) {
        handleSelectOption(currentQ.options[num - 1].score);
      } else if (e.key === 'Enter' && selectedScore !== undefined) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQ, handleNext, handleSelectOption, safetyModal, selectedScore, showExitConfirm]);

  // Real-time Safety Banner escalation on sensitive items (9Q Item 9 >= 1 or any 8Q positive)
  const liveEightQScore = useMemo(() => calculateRawScore(answers, 'q8'), [answers]);
  const isNineQItem9Triggered = (answers['q9_9'] ?? 0) >= 1;
  const showImmediateSafetyBanner =
    Boolean(currentQ?.isSensitive) ||
    isNineQItem9Triggered ||
    (pathwayStep === '8Q' && liveEightQScore >= 1);
  const isEscalatedRiskBanner =
    isNineQItem9Triggered || (pathwayStep === '8Q' && liveEightQScore >= 1);

  // Determine step status for the 4-pill Clinical Pathway stepper
  const getStepStatus = (step: Exclude<PathwayStep, 'SUMMARY'>) => {
    if (step === pathwayStep) return 'current';
    const currentOrderIdx = PATHWAY_STEPS_ORDER.indexOf(pathwayStep);
    const stepOrderIdx = PATHWAY_STEPS_ORDER.indexOf(step);
    if (stepHistory.includes(step) && stepOrderIdx < currentOrderIdx) return 'done';
    if (stepOrderIdx < currentOrderIdx && !stepHistory.includes(step)) return 'skipped';
    return 'upcoming';
  };

  const nextButtonLabel = () => {
    const isLastInStep = safeIndex === questions.length - 1;
    if (!isLastInStep) return t('ข้อถัดไป', 'Next');
    if (!isClinicalPathway) return t('ดูการ์ดสรุปผล', 'View Summary Card');
    if (pathwayStep === 'ST5') return t('ดูการ์ดสรุปผลรวม', 'View Full Summary');
    if (pathwayStep === '2Q') {
      return calculateRawScore(answers, 'q2') >= 1
        ? t('ไปประเมิน 9Q ต่อ', 'Continue to 9Q')
        : t('ข้ามไปวัดความเครียด ST-5', 'Proceed to ST-5 Stress');
    }
    if (pathwayStep === '9Q') {
      const s9 = calculateRawScore(answers, 'q9');
      const i9 = answers['q9_9'] ?? 0;
      return s9 >= 7 || i9 >= 1
        ? t('ไปประเมิน 8Q ต่อ', 'Continue to 8Q')
        : t('ข้ามไปวัดความเครียด ST-5', 'Proceed to ST-5 Stress');
    }
    return t('ไปวัดความเครียด ST-5', 'Proceed to ST-5 Stress');
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 pb-28 lg:pb-16 pt-2 space-y-5">
      {/* 1. Top Color-Blocked Banner Header + 4-Step Clinical Pathway Stepper */}
      <div
        className={`rounded-squircle-lg dot-texture-light text-white p-5 sm:p-6 shadow-card-clean space-y-4 transition-colors duration-300 ${theme.bannerBg}`}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="ย้อนกลับ"
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-white" />
          </button>

          <div className="text-center min-w-0">
            <span className="inline-block px-3 py-0.5 rounded-full bg-k-ink text-white text-[10px] font-extrabold mb-1">
              {isClinicalPathway
                ? t(
                    'คัดกรองมาตรฐานกรมสุขภาพจิต • 2Q → 9Q → 8Q → ST-5',
                    'Standard Clinical Screening • 2Q → 9Q → 8Q → ST-5'
                  )
                : isEn
                  ? `Focused Check-up • ${DIMENSIONS_INFO[activeDimension].name}`
                  : `ตรวจด่วนเฉพาะด้าน • ${DIMENSIONS_INFO[activeDimension].name}`}
            </span>
            <h1 className="text-base sm:text-lg font-extrabold leading-tight">
              {currentQ?.dimensionName}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleRequestExit}
            className="px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-xs font-bold transition-colors shrink-0"
          >
            {t('ออก', 'Exit')}
          </button>
        </div>

        {/* 4-Step Clinical Pathway Progress Pills */}
        {isClinicalPathway && (
          <div className="grid grid-cols-4 gap-1.5">
            {(['2Q', '9Q', '8Q', 'ST5'] as const).map((st) => {
              const status = getStepStatus(st);
              return (
                <div
                  key={st}
                  className={`py-1.5 px-2 rounded-xl text-center text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all ${
                    status === 'current'
                      ? 'bg-k-ink text-white shadow-sm'
                      : status === 'done'
                        ? 'bg-white text-k-mint-deep'
                        : status === 'skipped'
                          ? 'bg-white/15 text-white/60 line-through'
                          : 'bg-white/20 text-white/85'
                  }`}
                >
                  {status === 'done' && <Check className="w-3 h-3 shrink-0" />}
                  <span>{STEP_LABELS[st]}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Question Progress Track */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-white/95">
            <span>
              {isEn
                ? `Question ${safeIndex + 1} of ${questions.length}`
                : `ข้อที่ ${safeIndex + 1} จาก ${questions.length}`}
            </span>
            <span>{progressPercent}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/30 overflow-hidden">
            <div
              className="h-full bg-k-ink rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. Nong Fuku Companion Guidance Strip */}
      <div className="bg-white/90 rounded-2xl p-3.5 sm:p-4 border border-k-border flex items-center gap-3.5 shadow-xs">
        <Mascot mood={theme.mood} size={66} animate={false} />
        <p className="text-xs sm:text-sm text-k-slate font-medium leading-relaxed">{theme.hint}</p>
      </div>

      {/* 3. Inline Immediate Safety Support Banner (Mandatory on 9Q Item 9 & 8Q) */}
      {showImmediateSafetyBanner && (
        <div
          className={`rounded-2xl p-4 border-2 space-y-3 animate-fadeIn ${
            isEscalatedRiskBanner
              ? 'bg-k-coral-soft border-k-coral shadow-card-clean'
              : 'bg-k-coral-soft/85 border-k-coral/40'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-k-coral text-white flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <h3 className="text-xs sm:text-sm font-extrabold text-k-coral-deep">
                {isEscalatedRiskBanner
                  ? 'เราเป็นห่วงคุณมากนะครับ — ช่องทางช่วยเหลือพร้อมคุยทันที'
                  : 'หากตอนนี้คุณกำลังรู้สึกหนักหนาจนรับไม่ไหว'}
              </h3>
              <p className="text-xs text-k-slate leading-relaxed font-medium">
                คุณไม่ต้องเผชิญเรื่องนี้เพียงลำพัง มีผู้เชี่ยวชาญรับฟังอย่างปลอดภัยและเป็นความลับตลอด 24 ชม. หรือกดนัดหมายศูนย์ศุภรได้ทันทีโดยไม่ต้องรอทำจบครับ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="tel:1323"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-k-coral text-white text-xs font-extrabold hover:bg-k-coral-deep transition-colors shadow-xs"
            >
              <Phone className="w-3.5 h-3.5" /> โทรสายด่วน 1323 (ฟรี 24 ชม.)
            </a>
            <a
              href="tel:0639467477"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-k-coral text-k-coral-deep text-xs font-extrabold hover:bg-k-coral-soft transition-colors"
            >
              <Building className="w-3.5 h-3.5" /> ศูนย์ศุภร 063-946-7477
            </a>
            <a
              href="tel:0639467988"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-k-coral text-k-coral-deep text-xs font-extrabold hover:bg-k-coral-soft transition-colors"
            >
              <Phone className="w-3.5 h-3.5" /> 063-946-7988
            </a>
            <button
              type="button"
              onClick={handleUrgentBookNow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-k-blue text-white text-xs font-extrabold hover:bg-k-blue-deep transition-colors"
            >
              <Calendar className="w-3.5 h-3.5" /> นัดหมายศูนย์ศุภรทันที
            </button>
          </div>
        </div>
      )}

      {/* 4. Question Card */}
      {currentQ && (
        <div
          key={currentQ.id}
          className="bg-white rounded-squircle-lg p-6 sm:p-7 border-2 border-k-border shadow-card-clean space-y-4 animate-fadeIn"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold ${theme.badgeText}`}>
              {DIMENSIONS_INFO[activeDimension].name} • คำถามข้อที่ {safeIndex + 1}
            </span>
            {currentQ.timeframe && (
              <span className="text-[11px] font-bold text-k-muted bg-k-surface px-2.5 py-1 rounded-full">
                {currentQ.timeframe}
              </span>
            )}
          </div>

          <h2 className="text-lg sm:text-xl font-extrabold text-k-ink leading-snug">
            {currentQ.text}
          </h2>

          <div
            className={`grid gap-2.5 pt-2 ${
              currentQ.options.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {currentQ.options.map((opt, idx) => {
              const isSelected = selectedScore === opt.score;
              return (
                <button
                  key={`${currentQ.id}-${opt.score}-${idx}`}
                  type="button"
                  onClick={() => handleSelectOption(opt.score)}
                  aria-pressed={isSelected}
                  className={`w-full p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-2 active:scale-[0.98] ${
                    isSelected
                      ? 'bg-k-ink border-k-ink text-white shadow-cta-dark font-bold'
                      : 'bg-k-surface/70 border-k-border text-k-ink hover:border-k-ink/40 hover:bg-white font-semibold'
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-xs sm:text-sm leading-snug">
                    <span
                      className={`hidden sm:inline-flex w-5 h-5 rounded-md text-[10px] font-extrabold items-center justify-center shrink-0 ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-white text-k-muted border border-k-border'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span>{opt.label}</span>
                  </span>
                  {isSelected ? (
                    <CheckCircle2 className="w-5 h-5 text-k-mint shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-k-border shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Navigation Controls */}
      <div className="flex items-center gap-3 pt-1">
        <Button variant="subtle" size="lg" onClick={handlePrev} className="w-1/3">
          ก่อนหน้า
        </Button>
        <Button
          variant="primary"
          size="lg"
          onClick={handleNext}
          disabled={selectedScore === undefined}
          className="w-2/3"
        >
          {safeIndex === questions.length - 1 &&
          (!isClinicalPathway || pathwayStep === 'ST5') ? (
            <>
              <Sparkles className="w-4 h-4 shrink-0" /> {nextButtonLabel()}
            </>
          ) : (
            <>
              <span>{nextButtonLabel()}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </>
          )}
        </Button>
      </div>

      {/* Mandatory Clinical Disclaimer */}
      <p className="text-[11px] text-center text-k-muted flex items-center justify-center gap-1.5 leading-relaxed">
        <ShieldCheck className="w-3.5 h-3.5 text-k-mint-deep shrink-0" />
        <span>{CLINICAL_DISCLAIMER} • ประมวลผลบนอุปกรณ์ของคุณ 100%</span>
      </p>

      {/* ===================================================================== */}
      {/* IMMEDIATE URGENT SAFETY TRIGGER MODAL (9Q Item 9 >= 1 or 8Q >= 1)     */}
      {/* ===================================================================== */}
      {safetyModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="safety-trigger-title"
          className="fixed inset-0 z-[60] !mt-0 bg-k-ink/65 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-squircle-lg max-w-md w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl border-2 border-k-coral/50 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="shrink-0">
                <Mascot mood="sad" size={78} animate={false} />
              </div>
              <div className="space-y-1 min-w-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-k-coral text-white text-[10px] font-extrabold">
                  <AlertTriangle className="w-3 h-3" /> ช่องทางดูแลช่วยเหลือเร่งด่วน
                </span>
                <h3 id="safety-trigger-title" className="text-base sm:text-lg font-extrabold text-k-ink leading-snug">
                  น้องฟุกุและทีมผู้เชี่ยวชาญพร้อมรับฟังคุณทันทีนะครับ
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-k-slate leading-relaxed font-medium bg-k-coral-soft/75 border border-k-coral/30 rounded-2xl p-3.5">
              {safetyModal.sourceStep === '9Q'
                ? 'จากคำตอบในแบบประเมิน 9Q ข้อที่ 9 คุณอาจกำลังแบกรับความรู้สึกที่หนักหนามากในตอนนี้ คุณไม่จำเป็นต้องผ่านมันไปคนเดียว สามารถติดต่อพูดคุยกับผู้เชี่ยวชาญได้ทันที หรือประเมินต่อในขั้นตอน 8Q เพื่อให้ศูนย์ศุภรดูแลได้อย่างตรงจุดครับ'
                : 'จากผลแบบประเมิน 8Q เราห่วงใยความปลอดภัยของคุณมากนะครับ สามารถโทรปรึกษาสายด่วน 1323 หรือติดต่อนัดหมายศูนย์ศุภรได้ทันทีโดยไม่ต้องรอทำแบบประเมินความเครียด ST-5 จบก่อนก็ได้ครับ'}
            </p>

            {/* Primary Emergency Hotline + Clinic Actions */}
            <div className="space-y-2.5">
              <a
                href="tel:1323"
                className="w-full py-3 px-4 rounded-2xl bg-k-coral text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm hover:bg-k-coral-deep active:scale-[0.98] transition-all"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>โทรสายด่วนสุขภาพจิต 1323 (ฟรี 24 ชม.)</span>
              </a>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href="tel:0639467477"
                  className="py-2.5 px-3.5 rounded-2xl bg-k-coral-soft border-2 border-k-coral/35 text-k-coral-deep text-xs font-extrabold flex items-center justify-center gap-1.5 hover:bg-k-coral-soft/80 transition-colors"
                >
                  <Building className="w-4 h-4 shrink-0" />
                  <span>063-946-7477</span>
                </a>

                <a
                  href="tel:0639467988"
                  className="py-2.5 px-3.5 rounded-2xl bg-k-coral-soft border-2 border-k-coral/35 text-k-coral-deep text-xs font-extrabold flex items-center justify-center gap-1.5 hover:bg-k-coral-soft/80 transition-colors"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>063-946-7988</span>
                </a>
              </div>

              <button
                type="button"
                onClick={handleUrgentBookNow}
                className="w-full py-2.5 px-3.5 rounded-2xl bg-k-blue text-white text-xs font-extrabold flex items-center justify-center gap-1.5 hover:bg-k-blue-deep transition-colors"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>นัดหมายศูนย์ศุภรทันที</span>
              </button>

              <div className="flex items-start gap-1.5 text-[11px] text-k-slate bg-k-surface rounded-xl px-3 py-2 border border-k-border">
                <MapPin className="w-3.5 h-3.5 text-k-blue shrink-0 mt-0.5" />
                <a
                  href={CLINIC_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold hover:text-k-blue hover:underline leading-snug"
                >
                  ศูนย์ศุภร ม.นวมินทราธิราช ชั้น B3 อาคารทีปังกรรัศมีโชติ (ความลับ 100% • ฟรีเมื่อย้ายสิทธิมา รพ.วชิระ)
                </a>
              </div>
            </div>

            {/* Continue Clinical Pathway Button */}
            <div className="pt-2 border-t border-k-border space-y-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                fullWidth
                onClick={handleContinueAfterSafety}
              >
                <span>
                  รับทราบ — ทำขั้นตอนถัดไป (
                  {safetyModal.nextStep === '8Q' ? 'ประเมิน 8Q' : 'วัดความเครียด ST-5'})
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Button>
              <p className="text-[10px] text-center text-k-muted leading-relaxed">
                {CLINICAL_DISCLAIMER}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Safe Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 !mt-0 bg-k-ink/55 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setShowExitConfirm(false)}
        >
          <div
            className="bg-white rounded-squircle-lg max-w-sm w-full p-6 space-y-4 shadow-2xl border border-k-border relative animate-scaleIn"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowExitConfirm(false)}
              aria-label="ปิดหน้าต่าง"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-k-surface flex items-center justify-center text-k-muted hover:text-k-ink"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1.5 pt-1">
              <h3 className="text-base font-extrabold text-k-ink">ต้องการออกจากแบบประเมินหรือไม่?</h3>
              <p className="text-xs text-k-slate leading-relaxed">
                คำตอบที่คุณเลือกไว้จะไม่ถูกบันทึกไว้ เพื่อรักษาความเป็นส่วนตัวสูงสุดครับ
              </p>
            </div>

            <div className="flex gap-2.5 pt-1">
              <Button variant="primary" size="md" onClick={() => setShowExitConfirm(false)} className="flex-1">
                ทำต่อให้เสร็จ
              </Button>
              <Button variant="subtle" size="md" onClick={onBack} className="flex-1 text-k-coral">
                ออกกลับหน้าแรก
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
