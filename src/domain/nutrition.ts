import type { Food, MealItem, Nutrition } from './types';

export const ZERO_NUTRITION: Nutrition = {
  kcal: 0,
  protein: 0,
  carbohydrate: 0,
  fat: 0,
  fiber: null,
};

/** The nutrition fields of anything that carries them, without the other properties. */
export function pickNutrition({ kcal, protein, carbohydrate, fat, fiber }: Nutrition): Nutrition {
  return { kcal, protein, carbohydrate, fat, fiber };
}

/** Values given for `baseQuantity`, scaled to `quantity`. Fiber stays null when unknown. */
export function scaleNutrition(per: Nutrition, baseQuantity: number, quantity: number): Nutrition {
  const factor = quantity / baseQuantity;
  return {
    kcal: per.kcal * factor,
    protein: per.protein * factor,
    carbohydrate: per.carbohydrate * factor,
    fat: per.fat * factor,
    fiber: per.fiber === null ? null : per.fiber * factor,
  };
}

/** Sum of several amounts. Fiber is null only when no amount has a fiber value. */
export function sumNutrition(amounts: readonly Nutrition[]): Nutrition {
  return amounts.reduce<Nutrition>(
    (total, amount) => ({
      kcal: total.kcal + amount.kcal,
      protein: total.protein + amount.protein,
      carbohydrate: total.carbohydrate + amount.carbohydrate,
      fat: total.fat + amount.fat,
      fiber:
        total.fiber === null && amount.fiber === null
          ? null
          : (total.fiber ?? 0) + (amount.fiber ?? 0),
    }),
    ZERO_NUTRITION,
  );
}

/** What a quantity of a food provides, from the food's current values. */
export function foodNutrition(food: Food, quantity: number): Nutrition {
  return scaleNutrition(food, food.baseQuantity, quantity);
}

/** What a logged item provides, from the values copied when it was logged. */
export function itemNutrition(item: MealItem): Nutrition {
  return scaleNutrition(item, item.baseQuantity, item.quantity);
}

/** Total of a meal, or of every meal of a day. */
export function itemsNutrition(items: readonly MealItem[]): Nutrition {
  return sumNutrition(items.map(itemNutrition));
}

/** The values a new item copies from a food: its base quantity and nutrition. */
export function snapshotFromFood(food: Food): Nutrition & { baseQuantity: number } {
  return { baseQuantity: food.baseQuantity, ...pickNutrition(food) };
}
