import type { AndroidSymbol } from 'expo-symbols';

import type { HabitState } from '@/domain/types';
import type { ThemeColor } from '@/theme/tokens';

/**
 * The three marks of a habit day and their data colors. Green, red and gray mean this on every
 * screen and are not available to categories.
 */
export const HABIT_STATE_OPTIONS: readonly {
  value: HabitState;
  label: string;
  color: ThemeColor;
  /** Shown on the mark button, where the label is only read aloud. */
  symbol: AndroidSymbol;
}[] = [
  { value: 'done', label: 'Done', color: 'done', symbol: 'arrow_drop_up' },
  { value: 'not_done', label: 'Not done', color: 'notDone', symbol: 'arrow_drop_down' },
  { value: 'neutral', label: 'Neutral', color: 'neutral', symbol: 'remove' },
];

export function habitStateOption(state: HabitState) {
  return HABIT_STATE_OPTIONS.find((option) => option.value === state)!;
}
