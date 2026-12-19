import type { DailyActivityLevel } from './types';

/**
 * The factor for each daily activity level, outside workouts (design choice, see the
 * specification). Workouts are added to the expenditure from their logs.
 */
export const BASE_FACTOR: Record<DailyActivityLevel, number> = {
  seated: 1.4,
  standing: 1.55,
  physical: 1.75,
};

export function initialActivityFactor(level: DailyActivityLevel): number {
  return BASE_FACTOR[level];
}
