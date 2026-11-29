export type DimensionKey = 'st5' | 'who5' | 'cbi' | 'gad7';

export interface Question {
  id: string;
  dimension: DimensionKey;
  dimensionName: string;
  text: string;
  options: { label: string; score: number }[];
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
  dimensions: DimensionScore[];
  overallTriage: 'normal' | 'mild' | 'moderate' | 'severe';
  affirmation: string;
  needsCrisisHotline: boolean;
}
