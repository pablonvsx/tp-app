import { navyBodyFat } from './body-fat';
import type { DatedValue } from './moving-average';
import { dailyAverage } from './moving-average';
import type { IsoDate, Measurement, Profile } from './types';

export type BodyMetric = 'weight' | 'waist' | 'abdomen' | 'bodyFat';

/**
 * One value per date of a measurement, oldest first. Body fat is the reported value of an entry,
 * or the US Navy estimate when the entry has what the formula needs.
 */
export function bodySeries(
  entries: readonly Measurement[],
  metric: BodyMetric,
  profile: Pick<Profile, 'sex' | 'heightCm'> | null,
): DatedValue[] {
  const valueOf = (entry: Measurement): number | null => {
    if (metric !== 'bodyFat') return entry[metric];
    if (entry.bodyFatReported !== null) return entry.bodyFatReported;
    if (!profile) return null;
    return navyBodyFat({ ...entry, sex: profile.sex, heightCm: profile.heightCm });
  };

  return dailyAverage(
    entries.flatMap((entry) => {
      const value = valueOf(entry);
      return value === null ? [] : [{ date: entry.date, value }];
    }),
  );
}

/**
 * How much a series changed over a period: its last value in it minus the last value before it,
 * or minus the first value inside it when there is none before. Null with fewer than two values.
 */
export function changeOver(series: readonly DatedValue[], from: IsoDate, to: IsoDate): number | null {
  const inside = series.filter((entry) => entry.date >= from && entry.date <= to);
  const end = inside[inside.length - 1];
  if (!end) return null;

  const before = series.filter((entry) => entry.date < from);
  const start = before[before.length - 1] ?? inside[0];
  if (start.date === end.date) return null;
  return Math.round((end.value - start.value) * 100) / 100;
}
