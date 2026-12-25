import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** A shorter and narrower chip, for groups with many options. */
  compact?: boolean;
}

export function Chip({ label, selected, onPress, compact = false }: ChipProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      // Keeps the touch area of a compact chip as tall as a regular one.
      hitSlop={compact ? spacing.one : undefined}
      style={[
        styles.chip,
        compact ? styles.compact : null,
        {
          backgroundColor: selected ? theme.primary : theme.surfaceRaised,
          borderColor: selected ? theme.primary : theme.border,
        },
      ]}
    >
      <ThemedText type="small" themeColor={selected ? 'onPrimary' : 'text'}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

interface Option<T extends string> {
  value: T;
  label: string;
}

/** One choice out of several. */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  compact,
}: {
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  compact?: boolean;
}) {
  return (
    <View style={styles.group}>
      {options.map((option) => (
        <Chip
          key={option.value}
          label={option.label}
          selected={option.value === value}
          onPress={() => onChange(option.value)}
          compact={compact}
        />
      ))}
    </View>
  );
}

/** Any number of choices. */
export function MultiChipGroup<T extends string>({
  options,
  values,
  onChange,
}: {
  options: readonly Option<T>[];
  values: readonly T[];
  onChange: (values: T[]) => void;
}) {
  return (
    <View style={styles.group}>
      {options.map((option) => {
        const selected = values.includes(option.value);
        return (
          <Chip
            key={option.value}
            label={option.label}
            selected={selected}
            onPress={() =>
              onChange(
                selected ? values.filter((value) => value !== option.value) : [...values, option.value],
              )
            }
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: {
    minHeight: 32,
    paddingHorizontal: spacing.two + spacing.one,
  },
  group: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.two,
  },
});
