import type { Queryable } from './database-types';
import { listMealsForDate, previousMealOfType } from './repositories/meal-repository';
import { getPlanInEffect, listPlanItems } from './repositories/plan-repository';
import { itemsNutrition } from '@/domain/nutrition';
import type { IsoDate, Meal, Nutrition, Plan, PlanItem, TimeOfDay } from '@/domain/types';

/** What the meal form needs to know about the day it is logging into. */
export interface MealDayInfo {
  /** The plan in effect that day, if any. */
  plan: Plan | null;
  planItems: PlanItem[];
  /** What the day's other meals add up to, without the meal being edited. */
  eaten: Nutrition;
}

/** Lookups the meal form makes while the user changes the date or the meal type. */
export interface MealFormServices {
  loadDay(date: IsoDate, excludeMealId?: string): Promise<MealDayInfo>;
  /** The latest meal of the type before the given moment, for "Repeat previous". */
  loadPrevious(
    mealTypeId: string,
    before: { date: IsoDate; time: TimeOfDay },
  ): Promise<Meal | null>;
}

export function createMealFormServices(db: Queryable): MealFormServices {
  return {
    async loadDay(date, excludeMealId) {
      const plan = await getPlanInEffect(db, date);
      const meals = await listMealsForDate(db, date);
      return {
        plan,
        planItems: plan ? await listPlanItems(db, plan.id) : [],
        eaten: itemsNutrition(
          meals.filter((meal) => meal.id !== excludeMealId).flatMap((meal) => meal.items),
        ),
      };
    },
    loadPrevious: (mealTypeId, before) => previousMealOfType(db, mealTypeId, before),
  };
}
