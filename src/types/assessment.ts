export type DimensionKey = 'q2' | 'q9' | 'q8' | 'st5' | 'who5' | 'cbi' | 'gad7';

export type QuickCheckDimensionKey = 'st5' | 'who5' | 'cbi' | 'gad7';

export interface Question {
  id: string;
  dimension: DimensionKey;
  dimensionName: string;
  timeframe?: string;
  text: string;
  options: { label: string; score: number }[];
  /** Optional conditional display (e.g., 8Q item 3.1 shown only when 8Q item 3 is positive) */
  condition?: {
    questionId: string;
    minScore: number;
  };
  /** Marks sensitive self-harm / suicide risk items for empathetic immediate support display */
  isSensitive?: boolean;
}

export interface DimensionScore {
  key: DimensionKey;
  name: string;
  rawScore: number;
  maxScore: number;
  percentage: number;
  statusText: string;
  severity: 'normal' | 'mild' | 'moderate' | 'severe';
  badgeColor: string;
}

export interface AssessmentResult {
  cardId: string;
  timestamp: string;
  isFullCheckup: boolean;
  pathwayLabel?: string;
  dimensions: DimensionScore[];
  overallTriage: 'normal' | 'mild' | 'moderate' | 'severe';
  affirmation: string;
  needsCrisisHotline: boolean;
}
