import { Line, Rect } from 'react-native-svg';

import { CHART_INSET, ChartFrame } from '@/components/chart-frame';
import { linearScale, valueRange } from '@/domain/chart-scale';
import type { ThemeColor } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export interface Bar {
  /** Null leaves the position empty. Negative values go down from zero. */
  value: number | null;
  color: ThemeColor;
}

interface BarChartProps {
  bars: readonly Bar[];
  /** A dashed line, such as the plan target. */
  target?: number | null;
  formatY: (value: number) => string;
  startLabel: string;
  endLabel: string;
  accessibilityLabel: string;
  height?: number;
}

export function BarChart({
  bars,
  target = null,
  formatY,
  startLabel,
  endLabel,
  accessibilityLabel,
  height = 180,
}: BarChartProps) {
  const theme = useTheme();
  const range = valueRange(
    [...bars.flatMap((bar) => (bar.value === null ? [] : [bar.value])), ...(target === null ? [] : [target])],
    { includeZero: true, padding: 0.05 },
  );

  return (
    <ChartFrame
      height={height}
      topLabel={formatY(range.max)}
      bottomLabel={formatY(range.min)}
      startLabel={startLabel}
      endLabel={endLabel}
      accessibilityLabel={accessibilityLabel}
    >
      {(width) => {
        const y = linearScale(range, height - CHART_INSET, CHART_INSET);
        const slot = width / Math.max(1, bars.length);
        const barWidth = Math.max(1, slot * 0.7);

        return (
          <>
            {bars.map((bar, index) =>
              bar.value === null ? null : (
                <Rect
                  key={index}
                  x={index * slot + (slot - barWidth) / 2}
                  y={Math.min(y(0), y(bar.value))}
                  width={barWidth}
                  height={Math.abs(y(bar.value) - y(0))}
                  fill={theme[bar.color]}
                />
              ),
            )}
            <Line x1={0} x2={width} y1={y(0)} y2={y(0)} stroke={theme.textSecondary} strokeWidth={1} />
            {target === null ? null : (
              <Line
                x1={0}
                x2={width}
                y1={y(target)}
                y2={y(target)}
                stroke={theme.text}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            )}
          </>
        );
      }}
    </ChartFrame>
  );
}
