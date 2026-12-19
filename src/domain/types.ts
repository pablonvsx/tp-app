/** Dates are ISO calendar dates (YYYY-MM-DD), in the user's local time. */
export type IsoDate = string;

export type Sex = 'male' | 'female';
export type Goal = 'lose' | 'maintain' | 'gain';
export type DailyActivityLevel = 'seated' | 'standing' | 'physical';
export type WorkoutType = 'strength' | 'cardio';
export type ActivityFactorSource = 'routine' | 'manual' | 'suggestion';
export type BodyFatSource = 'bioimpedance' | 'skinfolds' | 'lab_exam' | 'other';

export interface Profile {
  id: string;
  name: string;
  sex: Sex;
  birthDate: IsoDate;
  heightCm: number;
  goal: Goal;
  /** Activity outside workouts. Workouts are counted from their logs. */
  dailyActivityLevel: DailyActivityLevel;
}

/** Tape measurements in cm, in the order they appear on the log screen. */
export const CIRCUMFERENCE_KEYS = [
  'neck',
  'chest',
  'waist',
  'abdomen',
  'hip',
  'armRight',
  'armLeft',
  'forearmRight',
  'forearmLeft',
  'thighRight',
  'thighLeft',
  'calfRight',
  'calfLeft',
] as const;

export type CircumferenceKey = (typeof CIRCUMFERENCE_KEYS)[number];

export type Measurement = {
  id: string;
  date: IsoDate;
  /** kg */
  weight: number;
  /** Value from a better source (bioimpedance, skinfolds, lab exam), in %. */
  bodyFatReported: number | null;
  bodyFatSource: BodyFatSource | null;
} & Record<CircumferenceKey, number | null>;

export interface ActivityFactor {
  id: string;
  effectiveFrom: IsoDate;
  value: number;
  source: ActivityFactorSource;
}

// ---- Diet and water ----

export type FoodType = 'food' | 'recipe';
export type FoodUnit = 'g' | 'ml';
export type MealQuality = 'good' | 'attention' | 'bad';

/** Time of day as HH:MM, 24 hours. */
export type TimeOfDay = string;

/** Energy and macros (grams) for some quantity of a food. Fiber is optional. */
export interface Nutrition {
  kcal: number;
  protein: number;
  carbohydrate: number;
  fat: number;
  fiber: number | null;
}

/** A food or a recipe. Nutrition values refer to `baseQuantity` of `unit`. */
export interface Food extends Nutrition {
  id: string;
  type: FoodType;
  name: string;
  unit: FoodUnit;
  baseQuantity: number;
  /** Recipes only: final weight or volume of the preparation. */
  yieldQuantity: number | null;
  favorite: boolean;
  archived: boolean;
}

export interface RecipeIngredient {
  id: string;
  recipeId: string;
  ingredientId: string;
  quantity: number;
}

export interface MealType {
  id: string;
  name: string;
  sortOrder: number;
}

/** A logged item. The nutrition fields are a copy taken when it was logged. */
export interface MealItem extends Nutrition {
  id: string;
  mealId: string;
  foodId: string;
  quantity: number;
  /** The base quantity the copied nutrition refers to. */
  baseQuantity: number;
}

export interface Meal {
  id: string;
  mealTypeId: string;
  date: IsoDate;
  time: TimeOfDay;
  note: string | null;
  quality: MealQuality | null;
  items: MealItem[];
}

/** Daily targets in effect from `effectiveFrom`. */
export interface Plan {
  id: string;
  effectiveFrom: IsoDate;
  kcal: number;
  protein: number;
  carbohydrate: number;
  fat: number;
  waterMl: number;
}

/** A reference meal entry of a plan. */
export interface PlanItem {
  id: string;
  planId: string;
  mealTypeId: string;
  foodId: string;
  quantity: number;
}

export interface SavedMeal {
  id: string;
  name: string;
  items: { foodId: string; quantity: number }[];
}

export interface WaterLog {
  id: string;
  date: IsoDate;
  time: TimeOfDay;
  ml: number;
}

// ---- Workouts and habits ----

/** A calendar month as YYYY-MM. */
export type YearMonth = string;

export type CardioMode = 'running' | 'walking' | 'cycling';
/** Perceived effort of a workout. */
export type Effort = 'light' | 'moderate' | 'vigorous';
export type HabitState = 'done' | 'not_done' | 'neutral';

export interface Workout {
  id: string;
  name: string;
  type: WorkoutType;
  /** Only for cardio. */
  cardioMode: CardioMode | null;
  note: string | null;
  archived: boolean;
}

export interface WorkoutLog {
  id: string;
  workoutId: string;
  date: IsoDate;
  durationMin: number;
  /** Only for cardio, and optional there. */
  distanceKm: number | null;
  note: string | null;
  /** Active calories reported by the user. An estimate is never stored. */
  activeKcal: number | null;
  effort: Effort | null;
}

export interface StretchRoutine {
  id: string;
  name: string;
  note: string | null;
  archived: boolean;
}

export interface StretchLog {
  id: string;
  routineId: string;
  date: IsoDate;
  /** Optional: a session can be logged without timing it. */
  durationMin: number | null;
  note: string | null;
}

export interface HabitCategory {
  id: string;
  name: string;
  /** The name of a category color token, such as categoryViolet. */
  color: string;
  /** The name of a Material Symbol from the fixed list, or null. */
  icon: string | null;
}

export interface Habit {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  /** The reason for the habit. */
  why: string | null;
  reminderTime: TimeOfDay | null;
  /** Days of the week the reminder repeats, 0 for Sunday to 6 for Saturday. */
  reminderDays: number[];
  createdOn: IsoDate;
  archived: boolean;
}

export interface HabitCheck {
  id: string;
  habitId: string;
  date: IsoDate;
  state: HabitState;
  comment: string | null;
}
