import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DimensionKey,
  DIMENSIONS_INFO,
  SMART_STAGE1_QUESTIONS,
  getQuestionsForDimension,
  getQuestionsForDimensions,
  calculateRawScore,
  calculateAssessmentResult,
} from '../data/assessments';
import { evaluateStage1, SmartCheckDecision } from '../utils/smartCheck';
import { AssessmentResult } from '../types/assessment';
import { Mascot, MascotColor } from '../components/Mascot';
import { Button } from '../components/Button';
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
  BatteryCharging,
  MessageCircleHeart,
  Info,
} from 'lucide-react';

interface AssessmentScreenProps {
  dimension?: DimensionKey;
  onComplete: (result: AssessmentResult) => void;
  onBookDirect?: (partialResult: AssessmentResult) => void;
  onBack: () => void;
}

type SmartStage = 'stage1' | 'stage1_branch' | 'stage2';

const DIM_THEME: Record<
  DimensionKey,
  { color: MascotColor; badgeText: string; hint: string }
> = {
  who5: {
    color: 'mint',
    badgeText: 'bg-k-mint-soft text-k-mint-deep',
    hint: 'เริ่มอุ่นเครื่องด้วย 5 ข้อเชิงบวก สำรวจความสดชื่นและพลังใจในช่วง 2 สัปดาห์ที่ผ่านมาครับ',
  },
  st5: {
    color: 'yellow',
    badgeText: 'bg-k-yellow-soft text-k-yellow-deep',
    hint: 'นึกถึงอาการความเครียดในช่วง 2–4 สัปดาห์ที่ผ่านมา แล้วเลือกข้อที่ตรงใจที่สุดได้เลยครับ',
  },
  cbi: {
    color: 'coral',
    badgeText: 'bg-k-coral-soft text-k-coral',
    hint: 'เจาะลึกความเหนื่อยล้าสะสมจากการเรียนหรือการทำงาน ไม่มีคำตอบถูกหรือผิดนะครับ',
  },
  gad7: {
    color: 'blue',
    badgeText: 'bg-k-blue-soft text-k-blue',
    hint: 'เจาะลึกความวิตกกังวลในช่วง 2 สัปดาห์ที่ผ่านมา ใกล้เสร็จแล้ว อีกนิดเดียวนะครับ',
  },
};

export function AssessmentScreen({
  dimension,
  onComplete,
  onBookDirect,
  onBack,
}: AssessmentScreenProps) {
  const isSmartCheck = !dimension;

  const [stage, setStage] = useState<SmartStage>('stage1');
  const [stage2Dims, setStage2Dims] = useState<DimensionKey[]>([]);
  const [stage1Decision, setStage1Decision] = useState<SmartCheckDecision | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const questions = useMemo(() => {
    if (!isSmartCheck && dimension) {
      return getQuestionsForDimension(dimension);
    }
    if (stage === 'stage2') {
      return getQuestionsForDimensions(stage2Dims);
    }
    return SMART_STAGE1_QUESTIONS;
  }, [dimension, isSmartCheck, stage, stage2Dims]);

  const currentQ = questions[currentIndex] ?? questions[0];
  const selectedScore = currentQ ? answers[currentQ.id] : undefined;
  const progressPercent = Math.round(((currentIndex + 1) / Math.max(1, questions.length)) * 100);
  const theme = DIM_THEME[currentQ.dimension];

  const handleSelectOption = useCallback(
    (score: number) => {
      setAnswers((prev) => ({
        ...prev,
        [currentQ.id]: score,
      }));
    },
    [currentQ.id]
  );

  const startStage2 = useCallback((dims: DimensionKey[]) => {
    setStage2Dims(dims);
    setStage('stage2');
    setCurrentIndex(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const finishWithStage1Only = useCallback(() => {
    const result = calculateAssessmentResult(answers, ['who5', 'st5']);
    onComplete(result);
  }, [answers, onComplete]);

  const handleUrgentBookDirect = useCallback(() => {
    const result = calculateAssessmentResult(answers, ['who5', 'st5']);
    if (onBookDirect) {
      onBookDirect(result);
    } else {
      onComplete(result);
    }
  }, [answers, onBookDirect, onComplete]);

  const handleNext = useCallback(() => {
    if (answers[currentQ.id] === undefined) return;

    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1);
      return;
    }

    // End of Single-Dimension direct check
    if (!isSmartCheck && dimension) {
      onComplete(calculateAssessmentResult(answers, [dimension]));
      return;
    }

    // End of Smart Check Stage 1 (WHO-5 + ST-5) -> Evaluate 2-Stage Triage!
    if (stage === 'stage1') {
      const who5Score = calculateRawScore(answers, 'who5');
      const st5Score = calculateRawScore(answers, 'st5');
      const decision = evaluateStage1({ who5Score, st5Score });

      // GREEN group: Complete immediately without asking Stage 2!
      if (!decision.shouldSuggestStage2) {
        onComplete(calculateAssessmentResult(answers, ['who5', 'st5']));
        return;
      }

      // YELLOW or RED: Present optional Stage 2 branching card
      setStage1Decision(decision);
      setStage('stage1_branch');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // End of Smart Check Stage 2 -> Unified Summary Card with all completed dimensions
    const completedDims: DimensionKey[] = ['who5', 'st5', ...stage2Dims];
    onComplete(calculateAssessmentResult(answers, completedDims));
  }, [
    answers,
    currentIndex,
    currentQ.id,
    dimension,
    isSmartCheck,
    onComplete,
    questions.length,
    stage,
    stage2Dims,
  ]);

  const handlePrev = useCallback(() => {
    if (stage === 'stage1_branch') {
      setStage('stage1');
      setCurrentIndex(SMART_STAGE1_QUESTIONS.length - 1);
      return;
    }
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    } else if (stage === 'stage2') {
      setStage('stage1_branch');
    } else if (Object.keys(answers).length > 0) {
      setShowExitConfirm(true);
    } else {
      onBack();
    }
  }, [answers, currentIndex, onBack, stage]);

  const handleRequestExit = () => {
    if (Object.keys(answers).length > 0) {
      setShowExitConfirm(true);
    } else {
      onBack();
    }
  };

  // Keyboard shortcuts (1-6 to choose option, Enter for next)
  useEffect(() => {
    if (stage === 'stage1_branch') return;
    const onKeyDown = (e: KeyboardEvent) => {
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
  }, [currentQ.options, handleNext, handleSelectOption, selectedScore, showExitConfirm, stage]);

  // =========================================================================
  // STAGE 1 -> STAGE 2 OPTIONAL BRANCHING INTERSTITIAL (YELLOW / RED)
  // =========================================================================
  if (isSmartCheck && stage === 'stage1_branch' && stage1Decision) {
    const who5Score = calculateRawScore(answers, 'who5');
    const st5Score = calculateRawScore(answers, 'st5');
    const isRed = stage1Decision.level === 'RED';

    return (
      <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 pb-28 lg:pb-16 pt-2 space-y-5 animate-fadeIn">
        {/* Top Color-Blocked Triage Header */}
        <div
          className={`rounded-squircle-lg dot-texture-light p-6 sm:p-7 shadow-card-clean space-y-4 ${
            isRed ? 'bg-k-coral text-white' : 'bg-k-yellow text-k-ink'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="กลับไปทบทวนคำตอบ"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                isRed ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-black/10 hover:bg-black/15 text-k-ink'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-k-ink text-white text-[11px] font-extrabold">
              <Check className="w-3.5 h-3.5 text-k-mint" /> Smart Check • จบช่วงที่ 1 แล้ว
            </span>

            <button
              type="button"
              onClick={handleRequestExit}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                isRed ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-black/10 hover:bg-black/15 text-k-ink'
              }`}
            >
              ออก
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
            <Mascot color={isRed ? 'coral' : 'yellow'} size={86} animate={false} />
            <div className="space-y-1.5 flex-1">
              <h1 className="text-xl sm:text-2xl font-extrabold leading-snug">
                {stage1Decision.headline}
              </h1>
              <p
                className={`text-xs sm:text-sm font-medium leading-relaxed ${
                  isRed ? 'text-white/95' : 'text-k-ink/85'
                }`}
              >
                {stage1Decision.subtext}
              </p>
            </div>
          </div>

          {/* Stage 1 Quick Score Pills */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-2xl bg-white/95 text-k-ink p-3 flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[10px] font-extrabold text-k-muted block">WHO-5 สุขภาวะใจ</span>
                <span className="text-sm font-extrabold tabular-nums">{who5Score} / 25 คะแนน</span>
              </div>
              <span
                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                  who5Score >= 13 ? 'bg-k-mint-soft text-k-mint-deep' : 'bg-k-coral-soft text-k-coral-deep'
                }`}
              >
                {who5Score >= 13 ? 'ปกติ' : 'ควรดูแล'}
              </span>
            </div>

            <div className="rounded-2xl bg-white/95 text-k-ink p-3 flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[10px] font-extrabold text-k-muted block">ST-5 ความเครียด</span>
                <span className="text-sm font-extrabold tabular-nums">{st5Score} / 15 คะแนน</span>
              </div>
              <span
                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                  st5Score <= 4
                    ? 'bg-k-mint-soft text-k-mint-deep'
                    : st5Score <= 7
                      ? 'bg-k-yellow-soft text-k-yellow-deep'
                      : 'bg-k-coral-soft text-k-coral-deep'
                }`}
              >
                {st5Score <= 4 ? 'ปกติ' : st5Score <= 7 ? 'ปานกลาง' : 'สูง'}
              </span>
            </div>
          </div>
        </div>

        {/* RED Triage Priority Bridge: Immediate Supara Center + 1323 Care */}
        {stage1Decision.showUrgentCareBridge && (
          <div className="bg-k-coral-soft rounded-squircle-lg p-5 border-2 border-k-coral/40 shadow-card-clean space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-k-coral text-white flex items-center justify-center shrink-0">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm sm:text-base font-extrabold text-k-coral-deep">
                  แนะนำช่องทางดูแลใจเป็นอันดับแรก
                </h2>
                <p className="text-xs text-k-slate leading-relaxed font-medium">
                  คุณสามารถนัดพบนักจิตวิทยาศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ (ฟรีและเป็นความลับ 100%) หรือโทรสายด่วน 1323 ได้ทันทีโดยไม่ต้องทำแบบทดสอบต่อก็ได้ครับ
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <Button variant="blue" size="lg" onClick={handleUrgentBookDirect} className="flex-1">
                <Calendar className="w-4 h-4" /> นัดหมายศูนย์ศุภระเลย
              </Button>
              <a
                href="tel:1323"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-k-coral text-white text-sm font-extrabold hover:bg-k-coral-deep transition-colors"
              >
                <Phone className="w-4 h-4" /> โทร 1323 (24 ชม.)
              </a>
            </div>
          </div>
        )}

        {/* Optional Stage 2 Deep-Dive Selection (Never Forced!) */}
        <div className="bg-white rounded-squircle-lg p-5 sm:p-6 border-2 border-k-border shadow-card-clean space-y-4">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-k-blue-soft text-k-blue-deep text-[11px] font-extrabold">
              ทางเลือกเพิ่มเติม (ไม่บังคับ)
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-k-ink">
              อยากเช็กเจาะลึกต้นตอเพิ่มเติมก่อนดูผลรวมไหมครับ?
            </h2>
            <p className="text-xs text-k-slate leading-relaxed">
              เลือกเจาะลึกด้านที่ตรงกับใจตอนนี้ หรือกดข้ามเพื่อรับการ์ดสรุปผลจากช่วงที่ 1 ได้เลย
            </p>
          </div>

          {/* Primary Stage 2 Button: Both CBI + GAD-7 */}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => startStage2(['cbi', 'gad7'])}
            className="justify-between px-6"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>เช็กเจาะลึกต่อทั้ง CBI + GAD-7 (~2 นาที)</span>
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Button>

          {/* Individual Optional Branch Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => startStage2(['cbi'])}
              className="p-4 rounded-2xl bg-k-surface border-2 border-k-border hover:border-k-coral text-left transition-all flex items-start gap-3 active:scale-[0.99]"
            >
              <div className="w-10 h-10 rounded-xl bg-k-coral-soft text-k-coral flex items-center justify-center shrink-0">
                <BatteryCharging className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-extrabold text-k-ink block">
                  เช็กภาวะหมดไฟ (CBI)
                </span>
                <span className="text-[11px] text-k-muted block mt-0.5">
                  6 ข้อ · 1 นาที — เหนื่อยล้าจากการเรียน/งาน
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => startStage2(['gad7'])}
              className="p-4 rounded-2xl bg-k-surface border-2 border-k-border hover:border-k-blue text-left transition-all flex items-start gap-3 active:scale-[0.99]"
            >
              <div className="w-10 h-10 rounded-xl bg-k-blue-soft text-k-blue flex items-center justify-center shrink-0">
                <MessageCircleHeart className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-extrabold text-k-ink block">
                  เช็กความวิตกกังวล (GAD-7)
                </span>
                <span className="text-[11px] text-k-muted block mt-0.5">
                  7 ข้อ · 1.5 นาที — คิดวน หยุดกังวลไม่ได้
                </span>
              </div>
            </button>
          </div>

          {/* Mandatory Non-Forced Skip Option */}
          <div className="pt-2 border-t border-k-border flex flex-col sm:flex-row items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="md"
              fullWidth
              onClick={finishWithStage1Only}
            >
              <span>ข้ามไปดูผลสรุปเลย (จากช่วงที่ 1)</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Clinical Ethics & Safety Guardrail */}
        <p className="text-[11px] text-center text-k-muted flex items-center justify-center gap-1.5 leading-relaxed">
          <Info className="w-3.5 h-3.5 text-k-blue shrink-0" />
          <span>เป็นการประเมินสุขภาวะเบื้องต้น ไม่ใช่การวินิจฉัยทางการแพทย์ • ประมวลผลบนอุปกรณ์ของคุณ 100%</span>
        </p>
      </div>
    );
  }

  // =========================================================================
  // QUESTION VIEW (Stage 1 / Stage 2 / Single Dimension)
  // =========================================================================
  const isSensitiveItem = currentQ.id === 'st5_5' || currentQ.id === 'cbi_3';
  const activeStepPills: DimensionKey[] = isSmartCheck
    ? stage === 'stage1'
      ? ['who5', 'st5']
      : ['who5', 'st5', ...stage2Dims]
    : [];

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 pb-28 lg:pb-16 pt-2 space-y-5">
      {/* Top Color-Blocked Banner Header */}
      <div
        className={`rounded-squircle-lg dot-texture-light text-white p-5 sm:p-6 shadow-card-clean space-y-4 ${
          stage === 'stage2' ? 'bg-k-coral' : 'bg-k-mint'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="ย้อนกลับ"
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-white" />
          </button>

          <div className="text-center">
            <span className="inline-block px-3 py-0.5 rounded-full bg-k-ink text-white text-[10px] font-extrabold mb-1">
              {!isSmartCheck && dimension
                ? `ตรวจเฉพาะด้าน • ${DIMENSIONS_INFO[dimension].name}`
                : stage === 'stage1'
                  ? 'Smart Check ช่วงที่ 1 • คัดกรองภาพรวม (1 นาที)'
                  : 'Smart Check ช่วงที่ 2 • เจาะลึกต้นตอ'}
            </span>
            <h1 className="text-base sm:text-lg font-extrabold leading-tight">
              {currentQ.dimensionName}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleRequestExit}
            className="px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-xs font-bold transition-colors"
          >
            ออก
          </button>
        </div>

        {/* Dynamic Smart Check Dimension Pills */}
        {isSmartCheck && activeStepPills.length > 0 && (
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${activeStepPills.length}, minmax(0, 1fr))` }}
          >
            {activeStepPills.map((dk) => {
              const dimQs = getQuestionsForDimension(dk);
              const isDone =
                dimQs.every((q) => answers[q.id] !== undefined) && currentQ.dimension !== dk;
              const isCurr = currentQ.dimension === dk;
              return (
                <div
                  key={dk}
                  className={`py-1.5 px-2 rounded-xl text-center text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all ${
                    isCurr
                      ? 'bg-k-ink text-white shadow-sm'
                      : isDone
                        ? 'bg-white text-k-mint-deep'
                        : 'bg-white/20 text-white/85'
                  }`}
                >
                  {isDone && <Check className="w-3 h-3 shrink-0" />}
                  <span>{DIMENSIONS_INFO[dk].name}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Progress Track */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-white/95">
            <span>
              ข้อที่ {currentIndex + 1} จาก {questions.length}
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

      {/* Mascot Companion Thought Strip */}
      <div className="bg-k-surface rounded-2xl p-3.5 sm:p-4 border border-k-border flex items-center gap-3.5">
        <Mascot color={theme.color} size={66} />
        <p className="text-xs sm:text-sm text-k-slate font-medium leading-relaxed">{theme.hint}</p>
      </div>

      {/* Sensitive Item Gentle Reassurance Card */}
      {isSensitiveItem && (
        <div className="bg-k-coral-soft border-2 border-k-coral/35 rounded-2xl p-4 space-y-2.5 animate-fadeIn">
          <div className="flex items-start gap-2.5">
            <HeartHandshake className="w-5 h-5 text-k-coral shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-k-ink">
                หากตอนนี้คุณกำลังรู้สึกหนักหนาจนรับไม่ไหว
              </h3>
              <p className="text-xs text-k-slate mt-0.5 leading-relaxed">
                คุณไม่ต้องเผชิญเรื่องนี้คนเดียวนะครับ มีผู้เชี่ยวชาญพร้อมรับฟังคุณอย่างปลอดภัยตลอด 24 ชั่วโมง
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="tel:1323"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-k-coral text-white text-xs font-bold hover:bg-k-coral-deep transition-colors"
            >
              <Phone className="w-3.5 h-3.5" /> โทรสายด่วน 1323 (ฟรี 24 ชม.)
            </a>
            <a
              href="tel:022443000"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-k-coral text-k-coral text-xs font-bold hover:bg-k-coral-soft transition-colors"
            >
              <Building className="w-3.5 h-3.5" /> ศูนย์ศุภระ 02-244-3000
            </a>
          </div>
        </div>
      )}

      {/* Question Card */}
      <div
        key={currentQ.id}
        className="bg-white rounded-squircle-lg p-6 sm:p-7 border-2 border-k-border shadow-card-clean space-y-4 animate-fadeIn"
      >
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold ${theme.badgeText}`}>
          คำถามข้อที่ {currentIndex + 1}
        </span>
        <h2 className="text-lg sm:text-xl font-extrabold text-k-ink leading-snug">{currentQ.text}</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          {currentQ.options.map((opt, idx) => {
            const isSelected = selectedScore === opt.score;
            return (
              <button
                key={opt.score}
                type="button"
                onClick={() => handleSelectOption(opt.score)}
                aria-pressed={isSelected}
                className={`w-full p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-2 active:scale-[0.98] ${
                  isSelected
                    ? 'bg-k-ink border-k-ink text-white shadow-cta-dark font-bold'
                    : 'bg-k-surface/60 border-k-border text-k-ink hover:border-k-ink/40 hover:bg-white font-semibold'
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
                  <Circle className="w-5 h-5 text-gray-300 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigation Buttons */}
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
          {currentIndex === questions.length - 1 ? (
            isSmartCheck && stage === 'stage1' ? (
              <>
                <Sparkles className="w-4 h-4" /> ประเมินผลช่วงที่ 1
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> ดูการ์ดสรุปผลรวม
              </>
            )
          ) : (
            <>
              ข้อถัดไป <ArrowRight className="w-4 h-4" />
            </>
          )}
        </Button>
      </div>

      <p className="text-[11px] text-center text-k-muted flex items-center justify-center gap-1.5 leading-relaxed">
        <ShieldCheck className="w-3.5 h-3.5 text-k-mint-deep shrink-0" />
        <span>ประมวลผลบนอุปกรณ์ของคุณเท่านั้น • เป็นการประเมินเบื้องต้น ไม่ใช่การวินิจฉัยทางการแพทย์</span>
      </p>

      {/* Safe Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 bg-k-ink/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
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
