import {
  deleteWorkoutLog,
  getWorkout,
  getWorkoutLog,
  listWorkoutLogs,
  listWorkouts,
  saveWorkout,
  saveWorkoutLog,
  setWorkoutArchived,
} from '@/db/repositories/workout-repository';
import type { WorkoutLogValues, WorkoutValues } from '@/domain/validation-routine';

import { createMigratedContext } from '../../support/test-database';

const strength = (name: string): WorkoutValues => ({ name, type: 'strength', cardioMode: null, note: null });
const run = (name: string): WorkoutValues => ({ name, type: 'cardio', cardioMode: 'running', note: 'Park' });
const log = (date: string, durationMin: number, distanceKm: number | null = null): WorkoutLogValues => ({
  date,
  durationMin,
  distanceKm,
  note: null,
  activeKcal: null,
  effort: null,
});

describe('workouts', () => {
  it('saves and reads back a workout, including the cardio mode and note', async () => {
    const { db, ctx } = await createMigratedContext();

    const id = await saveWorkout(ctx, run('Morning run'));

    expect(await getWorkout(db, id)).toEqual({
      id,
      name: 'Morning run',
      type: 'cardio',
      cardioMode: 'running',
      note: 'Park',
      archived: false,
    });
  });

  it('updates a workout in place', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await saveWorkout(ctx, strength('Strength A'));
    ctx.clock.value = '2026-12-17T08:00:00.000Z';

    await saveWorkout(ctx, run('Strength A, now cardio'), id);

    expect(await getWorkout(db, id)).toMatchObject({ name: 'Strength A, now cardio', type: 'cardio', cardioMode: 'running' });
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM workout').get()).toEqual({ n: 1 });
    expect(db.raw.prepare('SELECT updated_at FROM workout').get()).toEqual({ updated_at: '2026-12-17T08:00:00.000Z' });
  });

  it('lists workouts by name, hiding archived ones unless asked', async () => {
    const { db, ctx } = await createMigratedContext();
    await saveWorkout(ctx, strength('strength b'));
    const old = await saveWorkout(ctx, strength('Old routine'));
    await saveWorkout(ctx, strength('Abs'));
    await setWorkoutArchived(ctx, old, true);

    expect((await listWorkouts(db)).map((workout) => workout.name)).toEqual(['Abs', 'strength b']);
    expect((await listWorkouts(db, { includeArchived: true })).map((workout) => workout.name)).toEqual([
      'Abs',
      'Old routine',
      'strength b',
    ]);
  });

  it('archives and restores a workout without losing its logs', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await saveWorkout(ctx, strength('Strength A'));
    await saveWorkoutLog(ctx, id, log('2026-12-13', 55));

    await setWorkoutArchived(ctx, id, true);
    expect((await getWorkout(db, id))?.archived).toBe(true);
    expect(await listWorkoutLogs(db, { from: '2026-12-01', to: '2026-12-31' })).toHaveLength(1);

    await setWorkoutArchived(ctx, id, false);
    expect((await getWorkout(db, id))?.archived).toBe(false);
  });
});

describe('workout logs', () => {
  it('saves a log and reads it back', async () => {
    const { db, ctx } = await createMigratedContext();
    const workout = await saveWorkout(ctx, run('Run'));

    const id = await saveWorkoutLog(ctx, workout, { date: '2026-12-11', durationMin: 32, distanceKm: 5, note: 'Felt good', activeKcal: null, effort: null });

    expect(await getWorkoutLog(db, id)).toEqual({
      id,
      workoutId: workout,
      date: '2026-12-11',
      durationMin: 32,
      distanceKm: 5,
      note: 'Felt good',
      activeKcal: null,
      effort: null,
    });
  });

  it('keeps reported calories and effort, and clears them on edit', async () => {
    const { db, ctx } = await createMigratedContext();
    const workout = await saveWorkout(ctx, strength('A'));
    const id = await saveWorkoutLog(ctx, workout, {
      ...log('2026-12-13', 55),
      activeKcal: 310,
      effort: 'vigorous',
    });
    expect(await getWorkoutLog(db, id)).toMatchObject({ activeKcal: 310, effort: 'vigorous' });

    await saveWorkoutLog(ctx, workout, log('2026-12-13', 55), id);

    expect(await getWorkoutLog(db, id)).toMatchObject({ activeKcal: null, effort: null });
  });

  it('lists the logs of a range, latest first, including the end dates and more than one a day', async () => {
    const { db, ctx } = await createMigratedContext();
    const a = await saveWorkout(ctx, strength('A'));
    const b = await saveWorkout(ctx, run('B'));
    await saveWorkoutLog(ctx, a, log('2026-11-30', 40));
    await saveWorkoutLog(ctx, a, log('2026-12-01', 50));
    await saveWorkoutLog(ctx, b, log('2026-12-13', 30, 5));
    await saveWorkoutLog(ctx, a, log('2026-12-13', 55));
    await saveWorkoutLog(ctx, a, log('2026-12-31', 45));
    await saveWorkoutLog(ctx, a, log('2027-01-01', 45));

    const logs = await listWorkoutLogs(db, { from: '2026-12-01', to: '2026-12-31' });

    expect(logs.map((entry) => [entry.date, entry.durationMin])).toEqual([
      ['2026-12-31', 45],
      ['2026-12-13', 55],
      ['2026-12-13', 30],
      ['2026-12-01', 50],
    ]);
  });

  it('edits a log and keeps its workout', async () => {
    const { db, ctx } = await createMigratedContext();
    const workout = await saveWorkout(ctx, run('Run'));
    const other = await saveWorkout(ctx, strength('Other'));
    const id = await saveWorkoutLog(ctx, workout, log('2026-12-11', 30, 4));

    await saveWorkoutLog(ctx, other, { date: '2026-12-10', durationMin: 35, distanceKm: 5.5, note: 'Edited', activeKcal: null, effort: null }, id);

    expect(await getWorkoutLog(db, id)).toMatchObject({
      workoutId: workout,
      date: '2026-12-10',
      durationMin: 35,
      distanceKm: 5.5,
      note: 'Edited',
    });
  });

  it('deletes a log with a soft delete', async () => {
    const { db, ctx } = await createMigratedContext();
    const workout = await saveWorkout(ctx, strength('A'));
    const id = await saveWorkoutLog(ctx, workout, log('2026-12-13', 55));

    await deleteWorkoutLog(ctx, id);

    expect(await getWorkoutLog(db, id)).toBeNull();
    expect(await listWorkoutLogs(db, { from: '2026-12-01', to: '2026-12-31' })).toEqual([]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM workout_log WHERE deleted_at IS NOT NULL').get()).toEqual({ n: 1 });
  });

  it('refuses a log for a workout that does not exist', async () => {
    const { ctx } = await createMigratedContext();

    await expect(saveWorkoutLog(ctx, 'missing', log('2026-12-13', 55))).rejects.toThrow(/FOREIGN KEY/);
  });
});
