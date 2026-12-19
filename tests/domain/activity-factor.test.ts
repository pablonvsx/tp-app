import { initialActivityFactor } from '@/domain/activity-factor';
import { estimatedExpenditure } from '@/domain/expenditure';

describe('initialActivityFactor', () => {
  it('is the base of the daily activity level, without workouts', () => {
    expect(initialActivityFactor('seated')).toBe(1.4);
    expect(initialActivityFactor('standing')).toBe(1.55);
    expect(initialActivityFactor('physical')).toBe(1.75);
  });
});

describe('estimatedExpenditure', () => {
  it('multiplies BMR by the factor', () => {
    expect(estimatedExpenditure(1748.75, 1.47)).toBeCloseTo(2570.66, 2);
  });
});
