import { exportBackup, importBackup, readBackup } from '@/db/repositories/backup-repository';
import {
  deleteNotification,
  listNotifications,
  saveNotification,
} from '@/db/repositories/notification-repository';
import { DEFAULT_NOTIFICATIONS, type NotificationSetting } from '@/domain/notifications';

import { createMigratedContext } from '../../support/test-database';

const missing: NotificationSetting = {
  id: null,
  type: 'missing',
  time: '15:00',
  days: [0, 1, 2, 3, 4, 5, 6],
  items: ['kcal', 'water'],
  enabled: true,
};

describe('notification repository', () => {
  it('has nothing saved at first', async () => {
    const { db } = await createMigratedContext();

    expect(await listNotifications(db)).toEqual([]);
  });

  it('saves a setting and reads it back, then updates it in place', async () => {
    const { db, ctx } = await createMigratedContext();

    const id = await saveNotification(ctx, missing);
    expect(await listNotifications(db)).toEqual([{ ...missing, id }]);

    await saveNotification(ctx, { ...missing, id, time: '16:30', enabled: false, items: ['fat'] });
    expect(await listNotifications(db)).toEqual([
      { ...missing, id, time: '16:30', enabled: false, items: ['fat'] },
    ]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM notification').get()).toEqual({ n: 1 });
  });

  it('keeps every default readable after saving', async () => {
    const { db, ctx } = await createMigratedContext();
    for (const setting of DEFAULT_NOTIFICATIONS) await saveNotification(ctx, setting);

    const saved = await listNotifications(db);

    expect(saved).toHaveLength(DEFAULT_NOTIFICATIONS.length);
    expect(saved.find((entry) => entry.type === 'measurement')?.days).toEqual([0]);
    expect(saved.find((entry) => entry.type === 'morning_summary')?.items).toEqual([]);
  });

  it('deletes with a soft delete', async () => {
    const { db, ctx } = await createMigratedContext();
    const id = await saveNotification(ctx, missing);

    await deleteNotification(ctx, id);

    expect(await listNotifications(db)).toEqual([]);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM notification').get()).toEqual({ n: 1 });
  });

  it('keeps one reminder per type and time when merging two phones', async () => {
    const source = await createMigratedContext();
    const target = await createMigratedContext();
    source.ctx.newId = () => 'from-source';
    target.ctx.newId = () => 'from-target';
    source.ctx.clock.value = '2026-12-18T12:00:00.000Z';
    await saveNotification(source.ctx, { ...missing, items: ['protein'] });
    await saveNotification(target.ctx, missing);

    const backup = readBackup(await exportBackup(source.db, source.ctx.clock.value));
    if (!backup.ok) throw new Error(backup.errors.file);
    await importBackup(target.ctx, backup.value, 'merge');

    expect(await listNotifications(target.db)).toEqual([
      { ...missing, id: 'from-source', items: ['protein'] },
    ]);
  });
});
