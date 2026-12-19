import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { formatKcal } from '@/domain/format';
import { foodNutrition } from '@/domain/nutrition';
import { parseDecimal } from '@/domain/parse-number';
import type { Food } from '@/domain/types';
import { spacing } from '@/theme/tokens';

export interface ItemRow {
  foodId: string;
  /** The raw text of the quantity field. */
  quantity: string;
}

interface ItemRowsProps {
  items: readonly ItemRow[];
  foodsById: ReadonlyMap<string, Food>;
  /** Error text by row position. */
  errors?: Readonly<Record<number, string | undefined>>;
  /**
   * Energy to show for a row. By default it comes from the food's current values; a meal being
   * edited passes the values its items copied when they were logged.
   */
  kcalFor?: (item: ItemRow) => number | null;
  onQuantityChange: (index: number, text: string) => void;
  onRemove: (index: number) => void;
}

/** The foods of a recipe, a meal or a plan, each with an editable quantity and its energy. */
export function ItemRows({
  items,
  foodsById,
  errors = {},
  kcalFor,
  onQuantityChange,
  onRemove,
}: ItemRowsProps) {
  return (
    <View style={styles.list}>
      {items.map((item, index) => {
        const food = foodsById.get(item.foodId);
        const quantity = parseDecimal(item.quantity);
        const kcal = kcalFor
          ? kcalFor(item)
          : food && quantity !== null
            ? foodNutrition(food, quantity).kcal
            : null;
        return (
          <View key={item.foodId} style={styles.row}>
            <View style={styles.header}>
              <ThemedText style={styles.name}>{food?.name ?? 'Unknown food'}</ThemedText>
              <Button title="Remove" variant="link" onPress={() => onRemove(index)} />
            </View>
            <TextField
              label="Quantity"
              unit={food?.unit}
              value={item.quantity}
              onChangeText={(text) => onQuantityChange(index, text)}
              error={errors[index]}
            />
            {kcal !== null ? (
              <ThemedText type="small" themeColor="textSecondary">
                {formatKcal(kcal)} kcal
              </ThemedText>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.three,
  },
  row: {
    gap: spacing.one,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    flexShrink: 1,
  },
});
