import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { ThemeColor } from '@/theme/tokens';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

type Variant = 'primary' | 'secondary' | 'link';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
}

const TEXT_COLOR: Record<Variant, ThemeColor> = {
  primary: 'onPrimary',
  secondary: 'text',
  link: 'primarySoft',
};

export function Button({ title, onPress, variant = 'primary', disabled = false }: ButtonProps) {
  const theme = useTheme();
  const background =
    variant === 'primary' ? theme.primary : variant === 'secondary' ? theme.surfaceRaised : 'transparent';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: background,
          borderColor: variant === 'secondary' ? theme.border : 'transparent',
          opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
        },
      ]}
    >
      <ThemedText type="smallBold" themeColor={TEXT_COLOR[variant]}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: radius.button,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
