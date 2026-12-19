import { addDays } from '@/domain/dates';
import { linearSlope, suggestFactor, type SuggestionInput } from '@/domain/factor-suggestion';

const TODAY = '2026-12-16';
const YESTERDAY = '2026-12-15';

/** `count` days ending yesterday, oldest first. */
const period = (count: number) =>
  Array.from({ length: count }, (_, index) => addDays(YESTERDAY, index - count + 1));

/** Every day complete and weighed, eating `kcal`, with a weight of 80 kg. */
function input(
  count: number,
  kcal: number,
  overrides: Partial<SuggestionInput> = {},
): SuggestionInput {
  const dates = period(count);
  return {
    today: TODAY,
    intakeByDay: new Map(dates.map((date) => [date, kcal])),
    completedDays: new Set(dates),
    weighIns: dates.map((date) => ({ date, weight: 80 })),
    profile: { sex: 'male', birthDate: '1990-06-15', heightCm: 175 },
    factors: [{ id: 'a', effectiveFrom: '2026-01-01', value: 1.5, source: 'routine' }],
    workouts: [],
    workoutLogs: [],
    answeredOn: null,
    ...overrides,
  };
}

describe('linearSlope', () => {
  it('finds the slope of a line', () => {
    expect(linearSlope([0, 1, 2, 3].map((x) => ({ x, y: 10 - 0.5 * x })))).toBeCloseTo(-0.5);
  });

  it('is null without two different days', () => {
    expect(linearSlope([])).toBeNull();
    expect(linearSlope([{ x: 1, y: 2 }])).toBeNull();
    expect(
      linearSlope([
        { x: 1, y: 2 },
        { x: 1, y: 4 },
      ]),
    ).toBeNull();
  });
});

describe('suggestFactor', () => {
  // With a stable 80 kg, BMR is 1718.75 and the estimate at 1.5 is 2578 kcal.
  it('moves the factor halfway to what was observed', () => {
    const suggestion = suggestFactor(input(21, 2300));

    expect(suggestion).toMatchObject({ current: 1.5, suggested: 1.42, days: 21, completeDays: 21 });
    expect(suggestion!.observedKcal).toBeCloseTo(2300);
    expect(suggestion!.estimatedKcal).toBeCloseTo(2578.125);
  });

  it('takes the workouts of the period out of what was observed', () => {
    // 300 kcal every third day: 2,100 kcal over 21 days, 100 a day.
    const workoutLogs = period(21)
      .filter((_, index) => index % 3 === 0)
      .map((date) => ({ workoutId: 'w', date, durationMin: 45, activeKcal: 300, effort: null }));
    const trained = {
      workouts: [{ id: 'w', type: 'strength' as const, cardioMode: null }],
      workoutLogs,
    };

    const suggestion = suggestFactor(input(21, 2400, trained));

    expect(suggestion!.workoutKcal).toBeCloseTo(100);
    expect(suggestion!.observedKcal).toBeCloseTo(2400);
    expect(suggestion!.estimatedKcal).toBeCloseTo(2678.125);
    // (2,400 - 100) / 1,718.75 = 1.338, halfway from 1.5 is 1.42.
    expect(suggestion!.suggested).toBe(1.42);
    // Without the workouts, the same intake would give 1.45.
    expect(suggestFactor(input(21, 2400))!.suggested).toBe(1.45);
  });

  it('changes the factor by at most 0.10', () => {
    expect(suggestFactor(input(21, 1800))?.suggested).toBe(1.4);
    expect(suggestFactor(input(21, 3600))?.suggested).toBe(1.6);
  });

  it('adds the energy of the weight lost to what was eaten', () => {
    const weighIns = period(29).map((date, index) => ({ date, weight: 81 - index / 14 }));

    // 1/14 kg a day is 550 kcal a day, so 1,700 eaten means 2,250 spent.
    expect(suggestFactor(input(29, 1700, { weighIns }))!.observedKcal).toBeCloseTo(2250, 5);
    // 2,000 eaten means 2,550 spent: too close to the estimate to suggest anything.
    expect(suggestFactor(input(29, 2000, { weighIns }))).toBeNull();
  });

  it('says nothing when the difference is under 100 kcal', () => {
    expect(suggestFactor(input(21, 2500))).toBeNull();
    expect(suggestFactor(input(21, 2660))).toBeNull();
  });

  it('needs 21 days and looks at no more than 42', () => {
    expect(suggestFactor(input(20, 2300))).toBeNull();
    expect(suggestFactor(input(21, 2300))?.days).toBe(21);
    expect(suggestFactor(input(60, 2300))?.days).toBe(42);
  });

  it('needs 70% of the days complete: 15 out of 21', () => {
    const dates = period(21);

    expect(suggestFactor(input(21, 2300, { completedDays: new Set(dates.slice(0, 15)) }))).not.toBeNull();
    expect(suggestFactor(input(21, 2300, { completedDays: new Set(dates.slice(0, 14)) }))).toBeNull();
  });

  it('does not count a complete day with nothing logged', () => {
    const dates = period(21);
    const intakeByDay = new Map(dates.slice(0, 14).map((date) => [date, 2300]));

    expect(suggestFactor(input(21, 2300, { intakeByDay }))).toBeNull();
  });

  it('needs four weigh-ins a week on average', () => {
    const dates = period(21);
    const weighed = (count: number) => dates.slice(0, count).map((date) => ({ date, weight: 80 }));

    expect(suggestFactor(input(21, 2300, { weighIns: weighed(12) }))).not.toBeNull();
    expect(suggestFactor(input(21, 2300, { weighIns: weighed(11) }))).toBeNull();
  });

  it('waits 21 days after the last answer', () => {
    expect(suggestFactor(input(30, 2300, { answeredOn: addDays(TODAY, -20) }))).toBeNull();
    expect(suggestFactor(input(30, 2300, { answeredOn: addDays(TODAY, -21) }))).not.toBeNull();
  });

  it('needs a profile and a factor', () => {
    expect(suggestFactor(input(21, 2300, { profile: null }))).toBeNull();
    expect(suggestFactor(input(21, 2300, { factors: [] }))).toBeNull();
    expect(suggestFactor(input(21, 2300, { weighIns: [], completedDays: new Set() }))).toBeNull();
  });
});
