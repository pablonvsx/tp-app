export interface BackupTable {
  name: string;
  /** The column that identifies a row: `id` everywhere, `date` in `day`. */
  key: 'id' | 'date';
  /**
   * Columns that must be unique among live rows besides the id. Two phones can each create a row
   * for the same thing with different ids, and a merge keeps only the latest of them.
   */
  naturalKey?: readonly string[];
}

/**
 * Every table of the database, parents before children, so rows can be inserted in this order
 * and deleted in the reverse order without breaking a foreign key. A test checks that this list
 * matches the tables the migrations create, so a new table cannot be left out of the backup.
 */
export const BACKUP_TABLES: readonly BackupTable[] = [
  { name: 'food', key: 'id' },
  { name: 'recipe_ingredient', key: 'id' },
  { name: 'meal_type', key: 'id' },
  { name: 'meal', key: 'id' },
  { name: 'meal_item', key: 'id' },
  { name: 'day', key: 'date' },
  { name: 'plan', key: 'id' },
  { name: 'plan_item', key: 'id' },
  { name: 'saved_meal', key: 'id' },
  { name: 'saved_meal_item', key: 'id' },
  { name: 'profile', key: 'id' },
  { name: 'activity_factor', key: 'id' },
  { name: 'measurement', key: 'id' },
  { name: 'water_log', key: 'id' },
  { name: 'workout', key: 'id' },
  { name: 'workout_log', key: 'id' },
  { name: 'stretch_routine', key: 'id' },
  { name: 'stretch_log', key: 'id' },
  { name: 'habit_category', key: 'id' },
  { name: 'habit', key: 'id' },
  { name: 'habit_check', key: 'id', naturalKey: ['habit_id', 'date'] },
  { name: 'notification', key: 'id', naturalKey: ['type', 'time'] },
  { name: 'settings', key: 'id' },
];

export const BACKUP_TABLE_NAMES: readonly string[] = BACKUP_TABLES.map((table) => table.name);

export function backupTable(name: string): BackupTable | undefined {
  return BACKUP_TABLES.find((table) => table.name === name);
}
