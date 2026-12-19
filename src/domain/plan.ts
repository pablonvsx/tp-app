import { foodNutrition, sumNutrition } from './nutrition';
import type { Food, IsoDate, Nutrition, Plan, PlanItem } from './types';

/** The plan in effect on `date`: the latest one that started on or before it. */
export function planInEffect(plans: readonly Plan[], date: IsoDate): Plan | null {
  let found: Plan | null = null;
  for (const plan of plans) {
    if (plan.effectiveFrom > date) continue;
    if (found === null || plan.effectiveFrom >= found.effectiveFrom) found = plan;
  }
  return found;
}

export interface MacroTotals {
  kcal: number;
  protein: number;
  carbohydrate: number;
  fat: number;
}

/** Target minus eaten. Negative when the day is over the target. */
export function remainingForDay(plan: Plan, eaten: Nutrition): MacroTotals {
  return {
    kcal: plan.kcal - eaten.kcal,
    protein: plan.protein - eaten.protein,
    carbohydrate: plan.carbohydrate - eaten.carbohydrate,
    fat: plan.fat - eaten.fat,
  };
}

/** The reference items of one meal type. */
export function planItemsForMealType(items: readonly PlanItem[], mealTypeId: string): PlanItem[] {
  return items.filter((item) => item.mealTypeId === mealTypeId);
}

/** Nutrition of reference items from the foods' current values. Items without a food are skipped. */
export function planItemsNutrition(
  items: readonly Pick<PlanItem, 'foodId' | 'quantity'>[],
  foodsById: ReadonlyMap<string, Food>,
): Nutrition {
  return sumNutrition(
    items.flatMap((item) => {
      const food = foodsById.get(item.foodId);
      return food ? [foodNutrition(food, item.quantity)] : [];
    }),
  );
}
