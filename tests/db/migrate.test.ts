import { migrate, type Migration } from '@/db/migrate';
import { migrations } from '@/db/migrations';

import { createTestDatabase } from '../support/test-database';

const userVersion = (db: ReturnType<typeof createTestDatabase>) =>
  (db.raw.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;

const tableExists = (db: ReturnType<typeof createTestDatabase>, name: string) =>
  db.raw.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) !==
  undefined;

const first: Migration = { version: 1, name: '001-first', sql: 'CREATE TABLE one (id TEXT);' };
const second: Migration = { version: 2, name: '002-second', sql: 'CREATE TABLE two (id TEXT);' };

describe('migrate', () => {
  it('takes an empty database to the latest version', async () => {
    const db = createTestDatabase();

    const version = await migrate(db, migrations);

    expect(version).toBe(migrations.length);
    expect(userVersion(db)).toBe(migrations.length);
  });

  it('is a no-op when the database is already up to date', async () => {
    const db = createTestDatabase();
    await migrate(db, migrations);

    await expect(migrate(db, migrations)).resolves.toBe(migrations.length);
    expect(userVersion(db)).toBe(migrations.length);
  });

  it('applies only the migrations newer than the current version', async () => {
    const db = createTestDatabase();
    await migrate(db, [first]);
    db.raw.exec('INSERT INTO one (id) VALUES (\'kept\')');

    await migrate(db, [first, second]);

    expect(userVersion(db)).toBe(2);
    expect(tableExists(db, 'two')).toBe(true);
    expect(db.raw.prepare('SELECT id FROM one').all()).toEqual([{ id: 'kept' }]);
  });

  it('rolls back a failing migration and keeps the previous version', async () => {
    const db = createTestDatabase();
    const broken: Migration = {
      version: 2,
      name: '002-broken',
      sql: 'CREATE TABLE half_done (id TEXT); THIS IS NOT SQL;',
    };

    await expect(migrate(db, [first, broken])).rejects.toThrow();

    expect(userVersion(db)).toBe(1);
    expect(tableExists(db, 'one')).toBe(true);
    expect(tableExists(db, 'half_done')).toBe(false);
  });

  it('refuses a database newer than the app', async () => {
    const db = createTestDatabase();
    await migrate(db, [first, second]);

    await expect(migrate(db, [first])).rejects.toThrow(/newer than this app supports/);
    expect(userVersion(db)).toBe(2);
  });

  it('rejects migrations whose versions are not sequential from 1', async () => {
    const db = createTestDatabase();

    await expect(migrate(db, [second])).rejects.toThrow(/expected 1/);
    expect(userVersion(db)).toBe(0);
  });

  it('keeps the real migration list sequential', () => {
    expect(migrations.map((migration) => migration.version)).toEqual(
      migrations.map((_, index) => index + 1),
    );
  });
});
