import type { Sex } from './types';

export interface BodyFatInput {
  sex: Sex;
  heightCm: number;
  neck: number | null;
  /** Men only. */
  abdomen: number | null;
  /** Women only. */
  waist: number | null;
  /** Women only. */
  hip: number | null;
}

/**
 * Body fat % by the US Navy method (Hodgdon and Beckett, metric version).
 * Men use height, neck and abdomen; women use height, neck, waist and hip.
 * Returns null when a needed measurement is missing or the result is not meaningful.
 */
export function navyBodyFat(input: BodyFatInput): number | null {
  const { sex, heightCm, neck, abdomen, waist, hip } = input;
  if (neck === null || heightCm <= 0) return null;

  let value: number;
  if (sex === 'male') {
    if (abdomen === null || abdomen <= neck) return null;
    value =
      495 / (1.0324 - 0.19077 * Math.log10(abdomen - neck) + 0.15456 * Math.log10(heightCm)) - 450;
  } else {
    if (waist === null || hip === null || waist + hip <= neck) return null;
    value =
      495 /
        (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(heightCm)) -
      450;
  }

  return Number.isFinite(value) && value > 0 && value < 100 ? value : null;
}
