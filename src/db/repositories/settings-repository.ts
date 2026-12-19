import type { DbContext, Queryable } from '../database-types';
import type { IsoDate } from '@/domain/types';

export interface Settings {
  marginKcal: number;
  theme: 'light' | 'dark' | 'system';
  suggestionAnsweredOn: IsoDate | null;
  firstUseDismissedOn: IsoDate | null;
}

interface SettingsRow {
  margin_kcal: number;
  theme: Settings['theme'];
  suggestion_answered_on: string | null;
  first_use_dismissed_on: string | null;
}

/** The single settings row, created by migration 001. */
export async function getSettings(db: Queryable): Promise<Settings> {
  const row = await db.getFirstAsync<SettingsRow>(
    `SELECT margin_kcal, theme, suggestion_answered_on, first_use_dismissed_on
     FROM settings WHERE deleted_at IS NULL LIMIT 1`,
  );
  if (!row) throw new Error('Settings row is missing');

  return {
    marginKcal: row.margin_kcal,
    theme: row.theme,
    suggestionAnsweredOn: row.suggestion_answered_on,
    firstUseDismissedOn: row.first_use_dismissed_on,
  };
}

/** "Skip for now" on the first use screen. */
export async function dismissFirstUse(ctx: DbContext, today: IsoDate): Promise<void> {
  await ctx.db.runAsync(
    'UPDATE settings SET first_use_dismissed_on = ?, updated_at = ? WHERE deleted_at IS NULL',
    [today, ctx.now()],
  );
}

/** The margin around the expenditure that still counts as a balanced day. */
export async function setMarginKcal(ctx: DbContext, marginKcal: number): Promise<void> {
  await ctx.db.runAsync(
    'UPDATE settings SET margin_kcal = ?, updated_at = ? WHERE deleted_at IS NULL',
    [marginKcal, ctx.now()],
  );
}

/** When the last factor suggestion was answered: the next one waits from this date. */
export async function setSuggestionAnswered(ctx: DbContext, today: IsoDate): Promise<void> {
  await ctx.db.runAsync(
    'UPDATE settings SET suggestion_answered_on = ?, updated_at = ? WHERE deleted_at IS NULL',
    [today, ctx.now()],
  );
}

export async function setTheme(ctx: DbContext, theme: Settings['theme']): Promise<void> {
  await ctx.db.runAsync('UPDATE settings SET theme = ?, updated_at = ? WHERE deleted_at IS NULL', [
    theme,
    ctx.now(),
  ]);
}
