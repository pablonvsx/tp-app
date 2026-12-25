import { macrosKcal } from '@/domain/macros';

describe('macrosKcal', () => {
  it('uses 4, 4 and 9 kcal per gram', () => {
    expect(macrosKcal({ protein: 150, carbohydrate: 240, fat: 70 })).toBe(2190);
  });

  it('rounds to whole kcal', () => {
    expect(macrosKcal({ protein: 150.1, carbohydrate: 240, fat: 70 })).toBe(2190);
    expect(macrosKcal({ protein: 150.2, carbohydrate: 240, fat: 70 })).toBe(2191);
  });
});
