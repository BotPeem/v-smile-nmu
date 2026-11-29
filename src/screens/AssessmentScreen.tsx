import { useState } from 'react';
import { DimensionKey, getQuestionsForDimension, calculateAssessmentResult } from '../data/assessments';
import { AssessmentResult } from '../types/assessment';
import { Mascot } from '../components/Mascot';
import { Button } from '../components/Button';
import { ArrowLeft, CheckCircle2, Circle } from 'lucide-react';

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
      // Completed!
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
    <div className="w-full flex flex-col space-y-4 pb-20 pt-2 px-4 animate-fadeIn">
      {/* 1. Header with back and exit */}
      <div className="flex items-center justify-between">
        <button 
          onClick={handlePrev}
          className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-v-slate hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="text-center">
          <h2 className="text-sm font-bold text-v-slate-dark">แบบประเมินสุขภาพใจ</h2>
          <p className="text-[10px] text-v-slate-muted">{currentQ.dimensionName}</p>
        </div>
        <button 
          onClick={onBack}
          className="text-xs text-v-slate-muted hover:text-v-rose font-medium px-2 py-1"
        >
          ออก
        </button>
      </div>

      {/* 2. Step & Progress Tracker */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-card space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-v-blue">{currentQ.dimensionName}</span>
          <span className="text-v-slate-muted font-medium">ข้อที่ {currentIndex + 1} จาก {questions.length}</span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden relative">
          <div 
            className="h-full bg-gradient-to-r from-v-blue to-[#38BDF8] rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 3. Mascot Companion Speech Bubble */}
      <div className="flex items-center space-x-3 bg-gradient-to-r from-v-cream to-white p-3 rounded-2xl border border-v-sky/40 shadow-sm">
        <div className="shrink-0 -my-1">
          <Mascot state="listening" size={72} />
        </div>
        <div className="flex-1 bg-white p-2.5 rounded-xl border border-slate-100 shadow-sm">
          <p className="text-xs text-v-slate leading-relaxed">
            ตอบตามความรู้สึกจริงในรอบ 2 สัปดาห์ได้เลยนะครับ ไม่มีถูกหรือผิด น้องคอยรับฟังอยู่ตรงนี้ 💛
          </p>
        </div>
      </div>

      {/* 4. Question Card */}
      <div className="bg-white rounded-squircle p-5 border border-slate-100 shadow-cute space-y-3">
        <div className="inline-block px-2.5 py-0.5 rounded-md bg-v-sky/40 text-v-blue text-[11px] font-bold">
          คำถามข้อที่ {currentIndex + 1}
        </div>
        <h3 className="text-base font-bold text-v-slate-dark leading-snug">
          {currentQ.text}
        </h3>
      </div>

      {/* 5. Radio Option Pills */}
      <div className="space-y-2">
        {currentQ.options.map((opt) => {
          const isSelected = selectedScore === opt.score;
          return (
            <button
              key={opt.score}
              onClick={() => handleSelectOption(opt.score)}
              className={`w-full p-3.5 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between active:scale-[0.99] ${
                isSelected
                  ? 'bg-v-sky/30 border-v-blue text-v-blue shadow-sm font-bold'
                  : 'bg-white border-slate-200 text-v-slate hover:border-slate-300 font-medium'
              }`}
            >
              <span className="text-xs sm:text-sm leading-tight pr-2">{opt.label}</span>
              <div className="shrink-0">
                {isSelected ? (
                  <CheckCircle2 className="w-5 h-5 text-v-blue fill-v-blue/20" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-300" />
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
          {currentIndex === questions.length - 1 ? 'ดูการ์ดสรุปผล ✨' : 'ข้อถัดไป →'}
        </Button>
      </div>

      {/* 7. Bottom Privacy Note */}
      <p className="text-[10px] text-center text-v-slate-muted pt-1">
        🔒 ประมวลผลบนเบราว์เซอร์ของคุณทันที ไม่มีการบันทึกประวัติส่วนตัว
      </p>
    </div>
  );
}
