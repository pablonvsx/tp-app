import { profileSummary } from '@/domain/body-summary';

const profile = { sex: 'male', birthDate: '1996-12-16', heightCm: 175 } as const;

describe('profileSummary', () => {
  it('gives BMI, BMR and expenditure when everything is known', () => {
    const summary = profileSummary(profile, 80, 1.47, '2026-12-16');

    // age 30: 10 * 80 + 6.25 * 175 - 5 * 30 + 5
    expect(summary.bmr).toBeCloseTo(1748.75, 2);
    expect(summary.bmi).toBeCloseTo(26.12, 2);
    expect(summary.expenditure).toBeCloseTo(1748.75 * 1.47, 2);
  });

  it('uses the age on the given date', () => {
    const dayBefore = profileSummary(profile, 80, 1.4, '2026-12-15');

    // still 29 the day before the birthday: 5 more kcal
    expect(dayBefore.bmr).toBeCloseTo(1753.75, 2);
  });

  it('keeps BMI and BMR available without an activity factor', () => {
    expect(profileSummary(profile, 80, null, '2026-12-16')).toMatchObject({
      expenditure: null,
      bmr: expect.any(Number),
      bmi: expect.any(Number),
    });
  });

  it('is entirely unavailable without a profile or a weight', () => {
    const none = { bmi: null, bmr: null, expenditure: null };

    expect(profileSummary(null, 80, 1.47, '2026-12-16')).toEqual(none);
    expect(profileSummary(profile, null, 1.47, '2026-12-16')).toEqual(none);
  });
});
