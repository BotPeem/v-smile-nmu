import { DimensionKey, Question, AssessmentResult, DimensionScore } from '../types/assessment';

export type { DimensionKey };

const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

export const CLINICAL_DISCLAIMER =
  'เป็นการคัดกรองเบื้องต้นตามมาตรฐานกรมสุขภาพจิต ไม่ใช่การวินิจฉัยทางการแพทย์';

export const DIMENSIONS_INFO: Record<
  DimensionKey,
  { name: string; title: string; time: string; icon: string; count: number; desc: string }
> = {
  q2: {
    name: '2Q',
    title: 'คัดกรองซึมเศร้าเบื้องต้น',
    time: '30 วินาที',
    icon: 'clipboard',
    count: 2,
    desc: 'คัดกรองภาวะซึมเศร้าเบื้องต้น 2 คำถามตามมาตรฐานกรมสุขภาพจิต',
  },
  q9: {
    name: '9Q',
    title: 'ประเมินโรคซึมเศร้า',
    time: '2 นาที',
    icon: 'heart-pulse',
    count: 9,
    desc: 'ประเมินระดับความรุนแรงของภาวะซึมเศร้า 9 คำถาม (กรมสุขภาพจิต)',
  },
  q8: {
    name: '8Q',
    title: 'ประเมินความเสี่ยงทำร้ายตัวเอง',
    time: '1.5 นาที',
    icon: 'shield-alert',
    count: 8,
    desc: 'ประเมินแนวโน้มการทำร้ายตัวเอง 8 คำถามเพื่อส่งต่อการดูแลเร่งด่วน',
  },
  st5: {
    name: 'ST-5',
    title: 'ความเครียด',
    time: '1 นาที',
    icon: 'zap',
    count: 5,
    desc: 'ทางลัดเช็กความเครียดเร็ว ๆ 1 นาที โดยไม่ต้องเข้า Pathway ใหญ่',
  },
  who5: {
    name: 'WHO-5',
    title: 'สุขภาวะ & ซึมเศร้า',
    time: '1 นาที',
    icon: 'sun',
    count: 5,
    desc: 'ทางเลือกสายนุ่มนวล (คำถามเชิงบวก) เช็กความสดชื่นและพลังใจ',
  },
  cbi: {
    name: 'CBI',
    title: 'ภาวะหมดไฟ',
    time: '1 นาที',
    icon: 'battery',
    count: 6,
    desc: 'เจาะลึกความเหนื่อยล้าจากการเรียน/งาน จนไม่อยากทำต่อ',
  },
  gad7: {
    name: 'GAD-7',
    title: 'ความวิตกกังวล',
    time: '1.5 นาที',
    icon: 'heart',
    count: 7,
    desc: 'เจาะลึกอาการคิดวน หยุดกังวลไม่ได้ หรือกระสับกระส่าย',
  },
};

// =========================================================================
// CLINICAL PATHWAY INSTRUMENTS (กรมสุขภาพจิต: 2Q -> 9Q -> 8Q -> ST-5)
// =========================================================================

// 1. 2Q (คัดกรองซึมเศร้าเบื้องต้น 2 คำถาม, 0-2 ข้อ)
const twoQOptions = [
  { label: 'ไม่มี', score: 0 },
  { label: 'มี', score: 1 },
];

export const TWOQ_QUESTIONS: Question[] = [
  {
    id: 'q2_1',
    dimension: 'q2',
    dimensionName: 'คัดกรองซึมเศร้าเบื้องต้น (2Q)',
    timeframe: 'ใน 2 สัปดาห์ที่ผ่านมา รวมวันนี้',
    text: 'ท่านรู้สึก หดหู่ เศร้า หรือท้อแท้สิ้นหวัง หรือไม่?',
    options: twoQOptions,
  },
  {
    id: 'q2_2',
    dimension: 'q2',
    dimensionName: 'คัดกรองซึมเศร้าเบื้องต้น (2Q)',
    timeframe: 'ใน 2 สัปดาห์ที่ผ่านมา รวมวันนี้',
    text: 'ท่านรู้สึก เบื่อ ทำอะไรก็ไม่เพลิดเพลิน หรือไม่?',
    options: twoQOptions,
  },
];

// 2. 9Q (ประเมินความรุนแรงของโรคซึมเศร้า 9 คำถาม, 0-27 คะแนน)
const nineQOptions = [
  { label: 'ไม่มีเลย (0 คะแนน)', score: 0 },
  { label: 'เป็นบางวัน 1–7 วัน (1 คะแนน)', score: 1 },
  { label: 'เป็นบ่อย มากกว่า 7 วัน (2 คะแนน)', score: 2 },
  { label: 'เป็นทุกวัน (3 คะแนน)', score: 3 },
];

export const NINEQ_QUESTIONS: Question[] = [
  {
    id: 'q9_1',
    dimension: 'q9',
    dimensionName: 'ประเมินภาวะซึมเศร้า (9Q)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา รวมทั้งวันนี้',
    text: 'เบื่อ ไม่สนใจอยากทำอะไร',
    options: nineQOptions,
  },
  {
    id: 'q9_2',
    dimension: 'q9',
    dimensionName: 'ประเมินภาวะซึมเศร้า (9Q)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา รวมทั้งวันนี้',
    text: 'ไม่สบายใจ ซึมเศร้า ท้อแท้',
    options: nineQOptions,
  },
  {
    id: 'q9_3',
    dimension: 'q9',
    dimensionName: 'ประเมินภาวะซึมเศร้า (9Q)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา รวมทั้งวันนี้',
    text: 'หลับยาก หรือหลับ ๆ ตื่น ๆ หรือหลับมากไป',
    options: nineQOptions,
  },
  {
    id: 'q9_4',
    dimension: 'q9',
    dimensionName: 'ประเมินภาวะซึมเศร้า (9Q)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา รวมทั้งวันนี้',
    text: 'เหนื่อยง่าย หรือไม่ค่อยมีแรง',
    options: nineQOptions,
  },
  {
    id: 'q9_5',
    dimension: 'q9',
    dimensionName: 'ประเมินภาวะซึมเศร้า (9Q)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา รวมทั้งวันนี้',
    text: 'เบื่ออาหาร หรือกินมากเกินไป',
    options: nineQOptions,
  },
  {
    id: 'q9_6',
    dimension: 'q9',
    dimensionName: 'ประเมินภาวะซึมเศร้า (9Q)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา รวมทั้งวันนี้',
    text: 'รู้สึกไม่ดีกับตัวเอง คิดว่าตัวเองล้มเหลว หรือทำให้ตนเองหรือครอบครัวผิดหวัง',
    options: nineQOptions,
  },
  {
    id: 'q9_7',
    dimension: 'q9',
    dimensionName: 'ประเมินภาวะซึมเศร้า (9Q)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา รวมทั้งวันนี้',
    text: 'สมาธิไม่ดี เวลาทำอะไร เช่น ดูโทรทัศน์ ฟังวิทยุ หรือเรียน/ทำงานที่ต้องใช้ความตั้งใจ',
    options: nineQOptions,
  },
  {
    id: 'q9_8',
    dimension: 'q9',
    dimensionName: 'ประเมินภาวะซึมเศร้า (9Q)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา รวมทั้งวันนี้',
    text: 'พูดช้า ทำอะไรช้าลงจนคนอื่นสังเกตเห็นได้ หรือกระสับกระส่ายไม่สามารถอยู่นิ่งได้เหมือนที่เคยเป็น',
    options: nineQOptions,
  },
  {
    id: 'q9_9',
    dimension: 'q9',
    dimensionName: 'ประเมินภาวะซึมเศร้า (9Q)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา รวมทั้งวันนี้',
    text: 'คิดทำร้ายตนเอง หรือคิดว่าถ้าตายไปคงจะดี',
    options: nineQOptions,
    isSensitive: true,
  },
];

// 3. 8Q (แบบประเมินการฆ่าตัวตาย 8 คำถาม + ข้อย่อย 3.1 มาตรฐานกรมสุขภาพจิต, 0-52 คะแนน)
// น้ำหนักคะแนนรวมสูงสุด: 1 + 2 + 6 + 8 (ข้อ 3.1) + 8 + 9 + 4 + 10 + 4 = 52 คะแนน
export const EIGHTQ_QUESTIONS: Question[] = [
  {
    id: 'q8_1',
    dimension: 'q8',
    dimensionName: 'ประเมินความเสี่ยงทำร้ายตัวเอง (8Q)',
    timeframe: 'ในช่วง 1 เดือนที่ผ่านมา รวมวันนี้',
    text: 'คิดอยากตาย หรือคิดว่าตายไปจะดีกว่า',
    options: [
      { label: 'ไม่มี', score: 0 },
      { label: 'มี', score: 1 },
    ],
    isSensitive: true,
  },
  {
    id: 'q8_2',
    dimension: 'q8',
    dimensionName: 'ประเมินความเสี่ยงทำร้ายตัวเอง (8Q)',
    timeframe: 'ในช่วง 1 เดือนที่ผ่านมา รวมวันนี้',
    text: 'อยากทำร้ายตัวเอง หรือทำให้ตัวเองบาดเจ็บ',
    options: [
      { label: 'ไม่มี', score: 0 },
      { label: 'มี', score: 2 },
    ],
    isSensitive: true,
  },
  {
    id: 'q8_3',
    dimension: 'q8',
    dimensionName: 'ประเมินความเสี่ยงทำร้ายตัวเอง (8Q)',
    timeframe: 'ในช่วง 1 เดือนที่ผ่านมา รวมวันนี้',
    text: 'คิดเกี่ยวกับการฆ่าตัวตาย',
    options: [
      { label: 'ไม่มี', score: 0 },
      { label: 'มี', score: 6 },
    ],
    isSensitive: true,
  },
  {
    id: 'q8_3b',
    dimension: 'q8',
    dimensionName: 'ประเมินความเสี่ยงทำร้ายตัวเอง (8Q • ข้อ 3.1)',
    timeframe: 'ถามเพิ่มเติมจากข้อที่ 3',
    text: 'ท่านสามารถควบคุมความอยากฆ่าตัวตายที่คิดอยู่นั้นได้หรือไม่ หรือบอกได้ไหมว่าคงจะไม่ทำตามความคิดนั้นในขณะนี้?',
    options: [
      { label: 'ได้ (ควบคุมได้)', score: 0 },
      { label: 'ไม่ได้ (ควบคุมไม่ได้)', score: 8 },
    ],
    condition: { questionId: 'q8_3', minScore: 1 },
    isSensitive: true,
  },
  {
    id: 'q8_4',
    dimension: 'q8',
    dimensionName: 'ประเมินความเสี่ยงทำร้ายตัวเอง (8Q)',
    timeframe: 'ในช่วง 1 เดือนที่ผ่านมา รวมวันนี้',
    text: 'มีแผนการที่จะฆ่าตัวตาย',
    options: [
      { label: 'ไม่มี', score: 0 },
      { label: 'มี', score: 8 },
    ],
    isSensitive: true,
  },
  {
    id: 'q8_5',
    dimension: 'q8',
    dimensionName: 'ประเมินความเสี่ยงทำร้ายตัวเอง (8Q)',
    timeframe: 'ในช่วง 1 เดือนที่ผ่านมา รวมวันนี้',
    text: 'ได้เตรียมการที่จะทำร้ายตนเอง หรือเตรียมการจะฆ่าตัวตาย โดยตั้งใจว่าจะให้ตายจริง ๆ',
    options: [
      { label: 'ไม่มี', score: 0 },
      { label: 'มี', score: 9 },
    ],
    isSensitive: true,
  },
  {
    id: 'q8_6',
    dimension: 'q8',
    dimensionName: 'ประเมินความเสี่ยงทำร้ายตัวเอง (8Q)',
    timeframe: 'ในช่วง 1 เดือนที่ผ่านมา รวมวันนี้',
    text: 'ได้ทำให้ตนเองบาดเจ็บ แต่ไม่ตั้งใจที่จะทำให้เสียชีวิต',
    options: [
      { label: 'ไม่มี', score: 0 },
      { label: 'มี', score: 4 },
    ],
    isSensitive: true,
  },
  {
    id: 'q8_7',
    dimension: 'q8',
    dimensionName: 'ประเมินความเสี่ยงทำร้ายตัวเอง (8Q)',
    timeframe: 'ในช่วง 1 เดือนที่ผ่านมา รวมวันนี้',
    text: 'ได้พยายามฆ่าตัวตาย โดยคาดหวัง/ตั้งใจที่จะให้ตาย',
    options: [
      { label: 'ไม่มี', score: 0 },
      { label: 'มี', score: 10 },
    ],
    isSensitive: true,
  },
  {
    id: 'q8_8',
    dimension: 'q8',
    dimensionName: 'ประเมินความเสี่ยงทำร้ายตัวเอง (8Q)',
    timeframe: 'ตลอดชีวิตที่ผ่านมา',
    text: 'ท่านเคยพยายามฆ่าตัวตายหรือไม่?',
    options: [
      { label: 'ไม่เคย', score: 0 },
      { label: 'เคย', score: 4 },
    ],
    isSensitive: true,
  },
];

// 4. ST-5 (แบบประเมินความเครียด 5 ข้อ กรมสุขภาพจิต, 0-15 คะแนน)
const st5Options = [
  { label: 'แทบไม่มี (0 คะแนน)', score: 0 },
  { label: 'เป็นบางครั้ง (1 คะแนน)', score: 1 },
  { label: 'บ่อยครั้ง (2 คะแนน)', score: 2 },
  { label: 'เป็นประจำ (3 คะแนน)', score: 3 },
];

export const ST5_QUESTIONS: Question[] = [
  {
    id: 'st5_1',
    dimension: 'st5',
    dimensionName: 'ความเครียด (ST-5)',
    timeframe: 'ในช่วง 2–4 สัปดาห์ที่ผ่านมา',
    text: 'มีปัญหาการนอน นอนไม่หลับหรือนอนมากเกินไป',
    options: st5Options,
  },
  {
    id: 'st5_2',
    dimension: 'st5',
    dimensionName: 'ความเครียด (ST-5)',
    timeframe: 'ในช่วง 2–4 สัปดาห์ที่ผ่านมา',
    text: 'มีสมาธิน้อยลงเวลาเรียน ทำงาน หรือทำกิจกรรมต่าง ๆ',
    options: st5Options,
  },
  {
    id: 'st5_3',
    dimension: 'st5',
    dimensionName: 'ความเครียด (ST-5)',
    timeframe: 'ในช่วง 2–4 สัปดาห์ที่ผ่านมา',
    text: 'รู้สึกหงุดหงิด กระวนกระวาย หรือว้าวุ่นใจ',
    options: st5Options,
  },
  {
    id: 'st5_4',
    dimension: 'st5',
    dimensionName: 'ความเครียด (ST-5)',
    timeframe: 'ในช่วง 2–4 สัปดาห์ที่ผ่านมา',
    text: 'รู้สึกเบื่อ เซ็ง ไม่อยากทำอะไร',
    options: st5Options,
  },
  {
    id: 'st5_5',
    dimension: 'st5',
    dimensionName: 'ความเครียด (ST-5)',
    timeframe: 'ในช่วง 2–4 สัปดาห์ที่ผ่านมา',
    text: 'ไม่อยากพบปะผู้คน หรืออยากแยกตัวอยู่คนเดียว',
    options: st5Options,
  },
];

// =========================================================================
// QUICK-CHECK OPTIONAL INSTRUMENTS (WHO-5, CBI, GAD-7)
// =========================================================================

// 5. WHO-5 (5 Questions, 0-5 scale -> 0-25)
const who5Options = [
  { label: 'ไม่มีเวลาใดเลย (0 คะแนน)', score: 0 },
  { label: 'มีเป็นบางครั้ง (1 คะแนน)', score: 1 },
  { label: 'มีน้อยกว่าครึ่งหนึ่งของเวลา (2 คะแนน)', score: 2 },
  { label: 'มีมากกว่าครึ่งหนึ่งของเวลา (3 คะแนน)', score: 3 },
  { label: 'มีเกือบตลอดเวลา (4 คะแนน)', score: 4 },
  { label: 'มีตลอดเวลา (5 คะแนน)', score: 5 },
];

export const WHO5_QUESTIONS: Question[] = [
  {
    id: 'who5_1',
    dimension: 'who5',
    dimensionName: 'สุขภาวะทางใจ (WHO-5)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'ฉันรู้สึกร่าเริง แจ่มใส และมีอารมณ์ดี',
    options: who5Options,
  },
  {
    id: 'who5_2',
    dimension: 'who5',
    dimensionName: 'สุขภาวะทางใจ (WHO-5)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'ฉันรู้สึกสงบ นิ่ง และผ่อนคลาย',
    options: who5Options,
  },
  {
    id: 'who5_3',
    dimension: 'who5',
    dimensionName: 'สุขภาวะทางใจ (WHO-5)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'ฉันรู้สึกกระปรี้กระเปร่าและมีพลังในการทำสิ่งต่าง ๆ',
    options: who5Options,
  },
  {
    id: 'who5_4',
    dimension: 'who5',
    dimensionName: 'สุขภาวะทางใจ (WHO-5)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'ฉันตื่นนอนขึ้นมาด้วยความรู้สึกสดชื่นและได้พักผ่อนเต็มที่',
    options: who5Options,
  },
  {
    id: 'who5_5',
    dimension: 'who5',
    dimensionName: 'สุขภาวะทางใจ (WHO-5)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'ชีวิตประจำวันของฉันเต็มไปด้วยสิ่งที่น่าสนใจ',
    options: who5Options,
  },
];

// 6. CBI Thai - Personal Burnout (6 Questions, 0-4 scale -> 0-100%)
const cbiOptions = [
  { label: 'ไม่เคยเลย (0 คะแนน)', score: 0 },
  { label: 'นาน ๆ ครั้ง (1 คะแนน)', score: 1 },
  { label: 'บางครั้ง (2 คะแนน)', score: 2 },
  { label: 'บ่อย ๆ (3 คะแนน)', score: 3 },
  { label: 'เป็นประจำทุกวัน (4 คะแนน)', score: 4 },
];

export const CBI_QUESTIONS: Question[] = [
  {
    id: 'cbi_1',
    dimension: 'cbi',
    dimensionName: 'ภาวะหมดไฟ (CBI)',
    text: 'คุณรู้สึกเหนื่อยล้าทางร่างกายบ่อยแค่ไหน?',
    options: cbiOptions,
  },
  {
    id: 'cbi_2',
    dimension: 'cbi',
    dimensionName: 'ภาวะหมดไฟ (CBI)',
    text: 'คุณรู้สึกอ่อนล้าทางอารมณ์หรือจิตใจบ่อยแค่ไหน?',
    options: cbiOptions,
  },
  {
    id: 'cbi_3',
    dimension: 'cbi',
    dimensionName: 'ภาวะหมดไฟ (CBI)',
    text: 'คุณรู้สึกว่า "ฉันทนไม่ไหวแล้ว" บ่อยแค่ไหน?',
    options: cbiOptions,
    isSensitive: true,
  },
  {
    id: 'cbi_4',
    dimension: 'cbi',
    dimensionName: 'ภาวะหมดไฟ (CBI)',
    text: 'คุณรู้สึกหมดเรี่ยวแรงตั้งแต่เริ่มต้นวันใหม่บ่อยแค่ไหน?',
    options: cbiOptions,
  },
  {
    id: 'cbi_5',
    dimension: 'cbi',
    dimensionName: 'ภาวะหมดไฟ (CBI)',
    text: 'คุณรู้สึกว่าการเรียน/ทำงานเป็นภาระที่ทำให้เหน็ดเหนื่อยอย่างมาก?',
    options: cbiOptions,
  },
  {
    id: 'cbi_6',
    dimension: 'cbi',
    dimensionName: 'ภาวะหมดไฟ (CBI)',
    text: 'คุณรู้สึกหมดพลังเมื่อสิ้นสุดการเรียนหรือการทำงานในแต่ละวัน?',
    options: cbiOptions,
  },
];

// 7. GAD-7 (7 Questions, 0-3 scale -> 0-21)
const gad7Options = [
  { label: 'ไม่มีเลย (0 วัน)', score: 0 },
  { label: 'มีบางวัน (1–3 วัน)', score: 1 },
  { label: 'มีมากกว่าครึ่งหนึ่งของเวลา (7 วันขึ้นไป)', score: 2 },
  { label: 'มีเกือบทุกวัน', score: 3 },
];

export const GAD7_QUESTIONS: Question[] = [
  {
    id: 'gad7_1',
    dimension: 'gad7',
    dimensionName: 'ความวิตกกังวล (GAD-7)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'รู้สึกกระวนกระวาย วิตกกังวล หรือหงุดหงิดง่าย',
    options: gad7Options,
  },
  {
    id: 'gad7_2',
    dimension: 'gad7',
    dimensionName: 'ความวิตกกังวล (GAD-7)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'ไม่สามารถหยุดหรือควบคุมความวิตกกังวลของตนเองได้',
    options: gad7Options,
  },
  {
    id: 'gad7_3',
    dimension: 'gad7',
    dimensionName: 'ความวิตกกังวล (GAD-7)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'กังวลมากเกินไปในเรื่องต่าง ๆ หลายเรื่องพร้อมกัน',
    options: gad7Options,
  },
  {
    id: 'gad7_4',
    dimension: 'gad7',
    dimensionName: 'ความวิตกกังวล (GAD-7)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'รู้สึกผ่อนคลายได้ยาก นั่งไม่ติดที่',
    options: gad7Options,
  },
  {
    id: 'gad7_5',
    dimension: 'gad7',
    dimensionName: 'ความวิตกกังวล (GAD-7)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'กระสับกระส่ายจนอยู่นิ่ง ๆ ไม่ค่อยได้',
    options: gad7Options,
  },
  {
    id: 'gad7_6',
    dimension: 'gad7',
    dimensionName: 'ความวิตกกังวล (GAD-7)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'กลายเป็นคนรำคาญง่ายหรืออารมณ์เสียได้ง่ายขึ้น',
    options: gad7Options,
  },
  {
    id: 'gad7_7',
    dimension: 'gad7',
    dimensionName: 'ความวิตกกังวล (GAD-7)',
    timeframe: 'ในช่วง 2 สัปดาห์ที่ผ่านมา',
    text: 'รู้สึกกลัวเหมือนมีเรื่องร้าย ๆ กำลังจะเกิดขึ้น',
    options: gad7Options,
  },
];

export function getQuestionsForDimension(
  dimension: DimensionKey,
  answers?: Record<string, number>
): Question[] {
  let list: Question[];
  switch (dimension) {
    case 'q2':
      list = TWOQ_QUESTIONS;
      break;
    case 'q9':
      list = NINEQ_QUESTIONS;
      break;
    case 'q8':
      list = EIGHTQ_QUESTIONS;
      break;
    case 'st5':
      list = ST5_QUESTIONS;
      break;
    case 'who5':
      list = WHO5_QUESTIONS;
      break;
    case 'cbi':
      list = CBI_QUESTIONS;
      break;
    case 'gad7':
      list = GAD7_QUESTIONS;
      break;
  }

  if (!answers) return list;
  return list.filter((q) => {
    if (!q.condition) return true;
    return (answers[q.condition.questionId] ?? 0) >= q.condition.minScore;
  });
}

export function calculateRawScore(answers: Record<string, number>, dim: DimensionKey): number {
  const qs = getQuestionsForDimension(dim, answers);
  return qs.reduce((sum, q) => sum + (answers[q.id] ?? 0), 0);
}

export function calculateAssessmentResult(
  answers: Record<string, number>,
  target: DimensionKey | DimensionKey[],
  pathwayLabel?: string
): AssessmentResult {
  const dimensionsToScore: DimensionKey[] = Array.isArray(target) ? target : [target];
  const isMultiDimension = dimensionsToScore.length > 1;
  const dimensionScores: DimensionScore[] = [];
  let worstSeverity: 'normal' | 'mild' | 'moderate' | 'severe' = 'normal';
  let needsCrisis = false;

  for (const dim of dimensionsToScore) {
    let raw = 0;
    let max = 0;
    let severity: 'normal' | 'mild' | 'moderate' | 'severe' = 'normal';
    let statusText = '';
    let badgeColor = '#1EC98F';

    if (dim === 'q2') {
      // 2Q: 0 = ปกติ (Negative), >=1 = มีความเสี่ยงเบื้องต้น (Positive)
      max = 2;
      raw = calculateRawScore(answers, 'q2');
      if (raw === 0) {
        statusText = 'ปกติ (Negative)';
        severity = 'normal';
        badgeColor = '#1EC98F';
      } else {
        statusText = 'พบความเสี่ยงเบื้องต้น (Positive)';
        severity = 'mild';
        badgeColor = '#D98E04';
      }
    } else if (dim === 'q9') {
      // 9Q: <7 ไม่มี/น้อยมาก, 7-12 ระดับน้อย, 13-18 ระดับปานกลาง, >=19 ระดับรุนแรง
      // ข้อ 9 >= 1 -> Safety Trigger ทันที!
      max = 27;
      raw = calculateRawScore(answers, 'q9');
      const item9 = answers['q9_9'] ?? 0;
      if (item9 >= 1) {
        needsCrisis = true;
      }
      if (raw < 7) {
        statusText = item9 >= 1 ? 'พบความคิดทำร้ายตัวเอง (ควรดูแลเร่งด่วน)' : 'ไม่มีอาการหรือระดับน้อยมาก';
        severity = item9 >= 1 ? 'moderate' : 'normal';
        badgeColor = item9 >= 1 ? '#EA580C' : '#1EC98F';
      } else if (raw <= 12) {
        statusText = 'มีอาการซึมเศร้าระดับน้อย';
        severity = 'mild';
        badgeColor = '#D98E04';
      } else if (raw <= 18) {
        statusText = 'มีอาการซึมเศร้าระดับปานกลาง';
        severity = 'moderate';
        badgeColor = '#EA580C';
        needsCrisis = true;
      } else {
        statusText = 'มีอาการซึมเศร้าระดับรุนแรง';
        severity = 'severe';
        badgeColor = '#FF5E78';
        needsCrisis = true;
      }
    } else if (dim === 'q8') {
      // 8Q (0-52): 0 = ไม่มีแนวโน้ม, 1-8 = น้อย, 9-16 = ปานกลาง, >=17 = รุนแรง
      max = 52;
      raw = calculateRawScore(answers, 'q8');
      if (raw === 0) {
        statusText = 'ไม่มีแนวโน้มในปัจจุบัน';
        severity = 'normal';
        badgeColor = '#1EC98F';
      } else if (raw <= 8) {
        statusText = 'แนวโน้มระดับน้อย (ควรพูดคุยกับผู้เชี่ยวชาญ)';
        severity = 'mild';
        badgeColor = '#D98E04';
        needsCrisis = true;
      } else if (raw <= 16) {
        statusText = 'แนวโน้มระดับปานกลาง (ควรดูแลใกล้ชิด)';
        severity = 'moderate';
        badgeColor = '#EA580C';
        needsCrisis = true;
      } else {
        statusText = 'แนวโน้มระดับรุนแรง (ต้องช่วยเหลือเร่งด่วน)';
        severity = 'severe';
        badgeColor = '#FF5E78';
        needsCrisis = true;
      }
    } else if (dim === 'st5') {
      // ST-5 (0-15): 0-4 น้อย (Green), 5-7 ปานกลาง (Yellow), 8-15 มากถึงมากที่สุด (Red)
      max = 15;
      raw = calculateRawScore(answers, 'st5');
      if (raw <= 4) {
        statusText = 'เครียดน้อย (ปกติ)';
        severity = 'normal';
        badgeColor = '#1EC98F';
      } else if (raw <= 7) {
        statusText = 'เครียดปานกลาง';
        severity = 'mild';
        badgeColor = '#D98E04';
      } else if (raw <= 9) {
        statusText = 'เครียดมาก';
        severity = 'moderate';
        badgeColor = '#EA580C';
      } else {
        statusText = 'เครียดมากที่สุด';
        severity = 'severe';
        badgeColor = '#FF5E78';
        needsCrisis = true;
      }
    } else if (dim === 'who5') {
      // WHO-5 (0-25): 13-25 ปกติ (Green), 0-12 ต่ำ / ควรดูแล
      max = 25;
      raw = calculateRawScore(answers, 'who5');
      if (raw >= 18) {
        statusText = 'สุขภาวะทางใจดีมาก';
        severity = 'normal';
        badgeColor = '#1EC98F';
      } else if (raw >= 13) {
        statusText = 'สุขภาวะทางใจปกติ';
        severity = 'normal';
        badgeColor = '#1EC98F';
      } else if (raw >= 8) {
        statusText = 'สุขภาวะทางใจต่ำ (ควรดูแล)';
        severity = 'moderate';
        badgeColor = '#EA580C';
      } else {
        statusText = 'เสี่ยงภาวะซึมเศร้าสูง';
        severity = 'severe';
        badgeColor = '#FF5E78';
        needsCrisis = true;
      }
    } else if (dim === 'cbi') {
      // CBI (0-24 -> 0-100%): <50 ปกติ, 50-74 ปานกลาง, >=75 สูง
      max = 24;
      raw = calculateRawScore(answers, 'cbi');
      const pct = Math.round((raw / max) * 100);
      if (pct < 50) {
        statusText = 'ปกติ / มีพลังใจดี';
        severity = 'normal';
        badgeColor = '#1EC98F';
      } else if (pct < 75) {
        statusText = 'ภาวะหมดไฟระดับปานกลาง';
        severity = 'moderate';
        badgeColor = '#D98E04';
      } else {
        statusText = 'ภาวะหมดไฟระดับสูง';
        severity = 'severe';
        badgeColor = '#FF5E78';
      }
    } else if (dim === 'gad7') {
      // GAD-7 (0-21): 0-4 ปกติ, 5-9 เล็กน้อย, 10-14 ปานกลาง, 15-21 รุนแรง
      max = 21;
      raw = calculateRawScore(answers, 'gad7');
      if (raw <= 4) {
        statusText = 'ปกติ / กังวลน้อยมาก';
        severity = 'normal';
        badgeColor = '#1EC98F';
      } else if (raw <= 9) {
        statusText = 'วิตกกังวลเล็กน้อย';
        severity = 'mild';
        badgeColor = '#D98E04';
      } else if (raw <= 14) {
        statusText = 'วิตกกังวลปานกลาง';
        severity = 'moderate';
        badgeColor = '#EA580C';
      } else {
        statusText = 'วิตกกังวลรุนแรง';
        severity = 'severe';
        badgeColor = '#FF5E78';
        needsCrisis = true;
      }
    }

    const rank = { normal: 0, mild: 1, moderate: 2, severe: 3 };
    if (rank[severity] > rank[worstSeverity]) {
      worstSeverity = severity;
    }

    dimensionScores.push({
      key: dim,
      name: DIMENSIONS_INFO[dim].title,
      rawScore: raw,
      maxScore: max,
      percentage: max > 0 ? Math.round((raw / max) * 100) : 0,
      statusText,
      severity,
      badgeColor,
    });
  }

  // Safety escalation: never display "mild" or "normal" overall triage when 9Q Item 9 or 8Q triggered crisis support
  const eightQScore = dimensionsToScore.includes('q8') ? calculateRawScore(answers, 'q8') : 0;
  const nineQItem9 = dimensionsToScore.includes('q9') ? (answers['q9_9'] ?? 0) : 0;
  if (eightQScore >= 9 || nineQItem9 >= 2) {
    worstSeverity = 'severe';
  } else if (needsCrisis && (worstSeverity === 'normal' || worstSeverity === 'mild')) {
    worstSeverity = 'moderate';
  }

  let affirmation = 'คุณเก่งมากแล้วนะที่เปิดใจสำรวจตนเอง การดูแลใจคือก้าวแรกที่สำคัญครับ';
  if (needsCrisis || worstSeverity === 'severe') {
    affirmation =
      'ตอนนี้ใจของคุณอาจกำลังแบกรับเรื่องหนักหนาเกินรับไหวคนเดียว ไม่ต้องทนอยู่ลำพังนะครับ สายด่วน 1323 และทีมศูนย์ศุภรพร้อมรับฟังคุณอย่างปลอดภัยเสมอ';
  } else if (worstSeverity === 'moderate') {
    affirmation =
      'ช่วงนี้ใจของคุณส่งสัญญาณว่าเริ่มล้าแล้ว การได้พูดคุยกับนักจิตวิทยาศูนย์ศุภรจะช่วยให้คุณมีพื้นที่ปลอดภัยและเบาใจขึ้นมากครับ';
  } else if (worstSeverity === 'mild') {
    affirmation =
      'ดูเหมือนช่วงนี้มีความตึงเครียดหรือความล้าสะสมอยู่บ้าง ลองพักหายใจช้า ๆ กับน้องฟุกุ (4-4-4-4) หรือทักมานัดคุยกันได้เสมอนะครับ';
  } else {
    affirmation =
      'ผลคัดกรองเบื้องต้นอยู่ในเกณฑ์ที่ดีเลยครับ รักษาพลังใจและพักผ่อนให้เพียงพอ แวะมาฝึกหายใจกับน้องฟุกุได้ทุกเมื่อนะครับ';
  }

  const randNum = Math.floor(1000 + Math.random() * 9000);
  const cardId = `#NMU-${randNum}`;
  const now = new Date();
  const dateFormatted = `${now.getDate()} ${THAI_MONTHS[now.getMonth()]} ${now.getFullYear() + 543}`;

  return {
    cardId,
    timestamp: dateFormatted,
    isFullCheckup: isMultiDimension,
    pathwayLabel:
      pathwayLabel ??
      (isMultiDimension
        ? `Clinical Pathway • ${dimensionsToScore.map((d) => DIMENSIONS_INFO[d].name).join(' → ')}`
        : `ตรวจด่วนเฉพาะด้าน • ${DIMENSIONS_INFO[dimensionsToScore[0]].name}`),
    dimensions: dimensionScores,
    overallTriage: worstSeverity,
    affirmation,
    needsCrisisHotline: needsCrisis || worstSeverity === 'severe',
  };
}
