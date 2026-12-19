import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { ThemeColor } from '@/theme/tokens';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export interface LegendItem {
  label: string;
  color: ThemeColor;
  /** Drawn as an outline instead of a filled dot. */
  outline?: boolean;
}

export function ChartLegend({ items }: { items: readonly LegendItem[] }) {
  const theme = useTheme();

  return (
    <View style={styles.legend}>
      {items.map((item) => (
        <View key={item.label} style={styles.item}>
          <View
            style={[
              styles.dot,
              item.outline
                ? { borderWidth: 1, borderColor: theme[item.color] }
                : { backgroundColor: theme[item.color] },
            ]}
          />
          <ThemedText type="small" themeColor="textSecondary">
            {item.label}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.three,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.one,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
  },
});
