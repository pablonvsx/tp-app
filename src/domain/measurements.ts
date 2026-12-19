import { navyBodyFat } from './body-fat';
import { daysBetween } from './dates';
import {
  CIRCUMFERENCE_KEYS,
  type BodyFatSource,
  type CircumferenceKey,
  type IsoDate,
  type Measurement,
  type Sex,
} from './types';

/** Newest first. Entries on the same date keep their original relative order. */
export function sortNewestFirst(entries: readonly Measurement[]): Measurement[] {
  return [...entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function latestWeight(
  entries: readonly Measurement[],
): { date: IsoDate; weight: number } | null {
  const latest = sortNewestFirst(entries)[0];
  return latest ? { date: latest.date, weight: latest.weight } : null;
}

/**
 * Weight change from the earliest entry within `windowDays` before the latest one to the latest
 * entry. `days` is the real span between the two, which can be shorter than the window.
 * Null when there is no other entry in the window.
 */
export function weightChange(
  entries: readonly Measurement[],
  windowDays: number,
): { kg: number; days: number } | null {
  const [latest, ...older] = sortNewestFirst(entries);
  if (!latest) return null;

  const inWindow = older.filter((entry) => {
    const span = daysBetween(entry.date, latest.date);
    return span > 0 && span <= windowDays;
  });
  const reference = inWindow[inWindow.length - 1];
  if (!reference) return null;

  return {
    kg: Math.round((latest.weight - reference.weight) * 100) / 100,
    days: daysBetween(reference.date, latest.date),
  };
}

/**
 * The most recent earlier value of a field, shown next to it when logging ("before 38.0").
 * `beforeDate` limits it to entries on earlier dates; `excludeId` skips the entry being edited.
 */
export function previousValue(
  entries: readonly Measurement[],
  field: 'weight' | CircumferenceKey,
  options: { beforeDate?: IsoDate; excludeId?: string } = {},
): { value: number; date: IsoDate } | null {
  for (const entry of sortNewestFirst(entries)) {
    if (entry.id === options.excludeId) continue;
    if (options.beforeDate !== undefined && entry.date >= options.beforeDate) continue;
    const value = entry[field];
    if (value !== null) return { value, date: entry.date };
  }
  return null;
}

export interface BodyFatResult {
  /** Percentage. */
  value: number;
  /** Date of the entry the value comes from. */
  date: IsoDate;
  origin: 'reported' | 'calculated';
  /** Only for a reported value. */
  reportedSource: BodyFatSource | null;
}

/**
 * Body fat from the most recent entry that has a reported value or the measurements the
 * US Navy formula needs. A reported value wins over the formula on the same entry.
 */
export function latestBodyFat(
  entries: readonly Measurement[],
  profile: { sex: Sex; heightCm: number },
): BodyFatResult | null {
  for (const entry of sortNewestFirst(entries)) {
    if (entry.bodyFatReported !== null) {
      return {
        value: entry.bodyFatReported,
        date: entry.date,
        origin: 'reported',
        reportedSource: entry.bodyFatSource,
      };
    }
    const calculated = navyBodyFat({
      sex: profile.sex,
      heightCm: profile.heightCm,
      neck: entry.neck,
      abdomen: entry.abdomen,
      waist: entry.waist,
      hip: entry.hip,
    });
    if (calculated !== null) {
      return { value: calculated, date: entry.date, origin: 'calculated', reportedSource: null };
    }
  }
  return null;
}

export type ComparedField = 'weight' | CircumferenceKey | 'bodyFatReported';

export interface ComparisonRow {
  field: ComparedField;
  a: number | null;
  b: number | null;
  /** b minus a. Only when both entries have the value. */
  difference: number | null;
}

export function compareMeasurements(a: Measurement, b: Measurement): ComparisonRow[] {
  const fields: ComparedField[] = ['weight', ...CIRCUMFERENCE_KEYS, 'bodyFatReported'];
  return fields.map((field) => {
    const valueA = a[field];
    const valueB = b[field];
    return {
      field,
      a: valueA,
      b: valueB,
      difference:
        valueA !== null && valueB !== null ? Math.round((valueB - valueA) * 100) / 100 : null,
    };
  });
}
