import { useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, Clock, Phone, Sparkles, Heart } from 'lucide-react';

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
    <div className="w-full flex flex-col space-y-4 pb-24 pt-2 px-4 animate-fadeIn">
      {/* 1. Top Header */}
      <div className="text-center">
        <h2 className="text-base font-bold text-v-slate-dark">ไขข้อข้องใจ & สิทธิของคุณ</h2>
        <p className="text-[10px] text-v-blue font-medium">De-Stigma & Confidentiality Policy</p>
      </div>

      {/* 2. Hero Encouragement */}
      <div className="bg-gradient-to-br from-v-pastel-mint via-[#F0FDF4] to-white p-4 rounded-squircle border border-v-mint/20 shadow-sm flex items-center space-x-3">
        <div className="w-12 h-12 rounded-2xl bg-v-mint text-white flex items-center justify-center shrink-0 shadow-sm text-2xl">
          💚
        </div>
        <div>
          <h3 className="text-xs font-bold text-v-slate-dark flex items-center gap-1">
            การดูแลใจ คือการดูแลตัวเอง <Heart className="w-3 h-3 text-v-rose fill-v-rose" />
          </h3>
          <p className="text-[11px] text-v-slate mt-0.5 leading-relaxed">
            การขอความช่วยเหลือไม่ใช่ความอ่อนแอ แต่คือความกล้าหาญในการดูแลสุขภาวะของตนเอง
          </p>
        </div>
      </div>

      {/* 3. FAQ Accordions */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-v-slate-dark px-1">คำถามที่พบบ่อย (FAQs):</h3>
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div 
              key={idx}
              className="bg-white rounded-2xl border border-slate-100 shadow-card overflow-hidden transition-all"
            >
              <button
                onClick={() => toggleAccordion(idx)}
                className="w-full p-3.5 text-left flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors"
              >
                <span className="text-xs font-bold text-v-slate-dark leading-snug">{faq.q}</span>
                <span className="text-v-slate-muted shrink-0">
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {isOpen && (
                <div className="px-3.5 pb-3.5 pt-1 text-xs text-v-slate leading-relaxed border-t border-slate-50 bg-slate-50/40">
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 4. Supara Center Directory & Map Card */}
      <div className="bg-white rounded-squircle p-4 border border-v-sun/50 shadow-card space-y-3">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-v-sun text-v-yellow flex items-center justify-center font-bold text-lg">
            🏥
          </div>
          <div>
            <h4 className="text-xs font-bold text-v-slate-dark">ศูนย์ศุภระ มหาวิทยาลัยนวมินทราธิราช</h4>
            <p className="text-[10px] text-v-slate-muted">ศูนย์บริการสุขภาพจิตและนัดหมาย</p>
          </div>
        </div>

        <div className="space-y-1.5 text-xs text-v-slate border-t border-slate-100 pt-2.5">
          <div className="flex items-start space-x-2">
            <MapPin className="w-4 h-4 text-v-blue shrink-0 mt-0.5" />
            <span>อาคารวิทยบริการ ชั้น 2 มหาวิทยาลัยนวมินทราธิราช</span>
          </div>

          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-v-mint shrink-0" />
            <span>เปิดให้บริการ: จันทร์ - ศุกร์ (08:30 - 16:30 น.)</span>
          </div>

          <div className="flex items-center space-x-2">
            <Phone className="w-4 h-4 text-v-yellow shrink-0" />
            <span>โทรศัพท์: 02-244-3000 หรือ สายด่วน 1323 (ตลอด 24 ชม.)</span>
          </div>
        </div>
      </div>

      {/* PDPA Statement */}
      <div className="text-center pt-1">
        <span className="text-[10px] text-v-slate-muted inline-flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-v-yellow" /> เป็นไปตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA)
        </span>
      </div>
    </div>
  );
}
