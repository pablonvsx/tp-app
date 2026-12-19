import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { addDays, formatDisplayDate } from '@/domain/dates';
import type { IsoDate } from '@/domain/types';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface DayNavigatorProps {
  date: IsoDate;
  today: IsoDate;
  onChange: (date: IsoDate) => void;
}

/** The day being viewed, with arrows to the previous and next day. Stops at today. */
export function DayNavigator({ date, today, onChange }: DayNavigatorProps) {
  const theme = useTheme();
  const caption = date === today ? 'Today' : date === addDays(today, -1) ? 'Yesterday' : null;
  const atToday = date >= today;

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous day"
        onPress={() => onChange(addDays(date, -1))}
        hitSlop={spacing.two}
      >
        <SymbolView name={{ android: 'chevron_left' }} size={28} tintColor={theme.text} />
      </Pressable>
      <View style={styles.title}>
        {caption ? (
          <ThemedText type="small" themeColor="textSecondary">
            {caption}
          </ThemedText>
        ) : null}
        <ThemedText type="subtitle">{formatDisplayDate(date)}</ThemedText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next day"
        disabled={atToday}
        onPress={() => onChange(addDays(date, 1))}
        hitSlop={spacing.two}
      >
        <SymbolView
          name={{ android: 'chevron_right' }}
          size={28}
          tintColor={atToday ? theme.border : theme.text}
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
  title: {
    alignItems: 'center',
  },
});
