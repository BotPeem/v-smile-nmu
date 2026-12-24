import { useState } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  Calendar,
  Wind,
  Heart,
  Zap,
  BatteryCharging,
  Sun,
  MessageCircleHeart,
  ClipboardCheck,
  Check,
  MapPin,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { Mascot, FukuMood } from '../components/Mascot';
import { Button } from '../components/Button';
import { PhoneShowcase } from '../components/PhoneShowcase';
import { CreamOrganicBackdrop } from '../components/CreamOrganicBackdrop';
import { DimensionKey, DIMENSIONS_INFO } from '../data/assessments';
import { useLanguage } from '../contexts/LanguageContext';

interface HomeScreenProps {
  onStartAssessment: (dimension?: DimensionKey) => void;
  onOpenRelief: () => void;
  onOpenBooking: () => void;
  onOpenFaq: () => void;
}

interface MoodGangItem {
  id: string;
  label: string;
  labelEn: string;
  fukuName: string;
  fukuNameEn: string;
  fukuMood: FukuMood;
  stageBg: string;
  tileActiveClass: string;
  pillBg: string;
  pillText: string;
  response: string;
  responseEn: string;
  ctaLabel: string;
  ctaLabelEn: string;
  ctaAction: 'assessment' | 'cbi' | 'relief' | 'booking';
}

const FUKU_MOOD_GANG: MoodGangItem[] = [
  {
    id: 'happy',
    label: 'สดใส',
    labelEn: 'Bright',
    fukuName: 'น้องฟุกุสดใส',
    fukuNameEn: 'Sunny Fuku',
    fukuMood: 'happy',
    stageBg: 'bg-k-yellow-soft border-k-yellow/40',
    tileActiveClass: 'bg-k-yellow-soft border-k-yellow shadow-sm scale-[1.04]',
    pillBg: 'bg-k-yellow',
    pillText: 'text-k-ink',
    response: 'ดีใจด้วยนะที่มีวันที่สดใส! ลองคัดกรองมาตรฐานเบื้องต้น (เริ่ม 2Q แค่ 2 ข้อ) เพื่อเช็กพลังใจให้แข็งแรงต่อเนื่องนะครับ',
    responseEn: 'So glad you are having a bright day! Try a quick 2Q wellness check-in (just 2 questions) to keep your emotional battery charged.',
    ctaLabel: 'เริ่มคัดกรองมาตรฐาน',
    ctaLabelEn: 'Start Standard Check-up',
    ctaAction: 'assessment',
  },
  {
    id: 'okay',
    label: 'พอไหว',
    labelEn: 'Okay',
    fukuName: 'น้องฟุกุอุ่นใจ',
    fukuNameEn: 'Cozy Fuku',
    fukuMood: 'okay',
    stageBg: 'bg-k-mint-soft border-k-mint/40',
    tileActiveClass: 'bg-k-mint-soft border-k-mint shadow-sm scale-[1.04]',
    pillBg: 'bg-k-mint',
    pillText: 'text-white',
    response: 'ค่อย ๆ ก้าวไปทีละนิดก็เก่งมากแล้วครับ ลองคัดกรองมาตรฐาน (2Q → 9Q → 8Q → ST-5) กับน้องฟุกุไหม หากปกติทำแค่ 7 ข้อจบเลย',
    responseEn: 'Taking things one gentle step at a time is already great. Try our standard screening (2Q → 9Q → 8Q → ST-5) — only 7 items if everything looks fine!',
    ctaLabel: 'เริ่มคัดกรองมาตรฐาน',
    ctaLabelEn: 'Start Standard Check-up',
    ctaAction: 'assessment',
  },
  {
    id: 'tired',
    label: 'หมดไฟ',
    labelEn: 'Burnout',
    fukuName: 'น้องฟุกุพักใจ',
    fukuNameEn: 'Sleepy Fuku',
    fukuMood: 'tired',
    stageBg: 'bg-k-blue-soft border-k-blue/35',
    tileActiveClass: 'bg-k-blue-soft border-k-blue shadow-sm scale-[1.04]',
    pillBg: 'bg-k-blue',
    pillText: 'text-white',
    response: 'เหนื่อยก็พักห่มผ้าก่อนได้นะ ลองเช็กภาวะหมดไฟ (CBI) แค่ 6 ข้อ เพื่อดูว่าใจต้องการพักแค่ไหนแล้วครับ',
    responseEn: 'It is okay to rest when you feel drained. Try our 6-item Burnout check (CBI) to see how much recharge your mind needs.',
    ctaLabel: 'เช็กภาวะหมดไฟ 1 นาที',
    ctaLabelEn: '1-Min Burnout Check',
    ctaAction: 'cbi',
  },
  {
    id: 'stressed',
    label: 'เครียด',
    labelEn: 'Stressed',
    fukuName: 'น้องฟุกุสูดลม',
    fukuNameEn: 'Breathe Fuku',
    fukuMood: 'stressed',
    stageBg: 'bg-[#FFF3EC] border-[#FF8A5B]/45',
    tileActiveClass: 'bg-[#FFF3EC] border-[#FF8A5B] shadow-sm scale-[1.04]',
    pillBg: 'bg-[#FF8A5B]',
    pillText: 'text-white',
    response: 'สูดลมหายใจลึก ๆ ไปพร้อมน้องฟุกุก่อนนะครับ ลองแวะใช้มุมพักใจ ฝึกหายใจ 4-4-4-4 ช่วยให้หัวใจเย็นลงได้เลย',
    responseEn: 'Take a slow deep breath with Nong Fuku. Visit our Calm Corner for guided 4-4-4-4 or 4-7-8 breathing to settle your heart rate.',
    ctaLabel: 'เปิดมุมพักใจ ฝึกหายใจ',
    ctaLabelEn: 'Open Calm Corner',
    ctaAction: 'relief',
  },
  {
    id: 'sad',
    label: 'ไม่โอเค',
    labelEn: 'Not OK',
    fukuName: 'น้องฟุกุรับฟัง',
    fukuNameEn: 'Listening Fuku',
    fukuMood: 'sad',
    stageBg: 'bg-k-coral-soft border-k-coral/40',
    tileActiveClass: 'bg-k-coral-soft border-k-coral shadow-sm scale-[1.04]',
    pillBg: 'bg-k-coral',
    pillText: 'text-white',
    response: 'ไม่ต้องแบกไว้คนเดียวนะครับ น้องฟุกุอยู่เป็นเพื่อนตรงนี้เสมอ ลองเช็กใจเพื่อรับการ์ดสรุปผล หรือนัดคุยศูนย์ศุภรได้เลย',
    responseEn: 'You do not have to carry everything alone. Nong Fuku is right here — take a private check-up or book a confidential visit at Suphorn Center.',
    ctaLabel: 'เช็กใจก่อนนัดศูนย์ศุภร',
    ctaLabelEn: 'Check-up Before Booking',
    ctaAction: 'assessment',
  },
];

const DIMENSION_EN_COPY: Partial<
  Record<DimensionKey, { title: string; desc: string; countUnit: string; time: string }>
> = {
  st5: {
    title: 'Stress Level',
    desc: 'Quick check on sleep, tension, and day-to-day pressure.',
    countUnit: 'items',
    time: '1 min',
  },
  who5: {
    title: 'Well-Being',
    desc: 'Gentle positive questions about energy and joy.',
    countUnit: 'items',
    time: '1 min',
  },
  cbi: {
    title: 'Burnout Check',
    desc: 'Measure study or work exhaustion with Copenhagen Burnout.',
    countUnit: 'items',
    time: '1 min',
  },
  gad7: {
    title: 'Anxiety Check',
    desc: 'Explore worry loops and restlessness over the past 2 weeks.',
    countUnit: 'items',
    time: '1 min',
  },
};

export function HomeScreen({
  onStartAssessment,
  onOpenRelief,
  onOpenBooking,
  onOpenFaq,
}: HomeScreenProps) {
  const { isEn, t } = useLanguage();
  const [selectedMoodId, setSelectedMoodId] = useState<string>('okay');
  const [hasTappedMood, setHasTappedMood] = useState<boolean>(false);

  const activeMood =
    FUKU_MOOD_GANG.find((m) => m.id === selectedMoodId) ?? FUKU_MOOD_GANG[1];

  const dimensionCards: {
    key: DimensionKey;
    icon: typeof Zap;
    accentBg: string;
    accentText: string;
    borderHover: string;
    tagBg: string;
  }[] = [
    {
      key: 'st5',
      icon: Zap,
      accentBg: 'bg-k-yellow-soft',
      accentText: 'text-k-yellow-deep',
      borderHover: 'hover:border-k-yellow',
      tagBg: 'bg-k-yellow text-k-ink',
    },
    {
      key: 'who5',
      icon: Sun,
      accentBg: 'bg-k-mint-soft',
      accentText: 'text-k-mint-deep',
      borderHover: 'hover:border-k-mint',
      tagBg: 'bg-k-mint text-white',
    },
    {
      key: 'cbi',
      icon: BatteryCharging,
      accentBg: 'bg-k-coral-soft',
      accentText: 'text-k-coral',
      borderHover: 'hover:border-k-coral',
      tagBg: 'bg-k-coral text-white',
    },
    {
      key: 'gad7',
      icon: MessageCircleHeart,
      accentBg: 'bg-k-blue-soft',
      accentText: 'text-k-blue',
      borderHover: 'hover:border-k-blue',
      tagBg: 'bg-k-blue text-white',
    },
  ];

  const handleMoodCta = () => {
    if (activeMood.ctaAction === 'cbi') {
      onStartAssessment('cbi');
    } else if (activeMood.ctaAction === 'relief') {
      onOpenRelief();
    } else if (activeMood.ctaAction === 'booking') {
      onOpenBooking();
    } else {
      onStartAssessment();
    }
  };

  return (
    <div className="w-full flex flex-col bg-k-cream">
      {/* ===================================================================== */}
      {/* CONTINUOUS WARM CREAM CANVAS (HERO + SMART CHECK + 4 DIMENSION CARDS) */}
      {/* Zero horizontal seam, zero clipped blobs — flows seamlessly downward! */}
      {/* ===================================================================== */}
      <div className="relative w-full bg-k-cream">
        <CreamOrganicBackdrop variant="home-top" />

        {/* 1. HERO SECTION: WARM COMPANION FRONT DOOR + NONG FUKU MOOD STAGE */}
        <section className="relative z-10 w-full bg-transparent pt-24 pb-8 sm:pt-28 sm:pb-12 lg:pt-32 lg:pb-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Bold Kodomamo Headline + Prioritized 2 Action Buttons */}
          <div className="lg:col-span-6 space-y-5 text-left">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-k-mint-soft text-k-mint-deep text-xs font-extrabold border border-k-mint/25">
                <ShieldCheck className="w-3.5 h-3.5" /> {t('ไม่ระบุตัวตน 100%', '100% Anonymous')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-k-blue-soft text-k-blue text-xs font-bold">
                {t('ศูนย์ศุภร ม.นวมินทราธิราช', 'Suphorn Center · NMU')}
              </span>
            </div>

            <h1 className="text-[28px] sm:text-5xl lg:text-[40px] xl:text-[45px] font-extrabold text-k-ink leading-[1.18] tracking-tight">
              {isEn ? (
                <>
                  Stress &amp; <span className="text-k-coral whitespace-nowrap">Worry?</span>
                  <br />
                  Let <span className="text-k-mint">NMU-Smile</span>
                  <br />
                  Care for Your Mind!
                </>
              ) : (
                <>
                  ความเครียดและ<span className="text-k-coral whitespace-nowrap">ความกังวล</span>
                  <br />
                  ให้ <span className="text-k-mint">NMU-Smile</span>
                  <br />
                  ช่วยดูแลใจคุณ!
                </>
              )}
            </h1>

            <p className="text-sm sm:text-base text-k-slate leading-relaxed max-w-xl font-medium">
              {isEn ? (
                <>
                  A safe, confidential wellness space for Navamindradhiraj University students &amp; staff. Check in with{' '}
                  <strong className="text-k-ink font-extrabold">Nong Fuku</strong>, take a clinical screening (2Q → 9Q → 8Q → ST-5), or book a private visit at Suphorn Center.
                </>
              ) : (
                <>
                  พื้นที่ปลอดภัยสำหรับนักศึกษาและบุคลากร ม.นวมินทราธิราช เลือกเช็กอารมณ์วันนี้กับแก๊ง
                  <strong className="text-k-ink font-extrabold"> น้องฟุกุ </strong>
                  เริ่มคัดกรองมาตรฐานกรมสุขภาพจิต (2Q → 9Q → 8Q → ST-5) หรือส่งต่อนัดหมายศูนย์ศุภรแบบรักษาความลับ
                </>
              )}
            </p>

            {/* 2 Prioritized Action Buttons: Clinical Pathway FIRST, Booking SECOND */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => onStartAssessment()}
                  className="group justify-between sm:justify-center pr-4 sm:pr-5"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>
                      {t(
                        'เริ่มคัดกรองมาตรฐาน (2Q → 9Q → 8Q → ST-5)',
                        'Start Standard Screening (2Q → 9Q → 8Q → ST-5)'
                      )}
                    </span>
                  </span>
                  <span className="w-7 h-7 rounded-full bg-white/25 flex items-center justify-center group-hover:translate-x-1 transition-transform shrink-0">
                    <ArrowRight className="w-4 h-4 text-white" />
                  </span>
                </Button>

                <Button
                  variant="subtle"
                  size="md"
                  onClick={onOpenBooking}
                  className="sm:min-h-[52px] px-5 bg-white text-k-ink border-2 border-k-border hover:border-k-blue/60 hover:bg-k-blue-soft/35 shadow-card-clean"
                >
                  <Calendar className="w-4 h-4 text-k-blue shrink-0" />
                  <span>{t('นัดหมายศูนย์ศุภร', 'Book Suphorn Center')}</span>
                </Button>
              </div>

              <p className="text-xs text-k-muted font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-k-mint inline-block shrink-0" />
                {t(
                  'เริ่มจาก 2Q เพียง 2 ข้อ หากปกติข้ามไปวัดความเครียด ST-5 ทันที • มาตรฐานกรมสุขภาพจิต',
                  'Starts with 2 simple 2Q items — skips straight to ST-5 stress check if normal · Dept. of Mental Health protocol'
                )}
              </p>
            </div>
          </div>

          {/* Right Column: INTERACTIVE "วันนี้ใจของคุณเป็นอย่างไรบ้าง?" NONG FUKU OWL GANG STAGE */}
          <div className="lg:col-span-6 w-full">
            <div className="bg-white/95 backdrop-blur-md rounded-squircle-xl p-5 sm:p-6 border-2 border-k-border shadow-card-lift space-y-4">
              {/* Stage Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-2xl bg-k-coral-soft text-k-coral flex items-center justify-center shrink-0">
                    <Heart className="w-4 h-4 fill-k-coral/25" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-extrabold text-k-ink leading-tight">
                      {t('วันนี้ใจของคุณเป็นอย่างไรบ้าง?', 'How is your heart feeling today?')}
                    </h2>
                    <p className="text-[11px] text-k-muted font-medium truncate">
                      {t(
                        'แตะเลือกแก๊งน้องฟุกุที่ตรงกับใจตอนนี้ (ไม่บันทึกข้อมูล)',
                        'Tap the Nong Fuku owl that matches your mood (private)'
                      )}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-extrabold px-3 py-1 rounded-full shrink-0 transition-colors ${activeMood.pillBg} ${activeMood.pillText}`}
                >
                  {hasTappedMood
                    ? isEn
                      ? activeMood.labelEn
                      : activeMood.label
                    : t('แก๊งน้องฟุกุ', 'Fuku Gang')}
                </span>
              </div>

              {/* Dynamic Spotlight Stage: Active Nong Fuku Owl + Empathetic Speech + 1-Tap Action */}
              <div
                key={activeMood.id}
                className={`rounded-squircle p-4 sm:p-5 border-2 transition-colors duration-300 flex flex-col sm:flex-row items-center gap-4 animate-fadeIn ${activeMood.stageBg}`}
              >
                <div className="shrink-0 flex flex-col items-center">
                  <Mascot
                    mood={activeMood.fukuMood}
                    size={124}
                    alt={`${isEn ? activeMood.fukuNameEn : activeMood.fukuName} (${isEn ? activeMood.labelEn : activeMood.label})`}
                  />
                </div>

                <div className="flex-1 min-w-0 text-center sm:text-left space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/90 border border-black/5 text-[11px] font-extrabold text-k-ink">
                    <span>{isEn ? activeMood.fukuNameEn : activeMood.fukuName}</span>
                    <span className="text-k-muted">•</span>
                    <span className="text-k-slate">
                      {isEn ? `${activeMood.labelEn} mood` : `โหมด ${activeMood.label}`}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm font-bold text-k-ink leading-relaxed">
                    {isEn ? activeMood.responseEn : activeMood.response}
                  </p>

                  <div className="pt-0.5 flex justify-center sm:justify-start">
                    <Button variant="dark" size="sm" onClick={handleMoodCta}>
                      <span>{isEn ? activeMood.ctaLabelEn : activeMood.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-k-mint" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* 5-Member Nong Fuku Owl Gang Mood Picker */}
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 pt-0.5">
                {FUKU_MOOD_GANG.map((m) => {
                  const isSelected = selectedMoodId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMoodId(m.id);
                        setHasTappedMood(true);
                      }}
                      aria-pressed={isSelected}
                      aria-label={isEn ? `Select mood ${m.labelEn}` : `เลือกอารมณ์ ${m.label} (${m.fukuName})`}
                      className={`relative flex flex-col items-center justify-center py-2.5 sm:py-3 px-1 rounded-2xl border-2 transition-all active:scale-95 cursor-pointer ${
                        isSelected
                          ? m.tileActiveClass
                          : 'bg-k-surface border-transparent hover:border-k-border hover:bg-white'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-k-ink text-white flex items-center justify-center shadow-xs">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                      <Mascot
                        mood={m.fukuMood}
                        size={46}
                        animate={false}
                        alt={isEn ? m.fukuNameEn : m.fukuName}
                        className="mb-1"
                      />
                      <span className="text-[11px] sm:text-xs font-extrabold text-k-ink leading-none">
                        {isEn ? m.labelEn : m.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        </section>

        {/* 2. SMART CHECK BANNER + 4 FEELING-BASED DIMENSION CARDS + SHORTCUTS */}
        <section className="relative z-10 w-full bg-transparent pt-4 pb-14 sm:pt-6 sm:pb-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto space-y-6">
          {/* Clinical Pathway Highlight Banner */}
          <div className="rounded-squircle-lg bg-k-mint dot-texture-light p-5 sm:p-6 text-white shadow-card-clean flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-k-ink text-k-mint flex items-center justify-center shrink-0 shadow-sm">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold">
                  {t('Clinical Pathway • มาตรฐานกรมสุขภาพจิต', 'Clinical Pathway • Dept. of Mental Health Standard')}
                </span>
                <h2 className="text-base sm:text-xl font-extrabold leading-snug">
                  {t(
                    'เริ่มคัดกรองมาตรฐาน (2Q → 9Q → 8Q → ST-5)',
                    'Standard Clinical Screening (2Q → 9Q → 8Q → ST-5)'
                  )}
                </h2>
                <p className="text-xs text-white/95 font-medium leading-relaxed">
                  {t(
                    'คัดกรองซึมเศร้าและความเครียดตามลำดับขั้นตอนทางคลินิก พร้อมระบบ Safety Trigger ช่วยเหลือทันทีเมื่อพบความเสี่ยง และออกการ์ดสรุปผลใบเดียวให้ทีมศูนย์ศุภร',
                    'Adaptive screening for mood and stress with built-in instant Safety Triggers and a single shareable Summary Card for Suphorn Center counselors.'
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartAssessment()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-k-ink text-white text-sm font-extrabold hover:bg-[#333336] shadow-cta-dark active:scale-95 transition-all shrink-0"
            >
              <span>{t('เริ่มคัดกรองมาตรฐาน', 'Start Screening')}</span>
              <ArrowRight className="w-4 h-4 text-k-mint" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1 px-1 pt-1">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-k-ink">
                {t(
                  'หรือเลือกตรวจด่วนเฉพาะด้านตามความรู้สึกตอนนี้',
                  'Or pick a focused 1-minute check-up'
                )}
              </h3>
              <p className="text-xs sm:text-sm text-k-muted">
                {t(
                  'เลือกจิ้มด้านที่ตรงกับใจได้เลย ใช้เวลาเพียง 1 นาทีต่อด้าน • ประมวลผลแบบไม่ระบุตัวตน 100%',
                  'Choose what resonates right now — just 1 minute per topic · 100% anonymous'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartAssessment()}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold text-k-mint-deep hover:underline self-start sm:self-auto"
            >
              <span>
                {t(
                  'เริ่มคัดกรองมาตรฐาน (2Q → 9Q → 8Q → ST-5)',
                  'Full Clinical Pathway (2Q → 9Q → 8Q → ST-5)'
                )}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {dimensionCards.map((item) => {
              const info = DIMENSIONS_INFO[item.key];
              const enCopy = DIMENSION_EN_COPY[item.key];
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onStartAssessment(item.key)}
                  className={`group text-left bg-white rounded-squircle p-4 sm:p-5 border-2 border-k-border ${item.borderHover} shadow-card-clean hover:shadow-card-lift hover:-translate-y-0.5 transition-all active:scale-[0.98] flex flex-col justify-between gap-3`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div
                      className={`w-11 h-11 rounded-2xl ${item.accentBg} ${item.accentText} flex items-center justify-center`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${item.tagBg}`}
                    >
                      {info.name}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm sm:text-base font-extrabold text-k-ink">
                      {isEn && enCopy ? enCopy.title : info.title}
                    </h4>
                    <p className="text-[11px] sm:text-xs text-k-muted mt-0.5 line-clamp-2 leading-relaxed">
                      {isEn && enCopy ? enCopy.desc : info.desc}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-k-surface text-[11px] font-bold text-k-slate">
                    <span>
                      {isEn && enCopy
                        ? `${info.count} ${enCopy.countUnit} • ${enCopy.time}`
                        : `${info.count} ข้อ • ${info.time}`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-k-muted group-hover:text-k-ink group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Tool Shortcuts Strip (Relief + Booking + FAQ) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenRelief}
              className="flex items-center gap-3.5 p-4 rounded-2xl bg-k-mint-soft border-2 border-k-mint/45 hover:border-k-mint shadow-card-clean hover:shadow-card-lift hover:-translate-y-0.5 transition-all text-left active:scale-[0.99]"
            >
              <div className="w-11 h-11 rounded-2xl bg-k-mint text-white flex items-center justify-center shrink-0 shadow-sm">
                <Wind className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-k-ink">
                  {t('มุมพักใจ', 'Calm Corner')}
                </h3>
                <p className="text-[11px] text-k-mint-deep font-semibold">
                  {t('ฝึกหายใจ 4-4-4-4 & 4-7-8 พร้อมน้องฟุกุ', 'Guided 4-4-4-4 & 4-7-8 breathing')}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenBooking}
              className="flex items-center gap-3.5 p-4 rounded-2xl bg-k-blue-soft border-2 border-k-blue/40 hover:border-k-blue shadow-card-clean hover:shadow-card-lift hover:-translate-y-0.5 transition-all text-left active:scale-[0.99]"
            >
              <div className="w-11 h-11 rounded-2xl bg-k-blue text-white flex items-center justify-center shrink-0 shadow-sm">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-k-ink">
                  {t('นัดหมายศูนย์ศุภร', 'Suphorn Center')}
                </h3>
                <p className="text-[11px] text-k-blue font-semibold">
                  {t('ชั้น B3 อาคารทีปังกรรัศมีโชติ', 'Floor B3, Dipangkorn Bldg.')}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenFaq}
              className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#FFEDB5] border-2 border-k-yellow/75 hover:border-k-yellow shadow-card-clean hover:shadow-card-lift hover:-translate-y-0.5 transition-all text-left active:scale-[0.99]"
            >
              <div className="w-11 h-11 rounded-2xl bg-k-yellow text-k-ink flex items-center justify-center shrink-0 shadow-sm">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-k-ink">
                  {t('สิทธิความลับ & FAQ', 'Privacy & FAQ')}
                </h3>
                <p className="text-[11px] text-[#9A6300] font-semibold">
                  {t('ไขข้อสงสัยก่อนเข้ารับบริการ', 'Answers before your first visit')}
                </p>
              </div>
            </button>
          </div>
          </div>
        </section>
      </div>

      {/* ===================================================================== */}
      {/* 3. KODOMAMO PHYSICAL STICKY SCROLL 3-COLOR SHOWCASE                   */}
      {/* ===================================================================== */}
      <div className="relative z-20">
        <PhoneShowcase
          onStartAssessment={() => onStartAssessment()}
          onOpenRelief={onOpenRelief}
          onOpenBooking={onOpenBooking}
        />
      </div>

      {/* ===================================================================== */}
      {/* 4. CLOSING JOYFUL CTA SECTION WITH FULL 5-OWL NONG FUKU GANG          */}
      {/* ===================================================================== */}
      <section className="relative w-full bg-k-cream py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
        <CreamOrganicBackdrop variant="home-bottom" />
        <div className="relative z-10 max-w-4xl mx-auto rounded-squircle-xl bg-[#FFF2C6] backdrop-blur-sm border-2 border-k-yellow/65 p-7 sm:p-10 text-center space-y-5 shadow-card-clean">
          <div className="flex justify-center items-end gap-1.5 sm:gap-4">
            <Mascot mood="happy" size={62} animate={false} />
            <Mascot mood="tired" size={62} animate={false} />
            <Mascot mood="okay" size={88} />
            <Mascot mood="stressed" size={62} animate={false} />
            <Mascot mood="sad" size={62} animate={false} />
          </div>

          <div className="space-y-2 max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-k-ink leading-tight">
              {t(
                'พร้อมให้แก๊งน้องฟุกุดูแลใจวันนี้แล้วหรือยัง?',
                'Ready to let Nong Fuku care for your mind today?'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-k-slate leading-relaxed">
              {t(
                'เริ่มคัดกรองมาตรฐานกรมสุขภาพจิต (2Q → 9Q → 8Q → ST-5) ฟรีแบบไม่ระบุตัวตน เพื่อรับการ์ดสรุปผลใบเดียวก่อนนัดหมายกับทีมศูนย์ศุภร',
                'Take the free, 100% anonymous standard check-up (2Q → 9Q → 8Q → ST-5) to receive your Summary Card before booking at Suphorn Center.'
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Button
              variant="primary"
              size="xl"
              onClick={() => onStartAssessment()}
              className="w-full sm:w-auto"
            >
              <ClipboardCheck className="w-5 h-5" />
              <span>
                {t(
                  'เริ่มคัดกรองมาตรฐาน (2Q → 9Q → 8Q → ST-5)',
                  'Start Standard Check-up (2Q → 9Q → 8Q → ST-5)'
                )}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={onOpenBooking}
              className="w-full sm:w-auto bg-white"
            >
              <MapPin className="w-4 h-4 text-k-blue" />
              <span>{t('นัดหมายศูนย์ศุภร', 'Book Suphorn Center')}</span>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
