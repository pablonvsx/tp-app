import type { CalendarMark } from '@/components/month-calendar';
import type { IsoDate, Workout, WorkoutLog } from '@/domain/types';
import { workoutCountLabel, workoutsPerDay, workoutTypesPerDay } from '@/domain/workouts-summary';

/**
 * The days with activity for a month calendar, with how many each had. They use the primary
 * color: green, red and gray are reserved for habit marking.
 */
export function dayCountMarks(
  logs: readonly Pick<WorkoutLog, 'date'>[],
  countLabel: (count: number) => string,
): Map<IsoDate, CalendarMark> {
  return new Map(
    [...workoutsPerDay(logs)].map(([date, count]) => [
      date,
      { fill: 'primary', textColor: 'onPrimary', label: countLabel(count), count },
    ]),
  );
}

/**
 * The days trained. Instead of a number, strength is shown by an icon in the upper corner and
 * cardio by one in the lower corner, each always in its place.
 */
export function workoutMarks(
  logs: readonly Pick<WorkoutLog, 'date' | 'workoutId'>[],
  workouts: readonly Pick<Workout, 'id' | 'type'>[],
): Map<IsoDate, CalendarMark> {
  const typesByDay = workoutTypesPerDay(logs, workouts);

  return new Map(
    [...workoutsPerDay(logs)].map(([date, count]) => {
      const types = typesByDay.get(date);
      const names = [...(types ?? [])].sort().reverse().join(' and ');
      return [
        date,
        {
          fill: 'primary',
          textColor: 'onPrimary',
          label: names ? `${workoutCountLabel(count)}, ${names}` : workoutCountLabel(count),
          topIcon: types?.has('strength') ? 'fitness_center' : undefined,
          bottomIcon: types?.has('cardio') ? 'directions_run' : undefined,
        },
      ];
    }),
  );
}
