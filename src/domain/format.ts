import type { Nutrition } from './types';

/** A number with a fixed count of decimals, for display. */
export function formatNumber(value: number, decimals = 1): string {
  return value.toFixed(decimals);
}

/** Like formatNumber but with an explicit sign for a change: +0.8, -1.2, 0.0. */
export function formatSigned(value: number, decimals = 1): string {
  const text = value.toFixed(decimals);
  if (Number(text) === 0) return (0).toFixed(decimals);
  return value > 0 ? `+${text}` : text;
}

/** Whole kcal with a thousands separator: 2,570. */
export function formatKcal(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

/** "55 min", "2 h" or "5 h 20 min". */
export function formatDuration(minutes: number): string {
  const whole = Math.round(minutes);
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** Whole ml with a thousands separator: 2,500. */
export function formatMl(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

/** "130 kcal · P 2.5 · C 28.0 · F 0.3": energy and macros in grams, for lists and summaries. */
export function formatNutrition(nutrition: Nutrition): string {
  const { kcal, protein, carbohydrate, fat } = nutrition;
  return `${formatKcal(kcal)} kcal · P ${formatNumber(protein)} · C ${formatNumber(carbohydrate)} · F ${formatNumber(fat)}`;
}
