import { StyleSheet, Text, type TextProps } from 'react-native';

import { fontFamily, type ThemeColor } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'subtitle' | 'small' | 'smallBold';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  small: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    lineHeight: 20,
  },
  smallBold: {
    fontFamily: fontFamily.bodyStrong,
    fontSize: 14,
    lineHeight: 20,
  },
  default: {
    fontFamily: fontFamily.body,
    fontSize: 16,
    lineHeight: 24,
  },
  title: {
    fontFamily: fontFamily.headingBold,
    fontSize: 32,
    lineHeight: 40,
  },
  subtitle: {
    fontFamily: fontFamily.heading,
    fontSize: 20,
    lineHeight: 28,
  },
});
