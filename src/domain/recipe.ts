import { foodNutrition, sumNutrition } from './nutrition';
import type { Food, Nutrition } from './types';

export interface IngredientAmount {
  food: Food;
  quantity: number;
}

/** A recipe is a type of food, and a recipe does not use another recipe as an ingredient. */
export function canBeIngredient(food: Food): boolean {
  return food.type === 'food';
}

/**
 * Nutrition of a recipe for `baseQuantity`, from its ingredients and the final weight or volume
 * of the preparation (`yieldQuantity`). Null when the yield or base quantity is not positive.
 */
export function recipeNutrition(
  ingredients: readonly IngredientAmount[],
  yieldQuantity: number,
  baseQuantity: number,
): Nutrition | null {
  if (!(yieldQuantity > 0) || !(baseQuantity > 0)) return null;

  const whole = sumNutrition(ingredients.map(({ food, quantity }) => foodNutrition(food, quantity)));
  const factor = baseQuantity / yieldQuantity;
  return {
    kcal: whole.kcal * factor,
    protein: whole.protein * factor,
    carbohydrate: whole.carbohydrate * factor,
    fat: whole.fat * factor,
    fiber: whole.fiber === null ? null : whole.fiber * factor,
  };
}
