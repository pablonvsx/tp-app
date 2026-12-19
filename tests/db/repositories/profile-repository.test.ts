import { getProfile, saveProfile } from '@/db/repositories/profile-repository';
import type { Profile } from '@/domain/types';

import { createMigratedContext } from '../../support/test-database';

const values: Omit<Profile, 'id'> = {
  name: 'Alex',
  sex: 'male',
  birthDate: '1996-12-16',
  heightCm: 175,
  goal: 'maintain',
  dailyActivityLevel: 'seated',
};

describe('profile repository', () => {
  it('has no profile before first use', async () => {
    const { db } = await createMigratedContext();

    expect(await getProfile(db)).toBeNull();
  });

  it('creates the profile and reads it back', async () => {
    const { db, ctx } = await createMigratedContext();

    const saved = await saveProfile(ctx, values);

    expect(saved).toEqual({ id: 'id-1', ...values });
    expect(await getProfile(db)).toEqual(saved);
  });

  it('updates the single row instead of adding another', async () => {
    const { db, ctx } = await createMigratedContext();
    const first = await saveProfile(ctx, values);
    ctx.clock.value = '2026-12-17T08:00:00.000Z';

    const second = await saveProfile(ctx, { ...values, name: 'Sam', heightCm: 176 });

    expect(second.id).toBe(first.id);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM profile').get()).toEqual({ n: 1 });
    expect(await getProfile(db)).toMatchObject({ name: 'Sam', heightCm: 176 });
    expect(db.raw.prepare('SELECT updated_at FROM profile').get()).toEqual({
      updated_at: '2026-12-17T08:00:00.000Z',
    });
  });

  it('rejects values the schema does not allow', async () => {
    const { ctx } = await createMigratedContext();

    await expect(saveProfile(ctx, { ...values, sex: 'other' as never })).rejects.toThrow(/CHECK/);
  });
});
