import { bmi } from '@/domain/bmi';
import { bmr } from '@/domain/bmr';

describe('bmi', () => {
  it('divides weight by height in meters squared', () => {
    expect(bmi(80, 180)).toBeCloseTo(24.69, 2);
    expect(bmi(60, 160)).toBeCloseTo(23.44, 2);
  });

  it('is unavailable for non-positive inputs', () => {
    expect(bmi(0, 175)).toBeNull();
    expect(bmi(80, 0)).toBeNull();
  });
});

describe('bmr (Mifflin-St Jeor)', () => {
  it('adds 5 for men', () => {
    // 10 * 80 + 6.25 * 175 - 5 * 30 + 5
    expect(bmr('male', 80, 175, 30)).toBeCloseTo(1748.75, 2);
  });

  it('subtracts 161 for women', () => {
    // 10 * 60 + 6.25 * 165 - 5 * 28 - 161
    expect(bmr('female', 60, 165, 28)).toBeCloseTo(1330.25, 2);
  });
});
