import { saveHabitCategory } from '@/db/repositories/habit-category-repository';
import {
  listChecks,
  listChecksForDate,
  setHabitComment,
  setHabitState,
} from '@/db/repositories/habit-check-repository';
import { createHabit } from '@/db/repositories/habit-repository';

import { createMigratedContext } from '../../support/test-database';

async function setup() {
  const { db, ctx } = await createMigratedContext();
  const category = await saveHabitCategory(ctx, { name: 'Study', color: 'categorySky', icon: null });
  const habit = (name: string) =>
    createHabit(ctx, { name, categoryId: category, description: null, why: null, reminder: null }, '2026-12-01');
  return { db, ctx, read: await habit('Read'), walk: await habit('Walk') };
}

const states = (checks: { date: string; state: string }[]) => checks.map((check) => [check.date, check.state]);

describe('setHabitState', () => {
  it('marks a day and lists it', async () => {
    const { db, ctx, read } = await setup();

    await setHabitState(ctx, read, '2026-12-10', 'done');

    expect(await listChecksForDate(db, '2026-12-10')).toEqual([
      { id: expect.any(String), habitId: read, date: '2026-12-10', state: 'done', comment: null },
    ]);
  });

  it('changes a mark in place and keeps its comment', async () => {
    const { db, ctx, read } = await setup();
    await setHabitState(ctx, read, '2026-12-10', 'done');
    await setHabitComment(ctx, read, '2026-12-10', 'Chapter 3');

    await setHabitState(ctx, read, '2026-12-10', 'not_done');

    expect(await listChecks(db, { habitId: read })).toEqual([
      expect.objectContaining({ state: 'not_done', comment: 'Chapter 3' }),
    ]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM habit_check').get()).toEqual({ n: 1 });
  });

  it('clears a mark with a soft delete, comment included', async () => {
    const { db, ctx, read } = await setup();
    await setHabitState(ctx, read, '2026-12-10', 'done');
    await setHabitComment(ctx, read, '2026-12-10', 'Chapter 3');

    await setHabitState(ctx, read, '2026-12-10', null);

    expect(await listChecks(db, { habitId: read })).toEqual([]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM habit_check WHERE deleted_at IS NOT NULL').get()).toEqual({ n: 1 });
  });

  it('marks the day again after clearing it, as a new row with no old comment', async () => {
    const { db, ctx, read } = await setup();
    await setHabitState(ctx, read, '2026-12-10', 'done');
    await setHabitComment(ctx, read, '2026-12-10', 'Chapter 3');
    await setHabitState(ctx, read, '2026-12-10', null);

    await setHabitState(ctx, read, '2026-12-10', 'not_done');

    expect(await listChecks(db, { habitId: read })).toEqual([
      expect.objectContaining({ state: 'not_done', comment: null }),
    ]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM habit_check').get()).toEqual({ n: 2 });
  });

  it('does nothing when clearing a day that has no mark', async () => {
    const { db, ctx, read } = await setup();

    await setHabitState(ctx, read, '2026-12-10', null);

    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM habit_check').get()).toEqual({ n: 0 });
  });

  it('keeps the marks of different habits and days apart', async () => {
    const { db, ctx, read, walk } = await setup();
    await setHabitState(ctx, read, '2026-12-10', 'done');
    await setHabitState(ctx, walk, '2026-12-10', 'neutral');
    await setHabitState(ctx, read, '2026-12-11', 'not_done');

    expect(states(await listChecksForDate(db, '2026-12-10'))).toEqual([
      ['2026-12-10', 'done'],
      ['2026-12-10', 'neutral'],
    ]);
    expect(states(await listChecks(db, { habitId: read }))).toEqual([
      ['2026-12-10', 'done'],
      ['2026-12-11', 'not_done'],
    ]);
  });

  it('refuses a mark for a habit that does not exist', async () => {
    const { ctx } = await setup();

    await expect(setHabitState(ctx, 'missing', '2026-12-10', 'done')).rejects.toThrow(/FOREIGN KEY/);
  });
});

describe('setHabitComment', () => {
  it('sets, changes and clears the comment of a marked day', async () => {
    const { db, ctx, read } = await setup();
    await setHabitState(ctx, read, '2026-12-10', 'done');

    expect(await setHabitComment(ctx, read, '2026-12-10', 'Chapter 3')).toBe(true);
    expect((await listChecks(db))[0].comment).toBe('Chapter 3');
    expect(await setHabitComment(ctx, read, '2026-12-10', 'Chapter 4')).toBe(true);
    expect((await listChecks(db))[0].comment).toBe('Chapter 4');
    expect(await setHabitComment(ctx, read, '2026-12-10', null)).toBe(true);
    expect((await listChecks(db))[0].comment).toBeNull();
  });

  it('does not create a comment for a day with no mark', async () => {
    const { db, ctx, read } = await setup();

    expect(await setHabitComment(ctx, read, '2026-12-10', 'Nothing here')).toBe(false);

    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM habit_check').get()).toEqual({ n: 0 });
  });

  it('does not comment on a day whose mark was cleared', async () => {
    const { ctx, read } = await setup();
    await setHabitState(ctx, read, '2026-12-10', 'done');
    await setHabitState(ctx, read, '2026-12-10', null);

    expect(await setHabitComment(ctx, read, '2026-12-10', 'Too late')).toBe(false);
  });
});

describe('listChecks', () => {
  it('filters by habit and by dates, oldest first', async () => {
    const { db, ctx, read, walk } = await setup();
    for (const date of ['2026-12-12', '2026-12-10', '2026-12-14']) await setHabitState(ctx, read, date, 'done');
    await setHabitState(ctx, walk, '2026-12-11', 'done');

    expect(states(await listChecks(db))).toEqual([
      ['2026-12-10', 'done'],
      ['2026-12-11', 'done'],
      ['2026-12-12', 'done'],
      ['2026-12-14', 'done'],
    ]);
    expect(states(await listChecks(db, { habitId: read, from: '2026-12-11', to: '2026-12-12' }))).toEqual([
      ['2026-12-12', 'done'],
    ]);
    expect(states(await listChecks(db, { to: '2026-12-10' }))).toEqual([['2026-12-10', 'done']]);
    expect(await listChecks(db, { habitId: walk, from: '2026-12-12' })).toEqual([]);
  });
});
