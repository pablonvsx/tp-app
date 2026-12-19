import {
  deleteHabitCategory,
  getHabitCategory,
  listHabitCategories,
  saveHabitCategory,
} from '@/db/repositories/habit-category-repository';
import { createHabit, listHabits } from '@/db/repositories/habit-repository';

import { createMigratedContext } from '../../support/test-database';

const category = (name: string, color = 'categorySky', icon: string | null = null) => ({ name, color, icon });
const habit = (name: string, categoryId: string) => ({
  name,
  categoryId,
  description: null,
  why: null,
  reminder: null,
});

describe('habit category repository', () => {
  it('starts with no categories', async () => {
    const { db } = await createMigratedContext();

    expect(await listHabitCategories(db)).toEqual([]);
  });

  it('saves a category and reads it back with its habit count', async () => {
    const { db, ctx } = await createMigratedContext();

    const id = await saveHabitCategory(ctx, category('Health', 'categoryPink', 'favorite'));

    expect(await getHabitCategory(db, id)).toEqual({
      id,
      name: 'Health',
      color: 'categoryPink',
      icon: 'favorite',
      habitCount: 0,
    });
  });

  it('updates a category in place', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await saveHabitCategory(ctx, category('Health'));

    await saveHabitCategory(ctx, category('Wellness', 'categoryGold', null), id);

    expect(await getHabitCategory(db, id)).toMatchObject({ name: 'Wellness', color: 'categoryGold', icon: null });
    expect(await listHabitCategories(db)).toHaveLength(1);
  });

  it('lists categories by name and counts the habits of each, archived ones too', async () => {
    const { db, ctx } = await createMigratedContext();
    const study = await saveHabitCategory(ctx, category('study'));
    const health = await saveHabitCategory(ctx, category('Health'));
    await createHabit(ctx, habit('Read', study), '2026-12-01');
    await createHabit(ctx, habit('Walk', health), '2026-12-01');
    await createHabit(ctx, habit('Stretch', health), '2026-12-01');
    db.raw.prepare("UPDATE habit SET archived = 1 WHERE name = 'Stretch'").run();

    const categories = await listHabitCategories(db);

    expect(categories.map((entry) => [entry.name, entry.habitCount])).toEqual([
      ['Health', 2],
      ['study', 1],
    ]);
  });
});

describe('deleteHabitCategory', () => {
  async function setup() {
    const { db, ctx } = await createMigratedContext();
    const health = await saveHabitCategory(ctx, category('Health'));
    const study = await saveHabitCategory(ctx, category('Study', 'categoryAmber'));
    const walk = await createHabit(ctx, habit('Walk', health), '2026-12-01');
    const stretch = await createHabit(ctx, habit('Stretch', health), '2026-12-01');
    return { db, ctx, health, study, walk, stretch };
  }

  it('deletes a category that has no habits, with a soft delete', async () => {
    const { db, ctx, study } = await setup();

    expect(await deleteHabitCategory(ctx, study)).toBe('deleted');

    expect(await getHabitCategory(db, study)).toBeNull();
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM habit_category WHERE deleted_at IS NOT NULL').get()).toEqual({ n: 1 });
  });

  it('moves the habits to another category before deleting, archived ones included', async () => {
    const { db, ctx, health, study, stretch } = await setup();
    db.raw.prepare('UPDATE habit SET archived = 1 WHERE id = ?').run(stretch);

    expect(await deleteHabitCategory(ctx, health, study)).toBe('deleted');

    const habits = await listHabits(db, { includeArchived: true });
    expect(habits.map((entry) => [entry.name, entry.categoryId])).toEqual([
      ['Stretch', study],
      ['Walk', study],
    ]);
    expect(await getHabitCategory(db, health)).toBeNull();
    expect((await getHabitCategory(db, study))?.habitCount).toBe(2);
  });

  it('refuses to delete a category with habits when there is nowhere to move them', async () => {
    const { db, ctx, health } = await setup();

    expect(await deleteHabitCategory(ctx, health)).toBe('needs-target');

    expect(await getHabitCategory(db, health)).not.toBeNull();
  });

  it('refuses a target that is the same category, missing or already deleted, and changes nothing', async () => {
    const { db, ctx, health, study, walk } = await setup();
    await deleteHabitCategory(ctx, study);

    expect(await deleteHabitCategory(ctx, health, health)).toBe('bad-target');
    expect(await deleteHabitCategory(ctx, health, 'missing')).toBe('bad-target');
    expect(await deleteHabitCategory(ctx, health, study)).toBe('bad-target');

    expect(await getHabitCategory(db, health)).not.toBeNull();
    expect((await listHabits(db)).find((entry) => entry.id === walk)?.categoryId).toBe(health);
  });
});
