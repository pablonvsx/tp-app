import { saveHabitCategory } from '@/db/repositories/habit-category-repository';
import { createHabit, getHabit, listHabits, setHabitArchived, updateHabit } from '@/db/repositories/habit-repository';
import type { HabitValues } from '@/domain/validation-routine';

import { createMigratedContext } from '../../support/test-database';

async function setup() {
  const { db, ctx } = await createMigratedContext();
  const category = await saveHabitCategory(ctx, { name: 'Study', color: 'categorySky', icon: null });
  const other = await saveHabitCategory(ctx, { name: 'Health', color: 'categoryPink', icon: null });
  const values = (name: string, overrides: Partial<HabitValues> = {}): HabitValues => ({
    name,
    categoryId: category,
    description: null,
    why: null,
    reminder: null,
    ...overrides,
  });
  return { db, ctx, category, other, values };
}

describe('habit repository', () => {
  it('creates a habit with the day it was created and reads it back', async () => {
    const { db, ctx, category, values } = await setup();

    const id = await createHabit(
      ctx,
      values('Read 20 pages', {
        description: 'Any book',
        why: 'To learn more',
        reminder: { time: '21:30', days: [1, 3, 5] },
      }),
      '2026-12-10',
    );

    expect(await getHabit(db, id)).toEqual({
      id,
      categoryId: category,
      name: 'Read 20 pages',
      description: 'Any book',
      why: 'To learn more',
      reminderTime: '21:30',
      reminderDays: [1, 3, 5],
      createdOn: '2026-12-10',
      archived: false,
    });
  });

  it('stores no reminder as empty values', async () => {
    const { db, ctx, values } = await setup();

    const id = await createHabit(ctx, values('Walk'), '2026-12-10');

    expect(await getHabit(db, id)).toMatchObject({ reminderTime: null, reminderDays: [] });
    expect(db.raw.prepare('SELECT reminder_time, reminder_days FROM habit').get()).toEqual({
      reminder_time: null,
      reminder_days: null,
    });
  });

  it('updates a habit without changing when it was created or whether it is archived', async () => {
    const { db, ctx, other, values } = await setup();
    const id = await createHabit(ctx, values('Walk', { reminder: { time: '07:00', days: [1] } }), '2026-12-10');
    await setHabitArchived(ctx, id, true);
    ctx.clock.value = '2026-12-17T08:00:00.000Z';

    await updateHabit(ctx, id, values('Walk 30 minutes', { categoryId: other, why: 'Energy', reminder: null }));

    expect(await getHabit(db, id)).toMatchObject({
      name: 'Walk 30 minutes',
      categoryId: other,
      why: 'Energy',
      reminderTime: null,
      reminderDays: [],
      createdOn: '2026-12-10',
      archived: true,
    });
    expect(db.raw.prepare('SELECT updated_at FROM habit').get()).toEqual({ updated_at: '2026-12-17T08:00:00.000Z' });
  });

  it('lists habits by name, hiding archived ones unless asked', async () => {
    const { db, ctx, values } = await setup();
    await createHabit(ctx, values('walk'), '2026-12-10');
    const old = await createHabit(ctx, values('Old habit'), '2026-12-10');
    await createHabit(ctx, values('Read'), '2026-12-10');
    await setHabitArchived(ctx, old, true);

    expect((await listHabits(db)).map((habit) => habit.name)).toEqual(['Read', 'walk']);
    expect((await listHabits(db, { includeArchived: true })).map((habit) => habit.name)).toEqual([
      'Old habit',
      'Read',
      'walk',
    ]);
  });

  it('restores an archived habit', async () => {
    const { db, ctx, values } = await setup();
    const id = await createHabit(ctx, values('Walk'), '2026-12-10');

    await setHabitArchived(ctx, id, true);
    await setHabitArchived(ctx, id, false);

    expect((await getHabit(db, id))?.archived).toBe(false);
  });

  it('refuses a habit in a category that does not exist', async () => {
    const { ctx, values } = await setup();

    await expect(createHabit(ctx, values('Walk', { categoryId: 'missing' }), '2026-12-10')).rejects.toThrow(/FOREIGN KEY/);
  });
});
