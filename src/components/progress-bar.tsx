import { StyleSheet, View } from 'react-native';

import type { ThemeColor } from '@/theme/tokens';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface ProgressBarProps {
  /** From 0 to 1. Values outside are clamped. */
  fraction: number;
  /** Never the brand accent: this shows data. */
  color?: ThemeColor;
}

export function ProgressBar({ fraction, color = 'primary' }: ProgressBarProps) {
  const theme = useTheme();
  const percent = Math.round(Math.min(1, Math.max(0, fraction)) * 100);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { backgroundColor: theme.surfaceRaised }]}
    >
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: theme[color] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
});
