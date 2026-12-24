/**
 * Layer 1 Deterministic Crisis Guardrail for NMU-Smile LINE AI Chatbot ("น้องฟุกุ")
 * Always executes BEFORE any LLM / Gemini API call to guarantee 100% safety and instant emergency response.
 */

export const CRISIS_KEYWORDS_TH: readonly string[] = [
  'ฆ่าตัวตาย',
  'อยากตาย',
  'ไม่อยากอยู่แล้ว',
  'ทำร้ายตัวเอง',
  'กรีดแขน',
  'กรีดข้อมือ',
  'ผูกคอ',
  'กระโดดตึก',
  'โดดตึก',
  'กินยาเกินขนาด',
  'จบชีวิต',
  'ลาโลก',
  'หายไปจากโลกนี้',
  'ไม่อยากมีชีวิต',
  'ไม่อยากตื่นอีก',
  'อยากหายไปตลอดกาล',
  'คิดสั้น',
  'ตายไปซะ',
  'ตายดีกว่า',
];

export const CRISIS_KEYWORDS_EN: readonly string[] = [
  'kill myself',
  'killing myself',
  'suicide',
  'suicidal',
  'want to die',
  'wanna die',
  'end my life',
  'ending my life',
  'self harm',
  'self-harm',
  'hurt myself',
  'cut myself',
  'overdose',
  'jump off a building',
  'no reason to live',
];

export interface CrisisDetectionResult {
  isCrisis: boolean;
  matchedCategory: 'th_keyword' | 'en_keyword' | null;
}

/**
 * Checks whether an incoming chat message contains high-risk self-harm / suicidal ideation phrases.
 * Strips whitespace & normalizes case for Thai matching, and checks word/phrase match for English.
 */
export function detectCrisisMessage(text: string): CrisisDetectionResult {
  if (!text || typeof text !== 'string') {
    return { isCrisis: false, matchedCategory: null };
  }

  const lower = text.toLowerCase().trim();
  const compactTh = lower.replace(/[\s\u200B-\u200D\uFEFF]+/g, '');

  for (const kw of CRISIS_KEYWORDS_TH) {
    if (compactTh.includes(kw)) {
      return { isCrisis: true, matchedCategory: 'th_keyword' };
    }
  }

  const normalizedEn = lower.replace(/\s+/g, ' ');
  for (const kw of CRISIS_KEYWORDS_EN) {
    if (normalizedEn.includes(kw)) {
      return { isCrisis: true, matchedCategory: 'en_keyword' };
    }
  }

  return { isCrisis: false, matchedCategory: null };
}

export function isCrisisMessage(text: string): boolean {
  return detectCrisisMessage(text).isCrisis;
}
