import type { WaterLog } from './types';

/** Amounts of the quick buttons, in ml. */
export const QUICK_WATER_AMOUNTS = [250, 500] as const;

export function waterTotal(logs: readonly WaterLog[]): number {
  return logs.reduce((total, log) => total + log.ml, 0);
}

export interface WaterProgress {
  /** From 0 to 1, for a progress bar. */
  fraction: number;
  /** Zero once the target is reached. */
  remainingMl: number;
  reached: boolean;
}

/** Null when there is no target (no plan yet). */
export function waterProgress(totalMl: number, targetMl: number | null): WaterProgress | null {
  if (targetMl === null || !(targetMl > 0)) return null;
  return {
    fraction: Math.min(1, totalMl / targetMl),
    remainingMl: Math.max(0, targetMl - totalMl),
    reached: totalMl >= targetMl,
  };
}

/** The log "undo" removes: the latest by time. On a tie, the one listed last. */
export function latestWaterLog(logs: readonly WaterLog[]): WaterLog | null {
  let latest: WaterLog | null = null;
  for (const log of logs) {
    if (latest === null || `${log.date} ${log.time}` >= `${latest.date} ${latest.time}`) latest = log;
  }
  return latest;
}
