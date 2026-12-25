import { isValidIsoDate, isValidTime } from './dates';
import { exceedsKcal, macrosKcal, MAX_MACRO_GRAMS } from './macros';
import type { FieldErrors, Validation } from './validation';
import { integerInRange, numberInRange } from './validation';
import type { FoodUnit, IsoDate, MealQuality, TimeOfDay } from './types';

/*
 * Form checks for foods, recipes, the plan, meals and water. Same rules as validation.ts:
 * plausibility checks on the raw text of the fields, with messages that are UI text.
 */

const RANGE = {
  baseQuantity: [0.1, 10000],
  nutrition: [0, 10000],
  yieldQuantity: [1, 100000],
  itemQuantity: [0.1, 100000],
  planKcal: [500, 10000],
  planMacro: [0, MAX_MACRO_GRAMS],
  planWater: [0, 20000],
  waterMl: [10, 5000],
} as const;

const MAX_NAME = 80;
const MAX_NOTE = 300;

function checkName(text: string): { name: string; error: string | null } {
  const name = text.trim();
  if (name === '') return { name, error: 'Name is required' };
  if (name.length > MAX_NAME) return { name, error: `Name: use at most ${MAX_NAME} characters` };
  return { name, error: null };
}

function checkDate(value: string, today: IsoDate): string | null {
  if (!isValidIsoDate(value)) return 'Date: choose a valid date';
  if (value > today) return 'Date cannot be in the future';
  return null;
}

function checkTime(value: string): string | null {
  return isValidTime(value) ? null : 'Time: choose a valid time';
}

// ---- Food ----

export interface FoodFormInput {
  name: string;
  unit: FoodUnit | null;
  baseQuantity: string;
  kcal: string;
  protein: string;
  carbohydrate: string;
  fat: string;
  /** Optional: empty means unknown. */
  fiber: string;
  favorite: boolean;
}

export interface FoodValues {
  name: string;
  unit: FoodUnit;
  baseQuantity: number;
  kcal: number;
  protein: number;
  carbohydrate: number;
  fat: number;
  fiber: number | null;
  favorite: boolean;
}

export type FoodField = Exclude<keyof FoodFormInput, 'favorite'>;

export function validateFoodInput(input: FoodFormInput): Validation<FoodValues, FoodField> {
  const errors: FieldErrors<FoodField> = {};

  const { name, error: nameError } = checkName(input.name);
  if (nameError) errors.name = nameError;
  if (input.unit === null) errors.unit = 'Choose g or ml';

  const baseQuantity = numberInRange(input.baseQuantity, RANGE.baseQuantity, 'Base quantity');
  if (typeof baseQuantity === 'string') errors.baseQuantity = baseQuantity;

  const kcal = numberInRange(input.kcal, RANGE.nutrition, 'Calories');
  if (typeof kcal === 'string') errors.kcal = kcal;
  const protein = numberInRange(input.protein, RANGE.nutrition, 'Protein');
  if (typeof protein === 'string') errors.protein = protein;
  const carbohydrate = numberInRange(input.carbohydrate, RANGE.nutrition, 'Carbohydrate');
  if (typeof carbohydrate === 'string') errors.carbohydrate = carbohydrate;
  const fat = numberInRange(input.fat, RANGE.nutrition, 'Fat');
  if (typeof fat === 'string') errors.fat = fat;

  let fiber: number | null = null;
  if (input.fiber.trim() !== '') {
    const parsed = numberInRange(input.fiber, RANGE.nutrition, 'Fiber');
    if (typeof parsed === 'string') errors.fiber = parsed;
    else fiber = parsed;
  }

  // In grams, protein, carbohydrate and fat cannot weigh more than the food itself.
  // Not checked for ml, where a dense liquid can weigh more than its volume.
  if (
    input.unit === 'g' &&
    typeof baseQuantity === 'number' &&
    typeof protein === 'number' &&
    typeof carbohydrate === 'number' &&
    typeof fat === 'number' &&
    protein + carbohydrate + fat > baseQuantity * 1.01
  ) {
    errors.baseQuantity = 'Protein, carbohydrate and fat add up to more than the base quantity';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      name,
      unit: input.unit!,
      baseQuantity: baseQuantity as number,
      kcal: kcal as number,
      protein: protein as number,
      carbohydrate: carbohydrate as number,
      fat: fat as number,
      fiber,
      favorite: input.favorite,
    },
  };
}

// ---- Items (recipe ingredients, meal items) ----

export interface ItemInput {
  foodId: string;
  quantity: string;
}

export interface ItemValues {
  foodId: string;
  quantity: number;
}

type ItemKey = `item:${number}`;

/** Checks quantities and repeated foods. Errors are keyed by the item's position. */
function checkItems(
  items: readonly ItemInput[],
  errors: FieldErrors<string>,
  keyOf: (index: number) => string,
): ItemValues[] {
  const seen = new Set<string>();
  const values: ItemValues[] = [];

  items.forEach((item, index) => {
    const quantity = numberInRange(item.quantity, RANGE.itemQuantity, 'Quantity');
    if (typeof quantity === 'string') errors[keyOf(index)] = quantity;
    else if (seen.has(item.foodId)) errors[keyOf(index)] = 'This item is already in the list';
    else values.push({ foodId: item.foodId, quantity });
    seen.add(item.foodId);
  });

  return values;
}

// ---- Recipe ----

export interface RecipeFormInput {
  name: string;
  unit: FoodUnit | null;
  baseQuantity: string;
  /** Final weight or volume of the preparation. */
  yieldQuantity: string;
  ingredients: readonly ItemInput[];
  favorite: boolean;
}

export interface RecipeValues {
  name: string;
  unit: FoodUnit;
  baseQuantity: number;
  yieldQuantity: number;
  ingredients: ItemValues[];
  favorite: boolean;
}

export type RecipeField =
  | 'name'
  | 'unit'
  | 'baseQuantity'
  | 'yieldQuantity'
  | 'ingredients'
  | `ingredient:${number}`;

export function validateRecipeInput(input: RecipeFormInput): Validation<RecipeValues, RecipeField> {
  const errors: FieldErrors<RecipeField> = {};

  const { name, error: nameError } = checkName(input.name);
  if (nameError) errors.name = nameError;
  if (input.unit === null) errors.unit = 'Choose g or ml';

  const baseQuantity = numberInRange(input.baseQuantity, RANGE.baseQuantity, 'Base quantity');
  if (typeof baseQuantity === 'string') errors.baseQuantity = baseQuantity;

  const yieldQuantity = numberInRange(input.yieldQuantity, RANGE.yieldQuantity, 'Yield');
  if (typeof yieldQuantity === 'string') errors.yieldQuantity = yieldQuantity;

  if (input.ingredients.length === 0) errors.ingredients = 'Add at least one ingredient';
  const ingredients = checkItems(
    input.ingredients,
    errors as FieldErrors<string>,
    (index) => `ingredient:${index}`,
  );

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      name,
      unit: input.unit!,
      baseQuantity: baseQuantity as number,
      yieldQuantity: yieldQuantity as number,
      ingredients,
      favorite: input.favorite,
    },
  };
}

// ---- Plan ----

export interface PlanFormInput {
  kcal: string;
  protein: string;
  carbohydrate: string;
  fat: string;
  waterMl: string;
}

export interface PlanValues {
  kcal: number;
  protein: number;
  carbohydrate: number;
  fat: number;
  waterMl: number;
}

export type PlanField = keyof PlanFormInput;

/** The calorie target typed so far, or null while it cannot limit the macros. */
export function planKcalBudget(text: string): number | null {
  const kcal = numberInRange(text, RANGE.planKcal, 'Calories');
  return typeof kcal === 'string' ? null : kcal;
}

/** With the calories left blank, they are the energy of the macros. */
export function validatePlanInput(input: PlanFormInput): Validation<PlanValues, PlanField> {
  const errors: FieldErrors<PlanField> = {};

  const protein = numberInRange(input.protein, RANGE.planMacro, 'Protein');
  if (typeof protein === 'string') errors.protein = protein;
  const carbohydrate = numberInRange(input.carbohydrate, RANGE.planMacro, 'Carbohydrate');
  if (typeof carbohydrate === 'string') errors.carbohydrate = carbohydrate;
  const fat = numberInRange(input.fat, RANGE.planMacro, 'Fat');
  if (typeof fat === 'string') errors.fat = fat;

  const grams =
    typeof protein === 'number' && typeof carbohydrate === 'number' && typeof fat === 'number'
      ? { protein, carbohydrate, fat }
      : null;
  const derived = input.kcal.trim() === '';
  // Rounded up, so a saved plan never has macros above its own calories.
  const kcalText = derived && grams ? String(Math.ceil(macrosKcal(grams) - 1e-6)) : input.kcal;
  const kcal = numberInRange(kcalText, RANGE.planKcal, 'Calories');
  // Blank calories with a missing macro are reported on the macro only.
  if (typeof kcal === 'string') {
    if (!derived || grams) errors.kcal = kcal;
  } else if (grams && exceedsKcal(kcal, grams)) {
    errors.kcal = `Calories: the macros add up to ${Math.ceil(macrosKcal(grams) - 1e-6)} kcal`;
  }
  const waterMl = integerInRange(input.waterMl, RANGE.planWater, 'Water (ml)');
  if (typeof waterMl === 'string') errors.waterMl = waterMl;

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      kcal: kcal as number,
      protein: protein as number,
      carbohydrate: carbohydrate as number,
      fat: fat as number,
      waterMl: waterMl as number,
    },
  };
}

export interface PlanItemInput {
  mealTypeId: string;
  foodId: string;
  quantity: string;
}

export interface PlanItemValues {
  mealTypeId: string;
  foodId: string;
  quantity: number;
}

export type PlanItemField = `item:${number}`;

/** The reference meals of a plan. Errors are keyed by the item's position in the list. */
export function validatePlanItems(
  items: readonly PlanItemInput[],
): Validation<PlanItemValues[], PlanItemField> {
  const errors: FieldErrors<PlanItemField> = {};
  const seen = new Set<string>();
  const values: PlanItemValues[] = [];

  items.forEach((item, index) => {
    const quantity = numberInRange(item.quantity, RANGE.itemQuantity, 'Quantity');
    const key = `${item.mealTypeId}:${item.foodId}`;
    if (typeof quantity === 'string') errors[`item:${index}`] = quantity;
    else if (seen.has(key)) errors[`item:${index}`] = 'This item is already in the list';
    else values.push({ mealTypeId: item.mealTypeId, foodId: item.foodId, quantity });
    seen.add(key);
  });

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: values };
}

/** One reference item of the plan, or one item of a saved meal: a food and a quantity. */
export function validateItemQuantity(text: string): Validation<number, 'quantity'> {
  const quantity = numberInRange(text, RANGE.itemQuantity, 'Quantity');
  if (typeof quantity === 'string') return { ok: false, errors: { quantity } };
  return { ok: true, value: quantity };
}

// ---- Meal ----

export interface MealFormInput {
  mealTypeId: string | null;
  date: string;
  time: string;
  note: string;
  quality: MealQuality | null;
  items: readonly ItemInput[];
}

export interface MealValues {
  mealTypeId: string;
  date: IsoDate;
  time: TimeOfDay;
  note: string | null;
  quality: MealQuality | null;
  items: ItemValues[];
}

export type MealField =
  | 'mealTypeId'
  | 'date'
  | 'time'
  | 'note'
  | 'items'
  | ItemKey;

export function validateMealInput(
  input: MealFormInput,
  today: IsoDate,
): Validation<MealValues, MealField> {
  const errors: FieldErrors<MealField> = {};

  if (input.mealTypeId === null) errors.mealTypeId = 'Choose a meal type';

  const dateError = checkDate(input.date, today);
  if (dateError) errors.date = dateError;
  const timeError = checkTime(input.time);
  if (timeError) errors.time = timeError;

  const note = input.note.trim();
  if (note.length > MAX_NOTE) errors.note = `Note: use at most ${MAX_NOTE} characters`;

  if (input.items.length === 0) errors.items = 'Add at least one item';
  const items = checkItems(input.items, errors as FieldErrors<string>, (index) => `item:${index}`);

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      mealTypeId: input.mealTypeId!,
      date: input.date,
      time: input.time,
      note: note === '' ? null : note,
      quality: input.quality,
      items,
    },
  };
}

// ---- Water ----

export interface WaterFormInput {
  date: string;
  time: string;
  ml: string;
}

export interface WaterValues {
  date: IsoDate;
  time: TimeOfDay;
  ml: number;
}

export type WaterField = keyof WaterFormInput;

/** The amount of a water log on its own, for the quick field of the water card. */
export function validateWaterAmount(text: string): Validation<number, 'ml'> {
  const ml = integerInRange(text, RANGE.waterMl, 'Amount (ml)');
  if (typeof ml === 'string') return { ok: false, errors: { ml } };
  return { ok: true, value: ml };
}

export function validateWaterInput(
  input: WaterFormInput,
  today: IsoDate,
): Validation<WaterValues, WaterField> {
  const errors: FieldErrors<WaterField> = {};

  const dateError = checkDate(input.date, today);
  if (dateError) errors.date = dateError;
  const timeError = checkTime(input.time);
  if (timeError) errors.time = timeError;

  const amount = validateWaterAmount(input.ml);
  if (!amount.ok) errors.ml = amount.errors.ml;

  if (!amount.ok || Object.keys(errors).length > 0) return { ok: false, errors };

  return { ok: true, value: { date: input.date, time: input.time, ml: amount.value } };
}

// ---- Saved meal ----

export interface SavedMealFormInput {
  name: string;
  items: readonly ItemInput[];
}

export interface SavedMealValues {
  name: string;
  items: ItemValues[];
}

export type SavedMealField = 'name' | 'items' | `item:${number}`;

export function validateSavedMealInput(
  input: SavedMealFormInput,
): Validation<SavedMealValues, SavedMealField> {
  const errors: FieldErrors<SavedMealField> = {};

  const { name, error: nameError } = checkName(input.name);
  if (nameError) errors.name = nameError;

  if (input.items.length === 0) errors.items = 'Add at least one item';
  const items = checkItems(input.items, errors as FieldErrors<string>, (index) => `item:${index}`);

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, items } };
}

// ---- Meal type ----

const MAX_MEAL_TYPE_NAME = 40;

/** A meal type name. `otherNames` are the names of the other types, to refuse a repeat. */
export function validateMealTypeName(
  text: string,
  otherNames: readonly string[],
): Validation<string, 'name'> {
  const name = text.trim();
  if (name === '') return { ok: false, errors: { name: 'Name is required' } };
  if (name.length > MAX_MEAL_TYPE_NAME) {
    return { ok: false, errors: { name: `Name: use at most ${MAX_MEAL_TYPE_NAME} characters` } };
  }
  if (otherNames.some((other) => other.trim().toLowerCase() === name.toLowerCase())) {
    return { ok: false, errors: { name: 'A meal type with this name already exists' } };
  }
  return { ok: true, value: name };
}
