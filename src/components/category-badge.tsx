import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { isCategoryIcon } from '@/domain/category-options';
import type { ThemeColors } from '@/theme/tokens';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

/** The theme color of a category. A stored name that is not a token falls back to `neutral`. */
export function categoryColor(theme: ThemeColors, color: string): string {
  return color in theme ? theme[color as keyof ThemeColors] : theme.neutral;
}

interface CategoryBadgeProps {
  color: string;
  /** A name from CATEGORY_ICONS, or null for a plain dot. */
  icon: string | null;
  size?: number;
}

/** A circle in the color of a category, with its icon on top when it has one. */
export function CategoryBadge({ color, icon, size = 32 }: CategoryBadgeProps) {
  const theme = useTheme();

  return (
    <View
      accessibilityElementsHidden
      style={[
        styles.badge,
        { width: size, height: size, backgroundColor: categoryColor(theme, color) },
      ]}
    >
      {isCategoryIcon(icon) ? (
        <SymbolView
          name={{ android: icon }}
          size={size * 0.6}
          tintColor={theme.background}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
