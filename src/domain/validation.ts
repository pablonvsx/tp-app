import { ageInYears, isValidIsoDate } from './dates';
import { parseDecimal } from './parse-number';
import {
  CIRCUMFERENCE_KEYS,
  type BodyFatSource,
  type CircumferenceKey,
  type DailyActivityLevel,
  type Goal,
  type IsoDate,
  type Sex,
} from './types';

/*
 * Plausibility checks for typed values, not medical limits. Messages are UI text.
 * Inputs are the raw strings of the form fields.
 */

export type FieldErrors<K extends string> = Partial<Record<K, string>>;
export type Validation<T, K extends string> =
  | { ok: true; value: T }
  | { ok: false; errors: FieldErrors<K> };

const RANGE = {
  height: [100, 250],
  weight: [20, 400],
  circumference: [10, 250],
  bodyFat: [2, 70],
  age: [10, 120],
  activityFactor: [1, 2.5],
} as const;

export type Range = readonly [number, number];

export function numberInRange(text: string, [min, max]: Range, label: string): number | string {
  const value = parseDecimal(text);
  if (value === null) return `${label}: enter a number`;
  if (value < min || value > max) return `${label}: enter a value from ${min} to ${max}`;
  return value;
}

export function integerInRange(text: string, [min, max]: Range, label: string): number | string {
  const value = numberInRange(text, [min, max], label);
  if (typeof value === 'number' && !Number.isInteger(value)) return `${label}: enter a whole number`;
  return value;
}

// ---- Profile ----

export interface ProfileFormInput {
  name: string;
  sex: Sex | null;
  birthDate: string;
  height: string;
  /** Asked on first use only; the profile screen passes an empty string and does not require it. */
  weight: string;
  dailyActivityLevel: DailyActivityLevel | null;
  goal: Goal | null;
}

export interface ProfileValues {
  name: string;
  sex: Sex;
  birthDate: IsoDate;
  heightCm: number;
  /** Null unless `requireWeight` was set. */
  weight: number | null;
  dailyActivityLevel: DailyActivityLevel;
  goal: Goal;
}

export type ProfileField = keyof ProfileFormInput;

export function validateProfileInput(
  input: ProfileFormInput,
  today: IsoDate,
  options: { requireWeight: boolean },
): Validation<ProfileValues, ProfileField> {
  const errors: FieldErrors<ProfileField> = {};

  const name = input.name.trim();
  if (name === '') errors.name = 'Name is required';
  else if (name.length > 60) errors.name = 'Name: use at most 60 characters';

  if (input.sex === null) errors.sex = 'Choose one';
  if (input.goal === null) errors.goal = 'Choose one';
  if (input.dailyActivityLevel === null) errors.dailyActivityLevel = 'Choose one';

  let birthDate: IsoDate = '';
  if (!isValidIsoDate(input.birthDate)) {
    errors.birthDate = 'Birth date: choose a valid date';
  } else if (input.birthDate > today) {
    errors.birthDate = 'Birth date cannot be in the future';
  } else {
    const age = ageInYears(input.birthDate, today);
    if (age < RANGE.age[0] || age > RANGE.age[1]) errors.birthDate = 'Birth date: check the year';
    birthDate = input.birthDate;
  }

  const height = numberInRange(input.height, RANGE.height, 'Height (cm)');
  if (typeof height === 'string') errors.height = height;

  let weight: number | null = null;
  if (options.requireWeight) {
    const parsed = numberInRange(input.weight, RANGE.weight, 'Weight (kg)');
    if (typeof parsed === 'string') errors.weight = parsed;
    else weight = parsed;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      name,
      sex: input.sex!,
      birthDate,
      heightCm: height as number,
      weight,
      dailyActivityLevel: input.dailyActivityLevel!,
      goal: input.goal!,
    },
  };
}

// ---- Measurement ----

export interface MeasurementFormInput {
  date: string;
  weight: string;
  /** Empty or missing means "not measured". */
  circumferences: Partial<Record<CircumferenceKey, string>>;
  bodyFatReported: string;
  bodyFatSource: BodyFatSource | null;
}

export interface MeasurementValues {
  date: IsoDate;
  weight: number;
  circumferences: Record<CircumferenceKey, number | null>;
  bodyFatReported: number | null;
  bodyFatSource: BodyFatSource | null;
}

export type MeasurementField = 'date' | 'weight' | CircumferenceKey | 'bodyFatReported' | 'bodyFatSource';

export function validateMeasurementInput(
  input: MeasurementFormInput,
  today: IsoDate,
): Validation<MeasurementValues, MeasurementField> {
  const errors: FieldErrors<MeasurementField> = {};

  if (!isValidIsoDate(input.date)) errors.date = 'Date: choose a valid date';
  else if (input.date > today) errors.date = 'Date cannot be in the future';

  const weight = numberInRange(input.weight, RANGE.weight, 'Weight (kg)');
  if (typeof weight === 'string') errors.weight = weight;

  const circumferences = {} as Record<CircumferenceKey, number | null>;
  for (const key of CIRCUMFERENCE_KEYS) {
    const text = (input.circumferences[key] ?? '').trim();
    if (text === '') {
      circumferences[key] = null;
      continue;
    }
    const value = numberInRange(text, RANGE.circumference, 'Measurement (cm)');
    if (typeof value === 'string') {
      errors[key] = value;
      circumferences[key] = null;
    } else {
      circumferences[key] = value;
    }
  }

  let bodyFatReported: number | null = null;
  const bodyFatText = input.bodyFatReported.trim();
  if (bodyFatText !== '') {
    const value = numberInRange(bodyFatText, RANGE.bodyFat, 'Body fat (%)');
    if (typeof value === 'string') errors.bodyFatReported = value;
    else bodyFatReported = value;
    if (input.bodyFatSource === null) errors.bodyFatSource = 'Choose where the value comes from';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      date: input.date,
      weight: weight as number,
      circumferences,
      bodyFatReported,
      bodyFatSource: bodyFatReported === null ? null : input.bodyFatSource,
    },
  };
}

// ---- Activity factor ----

/** A factor typed by hand on the Adjust action. */
export function validateActivityFactorInput(text: string): Validation<number, 'value'> {
  const value = numberInRange(text, RANGE.activityFactor, 'Activity factor');
  if (typeof value === 'string') return { ok: false, errors: { value } };
  return { ok: true, value: Math.round(value * 100) / 100 };
}

// ---- Balance margin ----

/** The kcal around the expenditure that still count as a balanced day. */
export function validateMarginInput(text: string): Validation<number, 'margin'> {
  const margin = integerInRange(text, [0, 1000], 'Margin (kcal)');
  if (typeof margin === 'string') return { ok: false, errors: { margin } };
  return { ok: true, value: margin };
}
