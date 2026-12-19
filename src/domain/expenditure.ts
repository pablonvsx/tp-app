/**
 * Estimated daily expenditure in kcal: BMR x activity factor, which covers the activity outside
 * workouts, plus the active calories of the workouts of the day.
 */
export function estimatedExpenditure(
  bmrKcal: number,
  activityFactor: number,
  workoutKcal: number = 0,
): number {
  return bmrKcal * activityFactor + workoutKcal;
}
