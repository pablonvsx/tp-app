import type { DbContext } from '../database-types';
import { inTransaction } from '../transaction';
import { initialActivityFactor } from '@/domain/activity-factor';
import type { IsoDate, Profile } from '@/domain/types';
import type { ProfileValues } from '@/domain/validation';
import { addFactor, getEffectiveFactor } from './activity-factor-repository';
import { saveMeasurement } from './measurement-repository';
import { getProfile, saveProfile } from './profile-repository';

const WEIGHT_ONLY = {
  circumferences: {
    neck: null,
    chest: null,
    waist: null,
    abdomen: null,
    hip: null,
    armRight: null,
    armLeft: null,
    forearmRight: null,
    forearmLeft: null,
    thighRight: null,
    thighLeft: null,
    calfRight: null,
    calfLeft: null,
  },
  bodyFatReported: null,
  bodyFatSource: null,
} as const;

function profileFields(values: ProfileValues): Omit<Profile, 'id'> {
  return {
    name: values.name,
    sex: values.sex,
    birthDate: values.birthDate,
    heightCm: values.heightCm,
    goal: values.goal,
    dailyActivityLevel: values.dailyActivityLevel,
  };
}

/**
 * First use: saves the profile, the first activity factor (from the daily activity level) and
 * the weight as the first measurement, all or nothing.
 */
export async function completeFirstUse(
  ctx: DbContext,
  values: ProfileValues,
  today: IsoDate,
): Promise<Profile> {
  if (values.weight === null) throw new Error('First use needs a weight');
  const weight = values.weight;

  return inTransaction(ctx.db, async () => {
    const profile = await saveProfile(ctx, profileFields(values));
    await addFactor(ctx, {
      value: initialActivityFactor(profile.dailyActivityLevel),
      source: 'routine',
      effectiveFrom: today,
    });
    await saveMeasurement(ctx, { ...WEIGHT_ONLY, date: today, weight });
    return profile;
  });
}

/**
 * Creates the profile and its first activity factor when weights were already logged
 * (the user skipped first use and logged a weight later), so no weight is asked again.
 */
export async function createProfile(
  ctx: DbContext,
  values: ProfileValues,
  today: IsoDate,
): Promise<Profile> {
  return inTransaction(ctx.db, async () => {
    const profile = await saveProfile(ctx, profileFields(values));
    await addFactor(ctx, {
      value: initialActivityFactor(profile.dailyActivityLevel),
      source: 'routine',
      effectiveFrom: today,
    });
    return profile;
  });
}

export type FactorOutcome =
  /** The daily activity level did not change, or the factor already matches it. */
  | { kind: 'unchanged' }
  /** The factor was automatic, so a new one was recorded from today. */
  | { kind: 'updated'; value: number }
  /** The factor was adjusted by hand: kept, and the value the activity level gives is returned. */
  | { kind: 'kept'; routineValue: number };

/**
 * Saves the profile. When the daily activity level changed, an automatic factor is replaced by a
 * new one from today; a manual (or suggested) factor is kept and the level's value is reported.
 */
export async function updateProfile(
  ctx: DbContext,
  values: ProfileValues,
  today: IsoDate,
): Promise<{ profile: Profile; factor: FactorOutcome }> {
  return inTransaction(ctx.db, async () => {
    const before = await getProfile(ctx.db);
    const profile = await saveProfile(ctx, profileFields(values));
    const current = await getEffectiveFactor(ctx.db, today);
    const routineValue = initialActivityFactor(profile.dailyActivityLevel);

    const levelChanged = before === null || before.dailyActivityLevel !== profile.dailyActivityLevel;
    if (current && !levelChanged) return { profile, factor: { kind: 'unchanged' } as const };

    if (current && current.source !== 'routine') {
      return { profile, factor: { kind: 'kept', routineValue } as const };
    }
    if (current && current.value === routineValue) {
      return { profile, factor: { kind: 'unchanged' } as const };
    }

    await addFactor(ctx, { value: routineValue, source: 'routine', effectiveFrom: today });
    return { profile, factor: { kind: 'updated', value: routineValue } as const };
  });
}

/** "Adjust" on the profile screen: a value typed by hand, in effect from today. */
export async function adjustFactorManually(
  ctx: DbContext,
  value: number,
  today: IsoDate,
): Promise<void> {
  await addFactor(ctx, { value, source: 'manual', effectiveFrom: today });
}
