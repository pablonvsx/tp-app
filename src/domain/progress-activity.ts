import { planInEffect } from './plan';
import type { CardioMode, IsoDate, Plan, WaterLog, Workout, WorkoutLog, WorkoutType } from './types';
import { rateLabel } from './workout-metrics';

export interface WaterRecord {
  date: IsoDate;
  /** Null when nothing was logged. */
  ml: number | null;
  targetMl: number | null;
}

export function waterRecords(
  dates: readonly IsoDate[],
  logs: readonly Pick<WaterLog, 'date' | 'ml'>[],
  plans: readonly Plan[],
): WaterRecord[] {
  const totals = new Map<IsoDate, number>();
  for (const log of logs) totals.set(log.date, (totals.get(log.date) ?? 0) + log.ml);

  return dates.map((date) => ({
    date,
    ml: totals.get(date) ?? null,
    targetMl: planInEffect(plans, date)?.waterMl || null,
  }));
}

export interface WaterSummary {
  loggedDays: number;
  /** Average of the days with water logged. Days without a log were likely not tracked. */
  averageMl: number | null;
  targetDays: number;
  daysWithTarget: number;
}

export function waterSummary(records: readonly WaterRecord[]): WaterSummary {
  const logged = records.filter((record) => record.ml !== null);
  const targeted = logged.filter((record) => record.targetMl !== null);
  return {
    loggedDays: logged.length,
    averageMl:
      logged.length === 0 ? null : logged.reduce((sum, record) => sum + record.ml!, 0) / logged.length,
    targetDays: targeted.filter((record) => record.ml! >= record.targetMl!).length,
    daysWithTarget: targeted.length,
  };
}

export interface CardioSummary {
  mode: CardioMode;
  count: number;
  distanceKm: number;
  /** Average pace or speed over the logs with a distance, already written out. */
  rate: string | null;
}

export interface WorkoutSummary {
  count: number;
  minutes: number;
  distanceKm: number;
  byType: { type: WorkoutType; count: number; minutes: number }[];
  cardio: CardioSummary[];
}

const TYPES: readonly WorkoutType[] = ['strength', 'cardio'];
const MODES: readonly CardioMode[] = ['running', 'walking', 'cycling'];

export function workoutSummary(
  logs: readonly Pick<WorkoutLog, 'workoutId' | 'durationMin' | 'distanceKm'>[],
  workouts: readonly Pick<Workout, 'id' | 'type' | 'cardioMode'>[],
): WorkoutSummary {
  const byId = new Map(workouts.map((workout) => [workout.id, workout]));
  const sum = (list: typeof logs, pick: (log: (typeof logs)[number]) => number) =>
    list.reduce((total, log) => total + pick(log), 0);
  const minutes = (list: typeof logs) => sum(list, (log) => log.durationMin);
  const distance = (list: typeof logs) => sum(list, (log) => log.distanceKm ?? 0);

  return {
    count: logs.length,
    minutes: minutes(logs),
    distanceKm: distance(logs),
    byType: TYPES.flatMap((type) => {
      const list = logs.filter((log) => byId.get(log.workoutId)?.type === type);
      return list.length === 0 ? [] : [{ type, count: list.length, minutes: minutes(list) }];
    }),
    cardio: MODES.flatMap((mode) => {
      const list = logs.filter((log) => byId.get(log.workoutId)?.cardioMode === mode);
      if (list.length === 0) return [];
      // Time over distance of the logs that have one, so short and long sessions weigh right.
      const measured = list.filter((log) => log.distanceKm !== null);
      return [
        {
          mode,
          count: list.length,
          distanceKm: distance(list),
          rate: measured.length === 0 ? null : rateLabel(mode, minutes(measured), distance(measured)),
        },
      ];
    }),
  };
}
