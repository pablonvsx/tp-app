import {
  deleteStretchLog,
  getStretchRoutine,
  listStretchLogs,
  listStretchRoutines,
  saveStretchLog,
  saveStretchRoutine,
  setStretchRoutineArchived,
} from '@/db/repositories/stretch-repository';

import { createMigratedContext } from '../../support/test-database';

const ALL = { from: '0000-01-01', to: '9999-12-31' };

async function setup() {
  const context = await createMigratedContext();
  const routine = await saveStretchRoutine(context.ctx, { name: 'Morning', note: null });
  return { ...context, routine };
}

describe('stretching routines', () => {
  it('creates, edits and lists them by name', async () => {
    const { db, ctx, routine } = await setup();
    await saveStretchRoutine(ctx, { name: 'evening', note: 'Hips' });
    await saveStretchRoutine(ctx, { name: 'Morning full', note: 'Slow' }, routine);

    expect((await listStretchRoutines(db)).map((item) => item.name)).toEqual([
      'evening',
      'Morning full',
    ]);
    expect(await getStretchRoutine(db, routine)).toMatchObject({ note: 'Slow', archived: false });
  });

  it('leaves archived routines out of the list unless asked for', async () => {
    const { db, ctx, routine } = await setup();

    await setStretchRoutineArchived(ctx, routine, true);

    expect(await listStretchRoutines(db)).toEqual([]);
    expect(await listStretchRoutines(db, { includeArchived: true })).toEqual([
      expect.objectContaining({ id: routine, archived: true }),
    ]);
  });
});

describe('stretching logs', () => {
  it('logs with and without a duration, latest first, inside the range', async () => {
    const { db, ctx, routine } = await setup();
    await saveStretchLog(ctx, routine, { date: '2026-12-10', durationMin: 15, note: null });
    await saveStretchLog(ctx, routine, { date: '2026-12-12', durationMin: null, note: 'Quick' });
    await saveStretchLog(ctx, routine, { date: '2026-11-30', durationMin: 5, note: null });

    const logs = await listStretchLogs(db, { from: '2026-12-01', to: '2026-12-31' });

    expect(logs.map((log) => [log.date, log.durationMin])).toEqual([
      ['2026-12-12', null],
      ['2026-12-10', 15],
    ]);
  });

  it('edits a log and keeps a deleted one as a soft delete', async () => {
    const { db, ctx, routine } = await setup();
    const id = await saveStretchLog(ctx, routine, { date: '2026-12-10', durationMin: 15, note: null });

    await saveStretchLog(ctx, routine, { date: '2026-12-11', durationMin: null, note: null }, id);
    expect(await listStretchLogs(db, ALL)).toEqual([
      { id, routineId: routine, date: '2026-12-11', durationMin: null, note: null },
    ]);

    await deleteStretchLog(ctx, id);
    expect(await listStretchLogs(db, ALL)).toEqual([]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM stretch_log').get()).toEqual({ n: 1 });
  });
});
