import {
  classifyBalance,
  dayBalance,
  describeBalance,
  expenditureOn,
  factorInEffect,
  weightOn,
  type BodyData,
} from '@/domain/balance';
import type { ActivityFactor } from '@/domain/types';

const factor = (id: string, effectiveFrom: string, value: number): ActivityFactor => ({
  id,
  effectiveFrom,
  value,
  source: 'routine',
});

describe('classifyBalance', () => {
  it('is balanced on both edges of the margin', () => {
    expect(classifyBalance(-101, 100)).toBe('deficit');
    expect(classifyBalance(-100, 100)).toBe('balanced');
    expect(classifyBalance(0, 100)).toBe('balanced');
    expect(classifyBalance(100, 100)).toBe('balanced');
    expect(classifyBalance(101, 100)).toBe('surplus');
  });

  it('works with no margin', () => {
    expect(classifyBalance(0, 0)).toBe('balanced');
    expect(classifyBalance(1, 0)).toBe('surplus');
  });
});

describe('factorInEffect and weightOn', () => {
  const factors = [factor('b', '2026-12-10', 1.55), factor('a', '2026-12-01', 1.47)];
  const weights = [
    { date: '2026-12-10', weight: 79 },
    { date: '2026-12-10', weight: 79.5 },
    { date: '2026-12-01', weight: 80 },
  ];

  it('takes what was in effect on the date', () => {
    expect(factorInEffect(factors, '2026-11-30')).toBeNull();
    expect(factorInEffect(factors, '2026-12-09')?.value).toBe(1.47);
    expect(factorInEffect(factors, '2026-12-10')?.value).toBe(1.55);
  });

  it('takes the latest weight up to the date, the first of the list on the same date', () => {
    expect(weightOn(weights, '2026-11-30')).toBeNull();
    expect(weightOn(weights, '2026-12-09')).toBe(80);
    expect(weightOn(weights, '2026-12-16')).toBe(79);
  });
});

describe('expenditureOn', () => {
  const body: BodyData = {
    profile: { sex: 'male', birthDate: '1990-06-15', heightCm: 175 },
    measurements: [{ date: '2026-12-01', weight: 80 }],
    factors: [factor('a', '2026-12-01', 1.5)],
    workouts: [],
    workoutLogs: [],
  };

  it('is BMR times the factor, with the weight and age of the date', () => {
    // 10*80 + 6.25*175 - 5*36 + 5 = 1718.75
    expect(expenditureOn(body, '2026-12-16')).toBeCloseTo(1718.75 * 1.5);
  });

  it('adds the workouts of that day only, reported or estimated', () => {
    const log = (date: string, activeKcal: number | null) => ({
      workoutId: 's',
      date,
      durationMin: 60,
      activeKcal,
      effort: null,
    });
    const trained: BodyData = {
      ...body,
      workouts: [{ id: 's', type: 'strength', cardioMode: null }],
      workoutLogs: [log('2026-12-10', null), log('2026-12-12', 300)],
    };

    // Estimated: (3.5 - 1) x 80 kg x 1 h = 200.
    expect(expenditureOn(trained, '2026-12-10')).toBeCloseTo(1718.75 * 1.5 + 200);
    expect(expenditureOn(trained, '2026-12-12')).toBeCloseTo(1718.75 * 1.5 + 300);
    expect(expenditureOn(trained, '2026-12-11')).toBeCloseTo(1718.75 * 1.5);
  });

  it('is unavailable without a profile, a weight or a factor on that date', () => {
    expect(expenditureOn({ ...body, profile: null }, '2026-12-16')).toBeNull();
    expect(expenditureOn(body, '2026-11-30')).toBeNull();
    expect(expenditureOn({ ...body, measurements: [] }, '2026-12-16')).toBeNull();
    expect(expenditureOn({ ...body, factors: [] }, '2026-12-16')).toBeNull();
  });
});

describe('dayBalance', () => {
  it('gives the difference and its class', () => {
    expect(dayBalance(1400, 2400, 100)).toEqual({ kcal: -1000, kind: 'deficit' });
    expect(dayBalance(2450, 2400, 100)).toEqual({ kcal: 50, kind: 'balanced' });
  });

  it('is null without an expenditure', () => {
    expect(dayBalance(1400, null, 100)).toBeNull();
  });
});

describe('describeBalance', () => {
  it('names the deficit and the excess without a sign', () => {
    expect(describeBalance({ kcal: -940.4, kind: 'deficit' })).toBe('deficit of 940 kcal');
    expect(describeBalance({ kcal: 1200, kind: 'surplus' })).toBe('excess of 1,200 kcal');
  });

  it('shows the sign of a balanced day', () => {
    expect(describeBalance({ kcal: 30, kind: 'balanced' })).toBe('balanced, +30 kcal');
    expect(describeBalance({ kcal: -30, kind: 'balanced' })).toBe('balanced, -30 kcal');
    expect(describeBalance({ kcal: -0.2, kind: 'balanced' })).toBe('balanced, 0 kcal');
  });
});
