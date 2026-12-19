import { addFactor, listFactors } from '@/db/repositories/activity-factor-repository';
import { listCompletedDays, setDayCompleted } from '@/db/repositories/day-repository';
import { answerSuggestion } from '@/db/repositories/factor-answer';
import { saveFood } from '@/db/repositories/food-repository';
import { saveHabitCategory } from '@/db/repositories/habit-category-repository';
import { setHabitState } from '@/db/repositories/habit-check-repository';
import { createHabit } from '@/db/repositories/habit-repository';
import { saveMeasurement } from '@/db/repositories/measurement-repository';
import { firstMealDate, listMealsInRange, saveMeal } from '@/db/repositories/meal-repository';
import { saveProfile } from '@/db/repositories/profile-repository';
import { getSettings, setMarginKcal } from '@/db/repositories/settings-repository';
import { addWater, listWaterInRange } from '@/db/repositories/water-repository';
import { saveStretchLog, saveStretchRoutine } from '@/db/repositories/stretch-repository';
import { saveWorkout, saveWorkoutLog } from '@/db/repositories/workout-repository';
import { DEFAULT_MEAL_TYPE_IDS } from '@/db/migrations/001-initial-schema';
import { loadToday } from '@/db/today-data';
import { addDays } from '@/domain/dates';

import { foodValues, mealValues } from '../support/diet-factory';
import { createMigratedContext } from '../support/test-database';

const LUNCH = DEFAULT_MEAL_TYPE_IDS.lunch;
const TODAY = '2026-12-16';

const circumferences = {
  neck: null,
  chest: null,
  waist: null,
  abdomen: null,
  hip: null,
  armRight: null,
  armLeft: null,
  forearmRight: null,
  forearmLeft: null,
  thighRight: null,
  thighLeft: null,
  calfRight: null,
  calfLeft: null,
};

async function setup() {
  const { db, ctx } = await createMigratedContext();
  const rice = await saveFood(ctx, foodValues('Rice', { kcal: 100 }));
  const eat = (date: string, grams: number) =>
    saveMeal(ctx, mealValues(LUNCH, [{ foodId: rice, quantity: grams }], { date }));
  const weigh = (date: string, weight: number) =>
    saveMeasurement(ctx, {
      date,
      weight,
      circumferences,
      bodyFatReported: null,
      bodyFatSource: null,
    });
  const profile = () =>
    saveProfile(ctx, {
      name: 'Test User',
      sex: 'male',
      birthDate: '1990-06-15',
      heightCm: 175,
      goal: 'maintain',
      dailyActivityLevel: 'seated',
    });
  return { db, ctx, eat, weigh, profile };
}

describe('range queries', () => {
  it('reads meals, completed days and water between two dates, both included', async () => {
    const { db, ctx, eat } = await setup();
    for (const date of ['2026-12-09', '2026-12-10', '2026-12-12', '2026-12-13']) await eat(date, 50);
    await setDayCompleted(ctx, '2026-12-10', true);
    await setDayCompleted(ctx, '2026-12-11', false);
    await setDayCompleted(ctx, '2026-12-13', true);
    await addWater(ctx, { date: '2026-12-12', time: '08:00', ml: 250 });
    await addWater(ctx, { date: '2026-12-13', time: '08:00', ml: 500 });
    const range = { from: '2026-12-10', to: '2026-12-12' };

    const meals = await listMealsInRange(db, range);

    expect(meals.map((meal) => [meal.date, meal.items.length])).toEqual([
      ['2026-12-10', 1],
      ['2026-12-12', 1],
    ]);
    expect(await listCompletedDays(db, range)).toEqual(['2026-12-10']);
    expect((await listWaterInRange(db, range)).map((log) => log.ml)).toEqual([250]);
    expect(await firstMealDate(db)).toBe('2026-12-09');
  });

  it('keeps the items of many meals, past one slice of parameters', async () => {
    const { db, eat } = await setup();
    for (let index = 0; index < 520; index += 1) await eat('2026-12-10', 1);

    const meals = await listMealsInRange(db, { from: '2026-12-10', to: '2026-12-10' });

    expect(meals).toHaveLength(520);
    expect(meals.every((meal) => meal.items.length === 1)).toBe(true);
  });
});

describe('answerSuggestion and settings', () => {
  it('records an accepted factor as suggested and an adjusted one as manual', async () => {
    const { db, ctx } = await setup();
    await addFactor(ctx, { value: 1.5, source: 'routine', effectiveFrom: '2026-12-01' });

    await answerSuggestion(ctx, { kind: 'accept', value: 1.42 }, TODAY);
    expect((await listFactors(db)).map((factor) => [factor.value, factor.source])).toEqual([
      [1.5, 'routine'],
      [1.42, 'suggestion'],
    ]);
    expect((await getSettings(db)).suggestionAnsweredOn).toBe(TODAY);

    await answerSuggestion(ctx, { kind: 'adjust', value: 1.45 }, TODAY);
    expect((await listFactors(db)).at(-1)).toMatchObject({ value: 1.45, source: 'manual' });
  });

  it('only remembers the date when the suggestion is ignored', async () => {
    const { db, ctx } = await setup();

    await answerSuggestion(ctx, { kind: 'ignore' }, TODAY);

    expect(await listFactors(db)).toEqual([]);
    expect((await getSettings(db)).suggestionAnsweredOn).toBe(TODAY);
  });

  it('changes the balance margin', async () => {
    const { db, ctx } = await setup();

    await setMarginKcal(ctx, 150);

    expect((await getSettings(db)).marginKcal).toBe(150);
  });
});

describe('loadToday', () => {
  it('works on a brand new database', async () => {
    const { db } = await createMigratedContext();

    const data = await loadToday(db, TODAY);

    expect(data.plan).toBeNull();
    expect(data.eaten.kcal).toBe(0);
    expect(data.balance).toBeNull();
    expect(data.pending).toBeNull();
    expect(data.suggestion).toBeNull();
    expect(data.habitSummary).toEqual([]);
    expect(data.recent.diet).toHaveLength(7);
    expect(data.recent.habitRate).toBeNull();
  });

  it('puts together the day, the recent days and what is pending', async () => {
    const { db, ctx, eat, weigh, profile } = await setup();
    await profile();
    await weigh('2026-12-01', 80);
    await addFactor(ctx, { value: 1.5, source: 'routine', effectiveFrom: '2026-12-01' });
    await eat('2026-12-14', 1500);
    await eat(TODAY, 600);
    await setDayCompleted(ctx, '2026-12-14', true);
    await addWater(ctx, { date: TODAY, time: '09:00', ml: 250 });
    const workout = await saveWorkout(ctx, {
      name: 'Strength A',
      type: 'strength',
      cardioMode: null,
      note: null,
    });
    for (const date of ['2026-12-12', TODAY]) {
      await saveWorkoutLog(ctx, workout, {
        date,
        durationMin: 55,
        distanceKm: null,
        note: null,
        activeKcal: null,
        effort: null,
      });
    }
    const routine = await saveStretchRoutine(ctx, { name: 'Morning', note: null });
    for (const date of ['2026-12-13', TODAY]) {
      await saveStretchLog(ctx, routine, { date, durationMin: null, note: null });
    }
    const category = await saveHabitCategory(ctx, { name: 'Health', color: 'categorySky', icon: null });
    const habit = await createHabit(
      ctx,
      { name: 'Walk', categoryId: category, description: null, why: null, reminder: null },
      '2026-12-10',
    );
    await setHabitState(ctx, habit, '2026-12-14', 'done');

    const data = await loadToday(db, TODAY);

    expect(data.eaten.kcal).toBeCloseTo(600);
    expect(data.balance).toMatchObject({ kind: 'deficit' });
    expect(data.water.map((log) => log.ml)).toEqual([250]);
    expect(data.workoutLogs).toHaveLength(1);
    expect(data.recent.workoutCount).toBe(1);
    expect(data.stretchLogs.map((log) => log.date)).toEqual([TODAY]);
    expect(data.recent.stretchedDays).toBe(1);
    expect(data.recent.diet[5]).toMatchObject({ date: '2026-12-14', completed: true, balance: 'deficit' });
    expect(data.habitSummary).toEqual([expect.objectContaining({ name: 'Health', left: 1 })]);
    expect(data.pending).toEqual({ date: '2026-12-15', uncheckedHabits: 1, dietIncomplete: true });
  });

  it('offers a factor after three weeks of complete days and weigh-ins', async () => {
    const { db, ctx, eat, weigh, profile } = await setup();
    await profile();
    await addFactor(ctx, { value: 1.5, source: 'routine', effectiveFrom: '2026-11-01' });
    for (let back = 21; back >= 1; back -= 1) {
      const date = addDays(TODAY, -back);
      await weigh(date, 80);
      await eat(date, 2300);
      await setDayCompleted(ctx, date, true);
    }

    const data = await loadToday(db, TODAY);

    expect(data.suggestion).toMatchObject({ current: 1.5, suggested: 1.42, days: 21 });
  });
});
