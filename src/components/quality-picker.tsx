import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { MealQuality } from '@/domain/types';
import type { ThemeColor } from '@/theme/tokens';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** Data colors: good, attention and bad keep the same meaning as done, attention and not done. */
export const QUALITY_OPTIONS: readonly { value: MealQuality; label: string; color: ThemeColor }[] = [
  { value: 'good', label: 'Good', color: 'done' },
  { value: 'attention', label: 'Attention', color: 'attention' },
  { value: 'bad', label: 'Bad', color: 'notDone' },
];

interface QualityPickerProps {
  value: MealQuality | null;
  onChange: (value: MealQuality | null) => void;
}

/** Good, attention or bad. Tapping the chosen one again clears it. */
export function QualityPicker({ value, onChange }: QualityPickerProps) {
  const theme = useTheme();

  return (
    <View style={styles.group}>
      {QUALITY_OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(selected ? null : option.value)}
            style={[
              styles.option,
              {
                backgroundColor: theme.surfaceRaised,
                borderColor: selected ? theme[option.color] : theme.border,
                borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
              },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: theme[option.color] }]} />
            <ThemedText type="small">{option.label}</ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The quality of a meal in a list: a colored dot and its name. */
export function QualityBadge({ quality }: { quality: MealQuality }) {
  const theme = useTheme();
  const option = QUALITY_OPTIONS.find((candidate) => candidate.value === quality)!;

  return (
    <View style={styles.badge}>
      <View style={[styles.dot, { backgroundColor: theme[option.color] }]} />
      <ThemedText type="small" themeColor="textSecondary">
        {option.label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.two,
  },
  option: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
    borderRadius: radius.full,
    paddingHorizontal: spacing.three,
  },
  badge: {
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
