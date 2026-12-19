import type { CardioMode, Effort, IsoDate, Workout, WorkoutLog, WorkoutType } from './types';

/*
 * Calories burned by a workout, above rest. MET values are from the 2024 Adult Compendium of
 * Physical Activities, with the activity code of each one. Which entry stands for each effort
 * level is a choice of this app: see the specification, "Calculation rules".
 */
export const WORKOUT_MET: Record<'strength' | 'cardio' | 'walking', Record<Effort, number>> = {
  // 02024, 02054, 02050
  strength: { light: 2.8, moderate: 3.5, vigorous: 6.0 },
  // Running and cycling: 01015, 02000, 01017
  cardio: { light: 4.3, moderate: 7.3, vigorous: 9.0 },
  // 17152, 17190, 17200
  walking: { light: 2.8, moderate: 3.8, vigorous: 4.8 },
};

/** Without an effort, a workout counts as moderate. */
export function workoutMet(
  type: WorkoutType,
  cardioMode: CardioMode | null,
  effort: Effort | null,
): number {
  const row = type === 'cardio' && cardioMode === 'walking' ? 'walking' : type;
  return WORKOUT_MET[row][effort ?? 'moderate'];
}

/** Active calories: (MET - 1) x weight in kg x hours. Resting expenditure is left out. */
export function estimatedActiveKcal(met: number, weightKg: number, durationMin: number): number {
  return ((met - 1) * weightKg * durationMin) / 60;
}

export interface WorkoutEnergy {
  kcal: number;
  source: 'reported' | 'estimated';
}

type EnergyLog = Pick<WorkoutLog, 'durationMin' | 'activeKcal' | 'effort'>;
type EnergyWorkout = Pick<Workout, 'type' | 'cardioMode'>;

/**
 * The calories the user reported, or else the estimate. Null when nothing was reported and
 * there is no weight to estimate with.
 */
export function workoutEnergy(
  log: EnergyLog,
  workout: EnergyWorkout,
  weightKg: number | null,
): WorkoutEnergy | null {
  if (log.activeKcal !== null) return { kcal: log.activeKcal, source: 'reported' };
  if (weightKg === null) return null;
  const met = workoutMet(workout.type, workout.cardioMode, log.effort);
  return { kcal: estimatedActiveKcal(met, weightKg, log.durationMin), source: 'estimated' };
}

/** The active calories of the workouts of a day. `weightKg` is the weight on that day. */
export function workoutKcalOn(
  logs: readonly (EnergyLog & Pick<WorkoutLog, 'workoutId' | 'date'>)[],
  workouts: readonly (EnergyWorkout & Pick<Workout, 'id'>)[],
  weightKg: number | null,
  date: IsoDate,
): number {
  const byId = new Map(workouts.map((workout) => [workout.id, workout]));
  return logs.reduce((total, log) => {
    const workout = log.date === date ? byId.get(log.workoutId) : undefined;
    return workout ? total + (workoutEnergy(log, workout, weightKg)?.kcal ?? 0) : total;
  }, 0);
}
