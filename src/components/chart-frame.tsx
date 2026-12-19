import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Text as SvgText } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { fontFamily, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface ChartFrameProps {
  height: number;
  /** The values at the top and bottom gridlines. */
  topLabel: string;
  bottomLabel: string;
  /** What the first and last positions of the x axis are. */
  startLabel: string;
  endLabel: string;
  accessibilityLabel: string;
  /** Draws the data, given the width of the chart. */
  children: (width: number) => React.ReactNode;
}

/** Space above and below the plot, so lines and dots at the limits are not cut. */
export const CHART_INSET = 14;

/** The gridlines and labels shared by the charts. It measures itself to fill the width. */
export function ChartFrame({
  height,
  topLabel,
  bottomLabel,
  startLabel,
  endLabel,
  accessibilityLabel,
  children,
}: ChartFrameProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 ? (
        <Svg width={width} height={height}>
          {[CHART_INSET, height - CHART_INSET].map((y) => (
            <Line key={y} x1={0} x2={width} y1={y} y2={y} stroke={theme.border} strokeWidth={1} />
          ))}
          {children(width)}
          <SvgText x={0} y={CHART_INSET - 3} fill={theme.textSecondary} fontSize={11} fontFamily={fontFamily.body}>
            {topLabel}
          </SvgText>
          <SvgText x={0} y={height - 2} fill={theme.textSecondary} fontSize={11} fontFamily={fontFamily.body}>
            {bottomLabel}
          </SvgText>
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
      <View style={styles.labels}>
        <ThemedText type="small" themeColor="textSecondary">
          {startLabel}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {endLabel}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.one,
  },
});
