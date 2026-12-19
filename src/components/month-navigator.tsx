import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { addMonths, formatMonth } from '@/domain/dates';
import type { YearMonth } from '@/domain/types';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface MonthNavigatorProps {
  month: YearMonth;
  /** The latest month that can be shown, usually the current one. */
  lastMonth: YearMonth;
  onChange: (month: YearMonth) => void;
}

/** The month being viewed, with arrows to the previous and next month. Stops at `lastMonth`. */
export function MonthNavigator({ month, lastMonth, onChange }: MonthNavigatorProps) {
  const theme = useTheme();
  const atLast = month >= lastMonth;

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous month"
        onPress={() => onChange(addMonths(month, -1))}
        hitSlop={spacing.two}
      >
        <SymbolView name={{ android: 'chevron_left' }} size={28} tintColor={theme.text} />
      </Pressable>
      <ThemedText type="subtitle">{formatMonth(month)}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next month"
        disabled={atLast}
        onPress={() => onChange(addMonths(month, 1))}
        hitSlop={spacing.two}
      >
        <SymbolView
          name={{ android: 'chevron_right' }}
          size={28}
          tintColor={atLast ? theme.border : theme.text}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
