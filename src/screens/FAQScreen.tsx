import { useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, Clock, Phone, ShieldCheck, Heart, Building2 } from 'lucide-react';

export function FAQScreen() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: 'มาพบศูนย์ศุภระ มีใครรู้ไหม? จะมีประวัติในคณะหรือเกรดหรือไม่?',
      a: 'เป็นความลับทางการแพทย์ 100% ครับ ข้อมูลทั้งหมดอยู่ภายใต้จรรยาบรรณวิชาชีพและกฎหมาย PDPA ไม่มีบุคคลภายนอก อาจารย์ คณะ หรือผู้บริหารสามารถเข้าถึงได้ และไม่มีการบันทึกลงในระบบทะเบียนประวัติการศึกษาหรือประวัติการทำงานใดๆ ทั้งสิ้น'
    },
    {
      q: 'ข้อมูลการทำแบบประเมินบน V-Smile ถูกจัดเก็บไว้ที่ไหน?',
      a: 'คะแนนการประเมินทั้งหมดถูกคำนวณบนอุปกรณ์เบราว์เซอร์ของคุณ (Client-side) เท่านั้น ไม่มีการส่งคะแนนดิบไปเก็บไว้ในฐานข้อมูลกลาง คุณเป็นผู้ถือการ์ดสรุปผลและตัดสินใจยื่นให้เจ้าหน้าที่ดูด้วยตนเองครับ'
    },
    {
      q: 'นักจิตวิทยาจะตัดสินเราไหม และต้องเตรียมตัวอย่างไรก่อนมา?',
      a: 'นักจิตวิทยาจะไม่ตัดสิน ตำหนิ หรือตีตราใดๆ ทั้งสิ้น บรรยากาศในการพูดคุยเป็นกันเองเหมือนคุยกับเพื่อนที่รับฟังและเข้าใจอย่างลึกซึ้ง คุณไม่ต้องเตรียมอะไรเป็นพิเศษ เพียงพกพาหัวใจที่พร้อมระบายมาได้เลยครับ'
    },
    {
      q: 'ค่าใช้จ่ายในการเข้ารับบริการที่ศูนย์ศุภระเป็นอย่างไร?',
      a: 'นักศึกษาและบุคลากรมหาวิทยาลัยนวมินทราธิราช (NMU) สามารถเข้ารับบริการปรึกษาได้โดยไม่มีค่าใช้จ่าย เป็นสวัสดิการด้านสุขภาวะทางใจของมหาวิทยาลัย'
    },
    {
      q: 'หากอยู่ในภาวะวิกฤตกลางดึก สามารถติดต่อที่ไหนได้บ้าง?',
      a: 'คุณสามารถกดโทรติดต่อ "สายด่วนสุขภาพจิต 1323" (กรมสุขภาพจิต) ได้ฟรีตลอด 24 ชั่วโมง หรือในกรณีฉุกเฉินทางการแพทย์สามารถติดต่อห้องฉุกเฉินวชิรพยาบาลได้ทันที'
    }
  ];

  const toggleAccordion = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <div className="w-full flex flex-col space-y-5 pb-24 lg:pb-10 pt-2 md:pt-5 px-4 md:px-6 lg:px-8 animate-fadeIn">
      {/* 1. Top Header */}
      <div className="text-center">
        <h2 className="text-base md:text-lg font-bold text-v-slate-dark dark:text-[#FFFBF2]">ไขข้อข้องใจ & สิทธิของคุณ</h2>
        <p className="text-[10px] md:text-xs text-v-blue dark:text-sky-300 font-medium">De-Stigma & Confidentiality Policy</p>
      </div>

      {/* 2. Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left Column: Hero Encouragement & Center Info */}
        <div className="md:col-span-5 space-y-4">
          <div className="bg-gradient-to-br from-v-pastel-mint via-[#F0FDF4] to-white dark:from-emerald-500/20 dark:via-[#1E313B] dark:to-v-night-surface p-4 md:p-5 rounded-squircle border border-v-mint/20 dark:border-emerald-400/30 shadow-sm flex items-center space-x-3 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-v-mint dark:bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Heart className="w-6 h-6 fill-white" />
            </div>
            <div>
              <h3 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] flex items-center gap-1">
                การดูแลใจ คือการดูแลตัวเอง
              </h3>
              <p className="text-[11px] md:text-xs text-v-slate dark:text-slate-300 mt-1 leading-relaxed">
                การขอความช่วยเหลือไม่ใช่ความอ่อนแอ แต่คือความกล้าหาญในการดูแลสุขภาวะของตนเอง
              </p>
            </div>
          </div>

          {/* Supara Center Directory & Map Card */}
          <div className="bg-white dark:bg-v-night-surface rounded-squircle p-4 md:p-5 border border-v-sun/50 dark:border-v-night-border shadow-card space-y-3 transition-colors">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-v-sun dark:bg-amber-400/20 text-v-yellow dark:text-amber-300 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2]">ศูนย์ศุภระ มหาวิทยาลัยนวมินทราธิราช</h4>
                <p className="text-[10px] md:text-xs text-v-slate-muted dark:text-slate-400">ศูนย์บริการสุขภาพจิตและนัดหมาย</p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-v-slate dark:text-slate-300 border-t border-slate-100 dark:border-v-night-border pt-3">
              <div className="flex items-start space-x-2">
                <MapPin className="w-4 h-4 text-v-blue dark:text-sky-300 shrink-0 mt-0.5" />
                <span>ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช</span>
              </div>

              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-v-mint dark:text-emerald-300 shrink-0" />
                <span>เปิดให้บริการ: จันทร์ - ศุกร์ (08:30 - 16:30 น.)</span>
              </div>

              <div className="flex items-center space-x-2">
                <Phone className="w-4 h-4 text-v-yellow dark:text-amber-300 shrink-0" />
                <span>โทรศัพท์: 02-244-3000 หรือ สายด่วน 1323 (ตลอด 24 ชม.)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: FAQ Accordions */}
        <div className="md:col-span-7 space-y-2.5">
          <h3 className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] px-1">คำถามที่พบบ่อย (FAQs):</h3>
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div 
                key={idx}
                className="bg-white dark:bg-v-night-surface rounded-2xl border border-slate-100 dark:border-v-night-border shadow-card overflow-hidden transition-all"
              >
                <button
                  onClick={() => toggleAccordion(idx)}
                  className="w-full p-4 text-left flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-v-night-elevated transition-colors"
                >
                  <span className="text-xs md:text-sm font-bold text-v-slate-dark dark:text-[#FFFBF2] leading-snug">{faq.q}</span>
                  <span className="text-v-slate-muted dark:text-slate-400 shrink-0">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-2 text-xs md:text-sm text-v-slate dark:text-slate-300 leading-relaxed border-t border-slate-50 dark:border-v-night-border bg-slate-50/40 dark:bg-v-night-elevated/40">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* PDPA Statement */}
      <div className="text-center pt-1">
        <span className="text-[10px] md:text-xs text-v-slate-muted dark:text-slate-400 inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-v-mint dark:text-emerald-300" /> เป็นไปตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA)
        </span>
      </div>
    </div>
  );
}
