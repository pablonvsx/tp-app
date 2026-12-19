import { ThemedText } from '@/components/themed-text';
import { formatNutrition } from '@/domain/format';
import type { Nutrition } from '@/domain/types';

interface NutritionSummaryProps {
  nutrition: Nutrition;
  /** What the values refer to, such as "100 g". Shown before the values. */
  per?: string;
}

/** One line with energy and macros, for lists and forms. */
export function NutritionSummary({ nutrition, per }: NutritionSummaryProps) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {per ? `${per} · ` : ''}
      {formatNutrition(nutrition)}
    </ThemedText>
  );
}
