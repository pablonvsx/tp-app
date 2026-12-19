import { getEffectiveFactor } from '@/db/repositories/activity-factor-repository';
import { listMeasurements } from '@/db/repositories/measurement-repository';
import {
  adjustFactorManually,
  completeFirstUse,
  createProfile,
  updateProfile,
} from '@/db/repositories/profile-setup';
import { getProfile } from '@/db/repositories/profile-repository';
import type { ProfileValues } from '@/domain/validation';

import { createMigratedContext } from '../../support/test-database';

const TODAY = '2026-12-16';

const values: ProfileValues = {
  name: 'Alex',
  sex: 'male',
  birthDate: '1996-12-16',
  heightCm: 175,
  weight: 80.5,
  goal: 'maintain',
  dailyActivityLevel: 'seated',
};

describe('completeFirstUse', () => {
  it('creates the profile, the first factor and the weight as the first measurement', async () => {
    const { db, ctx } = await createMigratedContext();

    await completeFirstUse(ctx, values, TODAY);

    expect(await getProfile(db)).toMatchObject({ name: 'Alex', heightCm: 175 });
    expect(await getEffectiveFactor(db, TODAY)).toMatchObject({
      value: 1.4,
      source: 'routine',
      effectiveFrom: TODAY,
    });
    expect(await listMeasurements(db)).toEqual([
      expect.objectContaining({ date: TODAY, weight: 80.5, waist: null, bodyFatReported: null }),
    ]);
  });

  it('does not store calculated values', async () => {
    const { db, ctx } = await createMigratedContext();

    await completeFirstUse(ctx, values, TODAY);

    const columns = (db.raw.prepare('PRAGMA table_info(profile)').all() as { name: string }[]).map(
      (column) => column.name,
    );
    expect(columns).not.toEqual(expect.arrayContaining(['weight']));
    expect(columns.some((name) => /bmi|bmr|expenditure/.test(name))).toBe(false);
  });

  it('saves nothing when a step fails', async () => {
    const { db, ctx } = await createMigratedContext();
    // A weight the measurement table accepts, but a database error in the last step.
    db.raw.exec('DROP TABLE measurement');

    await expect(completeFirstUse(ctx, values, TODAY)).rejects.toThrow();

    expect(await getProfile(db)).toBeNull();
    expect(await getEffectiveFactor(db, TODAY)).toBeNull();
  });

  it('needs a weight', async () => {
    const { db, ctx } = await createMigratedContext();

    await expect(completeFirstUse(ctx, { ...values, weight: null }, TODAY)).rejects.toThrow(
      /weight/,
    );
    expect(await getProfile(db)).toBeNull();
  });
});

describe('createProfile', () => {
  it('creates the profile and the factor without adding a measurement', async () => {
    const { db, ctx } = await createMigratedContext();

    await createProfile(ctx, { ...values, weight: null }, TODAY);

    expect(await getProfile(db)).toMatchObject({ name: 'Alex' });
    expect(await getEffectiveFactor(db, TODAY)).toMatchObject({ value: 1.4, source: 'routine' });
    expect(await listMeasurements(db)).toEqual([]);
  });
});

describe('updateProfile', () => {
  const moreActive: ProfileValues = {
    ...values,
    weight: null,
    dailyActivityLevel: 'standing',
  };

  it('records a new automatic factor from today when the daily activity level changes', async () => {
    const { db, ctx } = await createMigratedContext();
    await completeFirstUse(ctx, values, '2026-12-01');

    const result = await updateProfile(ctx, moreActive, TODAY);

    expect(result.factor).toEqual({ kind: 'updated', value: 1.55 });
    expect(await getEffectiveFactor(db, TODAY)).toMatchObject({ value: 1.55, source: 'routine' });
    // The factor in effect on a past day is the one that was in effect then.
    expect(await getEffectiveFactor(db, '2026-12-10')).toMatchObject({ value: 1.4 });
  });

  it('keeps a manual factor and reports what the activity level gives', async () => {
    const { db, ctx } = await createMigratedContext();
    await completeFirstUse(ctx, values, '2026-12-01');
    await adjustFactorManually(ctx, 1.5, '2026-12-10');

    const result = await updateProfile(ctx, moreActive, TODAY);

    expect(result.factor).toEqual({ kind: 'kept', routineValue: 1.55 });
    expect(await getEffectiveFactor(db, TODAY)).toMatchObject({ value: 1.5, source: 'manual' });
  });

  it('does nothing to the factor when only unrelated fields change', async () => {
    const { db, ctx } = await createMigratedContext();
    await completeFirstUse(ctx, values, '2026-12-01');
    await adjustFactorManually(ctx, 1.5, '2026-12-10');

    const result = await updateProfile(ctx, { ...values, weight: null, name: 'Sam', goal: 'lose' }, TODAY);

    expect(result.factor).toEqual({ kind: 'unchanged' });
    expect(await getProfile(db)).toMatchObject({ name: 'Sam', goal: 'lose' });
    expect(await getEffectiveFactor(db, TODAY)).toMatchObject({ value: 1.5 });
  });

  it('creates the factor when a profile exists without one', async () => {
    const { db, ctx } = await createMigratedContext();

    const result = await updateProfile(ctx, { ...values, weight: null }, TODAY);

    expect(result.factor).toEqual({ kind: 'updated', value: 1.4 });
    expect(await getEffectiveFactor(db, TODAY)).toMatchObject({ value: 1.4, source: 'routine' });
  });
});

describe('adjustFactorManually', () => {
  it('records a manual factor in effect from today', async () => {
    const { db, ctx } = await createMigratedContext();
    await completeFirstUse(ctx, values, '2026-12-01');

    await adjustFactorManually(ctx, 1.6, TODAY);

    expect(await getEffectiveFactor(db, TODAY)).toMatchObject({ value: 1.6, source: 'manual' });
    expect(await getEffectiveFactor(db, '2026-12-15')).toMatchObject({ value: 1.4 });
  });
});
