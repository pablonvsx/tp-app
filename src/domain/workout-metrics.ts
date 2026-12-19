import { formatKcal, formatNumber } from './format';
import type { CardioMode, Workout, WorkoutLog } from './types';
import type { WorkoutEnergy } from './workout-energy';

/** Minutes per kilometre, or null without a distance. */
export function paceMinPerKm(durationMin: number, distanceKm: number | null): number | null {
  if (distanceKm === null || !(distanceKm > 0)) return null;
  return durationMin / distanceKm;
}

/** Kilometres per hour, or null without a distance. */
export function speedKmh(durationMin: number, distanceKm: number | null): number | null {
  if (distanceKm === null || !(distanceKm > 0) || !(durationMin > 0)) return null;
  return distanceKm / (durationMin / 60);
}

/** "6:24 min/km". Seconds are rounded, and 59.6 seconds carries into the minute. */
export function formatPace(minPerKm: number): string {
  const totalSeconds = Math.round(minPerKm * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')} min/km`;
}

/** "24.0 km/h". */
export function formatSpeed(kmh: number): string {
  return `${formatNumber(kmh)} km/h`;
}

/** Running and walking show pace, cycling shows speed. */
export function rateLabel(
  cardioMode: CardioMode | null,
  durationMin: number,
  distanceKm: number | null,
): string | null {
  if (cardioMode === 'running' || cardioMode === 'walking') {
    const pace = paceMinPerKm(durationMin, distanceKm);
    return pace === null ? null : formatPace(pace);
  }
  if (cardioMode === 'cycling') {
    const speed = speedKmh(durationMin, distanceKm);
    return speed === null ? null : formatSpeed(speed);
  }
  return null;
}

/** "310 kcal reported" or "≈175 kcal estimated", so the two are never taken for each other. */
export function describeEnergy({ kcal, source }: WorkoutEnergy): string {
  return source === 'reported'
    ? `${formatKcal(kcal)} kcal reported`
    : `≈${formatKcal(kcal)} kcal estimated`;
}

/** "32 min · 5.0 km · 6:24 min/km · 310 kcal reported": what a history line says about a log. */
export function describeWorkoutLog(
  workout: Pick<Workout, 'cardioMode'>,
  log: Pick<WorkoutLog, 'durationMin' | 'distanceKm'>,
  energy: WorkoutEnergy | null = null,
): string {
  const parts = [`${log.durationMin} min`];
  if (log.distanceKm !== null) parts.push(`${formatNumber(log.distanceKm)} km`);
  const rate = rateLabel(workout.cardioMode, log.durationMin, log.distanceKm);
  if (rate) parts.push(rate);
  if (energy) parts.push(describeEnergy(energy));
  return parts.join(' · ');
}
