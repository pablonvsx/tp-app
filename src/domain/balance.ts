import { bmr } from './bmr';
import { ageInYears } from './dates';
import { estimatedExpenditure } from './expenditure';
import { formatKcal } from './format';
import type { ActivityFactor, IsoDate, Measurement, Profile, Workout, WorkoutLog } from './types';
import { workoutKcalOn } from './workout-energy';

/** `surplus` is labeled "excess" on screen. */
export type BalanceKind = 'deficit' | 'balanced' | 'surplus';

/** Intake minus expenditure: within the margin on either side is balanced. */
export function classifyBalance(balanceKcal: number, marginKcal: number): BalanceKind {
  if (balanceKcal < -marginKcal) return 'deficit';
  if (balanceKcal > marginKcal) return 'surplus';
  return 'balanced';
}

/** The activity factor in effect on `date`: the latest one that started on or before it. */
export function factorInEffect(
  factors: readonly ActivityFactor[],
  date: IsoDate,
): ActivityFactor | null {
  let found: ActivityFactor | null = null;
  for (const factor of factors) {
    if (factor.effectiveFrom > date) continue;
    if (found === null || factor.effectiveFrom >= found.effectiveFrom) found = factor;
  }
  return found;
}

/**
 * The latest weight logged on or before `date`. Among entries of the same date the first of the
 * list wins, so the list is expected newest first.
 */
export function weightOn(
  measurements: readonly Pick<Measurement, 'date' | 'weight'>[],
  date: IsoDate,
): number | null {
  let found: Pick<Measurement, 'date' | 'weight'> | null = null;
  for (const entry of measurements) {
    if (entry.date > date) continue;
    if (found === null || entry.date > found.date) found = entry;
  }
  return found?.weight ?? null;
}

export interface BodyData {
  profile: Pick<Profile, 'sex' | 'birthDate' | 'heightCm'> | null;
  /** Newest first. */
  measurements: readonly Pick<Measurement, 'date' | 'weight'>[];
  factors: readonly ActivityFactor[];
  /** Archived ones included. */
  workouts: readonly Pick<Workout, 'id' | 'type' | 'cardioMode'>[];
  workoutLogs: readonly Pick<
    WorkoutLog,
    'workoutId' | 'date' | 'durationMin' | 'activeKcal' | 'effort'
  >[];
}

/**
 * Estimated expenditure of a day: BMR with the weight and age of that date, times the factor in
 * effect then, plus the active calories of that day's workouts. Null when there is no profile,
 * or no weight or factor yet on that date.
 */
export function expenditureOn(body: BodyData, date: IsoDate): number | null {
  const { profile, measurements, factors } = body;
  if (!profile) return null;

  const weight = weightOn(measurements, date);
  const factor = factorInEffect(factors, date);
  if (weight === null || factor === null) return null;

  const basal = bmr(profile.sex, weight, profile.heightCm, ageInYears(profile.birthDate, date));
  const workoutKcal = workoutKcalOn(body.workoutLogs, body.workouts, weight, date);
  return estimatedExpenditure(basal, factor.value, workoutKcal);
}

export interface DayBalance {
  /** Intake minus estimated expenditure. */
  kcal: number;
  kind: BalanceKind;
}

export function dayBalance(
  intakeKcal: number,
  expenditureKcal: number | null,
  marginKcal: number,
): DayBalance | null {
  if (expenditureKcal === null) return null;
  const kcal = intakeKcal - expenditureKcal;
  return { kcal, kind: classifyBalance(kcal, marginKcal) };
}

/** "deficit of 940 kcal", "excess of 120 kcal" or "balanced, +30 kcal". */
export function describeBalance(balance: DayBalance): string {
  if (balance.kind === 'deficit') return `deficit of ${formatKcal(-balance.kcal)} kcal`;
  if (balance.kind === 'surplus') return `excess of ${formatKcal(balance.kcal)} kcal`;
  const rounded = Math.round(balance.kcal);
  return `balanced, ${rounded > 0 ? '+' : ''}${formatKcal(rounded === 0 ? 0 : rounded)} kcal`;
}
