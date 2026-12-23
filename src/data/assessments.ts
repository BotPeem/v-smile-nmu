import { DimensionKey, Question, AssessmentResult, DimensionScore } from '../types/assessment';

export type { DimensionKey };

const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

export const DIMENSIONS_INFO: Record<
  DimensionKey,
  { name: string; title: string; time: string; icon: string; count: number; desc: string }
> = {
  st5: {
    name: 'ST-5',
    title: 'ความเครียด',
    time: '1 นาที',
    icon: 'zap',
    count: 5,
    desc: 'หงุดหงิด นอนไม่หลับ ไม่อยากเจอใคร',
  },
  who5: {
    name: 'WHO-5',
    title: 'สุขภาวะ & ซึมเศร้า',
    time: '1 นาที',
    icon: 'sun',
    count: 5,
    desc: 'รู้สึกเฉยชา ไม่สดชื่น หมดพลังใจ',
  },
  cbi: {
    name: 'CBI',
    title: 'ภาวะหมดไฟ',
    time: '1 นาที',
    icon: 'battery',
    count: 6,
    desc: 'เหนื่อยล้าจากการเรียน/งาน จนไม่อยากทำต่อ',
  },
  gad7: {
    name: 'GAD-7',
    title: 'ความวิตกกังวล',
    time: '1.5 นาที',
    icon: 'heart',
    count: 7,
    desc: 'คิดวน หยุดกังวลไม่ได้ กระสับกระส่าย',
  },
};

// 1. ST-5 (5 Questions, 0-3 scale -> 0-15)
const st5Options = [
  { label: 'แทบไม่มีเลย (0 วัน)', score: 0 },
  { label: 'มีเป็นบางครั้ง (1-3 วัน)', score: 1 },
  { label: 'มีบ่อยครั้ง (มากกว่า 7 วัน)', score: 2 },
  { label: 'มีเกือบตลอดเวลา (แทบทุกวัน)', score: 3 },
];

export const ST5_QUESTIONS: Question[] = [
  { id: 'st5_1', dimension: 'st5', dimensionName: 'ความเครียด (ST-5)', text: 'มีปัญหาการนอน นอนไม่หลับหรือนอนมากเกินไป', options: st5Options },
  { id: 'st5_2', dimension: 'st5', dimensionName: 'ความเครียด (ST-5)', text: 'สมาธิไม่ดีเวลาเรียน ทำงาน หรือทำกิจกรรมต่างๆ', options: st5Options },
  { id: 'st5_3', dimension: 'st5', dimensionName: 'ความเครียด (ST-5)', text: 'รู้สึกหงุดหงิด กระวนกระวายใจ หรือว้าวุ่นใจง่าย', options: st5Options },
  { id: 'st5_4', dimension: 'st5', dimensionName: 'ความเครียด (ST-5)', text: 'รู้สึกเบื่อหน่าย ไม่อยากพบปะผู้คน หรือไม่อยากทำอะไร', options: st5Options },
  { id: 'st5_5', dimension: 'st5', dimensionName: 'ความเครียด (ST-5)', text: 'ไม่อยากมีชีวิตอยู่ หรือคิดว่าถ้าตายไปคงจะดีกว่า', options: st5Options },
];

// 2. WHO-5 (5 Questions, 0-5 scale -> 0-25)
const who5Options = [
  { label: 'ไม่มีเวลาใดเลย (0 คะแนน)', score: 0 },
  { label: 'มีเป็นบางครั้ง (1 คะแนน)', score: 1 },
  { label: 'มีน้อยกว่าครึ่งหนึ่งของเวลา (2 คะแนน)', score: 2 },
  { label: 'มีมากกว่าครึ่งหนึ่งของเวลา (3 คะแนน)', score: 3 },
  { label: 'มีเกือบตลอดเวลา (4 คะแนน)', score: 4 },
  { label: 'มีตลอดเวลา (5 คะแนน)', score: 5 },
];

export const WHO5_QUESTIONS: Question[] = [
  { id: 'who5_1', dimension: 'who5', dimensionName: 'สุขภาวะทางใจ (WHO-5)', text: 'ฉันรู้สึกร่าเริง แจ่มใส และมีอารมณ์ดี', options: who5Options },
  { id: 'who5_2', dimension: 'who5', dimensionName: 'สุขภาวะทางใจ (WHO-5)', text: 'ฉันรู้สึกสงบ นิ่ง และผ่อนคลาย', options: who5Options },
  { id: 'who5_3', dimension: 'who5', dimensionName: 'สุขภาวะทางใจ (WHO-5)', text: 'ฉันรู้สึกกระปรี้กระเปร่าและมีพลังในการทำสิ่งต่างๆ', options: who5Options },
  { id: 'who5_4', dimension: 'who5', dimensionName: 'สุขภาวะทางใจ (WHO-5)', text: 'ฉันตื่นนอนขึ้นมาด้วยความรู้สึกสดชื่นและได้พักผ่อนเต็มที่', options: who5Options },
  { id: 'who5_5', dimension: 'who5', dimensionName: 'สุขภาวะทางใจ (WHO-5)', text: 'ชีวิตประจำวันของฉันเต็มไปด้วยสิ่งที่น่าสนใจ', options: who5Options },
];

// 3. CBI Thai - Personal Burnout (6 Questions, 0-4 scale -> 0-100%)
const cbiOptions = [
  { label: 'ไม่เคยเลย (0 คะแนน)', score: 0 },
  { label: 'นานๆ ครั้ง (1 คะแนน)', score: 1 },
  { label: 'บางครั้ง (2 คะแนน)', score: 2 },
  { label: 'บ่อยๆ (3 คะแนน)', score: 3 },
  { label: 'เป็นประจำทุกวัน (4 คะแนน)', score: 4 },
];

export const CBI_QUESTIONS: Question[] = [
  { id: 'cbi_1', dimension: 'cbi', dimensionName: 'ภาวะหมดไฟ (CBI)', text: 'คุณรู้สึกเหนื่อยล้าทางร่างกายบ่อยแค่ไหน?', options: cbiOptions },
  { id: 'cbi_2', dimension: 'cbi', dimensionName: 'ภาวะหมดไฟ (CBI)', text: 'คุณรู้สึกอ่อนล้าทางอารมณ์หรือจิตใจบ่อยแค่ไหน?', options: cbiOptions },
  { id: 'cbi_3', dimension: 'cbi', dimensionName: 'ภาวะหมดไฟ (CBI)', text: 'คุณรู้สึกว่า "ฉันทนไม่ไหวแล้ว" บ่อยแค่ไหน?', options: cbiOptions },
  { id: 'cbi_4', dimension: 'cbi', dimensionName: 'ภาวะหมดไฟ (CBI)', text: 'คุณรู้สึกหมดเรี่ยวแรงตั้งแต่เริ่มต้นวันใหม่บ่อยแค่ไหน?', options: cbiOptions },
  { id: 'cbi_5', dimension: 'cbi', dimensionName: 'ภาวะหมดไฟ (CBI)', text: 'คุณรู้สึกว่าการเรียน/ทำงานเป็นภาระที่ทำให้เหน็ดเหนื่อยอย่างมาก?', options: cbiOptions },
  { id: 'cbi_6', dimension: 'cbi', dimensionName: 'ภาวะหมดไฟ (CBI)', text: 'คุณรู้สึกหมดพลังเมื่อสิ้นสุดการเรียนหรือการทำงานในแต่ละวัน?', options: cbiOptions },
];

// 4. GAD-7 (7 Questions, 0-3 scale -> 0-21)
const gad7Options = [
  { label: 'ไม่มีเลย (0 วัน)', score: 0 },
  { label: 'มีบางวัน (1-3 วัน)', score: 1 },
  { label: 'มีมากกว่าครึ่งหนึ่งของเวลา (7 วันขึ้นไป)', score: 2 },
  { label: 'มีเกือบทุกวัน', score: 3 },
];

export const GAD7_QUESTIONS: Question[] = [
  { id: 'gad7_1', dimension: 'gad7', dimensionName: 'ความวิตกกังวล (GAD-7)', text: 'รู้สึกกระวนกระวาย วิตกกังวล หรือหงุดหงิดง่าย', options: gad7Options },
  { id: 'gad7_2', dimension: 'gad7', dimensionName: 'ความวิตกกังวล (GAD-7)', text: 'ไม่สามารถหยุดหรือควบคุมความวิตกกังวลของตนเองได้', options: gad7Options },
  { id: 'gad7_3', dimension: 'gad7', dimensionName: 'ความวิตกกังวล (GAD-7)', text: 'กังวลมากเกินไปในเรื่องต่างๆ หลายเรื่องพร้อมกัน', options: gad7Options },
  { id: 'gad7_4', dimension: 'gad7', dimensionName: 'ความวิตกกังวล (GAD-7)', text: 'รู้สึกผ่อนคลายได้ยาก นั่งไม่ติดที่', options: gad7Options },
  { id: 'gad7_5', dimension: 'gad7', dimensionName: 'ความวิตกกังวล (GAD-7)', text: 'กระสับกระส่ายจนอยู่นิ่งๆ ไม่ค่อยได้', options: gad7Options },
  { id: 'gad7_6', dimension: 'gad7', dimensionName: 'ความวิตกกังวล (GAD-7)', text: 'กลายเป็นคนรำคาญง่ายหรืออารมณ์เสียได้ง่ายขึ้น', options: gad7Options },
  { id: 'gad7_7', dimension: 'gad7', dimensionName: 'ความวิตกกังวล (GAD-7)', text: 'รู้สึกกลัวเหมือนมีเรื่องร้ายๆ กำลังจะเกิดขึ้น', options: gad7Options },
];

// Stage 1 Smart Check order: WHO-5 (warm-up positive) -> ST-5 (general stress)
export const SMART_STAGE1_QUESTIONS: Question[] = [
  ...WHO5_QUESTIONS,
  ...ST5_QUESTIONS,
];

export const ALL_QUESTIONS: Question[] = [
  ...WHO5_QUESTIONS,
  ...ST5_QUESTIONS,
  ...CBI_QUESTIONS,
  ...GAD7_QUESTIONS,
];

export function getQuestionsForDimension(dimension?: DimensionKey): Question[] {
  if (!dimension) return ALL_QUESTIONS;
  switch (dimension) {
    case 'st5': return ST5_QUESTIONS;
    case 'who5': return WHO5_QUESTIONS;
    case 'cbi': return CBI_QUESTIONS;
    case 'gad7': return GAD7_QUESTIONS;
  }
}

export function getQuestionsForDimensions(dimensions: DimensionKey[]): Question[] {
  return dimensions.flatMap((d) => getQuestionsForDimension(d));
}

export function calculateRawScore(answers: Record<string, number>, dim: DimensionKey): number {
  const qs = getQuestionsForDimension(dim);
  return qs.reduce((sum, q) => sum + (answers[q.id] ?? 0), 0);
}

export function calculateAssessmentResult(
  answers: Record<string, number>,
  target?: DimensionKey | DimensionKey[]
): AssessmentResult {
  const dimensionsToScore: DimensionKey[] = Array.isArray(target)
    ? target
    : target
      ? [target]
      : ['who5', 'st5', 'cbi', 'gad7'];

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

    if (dim === 'st5') {
      // ST-5 Protocol: 0-4 Normal (Green), 5-7 Moderate (Yellow), 8-15 High/Severe (Red)
      max = 15;
      ST5_QUESTIONS.forEach((q) => { raw += answers[q.id] ?? 0; });
      if ((answers['st5_5'] ?? 0) >= 2) {
        needsCrisis = true;
      }
      if (raw <= 4) {
        statusText = 'เครียดน้อย / ปกติ';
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
      // WHO-5 Protocol: 13-25 Normal (Green), 0-12 Low / Risk (Yellow/Red)
      max = 25;
      WHO5_QUESTIONS.forEach((q) => { raw += answers[q.id] ?? 0; });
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
      // CBI Protocol: <50 Normal (Green), 50-74 Moderate (Yellow/Orange), >=75 High (Red)
      max = 24;
      CBI_QUESTIONS.forEach((q) => { raw += answers[q.id] ?? 0; });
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
      // GAD-7 Protocol: 0-4 Normal (Green), 5-9 Mild (Yellow), >=10 Moderate to Severe (Red)
      max = 21;
      GAD7_QUESTIONS.forEach((q) => { raw += answers[q.id] ?? 0; });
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
      percentage: Math.round((raw / max) * 100),
      statusText,
      severity,
      badgeColor,
    });
  }

  let affirmation = 'คุณเก่งมากแล้วนะที่เปิดใจสำรวจตนเอง การขอความช่วยเหลือคือความกล้าหาญครับ';
  if (worstSeverity === 'normal') {
    affirmation = 'สุขภาวะทางใจของคุณอยู่ในเกณฑ์ที่ดีเลยครับ ดูแลใจตัวเองให้สดชื่นแบบนี้ต่อไปนะ แวะมาใช้กล่องฝึกหายใจได้เสมอ';
  } else if (worstSeverity === 'mild') {
    affirmation = 'ดูเหมือนช่วงนี้คุณจะมีความเครียดสะสมอยู่บ้าง ลองพักผ่อนหรือใช้กล่องฝึกหายใจ 4-4-4-4 ช่วยให้ใจเบาลงนะครับ';
  } else if (worstSeverity === 'moderate') {
    affirmation = 'ช่วงนี้ใจของคุณอาจกำลังแบกรับอะไรหนักเกินไป การได้พูดคุยกับผู้เชี่ยวชาญศูนย์ศุภระจะช่วยให้เบาใจขึ้นมากครับ';
  } else if (worstSeverity === 'severe' || needsCrisis) {
    affirmation = 'ตอนนี้คุณอาจจะรู้สึกหนักหนาเกินรับไหวคนเดียว ไม่ต้องทนแบกไว้นะครับ ศูนย์ศุภระและสายด่วน 1323 พร้อมรับฟังคุณเสมอ';
  }

  const randNum = Math.floor(1000 + Math.random() * 9000);
  const cardId = `#NMU-${randNum}`;

  const now = new Date();
  const dateFormatted = `${now.getDate()} ${THAI_MONTHS[now.getMonth()]} ${now.getFullYear() + 543}`;

  return {
    cardId,
    timestamp: dateFormatted,
    isFullCheckup: isMultiDimension,
    dimensions: dimensionScores,
    overallTriage: worstSeverity,
    affirmation,
    needsCrisisHotline: needsCrisis || worstSeverity === 'severe',
  };
}
