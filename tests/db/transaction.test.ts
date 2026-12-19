import { inTransaction } from '@/db/transaction';

import { createTestDatabase } from '../support/test-database';

describe('inTransaction', () => {
  it('commits when the work succeeds and returns its result', async () => {
    const db = createTestDatabase();
    await db.execAsync('CREATE TABLE t (id TEXT)');

    const result = await inTransaction(db, async () => {
      await db.runAsync("INSERT INTO t (id) VALUES ('a')");
      return 42;
    });

    expect(result).toBe(42);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM t').get()).toEqual({ n: 1 });
  });

  it('rolls back and rethrows when the work fails', async () => {
    const db = createTestDatabase();
    await db.execAsync('CREATE TABLE t (id TEXT)');

    await expect(
      inTransaction(db, async () => {
        await db.runAsync("INSERT INTO t (id) VALUES ('a')");
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM t').get()).toEqual({ n: 0 });
  });
});
