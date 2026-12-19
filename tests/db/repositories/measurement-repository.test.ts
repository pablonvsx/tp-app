import {
  deleteMeasurement,
  getMeasurement,
  listMeasurements,
  saveMeasurement,
} from '@/db/repositories/measurement-repository';
import type { MeasurementValues } from '@/domain/validation';

import { createMigratedContext } from '../../support/test-database';

const blank = {
  neck: null,
  chest: null,
  waist: null,
  abdomen: null,
  hip: null,
  armRight: null,
  armLeft: null,
  forearmRight: null,
  forearmLeft: null,
  thighRight: null,
  thighLeft: null,
  calfRight: null,
  calfLeft: null,
} as const;

const values = (
  date: string,
  weight: number,
  circumferences: Partial<MeasurementValues['circumferences']> = {},
): MeasurementValues => ({
  date,
  weight,
  circumferences: { ...blank, ...circumferences },
  bodyFatReported: null,
  bodyFatSource: null,
});

describe('measurement repository', () => {
  it('saves and reads back every field', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await saveMeasurement(ctx, {
      date: '2026-12-14',
      weight: 76.4,
      circumferences: {
        neck: 38,
        chest: 100,
        waist: 82,
        abdomen: 85.5,
        hip: 98,
        armRight: 33,
        armLeft: 32.5,
        forearmRight: 28,
        forearmLeft: 27.5,
        thighRight: 58,
        thighLeft: 57.5,
        calfRight: 38,
        calfLeft: 37.5,
      },
      bodyFatReported: 18.5,
      bodyFatSource: 'bioimpedance',
    });

    expect(await getMeasurement(db, id)).toEqual({
      id,
      date: '2026-12-14',
      weight: 76.4,
      neck: 38,
      chest: 100,
      waist: 82,
      abdomen: 85.5,
      hip: 98,
      armRight: 33,
      armLeft: 32.5,
      forearmRight: 28,
      forearmLeft: 27.5,
      thighRight: 58,
      thighLeft: 57.5,
      calfRight: 38,
      calfLeft: 37.5,
      bodyFatReported: 18.5,
      bodyFatSource: 'bioimpedance',
    });
  });

  it('stores a weight-only entry with the other values empty', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await saveMeasurement(ctx, values('2026-12-14', 76.4));

    expect(await getMeasurement(db, id)).toMatchObject({
      weight: 76.4,
      waist: null,
      bodyFatReported: null,
      bodyFatSource: null,
    });
  });

  it('lists newest first', async () => {
    const { db, ctx } = await createMigratedContext();
    await saveMeasurement(ctx, values('2026-12-01', 78));
    await saveMeasurement(ctx, values('2026-12-14', 76.4));
    await saveMeasurement(ctx, values('2026-12-08', 77.2));

    expect((await listMeasurements(db)).map((entry) => entry.date)).toEqual([
      '2026-12-14',
      '2026-12-08',
      '2026-12-01',
    ]);
  });

  it('updates an entry in place and moves updated_at', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await saveMeasurement(ctx, values('2026-12-14', 76.4, { waist: 82 }));
    ctx.clock.value = '2026-12-17T08:00:00.000Z';

    const sameId = await saveMeasurement(ctx, values('2026-12-14', 75.9, { waist: null }), id);

    expect(sameId).toBe(id);
    expect(await listMeasurements(db)).toHaveLength(1);
    expect(await getMeasurement(db, id)).toMatchObject({ weight: 75.9, waist: null });
    expect(db.raw.prepare('SELECT updated_at FROM measurement WHERE id = ?').get(id)).toEqual({
      updated_at: '2026-12-17T08:00:00.000Z',
    });
  });

  it('soft deletes: hidden from reads, kept in the table', async () => {
    const { db, ctx } = await createMigratedContext();
    const keep = await saveMeasurement(ctx, values('2026-12-01', 78));
    const remove = await saveMeasurement(ctx, values('2026-12-14', 76.4));
    ctx.clock.value = '2026-12-17T08:00:00.000Z';

    await deleteMeasurement(ctx, remove);

    expect((await listMeasurements(db)).map((entry) => entry.id)).toEqual([keep]);
    expect(await getMeasurement(db, remove)).toBeNull();
    expect(
      db.raw.prepare('SELECT deleted_at, updated_at FROM measurement WHERE id = ?').get(remove),
    ).toEqual({
      deleted_at: '2026-12-17T08:00:00.000Z',
      updated_at: '2026-12-17T08:00:00.000Z',
    });
  });
});
