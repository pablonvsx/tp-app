import type {
  BodyFatSource,
  CardioMode,
  FoodUnit,
  DailyActivityLevel,
  Effort,
  Goal,
  Sex,
  Workout,
  WorkoutType,
} from '@/domain/types';

export const SEX_OPTIONS: readonly { value: Sex; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

export const ACTIVITY_OPTIONS: readonly { value: DailyActivityLevel; label: string }[] = [
  { value: 'seated', label: 'Seated' },
  { value: 'standing', label: 'Standing' },
  { value: 'physical', label: 'Physical' },
];

export const GOAL_OPTIONS: readonly { value: Goal; label: string }[] = [
  { value: 'lose', label: 'Lose' },
  { value: 'maintain', label: 'Maintain' },
  { value: 'gain', label: 'Gain' },
];

export const WORKOUT_TYPE_OPTIONS: readonly { value: WorkoutType; label: string }[] = [
  { value: 'strength', label: 'Strength' },
  { value: 'cardio', label: 'Cardio' },
];

export const BODY_FAT_SOURCE_OPTIONS: readonly { value: BodyFatSource; label: string }[] = [
  { value: 'bioimpedance', label: 'Bioimpedance' },
  { value: 'skinfolds', label: 'Skinfolds' },
  { value: 'lab_exam', label: 'Lab exam' },
  { value: 'other', label: 'Other' },
];

export const FOOD_UNIT_OPTIONS: readonly { value: FoodUnit; label: string }[] = [
  { value: 'g', label: 'g' },
  { value: 'ml', label: 'ml' },
];

export const EFFORT_OPTIONS: readonly { value: Effort; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'vigorous', label: 'Vigorous' },
];

export const CARDIO_MODE_OPTIONS: readonly { value: CardioMode; label: string }[] = [
  { value: 'running', label: 'Running' },
  { value: 'walking', label: 'Walking' },
  { value: 'cycling', label: 'Cycling' },
];

/** "Strength" or "Cardio · Running": the kind of a workout, for lists. */
export function workoutKindLabel(workout: Pick<Workout, 'type' | 'cardioMode'>): string {
  const type = WORKOUT_TYPE_OPTIONS.find((option) => option.value === workout.type)!.label;
  const mode = CARDIO_MODE_OPTIONS.find((option) => option.value === workout.cardioMode)?.label;
  return mode ? `${type} · ${mode}` : type;
}
