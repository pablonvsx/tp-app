import type { BodyData } from '@/domain/balance';
import { habitDay, previousDays, recentPhase, type RecentPhaseInput } from '@/domain/recent-phase';
import type { HabitState, Meal, MealQuality } from '@/domain/types';

import { food, mealItem } from '../support/diet-factory';

const TODAY = '2026-12-16';

/** A meal of the given energy, from a food with 100 kcal per 100 g. */
const meal = (id: string, date: string, kcal: number, quality: MealQuality | null = null): Meal => ({
  id,
  mealTypeId: 'lunch',
  date,
  time: '12:00',
  note: null,
  quality,
  items: [mealItem(`item-${id}`, food('f', { kcal: 100 }), kcal)],
});

// BMR 1718.75 times 1.5: an expenditure of about 2578 kcal.
const body: BodyData = {
  profile: { sex: 'male', birthDate: '1990-06-15', heightCm: 175 },
  measurements: [{ date: '2026-12-01', weight: 80 }],
  factors: [{ id: 'a', effectiveFrom: '2026-12-01', value: 1.5, source: 'routine' }],
  workouts: [],
  workoutLogs: [],
};

const habit = (id: string, createdOn: string, archived = false) => ({ id, createdOn, archived });
const check = (habitId: string, date: string, state: HabitState) => ({ habitId, date, state });

const input = (overrides: Partial<RecentPhaseInput> = {}): RecentPhaseInput => ({
  today: TODAY,
  meals: [],
  completedDays: new Set(),
  body,
  marginKcal: 100,
  workoutLogs: [],
  stretchLogs: [],
  habits: [],
  checks: [],
  ...overrides,
});

describe('previousDays', () => {
  it('lists the seven days before today, oldest first', () => {
    expect(previousDays(TODAY)).toEqual([
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
      '2026-12-15',
    ]);
  });
});

describe('habitDay', () => {
  const habits = [habit('a', '2026-11-01'), habit('b', '2026-12-12'), habit('c', '2026-11-01', true)];

  it('counts only habits that existed and are not archived', () => {
    expect(habitDay(habits, [], '2026-12-11')).toEqual({ date: '2026-12-11', done: 0, total: 1 });
    expect(habitDay(habits, [], '2026-12-12').total).toBe(2);
  });

  it('leaves neutral habits out of the total', () => {
    const checks = [check('a', '2026-12-12', 'neutral'), check('b', '2026-12-12', 'done')];

    expect(habitDay(habits, checks, '2026-12-12')).toEqual({ date: '2026-12-12', done: 1, total: 1 });
  });
});

describe('recentPhase', () => {
  it('classifies each day, keeping whether it was marked complete', () => {
    const phase = recentPhase(
      input({
        meals: [
          meal('1', '2026-12-09', 1500),
          meal('2', '2026-12-10', 2550),
          meal('3', '2026-12-11', 3000),
          meal('today', TODAY, 9000),
        ],
        completedDays: new Set(['2026-12-09', '2026-12-11', '2026-12-13']),
      }),
    );

    expect(phase.diet.map((day) => [day.balance, day.completed])).toEqual([
      ['deficit', true],
      ['balanced', false],
      ['surplus', true],
      [null, false],
      ['deficit', true], // marked complete with nothing eaten
      [null, false],
      [null, false],
    ]);
  });

  it('has no balance without body data, even with meals', () => {
    const phase = recentPhase(
      input({ meals: [meal('1', '2026-12-09', 1500)], body: { ...body, profile: null } }),
    );

    expect(phase.diet[0].balance).toBeNull();
  });

  it('counts good meals out of the rated ones, without today', () => {
    const phase = recentPhase(
      input({
        meals: [
          meal('1', '2026-12-09', 100, 'good'),
          meal('2', '2026-12-10', 100, 'good'),
          meal('3', '2026-12-10', 100, 'bad'),
          meal('4', '2026-12-11', 100),
          meal('5', TODAY, 100, 'good'),
          meal('6', '2026-12-08', 100, 'good'),
        ],
      }),
    );

    expect([phase.goodMeals, phase.ratedMeals]).toEqual([2, 3]);
  });

  it('shows the days trained and the number of workouts of the period', () => {
    const phase = recentPhase(
      input({
        workoutLogs: ['2026-12-11', '2026-12-11', '2026-12-13', TODAY, '2026-12-08'].map((date) => ({
          date,
        })),
      }),
    );

    expect(phase.workoutCount).toBe(3);
    expect(phase.trained.filter((day) => day.trained).map((day) => day.date)).toEqual([
      '2026-12-11',
      '2026-12-13',
    ]);
  });

  it('counts stretched days apart from workouts, leaving today out', () => {
    const phase = recentPhase(
      input({
        stretchLogs: ['2026-12-11', '2026-12-11', '2026-12-13', TODAY].map((date) => ({ date })),
      }),
    );

    expect(phase.stretchedDays).toBe(2);
    expect(phase.workoutCount).toBe(0);
    expect(phase.stretched.filter((day) => day.stretched).map((day) => day.date)).toEqual([
      '2026-12-11',
      '2026-12-13',
    ]);
  });

  it('adds up the habits of the whole period for the rate', () => {
    const phase = recentPhase(
      input({
        habits: [habit('a', '2026-11-01'), habit('b', '2026-12-12')],
        checks: [
          check('a', '2026-12-09', 'done'),
          check('a', '2026-12-10', 'neutral'),
          check('a', '2026-12-12', 'done'),
          check('b', '2026-12-12', 'not_done'),
          check('b', '2026-12-13', 'done'),
        ],
      }),
    );

    expect(phase.habits.map((day) => `${day.done}/${day.total}`)).toEqual([
      '1/1',
      '0/0',
      '0/1',
      '1/2',
      '1/2',
      '0/2',
      '0/2',
    ]);
    expect(phase.habitRate).toBeCloseTo(0.3);
  });

  it('has no habit rate when nothing was asked', () => {
    expect(recentPhase(input()).habitRate).toBeNull();
  });
});
