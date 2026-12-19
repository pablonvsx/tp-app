import { factorInEffect, weightOn, type BodyData } from './balance';
import { bmr } from './bmr';
import { addDays, ageInYears, daysBetween } from './dates';
import type { ActivityFactor, IsoDate, Measurement, Profile } from './types';
import { workoutKcalOn } from './workout-energy';

/** The limits of the suggestion, from docs/specification.md, "Calculation rules". */
export const SUGGESTION_RULES = {
  minDays: 21,
  maxDays: 42,
  minCompleteShare: 0.7,
  weighInsPerWeek: 4,
  minDifferenceKcal: 100,
  maxChange: 0.1,
  cooldownDays: 21,
  kcalPerKg: 7700,
  minFactor: 1,
  maxFactor: 2.5,
} as const;

/** Least squares slope of y over x. Null with fewer than two different x values. */
export function linearSlope(points: readonly { x: number; y: number }[]): number | null {
  if (points.length < 2) return null;
  const meanX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const meanY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  let covariance = 0;
  let variance = 0;
  for (const point of points) {
    covariance += (point.x - meanX) * (point.y - meanY);
    variance += (point.x - meanX) ** 2;
  }
  return variance === 0 ? null : covariance / variance;
}

const mean = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

export interface SuggestionInput {
  today: IsoDate;
  /** kcal eaten on each day that has at least one meal. */
  intakeByDay: ReadonlyMap<IsoDate, number>;
  completedDays: ReadonlySet<IsoDate>;
  weighIns: readonly Pick<Measurement, 'date' | 'weight'>[];
  profile: Pick<Profile, 'sex' | 'birthDate' | 'heightCm'> | null;
  factors: readonly ActivityFactor[];
  workouts: BodyData['workouts'];
  workoutLogs: BodyData['workoutLogs'];
  /** When the last suggestion was accepted, adjusted or ignored. */
  answeredOn: IsoDate | null;
}

export interface FactorSuggestion {
  current: number;
  suggested: number;
  observedKcal: number;
  estimatedKcal: number;
  /** Average active calories of the workouts a day, already inside both figures above. */
  workoutKcal: number;
  /** Length of the period used, and how many of its days were complete. */
  days: number;
  completeDays: number;
}

/**
 * Compares what was eaten with how the weight moved to propose a new activity factor. The
 * workouts are taken out first, since the factor covers only what is outside them. Null when
 * there is not enough data, the difference is small, or the last one was answered recently.
 */
export function suggestFactor(input: SuggestionInput): FactorSuggestion | null {
  const rules = SUGGESTION_RULES;
  const { today, profile, answeredOn } = input;
  if (!profile) return null;
  if (answeredOn !== null && daysBetween(answeredOn, today) < rules.cooldownDays) return null;

  const current = factorInEffect(input.factors, today)?.value;
  if (current === undefined) return null;

  // A complete day with nothing logged is most likely a mistake, so it is not counted.
  const completeDates = [...input.completedDays].filter((date) => input.intakeByDay.has(date));

  // The period ends yesterday, goes back at most maxDays and not before the first data.
  const end = addDays(today, -1);
  const firstData = [...completeDates, ...input.weighIns.map((entry) => entry.date)].sort()[0];
  if (firstData === undefined) return null;
  const earliest = addDays(end, 1 - rules.maxDays);
  const start = firstData > earliest ? firstData : earliest;
  const days = daysBetween(start, end) + 1;
  if (days < rules.minDays) return null;

  const inPeriod = (date: IsoDate) => date >= start && date <= end;
  const complete = completeDates.filter(inPeriod);
  // The small tolerance keeps 70% of 30 days from asking for 22 because of rounding.
  if (complete.length < Math.ceil(days * rules.minCompleteShare - 1e-9)) return null;

  const weightsByDate = new Map<IsoDate, number[]>();
  for (const entry of input.weighIns) {
    if (!inPeriod(entry.date)) continue;
    weightsByDate.set(entry.date, [...(weightsByDate.get(entry.date) ?? []), entry.weight]);
  }
  if (weightsByDate.size < Math.ceil((days * rules.weighInsPerWeek) / 7 - 1e-9)) return null;

  const points = [...weightsByDate].map(([date, weights]) => ({
    x: daysBetween(start, date),
    y: mean(weights),
  }));
  const slope = linearSlope(points);
  if (slope === null) return null;

  const averageIntake = mean(complete.map((date) => input.intakeByDay.get(date)!));
  const observedKcal = averageIntake - slope * rules.kcalPerKg;
  const averageWeight = mean(points.map((point) => point.y));
  const basal = bmr(
    profile.sex,
    averageWeight,
    profile.heightCm,
    ageInYears(profile.birthDate, today),
  );
  // Over every day of the period, since the weight trend covers them all.
  let workoutTotal = 0;
  for (let date = start; date <= end; date = addDays(date, 1)) {
    workoutTotal += workoutKcalOn(
      input.workoutLogs,
      input.workouts,
      weightOn(input.weighIns, date),
      date,
    );
  }
  const workoutKcal = workoutTotal / days;
  const estimatedKcal = basal * current + workoutKcal;
  if (Math.abs(observedKcal - estimatedKcal) < rules.minDifferenceKcal) return null;

  const halfway = ((observedKcal - workoutKcal) / basal - current) / 2;
  const change = Math.min(rules.maxChange, Math.max(-rules.maxChange, halfway));
  const rounded = Math.round((current + change) * 100) / 100;
  const suggested = Math.min(rules.maxFactor, Math.max(rules.minFactor, rounded));
  if (suggested === current) return null;

  return {
    current,
    suggested,
    observedKcal,
    estimatedKcal,
    workoutKcal,
    days,
    completeDays: complete.length,
  };
}
