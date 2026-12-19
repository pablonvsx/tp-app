import type { Food, MealItem, Plan, WaterLog } from '@/domain/types';
import type { FoodValues, MealValues, RecipeValues } from '@/domain/validation-diet';

/** A food of 100 g with simple round values, any field overridden. Fictional data. */
export function food(id: string, overrides: Partial<Food> = {}): Food {
  return {
    id,
    type: 'food',
    name: `Food ${id}`,
    unit: 'g',
    baseQuantity: 100,
    kcal: 200,
    protein: 10,
    carbohydrate: 20,
    fat: 5,
    fiber: null,
    yieldQuantity: null,
    favorite: false,
    archived: false,
    ...overrides,
  };
}

/** A logged item with the nutrition copied from `source`, any field overridden. */
export function mealItem(
  id: string,
  source: Food,
  quantity: number,
  overrides: Partial<MealItem> = {},
): MealItem {
  return {
    id,
    mealId: 'meal-1',
    foodId: source.id,
    quantity,
    baseQuantity: source.baseQuantity,
    kcal: source.kcal,
    protein: source.protein,
    carbohydrate: source.carbohydrate,
    fat: source.fat,
    fiber: source.fiber,
    ...overrides,
  };
}

export function plan(id: string, effectiveFrom: string, overrides: Partial<Plan> = {}): Plan {
  return {
    id,
    effectiveFrom,
    kcal: 2200,
    protein: 150,
    carbohydrate: 240,
    fat: 70,
    waterMl: 2500,
    ...overrides,
  };
}

export function waterLog(id: string, date: string, time: string, ml: number): WaterLog {
  return { id, date, time, ml };
}

// ---- Values as the forms hand them to the repositories ----

export function foodValues(name: string, overrides: Partial<FoodValues> = {}): FoodValues {
  return {
    name,
    unit: 'g',
    baseQuantity: 100,
    kcal: 200,
    protein: 10,
    carbohydrate: 20,
    fat: 5,
    fiber: null,
    favorite: false,
    ...overrides,
  };
}

export function recipeValues(
  name: string,
  ingredients: RecipeValues['ingredients'],
  overrides: Partial<RecipeValues> = {},
): RecipeValues {
  return {
    name,
    unit: 'g',
    baseQuantity: 100,
    yieldQuantity: 100,
    ingredients,
    favorite: false,
    ...overrides,
  };
}

export function mealValues(
  mealTypeId: string,
  items: MealValues['items'],
  overrides: Partial<MealValues> = {},
): MealValues {
  return {
    mealTypeId,
    date: '2026-12-16',
    time: '12:30',
    note: null,
    quality: null,
    items,
    ...overrides,
  };
}
