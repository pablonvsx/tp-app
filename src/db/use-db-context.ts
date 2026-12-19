import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import type { DbContext, Queryable, SqlValue } from './database-types';
import { newId } from './ids';

function toQueryable(db: SQLiteDatabase): Queryable {
  return {
    execAsync: (sql) => db.execAsync(sql),
    runAsync: (sql, params = []) => db.runAsync(sql, params),
    getFirstAsync: <T>(sql: string, params: SqlValue[] = []) => db.getFirstAsync<T>(sql, params),
    getAllAsync: <T>(sql: string, params: SqlValue[] = []) => db.getAllAsync<T>(sql, params),
  };
}

/** Database access for screens: the open database, real ids and the real clock. */
export function useDbContext(): DbContext {
  const db = useSQLiteContext();
  return useMemo(
    () => ({ db: toQueryable(db), newId, now: () => new Date().toISOString() }),
    [db],
  );
}

export interface QueryState<T> {
  data: T | null;
  error: string | null;
  /** Loads again, for example after a save. */
  reload: () => void;
}

/**
 * Runs `load` every time the screen gains focus, so lists are fresh after returning from a form,
 * and again when the app comes back from the background.
 */
export function useScreenQuery<T>(load: (ctx: DbContext) => Promise<T>): QueryState<T> {
  const ctx = useDbContext();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      load(ctx)
        .then((result) => {
          if (active) {
            setData(result);
            setError(null);
          }
        })
        .catch((cause: unknown) => {
          if (active) setError(String(cause));
        });
      return () => {
        active = false;
      };
      // `load` is a fresh function on every render; reloading is driven by focus and `version`.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ctx, version]),
  );

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  // Coming back from the background can be a new day.
  useFocusEffect(
    useCallback(() => {
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') reload();
      });
      return () => subscription.remove();
    }, [reload]),
  );

  return { data, error, reload };
}
