import {
  addWater,
  deleteWater,
  getWater,
  listWater,
  undoLastWater,
  updateWater,
} from '@/db/repositories/water-repository';
import { waterTotal } from '@/domain/water';

import { createMigratedContext } from '../../support/test-database';

const log = (time: string, ml: number, date = '2026-12-16') => ({ date, time, ml });

describe('water repository', () => {
  it('adds logs and lists a day by time, with the total', async () => {
    const { db, ctx } = await createMigratedContext();
    await addWater(ctx, log('12:30', 500));
    await addWater(ctx, log('08:00', 250));
    await addWater(ctx, log('09:00', 300, '2026-12-15'));

    const logs = await listWater(db, '2026-12-16');

    expect(logs.map((entry) => [entry.time, entry.ml])).toEqual([
      ['08:00', 250],
      ['12:30', 500],
    ]);
    expect(waterTotal(logs)).toBe(750);
  });

  it('edits a log, including its date and time', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await addWater(ctx, log('08:00', 250));

    await updateWater(ctx, id, log('21:15', 330, '2026-12-15'));

    expect(await getWater(db, id)).toEqual({ id, date: '2026-12-15', time: '21:15', ml: 330 });
    expect(await listWater(db, '2026-12-16')).toEqual([]);
  });

  it('deletes a log with a soft delete', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await addWater(ctx, log('08:00', 250));

    await deleteWater(ctx, id);

    expect(await getWater(db, id)).toBeNull();
    expect(await listWater(db, '2026-12-16')).toEqual([]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM water_log WHERE deleted_at IS NOT NULL').get()).toEqual({ n: 1 });
  });

  it('undoes the latest log of the day, one at a time', async () => {
    const { db, ctx } = await createMigratedContext();
    await addWater(ctx, log('08:00', 250));
    await addWater(ctx, log('12:30', 500));

    expect((await undoLastWater(ctx, '2026-12-16'))?.ml).toBe(500);
    expect((await listWater(db, '2026-12-16')).map((entry) => entry.ml)).toEqual([250]);
    expect((await undoLastWater(ctx, '2026-12-16'))?.ml).toBe(250);
    expect(await undoLastWater(ctx, '2026-12-16')).toBeNull();
  });
});
