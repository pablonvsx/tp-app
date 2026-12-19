import { navyBodyFat } from '@/domain/body-fat';

const man = { sex: 'male', heightCm: 175, neck: 38, abdomen: 85, waist: null, hip: null } as const;
const woman = { sex: 'female', heightCm: 165, neck: 32, abdomen: null, waist: 75, hip: 98 } as const;

describe('navyBodyFat', () => {
  it('matches the specification test case: man, 175 / 38 / 85 gives 16.9 %', () => {
    const value = navyBodyFat(man);

    expect(value).toBeCloseTo(16.94, 2);
    expect(value!.toFixed(1)).toBe('16.9');
  });

  it('uses waist, hip and neck for women', () => {
    expect(navyBodyFat(woman)).toBeCloseTo(28.94, 2);
  });

  it('ignores the measurements of the other sex', () => {
    expect(navyBodyFat({ ...man, waist: 70, hip: 100 })).toBeCloseTo(16.94, 2);
    expect(navyBodyFat({ ...woman, abdomen: 90 })).toBeCloseTo(28.94, 2);
  });

  it('is unavailable when a needed measurement is missing', () => {
    expect(navyBodyFat({ ...man, neck: null })).toBeNull();
    expect(navyBodyFat({ ...man, abdomen: null })).toBeNull();
    expect(navyBodyFat({ ...woman, waist: null })).toBeNull();
    expect(navyBodyFat({ ...woman, hip: null })).toBeNull();
  });

  it('is unavailable when the inputs cannot give a meaningful value', () => {
    expect(navyBodyFat({ ...man, abdomen: 38 })).toBeNull();
    expect(navyBodyFat({ ...man, abdomen: 30 })).toBeNull();
    expect(navyBodyFat({ ...man, heightCm: 0 })).toBeNull();
    // abdomen barely above the neck: the formula returns a negative percentage
    expect(navyBodyFat({ ...man, abdomen: 39 })).toBeNull();
  });
});
