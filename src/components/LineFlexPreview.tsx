import { useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Clock,
  Calendar,
  Sparkles,
  MessageCircle,
  ShieldCheck,
  Bell,
  HeartHandshake,
} from 'lucide-react';

interface LineFlexPreviewProps {
  compact?: boolean;
  onOpenFeedbackPreview?: () => void;
}

type PreviewCardTab = 'confirm' | 'remind' | 'complete';

interface SimulatedIllustratedReply {
  heroImage: string;
  heroBg: string;
  badge: string;
  badgeCls: string;
  title: string;
  body: string;
  score?: number;
  scoreLabel?: string;
  infoRows?: { label: string; value: string; valueCls?: string }[];
  primaryBtn?: string;
  secondaryBtn?: string;
}

const RATING_LEVEL_LABELS: Record<number, { label: string; cls: string }> = {
  1: { label: 'ควรปรับปรุงอย่างยิ่ง', cls: 'text-[#D94662]' },
  2: { label: 'ควรปรับปรุง', cls: 'text-[#E07A22]' },
  3: { label: 'พอใช้ / ปานกลาง', cls: 'text-[#B4730A]' },
  4: { label: 'ประทับใจ / ดีมาก', cls: 'text-[#118C62]' },
  5: { label: 'ยอดเยี่ยม / อบอุ่นใจมากที่สุด', cls: 'text-[#118C62]' },
};

export function LineFlexPreview({
  compact = false,
  onOpenFeedbackPreview,
}: LineFlexPreviewProps) {
  const [activeCard, setActiveCard] = useState<PreviewCardTab>('confirm');
  const [includeNextAppt, setIncludeNextAppt] = useState(true);
  const [simulatedReply, setSimulatedReply] = useState<SimulatedIllustratedReply | null>(null);
  const [selectedScore, setSelectedScore] = useState<number | null>(null);

  const handleSelectTab = (tab: PreviewCardTab) => {
    setActiveCard(tab);
    setSimulatedReply(null);
    setSelectedScore(null);
  };

  const triggerConfirmReply = () => {
    setSimulatedReply({
      heroImage: '/images/line/card-reply-confirmed.jpg',
      heroBg: 'bg-[#FAF3E3]',
      badge: 'ยืนยันนัดหมายแล้ว',
      badgeCls: 'bg-[#E6FAF3] text-[#118C62]',
      title: 'ยืนยันนัดหมายเรียบร้อยครับ!',
      body: 'แล้วพบกันนะครับคุณภีม น้องฟุกุและทีมนักจิตวิทยาศูนย์ศุภรอัปเดตสถานะในระบบและเตรียมพร้อมต้อนรับคุณเรียบร้อยแล้วครับ',
      infoRows: [
        { label: 'รหัสอ้างอิง', value: 'BK-4821', valueCls: 'text-[#118C62]' },
        { label: 'วันที่นัดหมาย', value: 'พ. 23 ธ.ค.' },
        { label: 'ช่วงเวลา', value: '09:00 - 10:00 น.', valueCls: 'text-[#118C62]' },
        {
          label: 'สถานที่',
          value: 'ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ',
          valueCls: 'text-[#2B5CE6]',
        },
        { label: 'โทรศูนย์ศุภร', value: '063-946-7477 / 063-946-7988' },
      ],
      primaryBtn: 'ดูแผนที่ศูนย์ศุภร (ชั้น B3)',
    });
  };

  const triggerCancelReply = () => {
    setSimulatedReply({
      heroImage: '/images/line/card-reply-cancelled.jpg',
      heroBg: 'bg-[#FFF3F0]',
      badge: 'ยกเลิกนัดหมายแล้ว',
      badgeCls: 'bg-[#FFE8EE] text-[#D94662]',
      title: 'ยกเลิกนัดหมายเรียบร้อยแล้วครับ',
      body: 'น้องฟุกุคืนคิวช่วงเวลา 09:00 - 10:00 น. ให้เรียบร้อยแล้วนะครับ ไม่ต้องกังวลเลย หากวันไหนพร้อมสามารถกดจองนัดหมายใหม่ หรือแวะพักใจกับน้องฟุกุได้เสมอครับ',
      infoRows: [
        { label: 'รหัสอ้างอิง', value: 'BK-4821', valueCls: 'text-[#D94662]' },
        { label: 'วันที่เดิม', value: 'พ. 23 ธ.ค.' },
        { label: 'ช่วงเวลาเดิม', value: '09:00 - 10:00 น.' },
        { label: 'เวลาทำการ', value: 'จ. / อ. / พ. (09.00–12.00, 13.00–15.00)' },
      ],
      primaryBtn: 'จองนัดหมายใหม่เมื่อพร้อม',
      secondaryBtn: 'แวะมุมพักใจ / ฝึกหายใจกับน้องฟุกุ',
    });
  };

  const triggerRateReply = (score: number) => {
    setSelectedScore(score);
    const meta = RATING_LEVEL_LABELS[score] || RATING_LEVEL_LABELS[5];
    setSimulatedReply({
      heroImage: '/images/line/card-reply-rated.jpg',
      heroBg: 'bg-[#FFF8E6]',
      badge: `ประเมิน ${score} / 5 ดาว`,
      badgeCls: 'bg-[#FFF4D2] text-[#B4730A]',
      title: 'ขอบคุณสำหรับผลประเมินนะครับ!',
      body:
        score >= 4
          ? `ขอบคุณสำหรับคะแนน ${score}/5 นะครับคุณภีม! น้องฟุกุและพี่ ๆ ศูนย์ศุภรดีใจมากเลยที่วันนี้ช่วยให้คุณสบายใจขึ้นได้บ้าง ขอให้มีวันที่อ่อนโยนนะครับ`
          : `ขอบคุณสำหรับคะแนน ${score}/5 นะครับคุณภีม น้องฟุกุและทีมศูนย์ศุภรรับทราบทุกความรู้สึกและจะนำไปดูแลพัฒนาบริการให้ดียิ่งขึ้นเสมอนะครับ`,
      score,
      scoreLabel: meta.label,
      primaryBtn: 'เขียนข้อเสนอแนะ (ไม่ระบุตัวตน)',
      secondaryBtn: 'แวะมุมพักใจ / เปิด NMU-Smile',
    });
  };

  const cardTabs: { id: PreviewCardTab; label: string; sub: string; icon: typeof Calendar }[] = [
    { id: 'confirm', label: '1. ยืนยันการจอง', sub: 'ส่งทันทีหลังจอง', icon: CheckCircle2 },
    { id: 'remind', label: '2. เตือน 08:30 น.', sub: 'ลองกดปุ่มดูการ์ดตอบกลับ', icon: Bell },
    { id: 'complete', label: '3. หลังตรวจ + รีวิว', sub: 'ลองแตะดาวดูการ์ดขอบคุณ', icon: HeartHandshake },
  ];

  const renderBubble = (tab: PreviewCardTab) => {
    if (tab === 'confirm') {
      return (
        <div className="w-full max-w-[310px] rounded-[22px] overflow-hidden bg-white shadow-card-lift border border-black/10 text-left">
          <img
            src="/images/line/card-confirm-hero.jpg"
            alt="น้องฟุกุบันทึกนัดหมาย"
            className="w-full aspect-[16/9] object-cover bg-[#FAF3E3]"
          />
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#E6FAF3] text-[#118C62] text-[10px] font-extrabold">
                บันทึกนัดหมายแล้ว
              </span>
              <span className="text-[11px] font-extrabold text-[#1EC98F]">NMU-Smile</span>
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-[#1E1E22] leading-snug">
                ได้รับคำขอนัดหมายเรียบร้อยแล้วครับ
              </h4>
              <p className="text-[11px] text-[#5A6170] mt-1 leading-relaxed">
                น้องฟุกุสรุปรายละเอียดนัดหมายไว้ให้ด้านล่างนะครับ ข้อมูลทั้งหมดถูกเก็บเป็นความลับตามมาตรฐาน PDPA
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF3E3] border border-[#EDE3CC] p-3 space-y-1.5 text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold">รหัสอ้างอิง</span>
                <span className="text-[#118C62] font-extrabold tabular-nums">BK-4821</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold">วันที่นัดหมาย</span>
                <span className="text-[#1E1E22] font-extrabold">พ. 23 ธ.ค.</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold">ช่วงเวลา</span>
                <span className="text-[#1E1E22] font-extrabold">09:00 - 10:00 น.</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold">นามแฝง</span>
                <span className="text-[#1E1E22] font-extrabold">ภีม</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold">สังกัด</span>
                <span className="text-[#1E1E22] font-extrabold text-right">
                  คณะแพทยศาสตร์วชิรพยาบาล (ปี 1)
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold shrink-0">สถานที่</span>
                <span className="text-[#2B5CE6] font-extrabold text-right">
                  ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ
                </span>
              </div>
            </div>
            <p className="text-[10px] text-[#828996] leading-relaxed">
              ในเช้าวันนัดเวลา 08:30 น. น้องฟุกุจะส่งข้อความเตือนพร้อมปุ่มยืนยันนัดให้อีกครั้งนะครับ
            </p>
            <div className="space-y-1.5 pt-1">
              <div className="w-full py-2 rounded-xl bg-[#1EC98F] text-white text-xs font-extrabold text-center">
                จัดการนัดหมาย / เลื่อนนัด
              </div>
              <div className="w-full py-2 rounded-xl bg-[#FAF3E3] text-[#1E1E22] text-xs font-extrabold text-center flex items-center justify-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#2B5CE6]" /> ดูแผนที่ศูนย์ศุภร (ชั้น B3)
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (tab === 'remind') {
      return (
        <div className="w-full max-w-[310px] rounded-[22px] overflow-hidden bg-white shadow-card-lift border border-black/10 text-left">
          <img
            src="/images/line/card-remind-hero.jpg"
            alt="น้องฟุกุแจ้งเตือนนัดหมายเช้า 08:30 น."
            className="w-full aspect-[16/9] object-cover bg-[#FFF6DA]"
          />
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFF4D2] text-[#B4730A] text-[10px] font-extrabold">
                แจ้งเตือนนัดหมายวันนี้
              </span>
              <span className="text-[11px] font-extrabold text-[#B4730A] inline-flex items-center gap-1">
                <Clock className="w-3 h-3" /> 08:30 น.
              </span>
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-[#1E1E22] leading-snug">
                อรุณสวัสดิ์ครับคุณภีม
              </h4>
              <p className="text-[11px] text-[#5A6170] mt-1 leading-relaxed">
                วันนี้มีนัดหมายตามรายละเอียดด้านล่างครับ สามารถกดยืนยัน เลื่อนนัด หรือยกเลิกนัดจากปุ่มด้านล่างได้เลย
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF3E3] border border-[#EDE3CC] p-3 space-y-1.5 text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold">รหัสอ้างอิง</span>
                <span className="text-[#B4730A] font-extrabold tabular-nums">BK-4821</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold">วันที่</span>
                <span className="text-[#1E1E22] font-extrabold">พ. 23 ธ.ค.</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold">เวลา</span>
                <span className="text-[#118C62] font-extrabold">09:00 - 10:00 น.</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold shrink-0">สถานที่</span>
                <span className="text-[#2B5CE6] font-extrabold text-right">
                  ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ
                </span>
              </div>
            </div>
            <div className="space-y-1.5 pt-1">
              <button
                type="button"
                onClick={triggerConfirmReply}
                className="w-full py-2.5 rounded-xl bg-[#1EC98F] hover:bg-[#17A777] text-white text-xs font-extrabold transition-colors active:scale-[0.99]"
              >
                ยืนยันนัดหมาย (ลองกดดูการ์ดตอบกลับ)
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSimulatedReply({
                      heroImage: '/images/line/card-confirm-hero.jpg',
                      heroBg: 'bg-[#EEF4FF]',
                      badge: 'เปิดหน้า LIFF เลื่อนนัด',
                      badgeCls: 'bg-[#EEF4FF] text-[#2B5CE6]',
                      title: 'เปิดหน้าเลือกวัน-เวลาใหม่ทันที',
                      body: 'ปุ่มนี้จะเปิดหน้าจองคิวในโหมดเลื่อนนัด (?tab=booking&reschedule=...) เพื่อให้ผู้ใช้เลือกวันจันทร์ / อังคาร / พุธ ใหม่และส่งการ์ดอัปเดตทันทีครับ',
                    })
                  }
                  className="py-2 rounded-xl bg-[#FAF3E3] hover:bg-[#F2E6CC] text-[#1E1E22] text-xs font-extrabold transition-colors"
                >
                  เลื่อนนัด
                </button>
                <button
                  type="button"
                  onClick={triggerCancelReply}
                  className="py-2 rounded-xl bg-[#FFE8EE] hover:bg-[#FFD6E1] text-[#D94662] text-xs font-extrabold transition-colors"
                >
                  ยกเลิกนัด
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full max-w-[310px] rounded-[22px] overflow-hidden bg-white shadow-card-lift border border-black/10 text-left">
        <img
          src="/images/line/card-complete-hero.jpg"
          alt="น้องฟุกุขอบคุณหลังรับบริการ"
          className="w-full aspect-[16/9] object-cover bg-[#E6FAF3]"
        />
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#E6FAF3] text-[#118C62] text-[10px] font-extrabold">
              เสร็จสิ้นการรับบริการ
            </span>
            <span className="text-[11px] font-extrabold text-[#1EC98F]">NMU-Smile</span>
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-[#1E1E22] leading-snug">
              ขอบคุณที่มาพบกันวันนี้นะครับคุณภีม
            </h4>
            <p className="text-[11px] text-[#5A6170] mt-1 leading-relaxed">
              น้องฟุกุเป็นกำลังใจให้เสมอนะครับ ดูแลพักผ่อนให้เต็มที่และค่อย ๆ ก้าวไปทีละนิดนะครับ
            </p>
          </div>

          {includeNextAppt && (
            <div className="rounded-2xl bg-[#EEF4FF] border border-[#C8DCFF] p-3 space-y-1.5 text-[11px]">
              <p className="font-extrabold text-[#2B5CE6] text-xs">นัดหมายครั้งถัดไปของคุณ</p>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold">วันที่นัดต่อ</span>
                <span className="text-[#1E1E22] font-extrabold">อ. 5 ม.ค. 70</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold">ช่วงเวลา</span>
                <span className="text-[#2B5CE6] font-extrabold">10:00 - 11:00 น.</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6E7480] font-bold shrink-0">สถานที่</span>
                <span className="text-[#4A5568] font-bold text-right">
                  ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ
                </span>
              </div>
            </div>
          )}

          {/* 5-Level In-Chat Nong Fuku Rating Horizontal Row */}
          <div className="rounded-2xl bg-[#FAF3E3] border border-[#EDE3CC] p-3 space-y-2">
            <div className="text-center">
              <p className="text-xs font-extrabold text-[#1E1E22]">วันนี้รู้สึกอย่างไรบ้างครับ?</p>
              <p className="text-[10px] text-[#6E7480]">
                แตะที่รูปน้องฟุกุเพื่อให้คะแนนความพึงพอใจได้เลย (1–5)
              </p>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[1, 2, 3, 4, 5].map((score) => {
                const isPicked = selectedScore === score;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() => triggerRateReply(score)}
                    className={`rounded-xl bg-[#FFFDF7] p-1 border transition-all flex flex-col items-center hover:-translate-y-0.5 active:scale-95 ${
                      isPicked
                        ? 'border-[#1EC98F] ring-2 ring-[#1EC98F]/35 shadow-sm'
                        : 'border-[#EDE3CC] hover:border-[#1EC98F]/60'
                    }`}
                    title={`ลองกดให้คะแนน ${score}/5`}
                  >
                    <img
                      src={`/images/rating/fuku-rate-${score}.jpg`}
                      alt={`น้องฟุกุระดับ ${score}`}
                      className="w-full aspect-square rounded-lg object-cover"
                    />
                    <span className="text-[10px] font-extrabold text-[#1E1E22] mt-0.5 tabular-nums">
                      {score}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[9px] font-bold px-0.5">
              <span className="text-[#828996]">1 น้อยที่สุด</span>
              <span className="text-[#118C62]">5 มากที่สุด</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-squircle-lg border-2 border-k-border shadow-card-clean overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-k-border bg-k-cream/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-k-mint text-white flex items-center justify-center shrink-0">
            <MessageCircle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-k-ink">
              ตัวอย่างการ์ด LINE OA + การ์ดตอบกลับภาพประกอบ (Flex Message)
            </h3>
            <p className="text-[11px] text-k-slate font-medium">
              ดีไซน์คุมธีม NMU-Smile ศูนย์ศุภร ครบทั้ง 3 การ์ดแจ้งเตือน และ 3 การ์ดตอบกลับ 08:30 / รีวิว
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-k-mint-soft text-k-mint-deep text-[10px] font-extrabold">
          <ShieldCheck className="w-3.5 h-3.5" /> PDPA Lock-Screen Safe
        </span>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="p-4 sm:p-5 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-k-surface p-1.5 rounded-2xl border border-k-border">
          {cardTabs.map((t) => {
            const Icon = t.icon;
            const active = activeCard === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTab(t.id)}
                className={`px-3 py-2.5 rounded-xl text-left transition-all flex items-center gap-2.5 ${
                  active
                    ? 'bg-k-ink text-white shadow-sm'
                    : 'text-k-slate hover:bg-white/70 hover:text-k-ink'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-k-mint' : 'text-k-muted'}`} />
                <div className="min-w-0">
                  <span className="block text-xs font-extrabold truncate">{t.label}</span>
                  <span
                    className={`block text-[10px] font-semibold truncate ${
                      active ? 'text-white/75' : 'text-k-muted'
                    }`}
                  >
                    {t.sub}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quick Reply Test Shortcuts for Card 2 & Card 3 */}
        {activeCard === 'remind' && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-k-yellow-soft/75 border border-k-yellow/45 rounded-2xl px-3.5 py-2.5 text-xs">
            <span className="font-bold text-k-ink inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-k-yellow-deep" /> ลองกดปุ่มยืนยันหรือยกเลิกบนการ์ด เพื่อดูการ์ด Reply ภาพประกอบน้องฟุกุครับ
            </span>
          </div>
        )}

        {activeCard === 'complete' && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-k-blue-soft/65 border border-k-blue/25 rounded-2xl px-3.5 py-2.5 text-xs">
            <span className="font-bold text-k-ink inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-k-blue" /> ลองแตะรูปน้องฟุกุ 1–5 เพื่อดูการ์ดตอบกลับขอบคุณหลังรีวิวครับ
            </span>
            <label className="inline-flex items-center gap-2 cursor-pointer font-extrabold text-k-blue-deep">
              <input
                type="checkbox"
                checked={includeNextAppt}
                onChange={(e) => setIncludeNextAppt(e.target.checked)}
                className="w-4 h-4 accent-[#3B6AF0] rounded"
              />
              แสดงกล่องนัดครั้งถัดไป
            </label>
          </div>
        )}

        {/* Simulated Cozy LINE Chat Canvas */}
        <div
          className={`rounded-2xl bg-[#8CABD9]/35 border border-[#8CABD9]/50 p-4 sm:p-6 flex flex-col items-center gap-4 ${
            compact ? '' : 'min-h-[420px]'
          }`}
        >
          <div className="w-full max-w-[356px] flex items-start gap-2.5">
            <img
              src="/nmu-smile-icon.png"
              alt="NMU-Smile OA"
              className="w-9 h-9 rounded-full border-2 border-white shadow-sm shrink-0 bg-white object-cover"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <span className="block text-[11px] font-extrabold text-k-ink/80">
                NMU-Smile Official
              </span>
              <div className="flex items-end gap-1.5">
                {renderBubble(activeCard)}
                <span className="text-[9px] font-bold text-k-ink/55 shrink-0 pb-1">
                  {activeCard === 'remind' ? '08:30' : '12:09'}
                </span>
              </div>
            </div>
          </div>

          {/* Instant Illustrated Webhook Reply Card Preview */}
          {simulatedReply && (
            <div className="w-full max-w-[356px] flex items-start gap-2.5 animate-fadeIn">
              <img
                src="/nmu-smile-icon.png"
                alt="NMU-Smile Reply"
                className="w-9 h-9 rounded-full border-2 border-white shadow-sm shrink-0 bg-white object-cover"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <span className="block text-[11px] font-extrabold text-k-ink/80">
                  NMU-Smile Reply (ตอบกลับอัตโนมัติ)
                </span>
                <div className="w-full max-w-[310px] rounded-[22px] overflow-hidden bg-white shadow-card-lift border border-black/10 text-left">
                  <img
                    src={simulatedReply.heroImage}
                    alt={simulatedReply.title}
                    className={`w-full aspect-[16/9] object-cover ${simulatedReply.heroBg}`}
                  />
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${simulatedReply.badgeCls}`}
                      >
                        {simulatedReply.badge}
                      </span>
                      <span className="text-[11px] font-extrabold text-[#1EC98F]">NMU-Smile</span>
                    </div>

                    <p className="text-sm font-extrabold text-[#1E1E22] leading-snug">
                      {simulatedReply.title}
                    </p>

                    {simulatedReply.score && (
                      <div className="rounded-2xl bg-[#FAF3E3] border border-[#EDE3CC] p-2.5 flex items-center gap-3">
                        <img
                          src={`/images/rating/fuku-rate-${simulatedReply.score}.jpg`}
                          alt={`คะแนน ${simulatedReply.score}/5`}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#EDE3CC]"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#1E1E22]">
                            คะแนนความพึงพอใจ: {simulatedReply.score} / 5
                          </p>
                          <p
                            className={`text-[11px] font-extrabold ${
                              RATING_LEVEL_LABELS[simulatedReply.score]?.cls || 'text-[#118C62]'
                            }`}
                          >
                            {simulatedReply.scoreLabel}
                          </p>
                          <p className="text-[10px] text-[#828996]">รหัสอ้างอิง BK-4821</p>
                        </div>
                      </div>
                    )}

                    <p className="text-[11px] text-[#5A6170] leading-relaxed">
                      {simulatedReply.body}
                    </p>

                    {simulatedReply.infoRows && (
                      <div className="rounded-2xl bg-[#FAF3E3] border border-[#EDE3CC] p-3 space-y-1.5 text-[11px]">
                        {simulatedReply.infoRows.map((r) => (
                          <div key={r.label} className="flex justify-between gap-2">
                            <span className="text-[#6E7480] font-bold shrink-0">{r.label}</span>
                            <span
                              className={`font-extrabold text-right ${
                                r.valueCls || 'text-[#1E1E22]'
                              }`}
                            >
                              {r.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {(simulatedReply.primaryBtn || simulatedReply.secondaryBtn) && (
                      <div className="space-y-1.5 pt-0.5">
                        {simulatedReply.primaryBtn &&
                          (simulatedReply.score && onOpenFeedbackPreview ? (
                            <button
                              type="button"
                              onClick={onOpenFeedbackPreview}
                              className="w-full py-2 rounded-xl bg-[#1EC98F] hover:bg-[#17A777] text-white text-xs font-extrabold text-center transition-colors active:scale-[0.99]"
                            >
                              {simulatedReply.primaryBtn}
                            </button>
                          ) : (
                            <div className="w-full py-2 rounded-xl bg-[#1EC98F] text-white text-xs font-extrabold text-center">
                              {simulatedReply.primaryBtn}
                            </div>
                          ))}
                        {simulatedReply.secondaryBtn && (
                          <div className="w-full py-2 rounded-xl bg-[#FAF3E3] text-[#1E1E22] text-xs font-extrabold text-center">
                            {simulatedReply.secondaryBtn}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
