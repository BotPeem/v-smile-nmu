export type TriageLevel = 'GREEN' | 'YELLOW' | 'RED';
export type AssessmentType = 'WHO5' | 'ST5' | 'CBI' | 'GAD7';

export interface Stage1Result {
  who5Score: number; // 0 - 25
  st5Score: number;  // 0 - 15
}

export interface SmartCheckDecision {
  level: TriageLevel;
  shouldSuggestStage2: boolean;
  recommendedNext: AssessmentType[];
  headline: string;
  subtext: string;
  showUrgentCareBridge: boolean;
}

export function evaluateStage1({ who5Score, st5Score }: Stage1Result): SmartCheckDecision {
  // 1. กลุ่มเสี่ยงสูง / ใจล้ามาก (Red)
  if (st5Score >= 8 || who5Score <= 12) {
    return {
      level: 'RED',
      shouldSuggestStage2: true,
      recommendedNext: ['CBI', 'GAD7'],
      headline: 'ช่วงนี้ใจของคุณอาจกำลังแบกรับอะไรหนักเกินไป',
      subtext:
        'เราแนะนำให้ลองพูดคุยกับผู้เชี่ยวชาญที่ศูนย์ศุภระ หรือหากอยากรู้ต้นตอเพิ่มเติม สามารถเช็กภาวะหมดไฟและความกังวลต่อได้ครับ',
      showUrgentCareBridge: true,
    };
  }

  // 2. กลุ่มเริ่มมีความเครียดสะสม (Yellow)
  if (st5Score >= 5) {
    return {
      level: 'YELLOW',
      shouldSuggestStage2: true,
      recommendedNext: ['CBI', 'GAD7'],
      headline: 'ดูเหมือนช่วงนี้คุณจะมีความเครียดสะสมอยู่บ้าง',
      subtext:
        'อยากใช้เวลาอีก 2 นาทีเพื่อเช็กเพิ่มไหมครับว่ามาจาก "ภาวะหมดไฟ" หรือ "ความวิตกกังวล"?',
      showUrgentCareBridge: false,
    };
  }

  // 3. กลุ่มปกติ (Green)
  return {
    level: 'GREEN',
    shouldSuggestStage2: false,
    recommendedNext: [],
    headline: 'สุขภาวะทางใจของคุณอยู่ในเกณฑ์ที่ดีเลยครับ',
    subtext:
      'ดูแลใจตัวเองให้สดชื่นแบบนี้ต่อไปนะ หากวันไหนรู้สึกเหนื่อย แวะมาใช้กล่องฝึกหายใจได้เสมอ',
    showUrgentCareBridge: false,
  };
}
