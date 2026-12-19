import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { MEASUREMENT_FIELDS, type MeasurementField } from '@/domain/measurement-fields';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

// Original schematic drawing: a front view on a 120 by 224 canvas. Torso, arms and legs.
const BODY = [
  'M54,31 L54,40 L38,45 Q36,54 40,64 L47,90 L46,100 L41,114 L43,125 L60,127 L77,125 L79,114 L74,100 L73,90 L80,64 Q84,54 82,45 L66,40 L66,31 Z',
  'M82,45 Q89,49 90,60 L94,92 L99,118 Q100,126 96,127 Q92,127 92,121 L88,97 L83,74 L79,62 Z',
  'M38,45 Q31,49 30,60 L26,92 L21,118 Q20,126 24,127 Q28,127 28,121 L32,97 L37,74 L41,62 Z',
  'M60,126 L78,121 L77,150 L72,171 Q75,181 72,192 L70,208 L76,215 L64,215 L63,190 Q60,181 63,171 L61,150 Z',
  'M60,126 L42,121 L43,150 L48,171 Q45,181 48,192 L50,208 L44,215 L56,215 L57,190 Q60,181 57,171 L59,150 Z',
];

// Where the tape goes. The figure faces the viewer, so the person's right side is on the left.
const TAPES: Record<Exclude<MeasurementField, 'weight'>, readonly string[]> = {
  neck: ['M54,34 Q60,38 66,34'],
  chest: ['M40,61 Q60,68 80,61'],
  waist: ['M47,90 Q60,95 73,90'],
  abdomen: ['M46,100 Q60,105 74,100'],
  hip: ['M41,114 Q60,121 79,114'],
  armRight: ['M28.8,68 Q33.9,71 39,68'],
  armLeft: ['M81,68 Q86.1,71 91.2,68'],
  forearmRight: ['M25,96 Q28.6,99 32.2,96'],
  forearmLeft: ['M87.8,96 Q91.4,99 95,96'],
  thighRight: ['M42.6,142 Q50.95,145 59.3,142'],
  thighLeft: ['M60.7,142 Q69.05,145 77.4,142'],
  calfRight: ['M46.2,181 Q52.3,184 58.4,181'],
  calfLeft: ['M61.6,181 Q67.7,184 73.8,181'],
};

const HEIGHT = 208;
const WIDTH = (HEIGHT * 120) / 224;

/** A figure showing where a measurement is taken; for weight, the figure on a scale. */
export function MeasurementIllustration({ field }: { field: MeasurementField }) {
  const theme = useTheme();
  const shape = {
    fill: theme.surfaceRaised,
    stroke: theme.textSecondary,
    strokeWidth: 1.2,
    strokeLinejoin: 'round' as const,
  };

  return (
    <View
      style={styles.frame}
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        field === 'weight'
          ? 'A person standing on a scale'
          : `Where to measure: ${MEASUREMENT_FIELDS[field].label}`
      }
    >
      <Svg width={WIDTH} height={HEIGHT} viewBox="0 0 120 224">
        {BODY.map((path) => (
          <Path key={path} d={path} {...shape} />
        ))}
        <Circle cx={60} cy={20} r={13} {...shape} />
        {field === 'weight' ? (
          <Rect x={32} y={215} width={56} height={7} rx={3} fill={theme.primarySoft} />
        ) : (
          TAPES[field].map((path) => (
            <Path
              key={path}
              d={path}
              fill="none"
              stroke={theme.primarySoft}
              strokeWidth={3}
              strokeLinecap="round"
            />
          ))
        )}
        {/* The navel, which sets the height of the abdomen measurement. */}
        {field === 'abdomen' ? <Circle cx={60} cy={100} r={2} fill={theme.text} /> : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    paddingVertical: spacing.two,
  },
});
