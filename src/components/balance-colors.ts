import type { BalanceKind } from '@/domain/balance';
import type { ThemeColor } from '@/theme/tokens';

/** Data colors of the calorie balance. "Excess" is the word on screen for a surplus. */
export const BALANCE_OPTIONS: readonly { kind: BalanceKind; label: string; color: ThemeColor }[] = [
  { kind: 'deficit', label: 'Deficit', color: 'deficit' },
  { kind: 'balanced', label: 'Balanced', color: 'done' },
  { kind: 'surplus', label: 'Excess', color: 'surplus' },
];

export function balanceColor(kind: BalanceKind): ThemeColor {
  return BALANCE_OPTIONS.find((option) => option.kind === kind)!.color;
}
