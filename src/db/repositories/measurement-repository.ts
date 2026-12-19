import type { DbContext, Queryable, SqlValue } from '../database-types';
import {
  CIRCUMFERENCE_KEYS,
  type BodyFatSource,
  type CircumferenceKey,
  type Measurement,
} from '@/domain/types';
import type { MeasurementValues } from '@/domain/validation';

// armRight -> arm_right
const column = (key: CircumferenceKey) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

const CIRCUMFERENCE_COLUMNS = CIRCUMFERENCE_KEYS.map(column);
const COLUMNS = [
  'id',
  'date',
  'weight',
  ...CIRCUMFERENCE_COLUMNS,
  'body_fat_reported',
  'body_fat_source',
];

type MeasurementRow = Record<string, string | number | null>;

function toMeasurement(row: MeasurementRow): Measurement {
  const circumferences = Object.fromEntries(
    CIRCUMFERENCE_KEYS.map((key) => [key, row[column(key)] as number | null]),
  ) as Record<CircumferenceKey, number | null>;

  return {
    id: row.id as string,
    date: row.date as string,
    weight: row.weight as number,
    ...circumferences,
    bodyFatReported: row.body_fat_reported as number | null,
    bodyFatSource: row.body_fat_source as BodyFatSource | null,
  };
}

function toParams(id: string, values: MeasurementValues): SqlValue[] {
  return [
    id,
    values.date,
    values.weight,
    ...CIRCUMFERENCE_KEYS.map((key) => values.circumferences[key]),
    values.bodyFatReported,
    values.bodyFatSource,
  ];
}

/** Newest first. */
export async function listMeasurements(db: Queryable): Promise<Measurement[]> {
  const rows = await db.getAllAsync<MeasurementRow>(
    `SELECT ${COLUMNS.join(', ')} FROM measurement WHERE deleted_at IS NULL
     ORDER BY date DESC, updated_at DESC`,
  );
  return rows.map(toMeasurement);
}

export async function getMeasurement(db: Queryable, id: string): Promise<Measurement | null> {
  const row = await db.getFirstAsync<MeasurementRow>(
    `SELECT ${COLUMNS.join(', ')} FROM measurement WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );
  return row ? toMeasurement(row) : null;
}

/** Creates a measurement, or updates the one with `id`. Returns the saved id. */
export async function saveMeasurement(
  ctx: DbContext,
  values: MeasurementValues,
  id?: string,
): Promise<string> {
  const now = ctx.now();

  if (id !== undefined) {
    const assignments = COLUMNS.slice(1).map((name) => `${name} = ?`).join(', ');
    const [, ...params] = toParams(id, values);
    await ctx.db.runAsync(`UPDATE measurement SET ${assignments}, updated_at = ? WHERE id = ?`, [
      ...params,
      now,
      id,
    ]);
    return id;
  }

  const newId = ctx.newId();
  await ctx.db.runAsync(
    `INSERT INTO measurement (${COLUMNS.join(', ')}, updated_at)
     VALUES (${[...COLUMNS, 'updated_at'].map(() => '?').join(', ')})`,
    [...toParams(newId, values), now],
  );
  return newId;
}

/** Soft delete: the row stays for merging on import. */
export async function deleteMeasurement(ctx: DbContext, id: string): Promise<void> {
  const now = ctx.now();
  await ctx.db.runAsync('UPDATE measurement SET deleted_at = ?, updated_at = ? WHERE id = ?', [
    now,
    now,
    id,
  ]);
}
