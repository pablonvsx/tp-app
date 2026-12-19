import { isDayCompleted, setDayCompleted } from '@/db/repositories/day-repository';

import { createMigratedContext } from '../../support/test-database';

describe('day repository', () => {
  it('treats a day without a row as incomplete', async () => {
    const { db } = await createMigratedContext();

    expect(await isDayCompleted(db, '2026-12-16')).toBe(false);
  });

  it('marks a day complete and incomplete again, with one row per date', async () => {
    const { db, ctx } = await createMigratedContext();

    await setDayCompleted(ctx, '2026-12-16', true);
    expect(await isDayCompleted(db, '2026-12-16')).toBe(true);
    expect(await isDayCompleted(db, '2026-12-15')).toBe(false);

    ctx.clock.value = '2026-12-16T22:00:00.000Z';
    await setDayCompleted(ctx, '2026-12-16', false);
    expect(await isDayCompleted(db, '2026-12-16')).toBe(false);
    expect(db.raw.prepare('SELECT date, updated_at, completed FROM day').all()).toEqual([
      { date: '2026-12-16', updated_at: '2026-12-16T22:00:00.000Z', completed: 0 },
    ]);
  });
});
