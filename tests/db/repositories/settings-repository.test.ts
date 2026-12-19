import { dismissFirstUse, getSettings } from '@/db/repositories/settings-repository';

import { createMigratedContext } from '../../support/test-database';

describe('settings repository', () => {
  it('reads the seeded defaults', async () => {
    const { db } = await createMigratedContext();

    expect(await getSettings(db)).toEqual({
      marginKcal: 100,
      theme: 'dark',
      suggestionAnsweredOn: null,
      firstUseDismissedOn: null,
    });
  });

  it('remembers when the first use screen was skipped', async () => {
    const { db, ctx } = await createMigratedContext();
    ctx.clock.value = '2026-12-16T21:00:00.000Z';

    await dismissFirstUse(ctx, '2026-12-16');

    expect((await getSettings(db)).firstUseDismissedOn).toBe('2026-12-16');
    expect(db.raw.prepare('SELECT updated_at FROM settings').get()).toEqual({
      updated_at: '2026-12-16T21:00:00.000Z',
    });
  });
});
