import type { MigrationDatabase } from './migrate';

/**
 * Runs `work` in a transaction: commit on success, rollback and rethrow on error.
 * Transactions do not nest, so `work` must not call another inTransaction.
 */
export async function inTransaction<T>(
  db: Pick<MigrationDatabase, 'execAsync'>,
  work: () => Promise<T>,
): Promise<T> {
  await db.execAsync('BEGIN');
  try {
    const result = await work();
    await db.execAsync('COMMIT');
    return result;
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}
