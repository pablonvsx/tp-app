import { monthOf } from './dates';
import type { IsoDate, Workout, WorkoutLog, WorkoutType, YearMonth } from './types';

/** The logs of a month, latest first. Logs on the same day keep their order. */
export function logsInMonth<T extends Pick<WorkoutLog, 'date'>>(
  logs: readonly T[],
  month: YearMonth,
): T[] {
  return logs
    .filter((log) => monthOf(log.date) === month)
    .map((log, index) => ({ log, index }))
    .sort((a, b) => b.log.date.localeCompare(a.log.date) || a.index - b.index)
    .map((entry) => entry.log);
}

/** How many workouts each day with any had, for the calendar. */
export function workoutsPerDay(
  logs: readonly Pick<WorkoutLog, 'date'>[],
): Map<IsoDate, number> {
  const counts = new Map<IsoDate, number>();
  for (const log of logs) counts.set(log.date, (counts.get(log.date) ?? 0) + 1);
  return counts;
}

/** The types of workout done on each day, for the icons of the calendar. */
export function workoutTypesPerDay(
  logs: readonly Pick<WorkoutLog, 'date' | 'workoutId'>[],
  workouts: readonly Pick<Workout, 'id' | 'type'>[],
): Map<IsoDate, Set<WorkoutType>> {
  const typeOf = new Map(workouts.map((workout) => [workout.id, workout.type]));
  const days = new Map<IsoDate, Set<WorkoutType>>();
  for (const log of logs) {
    const type = typeOf.get(log.workoutId);
    if (!type) continue;
    const types = days.get(log.date) ?? new Set<WorkoutType>();
    days.set(log.date, types.add(type));
  }
  return days;
}

/** "7 workouts", "1 workout" or "No workouts". More than one workout a day counts each. */
export function workoutCountLabel(count: number): string {
  if (count === 0) return 'No workouts';
  return `${count} ${count === 1 ? 'workout' : 'workouts'}`;
}
