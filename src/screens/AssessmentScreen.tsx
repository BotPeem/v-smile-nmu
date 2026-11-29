import { useState } from 'react';
import { DimensionKey, getQuestionsForDimension, calculateAssessmentResult } from '../data/assessments';
import { AssessmentResult } from '../types/assessment';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import { ArrowLeft, CheckCircle2, Circle, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';

interface AssessmentScreenProps {
  dimension?: DimensionKey;
  onComplete: (result: AssessmentResult) => void;
  onBack: () => void;
}

export function AssessmentScreen({ dimension, onComplete, onBack }: AssessmentScreenProps) {
  const questions = getQuestionsForDimension(dimension);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const currentQ = questions[currentIndex];
  const selectedScore = answers[currentQ.id];
  const progressPercent = Math.round(((currentIndex + 1) / questions.length) * 100);

  const handleSelectOption = (score: number) => {
    setAnswers(prev => ({
      ...prev,
      [currentQ.id]: score
    }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      const finalResult = calculateAssessmentResult(answers, dimension);
      onComplete(finalResult);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else {
      onBack();
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col space-y-4 pb-24 lg:pb-10 pt-2 md:pt-5 px-4 md:px-6 animate-fadeIn">
      {/* 1. Header with back and exit */}
      <div className="flex items-center justify-between">
        <button 
          onClick={handlePrev}
          className="w-9 h-9 rounded-full bg-white dark:bg-v-night-surface border border-slate-200 dark:border-v-night-border flex items-center justify-center text-v-slate dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-v-night-elevated transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="text-center">
          <h2 className="text-sm md:text-base font-bold text-v-slate-dark dark:text-[#FFFBF2]">แบบประเมินสุขภาวะทางใจ</h2>
          <p className="text-[10px] md:text-xs text-v-slate-muted dark:text-slate-400">{currentQ.dimensionName}</p>
        </div>
        <button 
          onClick={onBack}
          className="text-xs text-v-slate-muted dark:text-slate-400 hover:text-v-rose dark:hover:text-rose-400 font-medium px-2 py-1"
        >
          ออก
        </button>
      </div>

      {/* 2. Step & Progress Tracker */}
      <div className="bg-white dark:bg-v-night-surface rounded-2xl p-3.5 md:p-4 border border-slate-100 dark:border-v-night-border shadow-card space-y-2 transition-colors">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-v-blue dark:text-sky-300">{currentQ.dimensionName}</span>
          <span className="text-v-slate-muted dark:text-slate-400 font-medium">ข้อที่ {currentIndex + 1} จาก {questions.length}</span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 bg-slate-100 dark:bg-v-night-elevated rounded-full overflow-hidden relative">
          <div 
            className="h-full bg-gradient-to-r from-v-blue to-[#38BDF8] dark:from-sky-500 dark:to-sky-300 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 3. Mascot Companion Speech Bubble */}
      <div className="flex items-center space-x-3 bg-gradient-to-r from-v-cream to-white dark:from-v-night-elevated dark:to-v-night-surface p-3 md:p-4 rounded-2xl border border-v-sky/40 dark:border-sky-400/20 shadow-sm transition-colors">
        <div className="shrink-0 -my-1">
          <Mascot state="listening" size={72} />
        </div>
        <div className="flex-1 bg-white dark:bg-v-night-bg/60 p-2.5 md:p-3 rounded-xl border border-slate-100 dark:border-v-night-border shadow-sm">
          <p className="text-xs md:text-sm text-v-slate dark:text-slate-200 leading-relaxed">
            ตอบตามความรู้สึกจริงในรอบ 2 สัปดาห์ได้เลยนะครับ ไม่มีถูกหรือผิด น้องคอยรับฟังอยู่ตรงนี้เสมอ
          </p>
        </div>
      </div>

      {/* 4. Question Card */}
      <div className="bg-white dark:bg-v-night-surface rounded-squircle p-5 md:p-6 border border-slate-100 dark:border-v-night-border shadow-cute dark:shadow-cute-night space-y-3 transition-colors">
        <div className="inline-block px-2.5 py-0.5 rounded-md bg-v-sky/40 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 text-[11px] font-bold">
          คำถามข้อที่ {currentIndex + 1}
        </div>
        <h3 className="text-base md:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug">
          {currentQ.text}
        </h3>
      </div>

      {/* 5. Radio Option Pills (Responsive 2-col on iPad/Desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {currentQ.options.map((opt) => {
          const isSelected = selectedScore === opt.score;
          return (
            <button
              key={opt.score}
              onClick={() => handleSelectOption(opt.score)}
              className={`w-full p-3.5 md:p-4 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between active:scale-[0.99] ${
                isSelected
                  ? 'bg-v-sky/30 dark:bg-sky-500/20 border-v-blue dark:border-sky-400 text-v-blue dark:text-sky-300 shadow-sm font-bold'
                  : 'bg-white dark:bg-v-night-surface border-slate-200 dark:border-v-night-border text-v-slate dark:text-slate-200 hover:border-slate-300 dark:hover:border-sky-400/40 font-medium'
              }`}
            >
              <span className="text-xs sm:text-sm leading-tight pr-2">{opt.label}</span>
              <div className="shrink-0">
                {isSelected ? (
                  <CheckCircle2 className="w-5 h-5 text-v-blue dark:text-sky-300 fill-v-blue/20 dark:fill-sky-400/20" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* 6. Navigation Buttons */}
      <div className="flex items-center space-x-2.5 pt-2">
        <Button
          variant="outline"
          size="md"
          onClick={handlePrev}
          className="w-1/3"
        >
          ก่อนหน้า
        </Button>

        <Button
          variant="primary"
          size="md"
          onClick={handleNext}
          disabled={selectedScore === undefined}
          className="w-2/3"
        >
          {currentIndex === questions.length - 1 ? (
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

      {/* 7. Bottom Privacy Note */}
      <p className="text-[10px] md:text-xs text-center text-v-slate-muted dark:text-slate-400 pt-1 flex items-center justify-center gap-1">
        <ShieldCheck className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300" /> ประมวลผลบนเบราว์เซอร์ของคุณทันที ไม่มีการบันทึกประวัติส่วนตัว
      </p>
    </div>
  );
}
