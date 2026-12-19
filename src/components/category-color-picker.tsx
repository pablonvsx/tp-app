import { Pressable, StyleSheet, View } from 'react-native';

import { categoryColor } from '@/components/category-badge';
import { CATEGORY_COLORS } from '@/domain/category-options';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface CategoryColorPickerProps {
  value: string | null;
  onChange: (color: string) => void;
}

/** "categoryViolet" read as "Violet", for screen readers. */
const colorLabel = (color: string) => color.replace(/^category/, '');

/** The ten category colors as circles. Green, red and gray are not among them. */
export function CategoryColorPicker({ value, onChange }: CategoryColorPickerProps) {
  const theme = useTheme();

  return (
    <View style={styles.group}>
      {CATEGORY_COLORS.map((color) => {
        const selected = color === value;
        return (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityLabel={colorLabel(color)}
            accessibilityState={{ selected }}
            onPress={() => onChange(color)}
            style={[
              styles.circle,
              {
                backgroundColor: categoryColor(theme, color),
                borderColor: selected ? theme.text : 'transparent',
              },
            ]}
          />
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
  },
  circle: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    borderWidth: 3,
  },
});
