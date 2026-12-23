export type PathwayStep = '2Q' | '9Q' | '8Q' | 'ST5' | 'SUMMARY';

export interface PathwayState {
  twoQPositiveCount?: number; // 0 - 2
  nineQScore?: number;        // 0 - 27
  nineQItem9Score?: number;   // 0 - 3 (ความคิดทำร้ายตัวเอง)
  eightQScore?: number;       // 0 - 52
  st5Score?: number;          // 0 - 15
}

export interface NextStepResult {
  nextStep: PathwayStep;
  triggerUrgentSafetyCard: boolean;
  reason?: string;
}

export function getNextClinicalStep(
  currentStep: PathwayStep,
  state: PathwayState
): NextStepResult {
  if (currentStep === '2Q') {
    const pos = state.twoQPositiveCount ?? 0;
    if (pos >= 1) {
      return { nextStep: '9Q', triggerUrgentSafetyCard: false, reason: '2Q Positive' };
    }
    return { nextStep: 'ST5', triggerUrgentSafetyCard: false, reason: '2Q Negative' };
  }

  if (currentStep === '9Q') {
    const score = state.nineQScore ?? 0;
    const item9 = state.nineQItem9Score ?? 0;

    if (score >= 7 || item9 >= 1) {
      return {
        nextStep: '8Q',
        triggerUrgentSafetyCard: item9 >= 1,
        reason: item9 >= 1 ? '9Q Item 9 Risk' : '9Q Score >= 7',
      };
    }
    return { nextStep: 'ST5', triggerUrgentSafetyCard: false, reason: '9Q Score < 7' };
  }

  if (currentStep === '8Q') {
    const score = state.eightQScore ?? 0;
    return {
      nextStep: 'ST5',
      triggerUrgentSafetyCard: score >= 1,
      reason: score >= 1 ? '8Q Risk Detected' : '8Q Complete',
    };
  }

  return { nextStep: 'SUMMARY', triggerUrgentSafetyCard: false };
}
