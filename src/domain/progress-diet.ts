import { dayBalance, expenditureOn, type BodyData } from './balance';
import { itemsNutrition } from './nutrition';
import { planInEffect } from './plan';
import type { IsoDate, Meal, MealQuality, Nutrition, Plan } from './types';

export interface DietRecord {
  date: IsoDate;
  /** Null when nothing was logged. */
  eaten: Nutrition | null;
  completed: boolean;
  /** Eaten minus the estimated expenditure, for days with food. */
  balanceKcal: number | null;
  /** The plan in effect that day. */
  plan: Plan | null;
}

export interface DietInput {
  dates: readonly IsoDate[];
  meals: readonly Meal[];
  completedDays: ReadonlySet<IsoDate>;
  plans: readonly Plan[];
  body: BodyData;
  marginKcal: number;
}

export function dietRecords(input: DietInput): DietRecord[] {
  const mealsByDate = new Map<IsoDate, Meal[]>();
  for (const meal of input.meals) {
    mealsByDate.set(meal.date, [...(mealsByDate.get(meal.date) ?? []), meal]);
  }

  return input.dates.map((date) => {
    const items = (mealsByDate.get(date) ?? []).flatMap((meal) => meal.items);
    const eaten = items.length === 0 ? null : itemsNutrition(items);
    const balance = eaten
      ? dayBalance(eaten.kcal, expenditureOn(input.body, date), input.marginKcal)
      : null;
    return {
      date,
      eaten,
      completed: input.completedDays.has(date),
      balanceKcal: balance?.kcal ?? null,
      plan: planInEffect(input.plans, date),
    };
  });
}

export interface Macros {
  kcal: number;
  protein: number;
  carbohydrate: number;
  fat: number;
}

export interface DietSummary {
  /** Days marked as complete, out of the period. */
  completeDays: number;
  days: number;
  /** Averages of complete days with food only. Null when there is none. */
  average: Macros | null;
  /** Average plan targets of those same days. Null when none of them had a plan. */
  averageTarget: Macros | null;
  averageBalanceKcal: number | null;
  /** Complete days within the plan target, out of the complete days that had a plan. */
  onTargetDays: number;
  daysWithTarget: number;
  quality: Record<MealQuality, number>;
}

const mean = (values: readonly number[]) =>
  values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length;

function meanMacros(list: readonly Macros[]): Macros | null {
  if (list.length === 0) return null;
  return {
    kcal: mean(list.map((entry) => entry.kcal))!,
    protein: mean(list.map((entry) => entry.protein))!,
    carbohydrate: mean(list.map((entry) => entry.carbohydrate))!,
    fat: mean(list.map((entry) => entry.fat))!,
  };
}

export function dietSummary(
  records: readonly DietRecord[],
  meals: readonly Pick<Meal, 'date' | 'quality'>[],
  marginKcal: number,
): DietSummary {
  const counted = records.filter((record) => record.completed && record.eaten !== null);
  const targeted = counted.filter((record) => record.plan !== null);
  const dates = new Set(records.map((record) => record.date));
  const quality: Record<MealQuality, number> = { good: 0, attention: 0, bad: 0 };
  for (const meal of meals) {
    if (meal.quality !== null && dates.has(meal.date)) quality[meal.quality] += 1;
  }

  return {
    completeDays: records.filter((record) => record.completed).length,
    days: records.length,
    average: meanMacros(counted.map((record) => record.eaten!)),
    averageTarget: meanMacros(targeted.map((record) => record.plan!)),
    averageBalanceKcal: mean(
      counted.flatMap((record) => (record.balanceKcal === null ? [] : [record.balanceKcal])),
    ),
    onTargetDays: targeted.filter(
      (record) => Math.abs(record.eaten!.kcal - record.plan!.kcal) <= marginKcal,
    ).length,
    daysWithTarget: targeted.length,
    quality,
  };
}
