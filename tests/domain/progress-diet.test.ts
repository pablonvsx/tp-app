import type { BodyData } from '@/domain/balance';
import { dietRecords, dietSummary, type DietInput } from '@/domain/progress-diet';
import type { Meal, MealQuality } from '@/domain/types';

import { food, mealItem, plan } from '../support/diet-factory';

// 100 kcal, 10 g protein, 20 g carbohydrate and 5 g fat per 100 g.
const meal = (id: string, date: string, grams: number, quality: MealQuality | null = null): Meal => ({
  id,
  mealTypeId: 'lunch',
  date,
  time: '12:00',
  note: null,
  quality,
  items: [mealItem(`i-${id}`, food('f', { kcal: 100 }), grams)],
});

// An expenditure of about 2578 kcal.
const body: BodyData = {
  profile: { sex: 'male', birthDate: '1990-06-15', heightCm: 175 },
  measurements: [{ date: '2026-12-01', weight: 80 }],
  factors: [{ id: 'a', effectiveFrom: '2026-12-01', value: 1.5, source: 'routine' }],
  workouts: [],
  workoutLogs: [],
};

const dates = ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];
const meals = [
  meal('1', '2026-12-10', 2150, 'good'),
  meal('2', '2026-12-11', 1000, 'bad'),
  meal('3', '2026-12-11', 1000, 'good'),
  meal('4', '2026-12-12', 3000, 'attention'),
  meal('old', '2026-12-01', 500, 'good'),
];
const input: DietInput = {
  dates,
  meals,
  completedDays: new Set(['2026-12-10', '2026-12-11', '2026-12-13']),
  plans: [plan('p', '2026-12-01', { kcal: 2200, protein: 150, carbohydrate: 240, fat: 70 })],
  body,
  marginKcal: 100,
};

describe('dietRecords', () => {
  it('has one record per date, empty where nothing was logged', () => {
    const records = dietRecords(input);

    expect(records.map((record) => record.eaten?.kcal ?? null)).toEqual([2150, 2000, 3000, null]);
    expect(records.map((record) => record.completed)).toEqual([true, true, false, true]);
    expect(records[0].balanceKcal).toBeCloseTo(2150 - 2578.125);
    expect(records[3].balanceKcal).toBeNull();
    expect(records[0].plan?.kcal).toBe(2200);
  });
});

describe('dietSummary', () => {
  const summary = dietSummary(dietRecords(input), meals, 100);

  it('averages only the complete days with food', () => {
    expect(summary.average?.kcal).toBeCloseTo(2075);
    expect(summary.average?.protein).toBeCloseTo(207.5);
    expect(summary.averageTarget).toEqual({ kcal: 2200, protein: 150, carbohydrate: 240, fat: 70 });
    expect(summary.averageBalanceKcal).toBeCloseTo(2075 - 2578.125);
  });

  it('counts complete days and days within the target', () => {
    expect([summary.completeDays, summary.days]).toEqual([3, 4]);
    expect([summary.onTargetDays, summary.daysWithTarget]).toEqual([1, 2]);
  });

  it('counts meals by quality within the period', () => {
    expect(summary.quality).toEqual({ good: 2, attention: 1, bad: 1 });
  });

  it('has no averages without complete days', () => {
    const empty = dietSummary(dietRecords({ ...input, completedDays: new Set() }), meals, 100);

    expect(empty.average).toBeNull();
    expect(empty.averageTarget).toBeNull();
    expect(empty.averageBalanceKcal).toBeNull();
  });
});
