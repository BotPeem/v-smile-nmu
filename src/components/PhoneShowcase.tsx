import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Bell,
  MessageCircle,
  ShieldCheck,
  Smile,
  ClipboardCheck,
  FileImage,
  Wind,
  Calendar,
  UserCheck,
  Phone,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Lock,
  Flashlight,
  Camera,
} from 'lucide-react';
import { Mascot, MascotColor } from './Mascot';
import { IPhoneMockup } from './IPhoneMockup';
import { useLanguage } from '../contexts/LanguageContext';

const CHAPTER_EN_MAP: Record<
  string,
  {
    badge: string;
    titleLine1: string;
    titleLine2: string;
    description: string;
    ctaLabel: string;
    secondaryCtaLabel?: string;
  }
> = {
  'ch-line': {
    badge: 'STEP 01',
    titleLine1: 'Easy Access',
    titleLine2: 'Right from LINE OA',
    description:
      'No extra app downloads or real-name signups required. Just open the NMU-Smile LINE OA Rich Menu to enter your safe wellness space immediately.',
    ctaLabel: 'Start Standard Check-up',
  },
  'ch-screen': {
    badge: 'STEP 02',
    titleLine1: 'Clinical Screening',
    titleLine2: '2Q → 9Q → 8Q → ST-5',
    description:
      'Starts with 2 simple 2Q items, skips straight to ST-5 stress check when normal, or guides smoothly to 9Q/8Q with instant Safety Triggers and a single PNG Summary Card.',
    ctaLabel: 'Start Standard Check-up',
    secondaryCtaLabel: 'Calm Corner',
  },
  'ch-booking': {
    badge: 'STEP 03',
    titleLine1: 'Book Suphorn Center',
    titleLine2: 'Private & Simple',
    description:
      'Open Monday / Tuesday / Wednesday only (09:00–12:00 & 13:00–15:00) at Suphorn Center, Floor B3, Dipangkorn Rasmijoti Bldg.',
    ctaLabel: 'Go to Booking',
  },
};

interface PhoneShowcaseProps {
  onStartAssessment: () => void;
  onOpenRelief: () => void;
  onOpenBooking: () => void;
}

interface StepItem {
  id: string;
  label: string;
  sub: string;
  icon: typeof MessageCircle;
  iconBg: string;
  iconColor: string;
}

interface ChapterConfig {
  id: string;
  badge: string;
  titleLine1: string;
  titleLine2: string;
  description: string;
  bg: string;
  accentText: string;
  cloud: MascotColor;
  layout: 'normal' | 'reversed';
  ctaLabel: string;
  secondaryCtaLabel?: string;
  runwayVh: number;
  steps: StepItem[];
}

const CHAPTERS: ChapterConfig[] = [
  {
    id: 'ch-line',
    badge: 'ขั้นตอน 01',
    titleLine1: 'เปิดใช้งานง่าย',
    titleLine2: 'จาก LINE OA',
    description:
      'ไม่ต้องโหลดแอปเพิ่ม ไม่ต้องลงทะเบียนด้วยชื่อจริง เพียงเปิดแชท LINE OA ของ NMU-Smile แล้วแตะ Rich Menu ก็เข้าสู่พื้นที่ปลอดภัยได้ทันที',
    bg: '#35C293',
    accentText: 'text-k-mint-deep',
    cloud: 'mint',
    layout: 'normal',
    ctaLabel: 'เริ่มคัดกรองมาตรฐาน',
    runwayVh: 190,
    steps: [
      {
        id: 'line-notify',
        label: 'แจ้งเตือนดูแลใจจาก LINE OA',
        sub: 'รับข้อความชวนเช็กใจเบา ๆ แตะเปิดได้ทันที',
        icon: Bell,
        iconBg: 'bg-sky-100',
        iconColor: 'text-sky-600',
      },
      {
        id: 'rich-menu',
        label: 'กดเมนู Rich Menu ได้ทันที',
        sub: 'รวมปุ่มตรวจใจ ฝึกหายใจ และนัดหมายในหน้าเดียว',
        icon: MessageCircle,
        iconBg: 'bg-k-mint-soft',
        iconColor: 'text-k-mint-deep',
      },
      {
        id: 'anonymous',
        label: 'ไม่ระบุตัวตน ไม่เก็บประวัติ 100%',
        sub: 'ไม่ต้องล็อกอิน ไม่ต้องกรอกรหัสนักศึกษา',
        icon: ShieldCheck,
        iconBg: 'bg-k-blue-soft',
        iconColor: 'text-k-blue',
      },
      {
        id: 'mood',
        label: 'เช็กอารมณ์ประจำวันใน 1 แตะ',
        sub: 'สำรวจใจเบา ๆ พร้อมกำลังใจจากแก๊งน้องฟุกุ',
        icon: Smile,
        iconBg: 'bg-k-yellow-soft',
        iconColor: 'text-k-yellow-deep',
      },
    ],
  },
  {
    id: 'ch-screen',
    badge: 'ขั้นตอน 02',
    titleLine1: 'คัดกรองมาตรฐานคลินิก',
    titleLine2: '2Q → 9Q → 8Q → ST-5',
    description:
      'เริ่มจาก 2Q เพียง 2 ข้อ หากปกติข้ามไปวัดความเครียด ST-5 ทันที หากพบความเสี่ยงระบบจะประเมินต่อด้วย 9Q / 8Q พร้อม Safety Trigger ช่วยเหลือทันทีและออกการ์ด PNG ใบเดียว',
    bg: '#F0788D',
    accentText: 'text-k-coral',
    cloud: 'coral',
    layout: 'reversed',
    ctaLabel: 'เริ่มคัดกรองมาตรฐาน',
    secondaryCtaLabel: 'ฝึกหายใจ',
    runwayVh: 165,
    steps: [
      {
        id: 'screen-4d',
        label: 'มาตรฐานกรมสุขภาพจิต ไม่ถามซ้ำซ้อน',
        sub: 'เริ่ม 2Q แค่ 2 ข้อ ปกติข้ามไป ST-5 ทันที เสี่ยงประเมิน 9Q/8Q ต่อ',
        icon: ClipboardCheck,
        iconBg: 'bg-k-coral-soft',
        iconColor: 'text-k-coral',
      },
      {
        id: 'summary-card',
        label: 'รับการ์ดสรุปผล PNG (#NMU-XXXX)',
        sub: 'เซฟเก็บไว้ยื่นให้เจ้าหน้าที่ ลดการซักประวัติ',
        icon: FileImage,
        iconBg: 'bg-k-yellow-soft',
        iconColor: 'text-k-yellow-deep',
      },
      {
        id: 'breathing',
        label: 'มุมพักใจ · 4-4-4-4 & 4-7-8',
        sub: 'ฝึกหายใจกับน้องฟุกุ กดเริ่มเองเมื่อพร้อม',
        icon: Wind,
        iconBg: 'bg-k-mint-soft',
        iconColor: 'text-k-mint-deep',
      },
    ],
  },
  {
    id: 'ch-booking',
    badge: 'ขั้นตอน 03',
    titleLine1: 'นัดหมายศูนย์ศุภร',
    titleLine2: 'สะดวกและเป็นส่วนตัว',
    description:
      'เปิดให้บริการเฉพาะวันจันทร์ / อังคาร / พุธ เวลา 09.00 - 12.00 น. และ 13.00 - 15.00 น. ณ ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ',
    bg: '#6E8CEF',
    accentText: 'text-k-blue',
    cloud: 'blue',
    layout: 'normal',
    ctaLabel: 'ไปหน้านัดหมายศูนย์ศุภร',
    runwayVh: 165,
    steps: [
      {
        id: 'slots',
        label: 'เลือกวัน (จ. / อ. / พ.) และรอบเวลาว่าง',
        sub: 'รอบเช้า 09.00–12.00 น. และรอบบ่าย 13.00–15.00 น.',
        icon: Calendar,
        iconBg: 'bg-k-blue-soft',
        iconColor: 'text-k-blue',
      },
      {
        id: 'nickname',
        label: 'แยกนักศึกษา / บุคลากร + เช็กประวัติ',
        sub: 'เลือกสังกัด ใช้นามแฝงกับเบอร์โทร และแจ้งเตือนผ่าน LINE OA',
        icon: UserCheck,
        iconBg: 'bg-k-mint-soft',
        iconColor: 'text-k-mint-deep',
      },
      {
        id: 'supara',
        label: 'รับการ์ด LINE + Hot line ศูนย์ศุภร',
        sub: 'โทร. 063-946-7477 / 063-946-7988 หรือ 1323 (24 ชม.)',
        icon: Phone,
        iconBg: 'bg-k-coral-soft',
        iconColor: 'text-k-coral',
      },
    ],
  },
];

// =========================================================================
// Screen Content Renderer
// =========================================================================
function PhoneScreenContent({ stepId }: { stepId: string }) {
  switch (stepId) {
    case 'line-notify':
      return (
        <div className="flex-1 bg-gradient-to-b from-[#177068] via-[#1C6462] to-[#114247] text-white flex flex-col justify-between px-5 pt-4 pb-5 animate-fadeIn">
          <div className="text-center pt-5 space-y-1">
            <Lock className="w-3.5 h-3.5 mx-auto text-white/75 mb-1" />
            <p className="text-[48px] font-bold leading-none tracking-tight">21:03</p>
            <p className="text-[11px] font-medium text-white/85">วันอังคารที่ 22 ธันวาคม</p>
          </div>

          <div className="flex items-center justify-between px-3 pt-4">
            <div className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center">
              <Flashlight className="w-4 h-4 text-white" />
            </div>
            <span className="text-[10px] font-semibold text-white/70">แตะการแจ้งเตือนเพื่อเปิด</span>
            <div className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center">
              <Camera className="w-4 h-4 text-white" />
            </div>
          </div>
        </div>
      );

    case 'rich-menu':
      return (
        <div className="flex-1 bg-[#8CABD9]/35 flex flex-col justify-between animate-fadeIn">
          {/* Realistic LINE OA Chat Header + Greeting Bubble */}
          <div className="p-2.5 space-y-2">
            <div className="bg-white/95 rounded-xl px-2.5 py-1.5 flex items-center gap-2 shadow-xs">
              <img
                src="/nmu-smile-icon.png"
                alt="NMU-Smile"
                className="w-6 h-6 rounded-full border border-k-border object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold text-k-ink truncate">
                  NMU-Smile (ศูนย์ศุภร)
                </p>
                <p className="text-[8.5px] text-k-mint-deep font-semibold leading-none">
                  LINE Official Account
                </p>
              </div>
            </div>
            <div className="bg-white rounded-2xl rounded-tl-sm px-3 py-2 shadow-xs text-[9.5px] text-k-ink leading-relaxed max-w-[94%]">
              สวัสดีครับ น้องฟุกุยินดีดูแลใจคุณนะ แตะเมนูด้านล่างเพื่อตรวจสุขภาพใจ นัดหมาย หรือแวะมุมพักใจได้เลยครับ
            </div>
          </div>

          {/* ACTUAL 3-Panel Rich Menu (Matching real LINE OA 2500x1686 design 1:1!) */}
          <div className="bg-white border-t border-black/10 shadow-[0_-4px_14px_rgba(0,0,0,0.06)]">
            <img
              src="/images/line/rich-menu-preview.jpg"
              alt="Rich Menu NMU-Smile 3 ช่อง (ตรวจสุขภาพจิต / นัดหมาย / มุมพักใจ)"
              className="w-full aspect-[2500/1686] object-cover block"
            />
            <div className="py-1.5 px-3 bg-[#F7F8FA] border-t border-black/5 flex items-center justify-center gap-1.5 text-[9px] font-bold text-k-slate">
              <span>เมนู</span>
              <span className="text-[7px]">&#9660;</span>
            </div>
          </div>
        </div>
      );

    case 'anonymous':
      return (
        <div className="flex-1 bg-white p-4 flex flex-col items-center justify-center text-center space-y-3.5 animate-fadeIn">
          <Mascot color="yellow" size={102} animate={false} />
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-k-mint-soft text-k-mint-deep text-[10px] font-extrabold">
            <ShieldCheck className="w-3.5 h-3.5" /> Anonymous 100%
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-extrabold text-k-ink">ไม่ต้องบอกชื่อ ไม่เก็บประวัติ</h4>
            <p className="text-[11px] text-k-slate leading-relaxed">
              คะแนนทั้งหมดคำนวณบนมือถือของคุณ ไม่มีข้อมูลส่งเข้าคณะหรือทะเบียนการศึกษา
            </p>
          </div>
          <div className="w-full py-2.5 rounded-full bg-k-ink text-white text-xs font-bold">
            เริ่มคัดกรองมาตรฐาน (2Q → ST-5)
          </div>
        </div>
      );

    case 'mood':
      return (
        <div className="flex-1 bg-k-surface p-3.5 flex flex-col justify-center space-y-3 animate-fadeIn">
          <div className="bg-white rounded-2xl p-3 shadow-card-clean text-center space-y-2">
            <p className="text-xs font-extrabold text-k-ink">วันนี้ใจคุณเป็นอย่างไรบ้าง?</p>
            <div className="grid grid-cols-5 gap-1">
              {['สดใส', 'พอไหว', 'หมดไฟ', 'เครียด', 'ไม่โอเค'].map((m, idx) => (
                <div
                  key={m}
                  className={`py-2 rounded-xl text-[9px] font-bold border ${
                    idx === 0
                      ? 'bg-k-yellow-soft border-k-yellow text-k-ink'
                      : 'bg-k-surface border-transparent text-k-muted'
                  }`}
                >
                  {m}
                </div>
              ))}
            </div>
          </div>
          <div className="bg-k-mint text-white rounded-2xl p-3 flex items-center gap-2.5">
            <Mascot color="mint" size={46} animate={false} />
            <p className="text-[10px] font-semibold leading-relaxed">
              ดีใจด้วยนะที่มีวันที่สดใส! ลองคัดกรองมาตรฐาน 2Q → ST-5 เพื่อดูแลใจให้แข็งแรงต่อนะ
            </p>
          </div>
        </div>
      );

    case 'screen-4d':
      return (
        <div className="flex-1 bg-k-surface p-3.5 flex flex-col justify-between animate-fadeIn">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="px-2 py-0.5 rounded-full bg-k-mint text-white">2Q → 9Q → 8Q → ST-5</span>
              <span className="text-k-muted">2Q • ข้อ 1 / 2</span>
            </div>
            <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">
              <div className="w-1/2 h-full bg-k-mint rounded-full" />
            </div>
            <div className="bg-white rounded-2xl p-3 shadow-card-clean">
              <p className="text-xs font-extrabold text-k-ink leading-snug">
                ใน 2 สัปดาห์ที่ผ่านมา ท่านรู้สึกหดหู่ เศร้า หรือท้อแท้สิ้นหวังหรือไม่?
              </p>
            </div>
            <div className="space-y-1.5">
              {['ไม่มี', 'มี'].map(
                (opt, i) => (
                  <div
                    key={opt}
                    className={`px-3 py-2.5 rounded-xl text-[10px] font-bold flex items-center justify-between border ${
                      i === 0
                        ? 'bg-k-ink text-white border-k-ink'
                        : 'bg-white text-k-slate border-k-border'
                    }`}
                  >
                    <span>{opt}</span>
                    {i === 0 && <CheckCircle2 className="w-3.5 h-3.5 text-k-mint" />}
                  </div>
                )
              )}
            </div>
          </div>
          <div className="py-2 rounded-full bg-k-mint text-white text-center text-[11px] font-bold">
            ข้อถัดไป &rarr;
          </div>
        </div>
      );

    case 'summary-card':
      return (
        <div className="flex-1 bg-white p-3.5 flex flex-col justify-between animate-fadeIn">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded-full bg-k-ink text-white text-[9px] font-bold">
                NMU-Smile Card
              </span>
              <span className="text-[10px] font-bold text-k-muted">#NMU-4821</span>
            </div>
            <div className="bg-k-coral-soft rounded-2xl p-2.5 flex items-center gap-2">
              <Mascot color="coral" size={42} animate={false} />
              <p className="text-[10px] font-bold text-k-ink leading-snug">
                คุณเก่งมากที่สำรวจใจตัวเอง การดูแลใจคือก้าวแรกที่สำคัญ
              </p>
            </div>
            <div className="space-y-2 pt-1">
              {[
                { l: 'คัดกรองเบื้องต้น (2Q)', p: '50%', c: 'bg-k-yellow' },
                { l: 'ภาวะซึมเศร้า (9Q)', p: '33%', c: 'bg-k-blue' },
                { l: 'ความเสี่ยง (8Q)', p: '12%', c: 'bg-k-coral' },
                { l: 'ความเครียด (ST-5)', p: '40%', c: 'bg-k-mint' },
              ].map((row) => (
                <div key={row.l} className="space-y-1">
                  <div className="flex justify-between text-[10px] font-bold text-k-ink">
                    <span>{row.l}</span>
                    <span className="text-k-muted">{row.p}</span>
                  </div>
                  <div className="h-2 rounded-full bg-k-surface overflow-hidden">
                    <div className={`h-full rounded-full ${row.c}`} style={{ width: row.p }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="py-2 rounded-full bg-k-blue text-white text-center text-[10px] font-bold">
            บันทึกการ์ด PNG &amp; นัดศูนย์ศุภร
          </div>
        </div>
      );

    case 'breathing':
      return (
        <div className="flex-1 bg-k-mint-soft/75 p-4 flex flex-col items-center justify-center text-center space-y-3 animate-fadeIn">
          <span className="px-2.5 py-0.5 rounded-full bg-white text-k-mint-deep text-[10px] font-extrabold">
            มุมพักใจ · 4-4-4-4 / 4-7-8
          </span>
          <div className="w-32 h-32 rounded-full bg-white border-4 border-k-mint flex flex-col items-center justify-center shadow-card-clean">
            <Mascot mood="breathing" size={70} animate={false} />
            <span className="text-[10px] font-extrabold text-k-mint-deep mt-0.5">พร้อมเริ่มฝึก</span>
          </div>
          <p className="text-[11px] font-bold text-k-ink">
            เลือกโหมด 4-4-4-4 หรือ 4-7-8 (3 หรือ 5 รอบ) แล้วกดเริ่มเองเมื่อพร้อม
          </p>
          <div className="px-5 py-2 rounded-full bg-k-mint text-white text-[11px] font-bold shadow-cta-mint">
            เริ่มฝึกหายใจ
          </div>
        </div>
      );

    case 'slots':
      return (
        <div className="flex-1 bg-k-surface p-3.5 flex flex-col justify-between animate-fadeIn">
          <div className="space-y-2">
            <div className="bg-k-blue-soft rounded-xl p-2 flex items-center gap-1.5 text-[9.5px] font-bold text-k-blue">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>ศูนย์ศุภร ชั้น B3 • จ. / อ. / พ. เท่านั้น</span>
            </div>
            <div className="space-y-1">
              <p className="text-[9.5px] font-bold text-k-ink">เลือกวันที่สะดวก</p>
              <div className="grid grid-cols-4 gap-1">
                {['จ. 28', 'อ. 29', 'พ. 30', 'กำหนดวัน'].map((d, i) => (
                  <div
                    key={d}
                    className={`py-1.5 px-0.5 rounded-xl text-center text-[8px] font-bold border leading-tight ${
                      i === 0
                        ? 'bg-k-ink text-white border-k-ink'
                        : i === 3
                          ? 'bg-k-blue-soft text-k-blue-deep border-k-blue/30'
                          : 'bg-white text-k-slate border-k-border'
                    }`}
                  >
                    {d}
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[8.5px] font-bold text-k-muted">ช่วงเช้า (09.00 - 12.00 น.)</p>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { t: '09:00 - 10:00', active: true, full: false },
                  { t: '10:00 - 11:00', active: false, full: true },
                  { t: '11:00 - 12:00', active: false, full: false },
                ].map((s) => (
                  <div
                    key={s.t}
                    className={`py-1.5 rounded-lg text-center text-[8.5px] font-bold border ${
                      s.full
                        ? 'bg-gray-100 text-gray-400 line-through border-gray-200'
                        : s.active
                          ? 'bg-k-blue text-white border-k-blue'
                          : 'bg-white text-k-ink border-k-border'
                    }`}
                  >
                    {s.t}
                  </div>
                ))}
              </div>
              <p className="text-[8.5px] font-bold text-k-muted pt-0.5">ช่วงบ่าย (13.00 - 15.00 น.)</p>
              <div className="grid grid-cols-2 gap-1">
                {['13:00 - 14:00', '14:00 - 15:00'].map((t) => (
                  <div
                    key={t}
                    className="py-1.5 rounded-lg text-center text-[8.5px] font-bold border bg-white text-k-ink border-k-border"
                  >
                    {t}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="py-1.5 rounded-full bg-k-ink text-white text-center text-[9.5px] font-bold">
            เช็กคิวว่างอัตโนมัติ (จ. / อ. / พ.)
          </div>
        </div>
      );

    case 'nickname':
      return (
        <div className="flex-1 bg-white p-3.5 flex flex-col justify-between animate-fadeIn">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-k-mint-soft text-k-mint-deep text-[8.5px] font-extrabold">
              <ShieldCheck className="w-3 h-3" /> ข้อมูลเป็นความลับ PDPA
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <div className="py-1.5 px-2 rounded-xl bg-k-mint-soft border border-k-mint text-[9px] font-extrabold text-k-mint-deep text-center">
                นักศึกษา
              </div>
              <div className="py-1.5 px-2 rounded-xl bg-k-surface border border-k-border text-[9px] font-bold text-k-slate text-center">
                บุคลากร
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="px-2.5 py-1.5 rounded-xl bg-k-surface border border-k-border text-[9.5px] font-semibold text-k-ink truncate">
                คณะแพทยศาสตร์วชิรพยาบาล (ปี 1)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="px-2.5 py-1.5 rounded-xl bg-k-surface border border-k-border text-[9.5px] font-semibold text-k-ink">
                  น้องฟุกุ
                </div>
                <div className="px-2.5 py-1.5 rounded-xl bg-k-surface border border-k-border text-[9.5px] font-semibold text-k-ink">
                  08x-xxx-xxxx
                </div>
              </div>
              <div className="p-2 rounded-xl bg-k-cream border border-k-border space-y-1">
                <span className="block text-[8.5px] font-extrabold text-k-ink">ประวัติรับบริการ</span>
                <div className="grid grid-cols-2 gap-1 text-[8px] font-bold">
                  <span className="py-1 rounded-lg bg-k-ink text-white text-center">ครั้งแรก</span>
                  <span className="py-1 rounded-lg bg-white border border-k-border text-k-ink text-center">เคยรับบริการแล้ว</span>
                </div>
              </div>
            </div>
          </div>
          <div className="py-2 rounded-full bg-k-blue text-white text-center text-[10px] font-bold">
            ยืนยันส่งคำขอนัดหมาย
          </div>
        </div>
      );

    case 'supara':
    default:
      return (
        <div className="flex-1 bg-k-surface p-3.5 flex flex-col justify-center items-center text-center space-y-2 animate-fadeIn">
          <div className="w-10 h-10 rounded-full bg-k-mint-soft text-k-mint-deep flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-k-ink">ส่งคำขอนัดหมายสำเร็จ!</p>
            <p className="text-[10.5px] font-extrabold text-k-blue mt-0.5">
              รหัสอ้างอิง: BK-4821
            </p>
          </div>
          <div className="w-full bg-white rounded-2xl p-2.5 text-left text-[9.5px] text-k-slate space-y-1 border border-k-border">
            <p>
              <strong className="text-k-ink">สถานที่:</strong> ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ
            </p>
            <p>
              <strong className="text-k-ink">เวลาทำการ:</strong> จ. / อ. / พ. (09.00–12.00, 13.00–15.00)
            </p>
            <p>
              <strong className="text-k-ink">Hot line:</strong> 063-946-7477, 063-946-7988
            </p>
          </div>
          <div className="w-full rounded-xl bg-k-coral text-white py-2 px-3 flex items-center justify-center gap-1.5 text-[9.5px] font-extrabold shadow-sm">
            <Phone className="w-3.5 h-3.5" /> สายด่วนสุขภาพจิต 1323 (24 ชม.)
          </div>
        </div>
      );
  }
}

// Helper: Render Titanium iPhone with Pop-Out Notification Card on Lockscreen
function ShowcasePhone({ stepId, compact = false }: { stepId: string; compact?: boolean }) {
  const isLockscreen = stepId === 'line-notify';

  const floatingNotif = (
    <div
      aria-hidden={!isLockscreen}
      className={`absolute left-1/2 -translate-x-1/2 top-[43%] z-40 transition-all duration-500 ease-out pointer-events-none ${
        compact ? 'w-[280px] sm:w-[310px]' : 'w-[332px] xl:w-[358px]'
      } ${
        isLockscreen
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-4 scale-95'
      }`}
    >
      <div className="bg-white/95 backdrop-blur-md rounded-2xl p-3.5 shadow-[0_20px_42px_rgba(0,0,0,0.24)] border border-white flex items-start gap-3">
        <img
          src="/nmu-smile-icon.png"
          alt="NMU-Smile"
          className="w-9 h-9 rounded-xl border border-k-border object-cover shrink-0 mt-0.5"
        />
        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-k-muted">NMU-Smile • ศูนย์ศุภร</span>
            <span className="text-[10px] font-semibold text-k-muted">ตอนนี้</span>
          </div>
          <p className="text-xs font-extrabold text-k-ink leading-snug mt-0.5">
            วันนี้ใจคุณเป็นยังไงบ้าง? มาคัดกรองมาตรฐาน 2Q → ST-5 กันไหม
          </p>
          <p className="text-[10px] text-k-slate font-medium mt-0.5">
            แตะเพื่อเริ่มตรวจฟรี ไม่ระบุตัวตน 100%
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <IPhoneMockup
      size={compact ? 'compact' : 'default'}
      darkStatusBar={isLockscreen}
      statusBarBgClass={isLockscreen ? 'bg-[#177068]' : 'bg-white'}
      homeBarBgClass={isLockscreen ? 'bg-[#114247]' : 'bg-white'}
      timeText="21:03"
      floatingOverlay={floatingNotif}
    >
      <div key={stepId} className="flex-1 overflow-hidden flex flex-col">
        <PhoneScreenContent stepId={stepId} />
      </div>
    </IPhoneMockup>
  );
}

// =========================================================================
// Main Component: TRUE Kodomamo Physical Multi-Section Sticky Scroll
// =========================================================================
export function PhoneShowcase({
  onStartAssessment,
  onOpenRelief,
  onOpenBooking,
}: PhoneShowcaseProps) {
  const { isEn } = useLanguage();
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  // Active Desktop chapter/step synchronized with real physical scroll across the 3 stacked sections
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [stepProgress, setStepProgress] = useState(0.25);

  // Mobile/Tablet responsive tap + gentle auto-cycle state
  const [mobileSteps, setMobileSteps] = useState<[number, number, number]>([0, 0, 0]);
  const [mobilePausedChapter, setMobilePausedChapter] = useState<number | null>(null);

  useEffect(() => {
    let rafId = 0;

    const syncScroll = () => {
      rafId = 0;
      if (window.innerWidth < 1024) return;

      const vh = window.innerHeight;
      const midY = vh * 0.5;
      let chosenChapter = 0;

      // Determine which physical color-blocked section is currently passing behind the center sticky iPhone
      for (let i = 0; i < CHAPTERS.length; i++) {
        const el = sectionRefs.current[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= midY && rect.bottom >= midY) {
          chosenChapter = i;
          break;
        }
        if (rect.bottom < midY) {
          chosenChapter = i;
        }
      }

      const activeEl = sectionRefs.current[chosenChapter];
      if (!activeEl) return;

      const rect = activeEl.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - vh);
      const localProgress = Math.max(0, Math.min(0.9999, -rect.top / scrollable));

      const stepCount = CHAPTERS[chosenChapter].steps.length;
      const exactStep = localProgress * stepCount;
      const nextStepIdx = Math.min(stepCount - 1, Math.floor(exactStep));
      const frac = Math.max(0.08, Math.min(1, exactStep - nextStepIdx));

      setActiveChapterIdx(chosenChapter);
      setActiveStepIdx(nextStepIdx);
      setStepProgress(frac);
    };

    const onScrollOrResize = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScroll);
    };

    syncScroll();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  // Gentle auto-cycle for Mobile/Tablet responsive showcase
  useEffect(() => {
    const id = window.setInterval(() => {
      setMobileSteps((prev) => [
        mobilePausedChapter === 0 ? prev[0] : (prev[0] + 1) % CHAPTERS[0].steps.length,
        mobilePausedChapter === 1 ? prev[1] : (prev[1] + 1) % CHAPTERS[1].steps.length,
        mobilePausedChapter === 2 ? prev[2] : (prev[2] + 1) % CHAPTERS[2].steps.length,
      ]);
    }, 4800);
    return () => window.clearInterval(id);
  }, [mobilePausedChapter]);

  // Clicking any step pill on Desktop smooth-scrolls physically to that step inside its color section!
  const scrollToStep = useCallback((chapterIndex: number, stepIndex: number) => {
    const el = sectionRefs.current[chapterIndex];
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    const sectionDocTop = window.scrollY + rect.top;
    const stepCount = CHAPTERS[chapterIndex].steps.length;
    const targetY = sectionDocTop + ((stepIndex + 0.25) / stepCount) * scrollable;

    setActiveChapterIdx(chapterIndex);
    setActiveStepIdx(stepIndex);
    setStepProgress(0.25);
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const handlePrimaryCta = (chapterIndex: number) => {
    if (chapterIndex === 0 || chapterIndex === 1) onStartAssessment();
    else onOpenBooking();
  };

  const currentDesktopChapter = CHAPTERS[activeChapterIdx] ?? CHAPTERS[0];
  const currentDesktopStep =
    currentDesktopChapter.steps[activeStepIdx] ?? currentDesktopChapter.steps[0];

  return (
    <div className="w-full">
      {/* ===================================================================== */}
      {/* 1. DESKTOP / LAPTOP (lg+): TRUE KODOMAMO PHYSICAL SCROLL SHOWCASE     */}
      {/*    - 3 real stacked color-blocked sections (Mint -> Coral -> Blue)    */}
      {/*      physically scroll up behind ONE continuous sticky Titanium iPhone*/}
      {/*    - Zero pagination dots, zero clutter bars!                         */}
      {/* ===================================================================== */}
      <div
        aria-label="สาธิตการใช้งาน NMU-Smile แบบเลื่อนตามหน้าจอ"
        className="hidden lg:block relative w-full"
      >
        {/* Continuous Sticky Titanium iPhone Rail spanning ALL 3 physical color sections */}
        <div className="pointer-events-none absolute inset-0 z-20">
          <div className="sticky top-0 h-screen flex items-center justify-center pt-12">
            <div className="pointer-events-auto">
              <ShowcasePhone stepId={currentDesktopStep.id} />
            </div>
          </div>
        </div>

        {/* 3 Real Stacked Color-Blocked Sections that physically scroll upward behind the Sticky Phone */}
        <div className="relative z-10 w-full">
          {CHAPTERS.map((ch, cIdx) => {
            const isThisChapterActive = cIdx === activeChapterIdx;
            const visibleStepIdx = isThisChapterActive
              ? activeStepIdx
              : cIdx < activeChapterIdx
                ? ch.steps.length - 1
                : 0;

            return (
              <section
                key={ch.id}
                ref={(el) => {
                  sectionRefs.current[cIdx] = el;
                }}
                className="relative w-full dot-texture-light"
                style={{
                  backgroundColor: ch.bg,
                  minHeight: `${ch.runwayVh}vh`,
                }}
              >
                {/* Section's own Sticky Stage holds Left Copy & Right Pills cleanly while scrolling its steps,
                    then physically scrolls away upward when the next color section pushes in! */}
                <div className="sticky top-0 h-screen w-full flex items-center pt-12 px-8 xl:px-12">
                  <div className="max-w-6xl w-full mx-auto grid grid-cols-12 gap-6 xl:gap-10 items-center">
                    {/* NARRATIVE COLUMN (Left for Mint/Blue, Right for Coral) */}
                    <div
                      className={`col-span-4 text-white space-y-4 ${
                        ch.layout === 'reversed' ? 'order-3' : 'order-1'
                      }`}
                    >
                      <span className="inline-block px-4 py-1.5 rounded-xl bg-k-ink text-white text-xs font-extrabold tracking-wide shadow-md">
                        {isEn && CHAPTER_EN_MAP[ch.id] ? CHAPTER_EN_MAP[ch.id].badge : ch.badge}
                      </span>

                      <h2 className="text-3xl xl:text-[40px] font-extrabold leading-[1.18] tracking-tight">
                        {isEn && CHAPTER_EN_MAP[ch.id] ? CHAPTER_EN_MAP[ch.id].titleLine1 : ch.titleLine1}
                        <br />
                        {isEn && CHAPTER_EN_MAP[ch.id] ? CHAPTER_EN_MAP[ch.id].titleLine2 : ch.titleLine2}
                      </h2>

                      <p className="text-sm xl:text-[15px] text-white/95 leading-relaxed font-medium">
                        {isEn && CHAPTER_EN_MAP[ch.id] ? CHAPTER_EN_MAP[ch.id].description : ch.description}
                      </p>

                      <div className="pt-1 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handlePrimaryCta(cIdx)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-k-ink text-sm font-extrabold hover:bg-k-surface transition-all shadow-card-clean active:scale-95"
                        >
                          {cIdx === 1 && <Sparkles className="w-4 h-4 text-k-coral shrink-0" />}
                          <span>
                            {isEn && CHAPTER_EN_MAP[ch.id] ? CHAPTER_EN_MAP[ch.id].ctaLabel : ch.ctaLabel}
                          </span>
                          {cIdx !== 1 && (
                            <ArrowRight className={`w-4 h-4 shrink-0 ${ch.accentText}`} />
                          )}
                        </button>

                        {ch.secondaryCtaLabel && (
                          <button
                            type="button"
                            onClick={onOpenRelief}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/20 text-white text-sm font-bold hover:bg-white/30 transition-all border border-white/35"
                          >
                            <span>
                              {isEn && CHAPTER_EN_MAP[ch.id]?.secondaryCtaLabel
                                ? CHAPTER_EN_MAP[ch.id].secondaryCtaLabel
                                : ch.secondaryCtaLabel}
                            </span>
                          </button>
                        )}
                      </div>

                      <div
                        className={`pt-2 flex ${
                          ch.layout === 'reversed' ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <Mascot
                          color={ch.cloud}
                          size={140}
                          className="drop-shadow-[0_14px_24px_rgba(0,0,0,0.18)]"
                        />
                      </div>
                    </div>

                    {/* CENTER 4 COLUMNS: Open clear stage where the continuous Sticky Titanium iPhone glides */}
                    <div className="col-span-4 order-2" aria-hidden="true" />

                    {/* KODOMAMO STEP PILLS COLUMN */}
                    <div
                      className={`col-span-4 space-y-3 ${
                        ch.layout === 'reversed' ? 'order-1' : 'order-3'
                      }`}
                    >
                      {ch.steps.map((tab, sIdx) => {
                        const Icon = tab.icon;
                        const isActive = isThisChapterActive && sIdx === visibleStepIdx;

                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => scrollToStep(cIdx, sIdx)}
                            aria-pressed={isActive}
                            className={`relative w-full text-left rounded-2xl px-4 py-4 transition-all duration-300 flex items-center gap-3.5 ${
                              isActive
                                ? 'bg-k-ink text-white shadow-[0_14px_30px_rgba(0,0,0,0.22)] scale-[1.03]'
                                : 'bg-white text-k-ink hover:bg-white/95 shadow-[0_6px_20px_rgba(0,0,0,0.08)] hover:-translate-y-0.5'
                            }`}
                          >
                            <div
                              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                isActive ? 'bg-white/15 text-white' : `${tab.iconBg} ${tab.iconColor}`
                              }`}
                            >
                              <Icon className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 pb-1">
                              <span className="block text-sm font-extrabold leading-snug">
                                {tab.label}
                              </span>
                              <span
                                className={`block text-[11px] mt-0.5 leading-snug ${
                                  isActive ? 'text-white/75' : 'text-k-muted'
                                }`}
                              >
                                {tab.sub}
                              </span>
                            </div>

                            {isActive && (
                              <div
                                aria-hidden="true"
                                className="absolute bottom-2 left-4 right-4 h-[2.5px] rounded-full bg-white/25 overflow-hidden"
                              >
                                <div
                                  className="h-full rounded-full bg-white transition-[width] duration-75 ease-out"
                                  style={{ width: `${Math.round(stepProgress * 100)}%` }}
                                />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. MOBILE & TABLET (< lg): RESPONSIVE TITANIUM PHONE SHOWCASE         */}
      {/* ===================================================================== */}
      <div className="lg:hidden w-full">
        {CHAPTERS.map((ch, cIdx) => {
          const activeMobileIdx = mobileSteps[cIdx];
          const activeMobileStep = ch.steps[activeMobileIdx] ?? ch.steps[0];

          return (
            <section
              key={ch.id}
              className="relative w-full dot-texture-light py-12 px-4 sm:px-6 overflow-x-clip"
              style={{ backgroundColor: ch.bg }}
            >
              <div className="max-w-xl mx-auto space-y-6">
                <div className="flex items-start justify-between gap-3 text-white">
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <span className="inline-block px-3 py-1 rounded-lg bg-k-ink text-white text-[11px] font-extrabold shadow-sm">
                      {isEn && CHAPTER_EN_MAP[ch.id] ? CHAPTER_EN_MAP[ch.id].badge : ch.badge}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                      {isEn && CHAPTER_EN_MAP[ch.id] ? CHAPTER_EN_MAP[ch.id].titleLine1 : ch.titleLine1}
                      <br />
                      {isEn && CHAPTER_EN_MAP[ch.id] ? CHAPTER_EN_MAP[ch.id].titleLine2 : ch.titleLine2}
                    </h2>
                    <p className="text-xs sm:text-sm text-white/95 leading-relaxed font-medium">
                      {isEn && CHAPTER_EN_MAP[ch.id] ? CHAPTER_EN_MAP[ch.id].description : ch.description}
                    </p>
                  </div>

                  <div className="shrink-0 pt-2">
                    <Mascot color={ch.cloud} size={78} animate={false} />
                  </div>
                </div>

                {/* Centered Realistic Titanium iPhone */}
                <div className="flex justify-center py-2">
                  <ShowcasePhone stepId={activeMobileStep.id} compact />
                </div>

                {/* Interactive Kodomamo Step Pills */}
                <div className="space-y-2.5">
                  {ch.steps.map((tab, sIdx) => {
                    const Icon = tab.icon;
                    const isActive = sIdx === activeMobileIdx;

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setMobilePausedChapter(cIdx);
                          setMobileSteps((prev) => {
                            const next: [number, number, number] = [...prev] as [
                              number,
                              number,
                              number,
                            ];
                            next[cIdx] = sIdx;
                            return next;
                          });
                        }}
                        aria-pressed={isActive}
                        className={`relative w-full text-left rounded-2xl px-3.5 py-3.5 transition-all duration-200 flex items-center gap-3 overflow-hidden ${
                          isActive
                            ? 'bg-k-ink text-white shadow-cta-dark'
                            : 'bg-white text-k-ink shadow-card-clean'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isActive ? 'bg-white/15 text-white' : `${tab.iconBg} ${tab.iconColor}`
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1 pb-0.5">
                          <span className="block text-xs sm:text-sm font-extrabold leading-snug">
                            {tab.label}
                          </span>
                          <span
                            className={`block text-[11px] mt-0.5 leading-snug ${
                              isActive ? 'text-white/75' : 'text-k-muted'
                            }`}
                          >
                            {tab.sub}
                          </span>
                        </div>

                        {isActive && (
                          <span
                            key={`mob-prog-${cIdx}-${activeMobileIdx}`}
                            className="absolute bottom-0 left-0 h-[3px] bg-white animate-step-progress"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePrimaryCta(cIdx)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-k-ink text-xs sm:text-sm font-extrabold shadow-card-clean active:scale-95 transition-transform"
                  >
                    <span>{ch.ctaLabel}</span>
                    <ArrowRight className={`w-4 h-4 ${ch.accentText}`} />
                  </button>
                  {ch.secondaryCtaLabel && (
                    <button
                      type="button"
                      onClick={onOpenRelief}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/20 text-white text-xs sm:text-sm font-bold border border-white/35"
                    >
                      <span>{ch.secondaryCtaLabel}</span>
                    </button>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
