import { parseDecimal } from './parse-number';

export type Macro = 'protein' | 'carbohydrate' | 'fat';

export type MacroGrams = Record<Macro, number>;

export const KCAL_PER_GRAM: Readonly<MacroGrams> = { protein: 4, carbohydrate: 4, fat: 9 };

/** Upper limit of a macro target in grams. */
export const MAX_MACRO_GRAMS = 1000;

/** Absorbs floating point noise when grams have decimals. */
const EPSILON = 1e-6;

export function macrosKcal({ protein, carbohydrate, fat }: MacroGrams): number {
  return (
    protein * KCAL_PER_GRAM.protein +
    carbohydrate * KCAL_PER_GRAM.carbohydrate +
    fat * KCAL_PER_GRAM.fat
  );
}

/** Whether the macros add up to more energy than the target. */
export function exceedsKcal(kcal: number, grams: MacroGrams): boolean {
  return macrosKcal(grams) > kcal + EPSILON;
}

/** Whole grams of one macro that fit in the energy the other two leave free. */
export function maxMacroGrams(kcal: number, macro: Macro, grams: MacroGrams): number {
  const free = kcal - macrosKcal({ ...grams, [macro]: 0 });
  const fits = Math.floor(free / KCAL_PER_GRAM[macro] + EPSILON);
  return Math.min(MAX_MACRO_GRAMS, Math.max(0, fits));
}

/**
 * The text a macro field keeps when the user changes it from `previous` to `next`. It cannot go
 * above `max`, but lowering a value that is already above it is always allowed.
 */
export function limitMacroInput(previous: string, next: string, max: number): string {
  const value = parseDecimal(next);
  if (value === null) return next;
  const ceiling = Math.max(max, parseDecimal(previous) ?? 0);
  return value <= ceiling ? next : String(ceiling);
}

/** Lowers the three macros in the same proportion, in whole grams, until they fit the target. */
export function fitMacros(kcal: number, grams: MacroGrams): MacroGrams {
  if (!exceedsKcal(kcal, grams)) return grams;
  const ratio = kcal / macrosKcal(grams);
  const scale = (value: number) => Math.floor(value * ratio + EPSILON);
  return {
    protein: scale(grams.protein),
    carbohydrate: scale(grams.carbohydrate),
    fat: scale(grams.fat),
  };
}
