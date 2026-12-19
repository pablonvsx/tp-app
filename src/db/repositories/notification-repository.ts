import type { DbContext, Queryable } from '../database-types';
import {
  MISSING_ITEMS,
  type MissingItem,
  type NotificationSetting,
  type NotificationType,
} from '@/domain/notifications';
import { parseReminderDays, serializeReminderDays } from '@/domain/reminder-days';

interface NotificationRow {
  id: string;
  type: NotificationType;
  time: string;
  days: string;
  items: string | null;
  enabled: number;
}

const parseItems = (text: string | null): MissingItem[] => {
  const stored = (text ?? '').split(',');
  return MISSING_ITEMS.filter((item) => stored.includes(item));
};

const toSetting = (row: NotificationRow): NotificationSetting => ({
  id: row.id,
  type: row.type,
  time: row.time,
  days: parseReminderDays(row.days),
  items: parseItems(row.items),
  enabled: row.enabled === 1,
});

/** The saved settings, one per type and time. */
export async function listNotifications(db: Queryable): Promise<NotificationSetting[]> {
  const rows = await db.getAllAsync<NotificationRow>(
    `SELECT id, type, time, days, items, enabled FROM notification
     WHERE deleted_at IS NULL ORDER BY type, time, rowid`,
  );
  return rows.map(toSetting);
}

/** Creates the row of a setting that has no id yet, or updates it. Returns its id. */
export async function saveNotification(
  ctx: DbContext,
  setting: NotificationSetting,
): Promise<string> {
  const now = ctx.now();
  const days = serializeReminderDays(setting.days);
  const items = setting.items.length === 0 ? null : setting.items.join(',');
  const enabled = setting.enabled ? 1 : 0;

  if (setting.id !== null) {
    await ctx.db.runAsync(
      `UPDATE notification SET type = ?, time = ?, days = ?, items = ?, enabled = ?, updated_at = ?
       WHERE id = ?`,
      [setting.type, setting.time, days, items, enabled, now, setting.id],
    );
    return setting.id;
  }

  const id = ctx.newId();
  await ctx.db.runAsync(
    `INSERT INTO notification (id, updated_at, type, time, days, items, enabled)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, now, setting.type, setting.time, days, items, enabled],
  );
  return id;
}

/** Soft delete: the row stays for merging on import. */
export async function deleteNotification(ctx: DbContext, id: string): Promise<void> {
  const now = ctx.now();
  await ctx.db.runAsync('UPDATE notification SET deleted_at = ?, updated_at = ? WHERE id = ?', [
    now,
    now,
    id,
  ]);
}
