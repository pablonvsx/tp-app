import { Circle, Line, Path, Rect } from 'react-native-svg';

import { CHART_INSET, ChartFrame } from '@/components/chart-frame';
import { averagePoints, linearScale, linePath, valueRange, type Point } from '@/domain/chart-scale';
import type { ThemeColor } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export interface LineSeries {
  /** `x` is a position from 0 to `xMax`, such as days since the start. */
  points: readonly Point[];
  color: ThemeColor;
  /** Also marks each point. */
  dots?: boolean;
}

interface LineChartProps {
  series: readonly LineSeries[];
  xMax: number;
  /** Bars behind the lines, on their own scale around zero, such as a daily balance. */
  bars?: readonly (Point & { color: ThemeColor })[];
  formatY: (value: number) => string;
  startLabel: string;
  endLabel: string;
  accessibilityLabel: string;
  height?: number;
}

/** A phone screen cannot show more points than this as distinct. */
const MAX_POINTS = 90;

export function LineChart({
  series,
  xMax,
  bars = [],
  formatY,
  startLabel,
  endLabel,
  accessibilityLabel,
  height = 180,
}: LineChartProps) {
  const theme = useTheme();
  const yRange = valueRange(
    series.flatMap((line) => line.points.map((point) => point.y)),
    { padding: 0.1 },
  );
  const barRange = valueRange(
    bars.map((bar) => bar.y),
    { includeZero: true },
  );

  return (
    <ChartFrame
      height={height}
      topLabel={formatY(yRange.max)}
      bottomLabel={formatY(yRange.min)}
      startLabel={startLabel}
      endLabel={endLabel}
      accessibilityLabel={accessibilityLabel}
    >
      {(width) => {
        // Room on both sides so dots and bars at the ends are not cut.
        const x = linearScale({ min: 0, max: xMax }, 4, width - 4);
        const y = linearScale(yRange, height - CHART_INSET, CHART_INSET);
        const barY = linearScale(barRange, height - CHART_INSET, CHART_INSET);
        const barWidth = Math.max(2, ((width - 8) / (xMax + 1)) * 0.6);

        return (
          <>
            {bars.map((bar, index) => (
              <Rect
                key={index}
                x={x(bar.x) - barWidth / 2}
                y={Math.min(barY(0), barY(bar.y))}
                width={barWidth}
                height={Math.abs(barY(bar.y) - barY(0))}
                fill={theme[bar.color]}
                opacity={0.45}
              />
            ))}
            {bars.length > 0 ? (
              <Line x1={0} x2={width} y1={barY(0)} y2={barY(0)} stroke={theme.textSecondary} strokeWidth={1} />
            ) : null}
            {series.map((line, index) => {
              const points = averagePoints(line.points, MAX_POINTS).map((point) => ({
                x: x(point.x),
                y: y(point.y),
              }));
              return (
                <Path
                  key={index}
                  d={linePath(points)}
                  stroke={theme[line.color]}
                  strokeWidth={2}
                  fill="none"
                />
              );
            })}
            {series
              .filter((line) => line.dots)
              .flatMap((line, index) =>
                averagePoints(line.points, MAX_POINTS).map((point, position) => (
                  <Circle
                    key={`${index}-${position}`}
                    cx={x(point.x)}
                    cy={y(point.y)}
                    r={2.5}
                    fill={theme[line.color]}
                  />
                )),
              )}
          </>
        );
      }}
    </ChartFrame>
  );
}
