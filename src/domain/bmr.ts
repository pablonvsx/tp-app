import type { Sex } from './types';

/** Basal metabolic rate (Mifflin-St Jeor), in kcal per day. */
export function bmr(sex: Sex, weightKg: number, heightCm: number, ageYears: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  return sex === 'male' ? base + 5 : base - 161;
}
