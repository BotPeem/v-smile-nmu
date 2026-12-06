import { useState, useMemo } from 'react';
import { Mascot } from '../components/Mascot';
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
} from 'lucide-react';

type FaqCategory = 'all' | 'privacy' | 'service' | 'emergency';

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  categoryLabel: string;
  q: string;
  a: string;
  icon: typeof Lock;
  iconBg: string;
  iconColor: string;
}

const CLINIC_LOCATION = 'ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช';

const FAQS: FaqItem[] = [
  {
    id: 'confidentiality',
    category: 'privacy',
    categoryLabel: 'ความเป็นส่วนตัว',
    q: 'มาพบศูนย์ศุภระ มีใครรู้ไหม? จะมีประวัติในคณะหรือเกรดหรือไม่?',
    a: 'เป็นความลับทางการแพทย์ 100% ครับ ข้อมูลทั้งหมดอยู่ภายใต้จรรยาบรรณวิชาชีพและกฎหมาย PDPA ไม่มีบุคคลภายนอก อาจารย์ คณะ หรือผู้บริหารสามารถเข้าถึงได้ และไม่มีการบันทึกลงในระบบทะเบียนประวัติการศึกษาหรือประวัติการทำงานใดๆ ทั้งสิ้น',
    icon: Lock,
    iconBg: 'bg-v-pastel-mint/70 dark:bg-emerald-500/15',
    iconColor: 'text-v-mint dark:text-emerald-300',
  },
  {
    id: 'client-side-data',
    category: 'privacy',
    categoryLabel: 'ความเป็นส่วนตัว',
    q: 'ข้อมูลการทำแบบประเมินบน V-Smile ถูกจัดเก็บไว้ที่ไหน?',
    a: 'คะแนนการประเมินทั้งหมดถูกคำนวณบนอุปกรณ์เบราว์เซอร์ของคุณ (Client-side) เท่านั้น ไม่มีการส่งคะแนนดิบไปเก็บไว้ในฐานข้อมูลกลาง คุณเป็นผู้ถือการ์ดสรุปผล (Summary Card) และตัดสินใจยื่นให้เจ้าหน้าที่ดูด้วยตนเองครับ',
    icon: Smartphone,
    iconBg: 'bg-v-sky/40 dark:bg-sky-500/15',
    iconColor: 'text-v-blue dark:text-sky-300',
  },
  {
    id: 'no-judgment',
    category: 'service',
    categoryLabel: 'การรับบริการ',
    q: 'นักจิตวิทยาจะตัดสินเราไหม และต้องเตรียมตัวอย่างไรก่อนมา?',
    a: 'นักจิตวิทยาจะไม่ตัดสิน ตำหนิ หรือตีตราใดๆ ทั้งสิ้น บรรยากาศในการพูดคุยเป็นกันเองเหมือนคุยกับคนที่รับฟังและเข้าใจอย่างลึกซึ้ง คุณไม่ต้องเตรียมเอกสารหรือคำพูดให้สมบูรณ์แบบ เพียงแค่มาเล่าในสิ่งที่สบายใจได้เลยครับ',
    icon: HeartHandshake,
    iconBg: 'bg-v-sun dark:bg-amber-400/15',
    iconColor: 'text-v-yellow dark:text-amber-300',
  },
  {
    id: 'free-service',
    category: 'service',
    categoryLabel: 'การรับบริการ',
    q: 'ค่าใช้จ่ายในการเข้ารับบริการที่ศูนย์ศุภระเป็นอย่างไร?',
    a: 'นักศึกษาและบุคลากรมหาวิทยาลัยนวมินทราธิราช (NMU) สามารถเข้ารับบริการปรึกษาได้ฟรี ไม่มีค่าใช้จ่าย เป็นสวัสดิการด้านสุขภาวะทางใจของมหาวิทยาลัยครับ',
    icon: BadgeCheck,
    iconBg: 'bg-v-pastel-mint/70 dark:bg-emerald-500/15',
    iconColor: 'text-v-mint dark:text-emerald-300',
  },
  {
    id: 'visit-process',
    category: 'service',
    categoryLabel: 'การรับบริการ',
    q: 'เมื่อนัดหมายแล้วต้องเดินทางไปที่ไหน และใช้เวลาพูดคุยนานเท่าไร?',
    a: `สามารถเดินทางมาพบนักจิตวิทยาด้วยตนเองที่ ${CLINIC_LOCATION} ในวันและเวลาที่เจ้าหน้าที่ยืนยันคิว โดยปกติใช้เวลาพูดคุยประมาณ 45–60 นาทีในห้องให้คำปรึกษาส่วนตัว หากต้องการเลื่อนคิวสามารถแจ้งผ่านช่องทางที่เจ้าหน้าที่ติดต่อยืนยันได้ทันทีครับ`,
    icon: CalendarClock,
    iconBg: 'bg-v-sky/40 dark:bg-sky-500/15',
    iconColor: 'text-v-blue dark:text-sky-300',
  },
  {
    id: 'crisis-help',
    category: 'emergency',
    categoryLabel: 'ภาวะเร่งด่วน',
    q: 'หากอยู่ในภาวะวิกฤตกลางดึก หรือต้องการคนรับฟังทันที ติดต่อที่ไหนได้บ้าง?',
    a: 'คุณสามารถกดโทรติดต่อ "สายด่วนสุขภาพจิต 1323" (กรมสุขภาพจิต) ได้ฟรีตลอด 24 ชั่วโมง หรือโทรศูนย์ศุภระ NMU 02-244-3000 ในวันและเวลาราชการ และในกรณีฉุกเฉินทางการแพทย์สามารถติดต่อห้องฉุกเฉินวชิรพยาบาลได้ทันทีครับ',
    icon: PhoneCall,
    iconBg: 'bg-v-pastel-rose/80 dark:bg-rose-500/15',
    iconColor: 'text-v-rose dark:text-rose-300',
  },
];

const PREP_CHECKLIST = [
  'ไม่ต้องเตรียมเอกสารหรือเรียงลำดับคำพูดให้เป๊ะ มาเพียงแค่หัวใจที่อยากระบายหรืออยากพักใจก็พอ',
  'สามารถบันทึกภาพการ์ดสรุปผล (Summary Card) จาก V-Smile มายื่นให้นักจิตวิทยาเพื่อเริ่มคุยได้ง่ายขึ้น',
  'เลือกเล่าเฉพาะเรื่องที่พร้อมและสบายใจ หากประเด็นไหนยังไม่พร้อมเล่า สามารถบอกได้ทันที',
  'ใช้เวลาพูดคุยรอบละประมาณ 45–60 นาที ในห้องส่วนตัวที่เป็นความลับและไร้การตัดสิน',
];

export function FAQScreen() {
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
        faq.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  const toggleAccordion = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const categories: { id: FaqCategory; label: string }[] = [
    { id: 'all', label: 'ทั้งหมด' },
    { id: 'privacy', label: 'ความเป็นส่วนตัว' },
    { id: 'service', label: 'การรับบริการ' },
    { id: 'emergency', label: 'ภาวะเร่งด่วน' },
  ];

  return (
    <div className="w-full flex flex-col space-y-5 pb-24 lg:pb-10 pt-2 md:pt-5 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Screen Header */}
      <div className="text-center space-y-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-v-pastel-mint/70 dark:bg-emerald-500/15 text-v-mint dark:text-emerald-300 text-[11px] font-bold border border-v-mint/20 dark:border-emerald-400/25">
          <ShieldCheck className="w-3.5 h-3.5" /> พื้นที่ปลอดภัย ไร้การตีตรา
        </div>
        <h2 className="text-base md:text-xl font-bold text-v-slate-dark dark:text-[#FFFBF2] tracking-tight">
          ไขข้อข้องใจ &amp; สิทธิของคุณ
        </h2>
        <p className="text-[11px] md:text-xs text-v-blue dark:text-sky-300 font-medium">
          De-Stigma &amp; Confidentiality Policy — ศูนย์ศุภระ ม.นวมินทราธิราช
        </p>
      </div>

      {/* 2. Balanced 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left Column: Encouragement + Preparation Checklist + Supara Center Card */}
        <div className="md:col-span-5 space-y-4">
          {/* De-Stigma Hero Encouragement Card */}
          <div className="bg-gradient-to-br from-v-pastel-mint/80 via-[#F4FDF7] to-white dark:from-emerald-500/15 dark:via-[#1E2E3B] dark:to-v-night-surface p-4 md:p-5 rounded-squircle border border-v-mint/25 dark:border-emerald-400/30 shadow-card flex items-center gap-3.5 transition-colors">
            <div className="shrink-0 -my-1">
              <Mascot state="caring_hug" size={76} />
            </div>
            <div>
              <h3 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug">
                การดูแลใจ คือการดูแลตัวเอง
              </h3>
              <p className="text-[11px] md:text-xs text-v-slate dark:text-slate-300 mt-1 leading-relaxed">
                การขอความช่วยเหลือไม่ใช่ความอ่อนแอ แต่คือความกล้าหาญในการดูแลสุขภาวะของตนเอง คุณไม่จำเป็นต้องรอให้ไม่ไหวก่อนถึงจะมาคุยกันได้นะครับ
              </p>
            </div>
          </div>

          {/* Warm Reassurance Checklist: Prepare Before Seeing a Psychologist */}
          <div className="bg-white dark:bg-v-night-surface rounded-squircle p-4 md:p-5 border border-slate-100 dark:border-v-night-border shadow-card space-y-3.5 transition-colors">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-v-sun dark:bg-amber-400/15 text-v-yellow dark:text-amber-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                  เตรียมตัวก่อนพบนักจิตวิทยา
                </h3>
                <p className="text-[11px] text-v-slate-muted dark:text-slate-400">
                  เช็กลิสต์สบายใจสำหรับผู้ที่มาคุยครั้งแรก
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-v-night-border">
              {PREP_CHECKLIST.map((item, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 text-xs text-v-slate dark:text-slate-300 leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Supara Center Directory Card with 1-Tap Tel Links */}
          <div className="bg-white dark:bg-v-night-surface rounded-squircle p-4 md:p-5 border border-v-sky/70 dark:border-v-night-border shadow-card space-y-3.5 transition-colors">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-v-sky/40 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                  ศูนย์ศุภระ มหาวิทยาลัยนวมินทราธิราช
                </h4>
                <p className="text-[10px] md:text-xs text-v-slate-muted dark:text-slate-400">
                  ศูนย์บริการสุขภาพจิตและให้คำปรึกษา
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-v-slate dark:text-slate-300 border-t border-slate-100 dark:border-v-night-border pt-3">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0 mt-0.5" />
                <span className="font-medium text-v-slate-dark dark:text-[#FFFBF2] leading-relaxed">
                  {CLINIC_LOCATION}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0" />
                <span>เปิดให้บริการ: จันทร์ - ศุกร์ เวลา 08:30 - 16:30 น.</span>
              </div>
            </div>

            {/* Quick-Action 1-Tap Tel Links */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2 pt-1">
              <a
                href="tel:022443000"
                className="py-2.5 px-3 rounded-xl bg-v-sky/35 dark:bg-sky-500/20 border border-v-blue/25 dark:border-sky-400/35 text-v-blue dark:text-sky-200 text-xs font-bold flex items-center justify-center gap-2 hover:bg-v-sky/55 dark:hover:bg-sky-500/30 active:scale-[0.98] transition-all"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span className="flex flex-col text-left leading-tight">
                  <span>02-244-3000</span>
                  <span className="text-[10px] font-medium opacity-85">โทรศูนย์ศุภระ NMU</span>
                </span>
              </a>

              <a
                href="tel:1323"
                className="py-2.5 px-3 rounded-xl bg-v-rose dark:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs hover:bg-[#e11d48] dark:hover:bg-rose-400 active:scale-[0.98] transition-all"
              >
                <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                <span className="flex flex-col text-left leading-tight">
                  <span>โทร 1323</span>
                  <span className="text-[10px] font-medium text-rose-100">สายด่วนฟรี 24 ชม.</span>
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Right Column: Search, Category Pills & Smooth Topic Accordions */}
        <div className="md:col-span-7 space-y-3.5">
          {/* Search & Category Filter Box */}
          <div className="bg-white dark:bg-v-night-surface rounded-squircle p-4 border border-slate-100 dark:border-v-night-border shadow-card space-y-3 transition-colors">
            <div className="flex items-center justify-between">
              <h3 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                คำถามที่พบบ่อย (FAQs)
              </h3>
              <span className="text-[11px] font-medium text-v-slate-muted dark:text-slate-400">
                พบ {filteredFaqs.length} หัวข้อ
              </span>
            </div>

            {/* Search Input with Quick Clear */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาคำถาม เช่น ความลับ, PDPA, ค่าใช้จ่าย, 1323..."
                aria-label="ค้นหาคำถามที่พบบ่อย"
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-v-night-border bg-slate-50/80 dark:bg-v-night-elevated text-xs text-v-slate-dark dark:text-[#FFFBF2] placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-v-night-elevated focus:border-v-blue dark:focus:border-sky-400 focus:ring-2 focus:ring-v-sky/50 dark:focus:ring-sky-400/20 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="ล้างคำค้นหา"
                  className="w-6 h-6 rounded-full bg-slate-200/80 dark:bg-v-night-border text-v-slate dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all border inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-v-blue dark:bg-sky-500 text-white border-v-blue dark:border-sky-500 shadow-xs'
                        : 'bg-slate-50 dark:bg-v-night-elevated text-v-slate dark:text-slate-300 border-slate-200/80 dark:border-v-night-border hover:bg-slate-100 dark:hover:bg-[#333B63]'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums leading-none ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : 'bg-slate-200/70 dark:bg-v-night-border text-v-slate dark:text-slate-300'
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
            <div className="bg-white dark:bg-v-night-surface rounded-squircle p-8 text-center border border-slate-100 dark:border-v-night-border shadow-card space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-v-night-elevated text-slate-400 mx-auto flex items-center justify-center">
                <Search className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">
                ไม่พบคำถามที่ตรงกับคำค้นหา
              </p>
              <p className="text-xs text-v-slate-muted dark:text-slate-400">
                ลองใช้คำค้นหาสั้นลง หรือเลือกดูหมวดหมู่ทั้งหมดได้เลยครับ
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-v-sky/40 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 text-xs font-bold hover:bg-v-sky/60 dark:hover:bg-sky-500/30 transition-colors"
              >
                แสดงคำถามทั้งหมด
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredFaqs.map((faq) => {
                const isOpen = openId === faq.id;
                const TopicIcon = faq.icon;
                const panelId = `faq-panel-${faq.id}`;
                return (
                  <div
                    key={faq.id}
                    className={`bg-white dark:bg-v-night-surface rounded-2xl border overflow-hidden transition-all duration-200 ${
                      isOpen
                        ? 'border-v-blue/35 dark:border-sky-400/40 shadow-cute dark:shadow-cute-night'
                        : 'border-slate-100 dark:border-v-night-border shadow-card hover:border-slate-200 dark:hover:border-sky-400/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleAccordion(faq.id)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-v-night-elevated/60 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl ${faq.iconBg} ${faq.iconColor} flex items-center justify-center shrink-0 mt-0.5`}
                        >
                          <TopicIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold text-v-slate-muted dark:text-slate-400 block mb-0.5">
                            {faq.categoryLabel}
                          </span>
                          <span className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug block">
                            {faq.q}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                          isOpen
                            ? 'bg-v-sky/40 dark:bg-sky-500/20 text-v-blue dark:text-sky-300 rotate-180'
                            : 'bg-slate-100 dark:bg-v-night-elevated text-v-slate-muted dark:text-slate-400'
                        }`}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </span>
                    </button>

                    {/* Smooth Expand/Collapse Grid Panel */}
                    <div
                      id={panelId}
                      className={`grid transition-all duration-300 ease-out ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-4 pb-4 pt-3 text-xs md:text-sm text-v-slate dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-v-night-border bg-v-cream/70 dark:bg-v-night-elevated/40 pl-4 sm:pl-16">
                          {faq.a}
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

      {/* 3. PDPA Compliance Stamp */}
      <div className="text-center pt-1">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100/90 dark:bg-v-night-surface border border-slate-200/60 dark:border-v-night-border text-[10px] md:text-xs text-v-slate dark:text-slate-300 font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300 shrink-0" />
          <span>เป็นไปตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) และจรรยาบรรณวิชาชีพ</span>
        </div>
      </div>
    </div>
  );
}
