import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { CATEGORY_ICONS } from '@/domain/category-options';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface CategoryIconPickerProps {
  value: string | null;
  onChange: (icon: string | null) => void;
}

/** "No icon" and the short fixed list of icons a category can have. */
export function CategoryIconPicker({ value, onChange }: CategoryIconPickerProps) {
  const theme = useTheme();

  return (
    <View style={styles.group}>
      <Chip label="No icon" selected={value === null} onPress={() => onChange(null)} />
      {CATEGORY_ICONS.map((icon) => {
        const selected = icon === value;
        return (
          <Pressable
            key={icon}
            accessibilityRole="button"
            accessibilityLabel={icon.replace(/_/g, ' ')}
            accessibilityState={{ selected }}
            onPress={() => onChange(icon)}
            style={[
              styles.icon,
              {
                backgroundColor: selected ? theme.primary : theme.surfaceRaised,
                borderColor: selected ? theme.primary : theme.border,
              },
            ]}
          >
            <SymbolView
              name={{ android: icon }}
              size={22}
              tintColor={selected ? theme.onPrimary : theme.text}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.two,
    alignItems: 'center',
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
