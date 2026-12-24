import { useState, useMemo } from 'react';
import { Mascot } from '../components/Mascot';
import { useLanguage } from '../contexts/LanguageContext';
import {
  ChevronDown,
  MapPin,
  Clock,
  Phone,
  PhoneCall,
  ShieldCheck,
  Building2,
  Search,
  X,
  Lock,
  Smartphone,
  HeartHandshake,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Sparkles,
  HelpCircle,
} from 'lucide-react';

interface FAQScreenProps {
  onOpenAdmin?: () => void;
}

type FaqCategory = 'all' | 'privacy' | 'service' | 'emergency';

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  categoryLabel: string;
  categoryLabelEn: string;
  q: string;
  qEn: string;
  a: string;
  aEn: string;
  icon: typeof Lock;
  iconBg: string;
  iconColor: string;
}

const CLINIC_LOCATION = 'ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช';
const CLINIC_LOCATION_EN = 'Suphorn Center, Floor B3, Dipangkorn Rasmijoti Bldg., Navamindradhiraj University';

const FAQS: FaqItem[] = [
  {
    id: 'confidentiality',
    category: 'privacy',
    categoryLabel: 'ความเป็นส่วนตัว',
    categoryLabelEn: 'Privacy',
    q: 'มาพบศูนย์ศุภร มีใครรู้ไหม? จะมีประวัติในคณะหรือเกรดหรือไม่?',
    qEn: 'Will anyone know if I visit Suphorn Center? Does it appear on my academic record?',
    a: 'เป็นความลับทางการแพทย์ 100% ครับ ข้อมูลทั้งหมดอยู่ภายใต้จรรยาบรรณวิชาชีพและกฎหมาย PDPA ไม่มีบุคคลภายนอก อาจารย์ คณะ หรือผู้บริหารสามารถเข้าถึงได้ และไม่มีการบันทึกลงในระบบทะเบียนประวัติการศึกษาหรือประวัติการทำงานใด ๆ ทั้งสิ้น',
    aEn: '100% medically confidential under professional ethics and Thailand PDPA. No faculty, advisor, or administrator can access your records, and nothing is ever added to your academic or HR file.',
    icon: Lock,
    iconBg: 'bg-k-mint-soft',
    iconColor: 'text-k-mint-deep',
  },
  {
    id: 'client-side-data',
    category: 'privacy',
    categoryLabel: 'ความเป็นส่วนตัว',
    categoryLabelEn: 'Privacy',
    q: 'ข้อมูลการทำแบบประเมินบน NMU-Smile ถูกจัดเก็บไว้ที่ไหน?',
    qEn: 'How is my screening data protected on NMU-Smile?',
    a: 'ผลการประเมินของคุณเป็นแบบไม่ระบุตัวตน 100% ไม่มีการเก็บชื่อ รหัสนักศึกษา เบอร์โทร หรือ LINE ID คู่กับผลคะแนน คุณเป็นผู้ถือการ์ดสรุปผล (Summary Card) และตัดสินใจยื่นให้เจ้าหน้าที่ดูด้วยตนเองครับ',
    aEn: 'Your screening is 100% anonymous — no name, student ID, phone number, or LINE ID is ever linked to your score. You keep your Summary Card and choose whether to share it with a counselor.',
    icon: Smartphone,
    iconBg: 'bg-k-blue-soft',
    iconColor: 'text-k-blue-deep',
  },
  {
    id: 'no-judgment',
    category: 'service',
    categoryLabel: 'การรับบริการ',
    categoryLabelEn: 'Counseling',
    q: 'นักจิตวิทยาจะตัดสินเราไหม และต้องเตรียมตัวอย่างไรก่อนมา?',
    qEn: 'Will the psychologist judge me? How should I prepare?',
    a: 'นักจิตวิทยาจะไม่ตัดสิน ตำหนิ หรือตีตราใด ๆ ทั้งสิ้น บรรยากาศในการพูดคุยเป็นกันเองเหมือนคุยกับคนที่รับฟังและเข้าใจอย่างลึกซึ้ง คุณไม่ต้องเตรียมเอกสารหรือคำพูดให้สมบูรณ์แบบ เพียงแค่มาเล่าในสิ่งที่สบายใจได้เลยครับ',
    aEn: 'Never. Sessions are warm, non-judgmental, and completely safe. You do not need to prepare documents or perfect words — simply come as you are and share at your own pace.',
    icon: HeartHandshake,
    iconBg: 'bg-k-yellow-soft',
    iconColor: 'text-k-yellow-deep',
  },
  {
    id: 'free-service',
    category: 'service',
    categoryLabel: 'การรับบริการ',
    categoryLabelEn: 'Fees & Rights',
    q: 'ค่าใช้จ่ายในการเข้ารับบริการที่ศูนย์ศุภรเป็นอย่างไร?',
    qEn: 'Are there any fees for Suphorn Center counseling?',
    a: 'สำหรับนักศึกษาและบุคลากร ม.นวมินทราธิราช ไม่มีค่าใช้จ่ายเฉพาะกรณีที่ย้ายสิทธิหลักประกันสุขภาพแห่งชาติ (บัตรทอง) มาที่โรงพยาบาลวชิรพยาบาลแล้วเท่านั้น หากยังไม่ได้ย้ายสิทธิมาที่โรงพยาบาลวชิรพยาบาลจะมีค่าบริการตามเกณฑ์ของโรงพยาบาลครับ (ส่วนการทำแบบคัดกรองออนไลน์บน NMU-Smile และการโทรสายด่วนสุขภาพจิต 1323 ใช้บริการฟรีตลอด 24 ชม.)',
    aEn: 'Free of charge only for NMU students and staff who have transferred their Universal Coverage (Gold Card) healthcare right to Vajira Hospital; otherwise standard hospital fees apply. Online screening on NMU-Smile and Hotline 1323 are always free 24/7.',
    icon: BadgeCheck,
    iconBg: 'bg-k-mint-soft',
    iconColor: 'text-k-mint-deep',
  },
  {
    id: 'visit-process',
    category: 'service',
    categoryLabel: 'การรับบริการ',
    categoryLabelEn: 'Visit Info',
    q: 'เมื่อนัดหมายแล้วต้องเดินทางไปที่ไหน และใช้เวลาพูดคุยนานเท่าไร?',
    qEn: 'Where do I go for my appointment and how long is a session?',
    a: `สามารถเดินทางมาพบนักจิตวิทยาด้วยตนเองที่ ${CLINIC_LOCATION} ในวันและเวลาที่เจ้าหน้าที่ยืนยันคิว โดยปกติใช้เวลาพูดคุยประมาณ 45–60 นาทีในห้องให้คำปรึกษาส่วนตัว หากต้องการเลื่อนคิวสามารถแจ้งผ่านช่องทางที่เจ้าหน้าที่ติดต่อยืนยันได้ทันทีครับ`,
    aEn: `Visit ${CLINIC_LOCATION_EN} at your confirmed Mon/Tue/Wed time slot. Each session lasts around 45–60 minutes in a private counseling room.`,
    icon: CalendarClock,
    iconBg: 'bg-k-blue-soft',
    iconColor: 'text-k-blue-deep',
  },
  {
    id: 'crisis-help',
    category: 'emergency',
    categoryLabel: 'ภาวะเร่งด่วน',
    categoryLabelEn: 'Emergency',
    q: 'หากอยู่ในภาวะวิกฤตกลางดึก หรือต้องการคนรับฟังทันที ติดต่อที่ไหนได้บ้าง?',
    qEn: 'Who can I call in an urgent crisis or late at night?',
    a: 'คุณสามารถกดโทรติดต่อ "สายด่วนสุขภาพจิต 1323" (กรมสุขภาพจิต) ได้ฟรีตลอด 24 ชั่วโมง หรือโทร Hot line ศูนย์ศุภร 063-946-7477 และ 063-946-7988 (วันจันทร์ / อังคาร / พุธ เวลา 09.00 - 12.00 น. และ 13.00 - 15.00 น.) และในกรณีฉุกเฉินทางการแพทย์สามารถติดต่อห้องฉุกเฉินวชิรพยาบาลได้ทันทีครับ',
    aEn: 'Call the 24/7 Thailand Mental Health Hotline at 1323 (free), or Suphorn Center Hotlines 063-946-7477 / 063-946-7988 (Mon–Wed, 09:00–12:00 & 13:00–15:00). For medical emergencies, go directly to Vajira Hospital ER.',
    icon: PhoneCall,
    iconBg: 'bg-k-coral-soft',
    iconColor: 'text-k-coral-deep',
  },
];

const PREP_CHECKLIST = [
  'ไม่ต้องเตรียมเอกสารหรือเรียงลำดับคำพูดให้เป๊ะ มาเพียงแค่หัวใจที่อยากระบายหรืออยากพักใจก็พอ',
  'สามารถบันทึกภาพการ์ดสรุปผล (Summary Card) จาก NMU-Smile มายื่นให้นักจิตวิทยาเพื่อเริ่มคุยได้ง่ายขึ้น',
  'เลือกเล่าเฉพาะเรื่องที่พร้อมและสบายใจ หากประเด็นไหนยังไม่พร้อมเล่า สามารถบอกได้ทันที',
  'ใช้เวลาพูดคุยรอบละประมาณ 45–60 นาที ในห้องส่วนตัวที่เป็นความลับและไร้การตัดสิน',
];

const PREP_CHECKLIST_EN = [
  'No paperwork or rehearsed speech required — just bring whatever is on your mind.',
  'You may save your NMU-Smile Summary Card PNG to help start the conversation smoothly.',
  'Share only what feels comfortable — you are always in control of your pace.',
  'Sessions run about 45–60 minutes in a confidential, non-judgmental private room.',
];

export function FAQScreen({ onOpenAdmin }: FAQScreenProps) {
  const { isEn, t } = useLanguage();
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);
  const [activeCategory, setActiveCategory] = useState<FaqCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categoryCounts = useMemo(
    () => ({
      all: FAQS.length,
      privacy: FAQS.filter((f) => f.category === 'privacy').length,
      service: FAQS.filter((f) => f.category === 'service').length,
      emergency: FAQS.filter((f) => f.category === 'emergency').length,
    }),
    []
  );

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQS.filter((faq) => {
      if (activeCategory !== 'all' && faq.category !== activeCategory) return false;
      if (!q) return true;
      return (
        faq.q.toLowerCase().includes(q) ||
        faq.a.toLowerCase().includes(q) ||
        faq.qEn.toLowerCase().includes(q) ||
        faq.aEn.toLowerCase().includes(q) ||
        faq.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  const toggleAccordion = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const categories: { id: FaqCategory; label: string }[] = [
    { id: 'all', label: t('ทั้งหมด', 'All') },
    { id: 'privacy', label: t('ความเป็นส่วนตัว', 'Privacy') },
    { id: 'service', label: t('การรับบริการ', 'Service') },
    { id: 'emergency', label: t('ภาวะเร่งด่วน', 'Emergency') },
  ];

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-28 lg:pb-16 pt-2 space-y-6">
      {/* 1. Kodomamo Sunny Yellow Banner Header */}
      <div className="rounded-squircle-lg bg-k-yellow dot-texture-light text-k-ink p-5 sm:p-7 flex items-center justify-between gap-4 shadow-card-clean">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-k-ink text-white text-[10px] font-extrabold mb-1.5">
            <ShieldCheck className="w-3 h-3 text-k-mint" /> {t('พื้นที่ปลอดภัย ไร้การตีตรา', 'Safe & Stigma-Free Space')}
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
            <HelpCircle className="w-6 h-6 shrink-0" /> {t('ไขข้อข้องใจ & สิทธิของคุณ', 'FAQ & Your Confidentiality Rights')}
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-k-ink/80 mt-0.5">
            {t(
              'De-Stigma & Confidentiality Policy — ศูนย์ศุภร ม.นวมินทราธิราช',
              'De-Stigma & Confidentiality Policy — Suphorn Center, Navamindradhiraj University'
            )}
          </p>
        </div>
        <div className="hidden sm:block shrink-0">
          <Mascot color="yellow" size={82} animate={false} />
        </div>
      </div>

      {/* 2. Balanced 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Encouragement + Checklist + Supara Center Directory */}
        <div className="md:col-span-5 space-y-4">
          {/* De-Stigma Encouragement Card */}
          <div className="bg-k-mint-soft p-5 rounded-squircle-lg border-2 border-k-mint/35 shadow-card-clean flex items-center gap-3.5">
            <div className="shrink-0">
              <Mascot color="mint" size={76} animate={false} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-k-ink leading-snug">
                การดูแลใจ คือการดูแลตัวเอง
              </h2>
              <p className="text-xs text-k-slate mt-1 leading-relaxed font-medium">
                การขอความช่วยเหลือไม่ใช่ความอ่อนแอ แต่คือความกล้าหาญในการดูแลสุขภาวะของตนเอง คุณไม่จำเป็นต้องรอให้ไม่ไหวก่อนถึงจะมาคุยกันได้นะครับ
              </p>
            </div>
          </div>

          {/* Warm Reassurance Checklist */}
          <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-k-yellow-soft text-k-yellow-deep flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-k-ink">
                  เตรียมตัวก่อนพบนักจิตวิทยา
                </h3>
                <p className="text-[11px] text-k-muted font-medium">
                  เช็กลิสต์สบายใจสำหรับผู้ที่มาคุยครั้งแรก
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 pt-3 border-t border-k-border">
              {(isEn ? PREP_CHECKLIST_EN : PREP_CHECKLIST).map((item, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 text-xs text-k-slate font-medium leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-k-mint-deep shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Supara Center Directory Card with 1-Tap Tel Links */}
          <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-k-blue-soft text-k-blue-deep flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-k-ink">
                  ศูนย์ศุภร มหาวิทยาลัยนวมินทราธิราช
                </h4>
                <p className="text-[11px] text-k-muted font-medium">
                  ศูนย์บริการสุขภาพจิตและให้คำปรึกษา
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-k-slate border-t border-k-border pt-3">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-k-blue shrink-0 mt-0.5" />
                <a
                  href="https://maps.app.goo.gl/X3fiPzpkw4ECQNEUA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-k-ink hover:text-k-blue hover:underline leading-relaxed transition-colors"
                >
                  {CLINIC_LOCATION}
                </a>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-k-mint-deep shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">
                  เปิดให้บริการ: จันทร์ / อังคาร / พุธ เท่านั้น เวลา 09.00 - 12.00 น. และ 13.00 - 15.00 น.
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2">
                <a
                  href="tel:0639467477"
                  className="py-2.5 px-3.5 rounded-2xl bg-k-blue-soft border border-k-blue/25 text-k-blue-deep text-xs font-extrabold flex items-center justify-center gap-2 hover:bg-k-blue hover:text-white active:scale-[0.98] transition-all"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span className="flex flex-col text-left leading-tight">
                    <span>063-946-7477</span>
                    <span className="text-[10px] font-semibold opacity-80">Hot line ศูนย์ศุภร (1)</span>
                  </span>
                </a>

                <a
                  href="tel:0639467988"
                  className="py-2.5 px-3.5 rounded-2xl bg-k-blue-soft border border-k-blue/25 text-k-blue-deep text-xs font-extrabold flex items-center justify-center gap-2 hover:bg-k-blue hover:text-white active:scale-[0.98] transition-all"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span className="flex flex-col text-left leading-tight">
                    <span>063-946-7988</span>
                    <span className="text-[10px] font-semibold opacity-80">Hot line ศูนย์ศุภร (2)</span>
                  </span>
                </a>
              </div>

              <a
                href="tel:1323"
                className="w-full py-2.5 px-3.5 rounded-2xl bg-k-coral text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm hover:bg-k-coral-deep active:scale-[0.98] transition-all"
              >
                <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                <span>โทร 1323 — สายด่วนสุขภาพจิตฟรี 24 ชม.</span>
              </a>
            </div>
          </div>
        </div>

        {/* Right Column: Search, Category Pills & Smooth Topic Accordions */}
        <div className="md:col-span-7 space-y-4">
          {/* Search & Category Filter Box */}
          <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-k-ink">คำถามที่พบบ่อย (FAQs)</h3>
              <span className="text-xs font-bold text-k-muted">พบ {filteredFaqs.length} หัวข้อ</span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-k-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาคำถาม เช่น ความลับ, PDPA, ค่าใช้จ่าย, 1323..."
                aria-label="ค้นหาคำถามที่พบบ่อย"
                className="w-full pl-10 pr-9 py-2.5 rounded-2xl border-2 border-transparent bg-k-surface text-xs font-medium text-k-ink placeholder:text-k-muted focus:outline-none focus:bg-white focus:border-k-blue transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="ล้างคำค้นหา"
                  className="w-6 h-6 rounded-full bg-gray-200 text-k-ink hover:bg-gray-300 flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all border inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-k-ink text-white border-k-ink shadow-xs'
                        : 'bg-k-surface text-k-slate border-transparent hover:bg-gray-200/80'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums leading-none ${
                        isActive ? 'bg-white/25 text-white' : 'bg-white text-k-ink'
                      }`}
                    >
                      {categoryCounts[cat.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accordion List */}
          {filteredFaqs.length === 0 ? (
            <div className="bg-white rounded-squircle-lg p-8 text-center border-2 border-k-border shadow-card-clean space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-k-surface text-k-muted mx-auto flex items-center justify-center">
                <Search className="w-5 h-5" />
              </div>
              <p className="text-sm font-extrabold text-k-ink">ไม่พบคำถามที่ตรงกับคำค้นหา</p>
              <p className="text-xs text-k-muted">
                ลองใช้คำค้นหาสั้นลง หรือเลือกดูหมวดหมู่ทั้งหมดได้เลยครับ
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-k-ink text-white text-xs font-extrabold hover:bg-[#333336] transition-colors"
              >
                แสดงคำถามทั้งหมด
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((faq) => {
                const isOpen = openId === faq.id;
                const TopicIcon = faq.icon;
                const panelId = `faq-panel-${faq.id}`;
                return (
                  <div
                    key={faq.id}
                    className={`bg-white rounded-2xl border-2 overflow-hidden transition-all duration-200 ${
                      isOpen
                        ? 'border-k-ink shadow-card-clean'
                        : 'border-k-border hover:border-k-ink/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleAccordion(faq.id)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-k-surface/70 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl ${faq.iconBg} ${faq.iconColor} flex items-center justify-center shrink-0 mt-0.5`}
                        >
                          <TopicIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-extrabold text-k-muted block mb-0.5">
                            {isEn ? faq.categoryLabelEn : faq.categoryLabel}
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold text-k-ink leading-snug block">
                            {isEn ? faq.qEn : faq.q}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                          isOpen
                            ? 'bg-k-ink text-white rotate-180'
                            : 'bg-k-surface text-k-muted'
                        }`}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </span>
                    </button>

                    <div
                      id={panelId}
                      className={`grid transition-all duration-300 ease-out ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-4 pb-4 pt-3 text-xs sm:text-sm text-k-slate font-medium leading-relaxed border-t border-k-border bg-k-surface/60 pl-4 sm:pl-16">
                          {isEn ? faq.aEn : faq.a}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 3. PDPA Compliance Stamp + Polite Staff Admin Entry */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-k-surface border border-k-border text-xs text-k-slate font-semibold">
          <ShieldCheck className="w-4 h-4 text-k-mint-deep shrink-0" />
          <span>เป็นไปตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA)</span>
        </div>

        {onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-k-border text-xs font-bold text-k-muted hover:text-k-ink hover:border-k-ink/40 transition-colors"
          >
            <Lock className="w-3.5 h-3.5" /> เข้าสู่ระบบสำหรับเจ้าหน้าที่ศูนย์ศุภร
          </button>
        )}
      </div>
    </div>
  );
}
