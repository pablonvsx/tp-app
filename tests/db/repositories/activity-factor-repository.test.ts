import {
  addFactor,
  getEffectiveFactor,
} from '@/db/repositories/activity-factor-repository';

import { createMigratedContext } from '../../support/test-database';

describe('activity factor repository', () => {
  it('has no factor before one is recorded', async () => {
    const { db } = await createMigratedContext();

    expect(await getEffectiveFactor(db, '2026-12-16')).toBeNull();
  });

  it('returns the factor in effect on each date', async () => {
    const { db, ctx } = await createMigratedContext();
    await addFactor(ctx, { value: 1.47, source: 'routine', effectiveFrom: '2026-12-01' });
    await addFactor(ctx, { value: 1.55, source: 'manual', effectiveFrom: '2026-12-10' });

    expect(await getEffectiveFactor(db, '2026-11-30')).toBeNull();
    expect(await getEffectiveFactor(db, '2026-12-01')).toMatchObject({ value: 1.47 });
    expect(await getEffectiveFactor(db, '2026-12-09')).toMatchObject({ value: 1.47 });
    expect(await getEffectiveFactor(db, '2026-12-10')).toMatchObject({
      value: 1.55,
      source: 'manual',
      effectiveFrom: '2026-12-10',
    });
    expect(await getEffectiveFactor(db, '2027-01-05')).toMatchObject({ value: 1.55 });
  });

  it('replaces the factor when changed again on the same date', async () => {
    const { db, ctx } = await createMigratedContext();
    await addFactor(ctx, { value: 1.47, source: 'routine', effectiveFrom: '2026-12-16' });
    ctx.clock.value = '2026-12-16T18:00:00.000Z';

    await addFactor(ctx, { value: 1.6, source: 'manual', effectiveFrom: '2026-12-16' });

    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM activity_factor').get()).toEqual({ n: 1 });
    expect(await getEffectiveFactor(db, '2026-12-16')).toMatchObject({
      value: 1.6,
      source: 'manual',
    });
  });
});
