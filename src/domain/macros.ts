export type Macro = 'protein' | 'carbohydrate' | 'fat';

export type MacroGrams = Record<Macro, number>;

export const KCAL_PER_GRAM: Readonly<MacroGrams> = { protein: 4, carbohydrate: 4, fat: 9 };

/** Energy of the macros, in whole kcal. */
export function macrosKcal({ protein, carbohydrate, fat }: MacroGrams): number {
  return Math.round(
    protein * KCAL_PER_GRAM.protein +
      carbohydrate * KCAL_PER_GRAM.carbohydrate +
      fat * KCAL_PER_GRAM.fat,
  );
}
