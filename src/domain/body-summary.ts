import { bmi } from './bmi';
import { bmr } from './bmr';
import { ageInYears } from './dates';
import { estimatedExpenditure } from './expenditure';
import type { IsoDate, Profile } from './types';

export interface ProfileSummary {
  bmi: number | null;
  bmr: number | null;
  expenditure: number | null;
}

/**
 * BMI, BMR and estimated expenditure. Each one is null (unavailable) when its inputs are
 * missing: without a profile or a weight nothing is available, without a factor only the
 * expenditure is.
 */
export function profileSummary(
  profile: Pick<Profile, 'sex' | 'birthDate' | 'heightCm'> | null,
  weightKg: number | null,
  activityFactor: number | null,
  today: IsoDate,
): ProfileSummary {
  if (!profile || weightKg === null) {
    return { bmi: null, bmr: null, expenditure: null };
  }

  const basal = bmr(
    profile.sex,
    weightKg,
    profile.heightCm,
    ageInYears(profile.birthDate, today),
  );

  return {
    bmi: bmi(weightKg, profile.heightCm),
    bmr: basal,
    expenditure: activityFactor === null ? null : estimatedExpenditure(basal, activityFactor),
  };
}
