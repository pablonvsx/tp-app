import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';

import { todayIso } from '@/components/local-date';
import { isValidIsoDate } from '@/domain/dates';
import type { IsoDate } from '@/domain/types';

/**
 * Lets a tab be opened on a given day, with a `date` param. The param is used once and cleared,
 * so the tab keeps working as usual afterwards and the same day can be asked for again.
 */
export function useDateParam(onDate: (date: IsoDate) => void): void {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const router = useRouter();
  const handled = useRef<string | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      if (date === undefined) {
        handled.current = undefined;
        return;
      }
      if (handled.current === date) return;
      handled.current = date;
      if (isValidIsoDate(date) && date <= todayIso()) onDate(date);
      router.setParams({ date: undefined });
    }, [date, onDate, router]),
  );
}
