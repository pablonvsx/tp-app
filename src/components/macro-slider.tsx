import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';

import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const THUMB = 20;

/** How far a finger moves before the touch counts as a drag or as a scroll. */
const SLOP = 8;

interface MacroSliderProps {
  /** Read aloud. */
  label: string;
  /** Grams. A value above `max` shows as a full bar. */
  value: number;
  max: number;
  onChange: (grams: number) => void;
}

/** A bar to drag or tap, from 0 to `max` in whole grams. */
export function MacroSlider({ label, value, max, onChange }: MacroSliderProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const fraction = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;

  const choose = (x: number) => {
    const travel = width - THUMB;
    if (travel <= 0 || max <= 0) return;
    const position = Math.min(1, Math.max(0, (x - THUMB / 2) / travel));
    onChange(Math.round(position * max));
  };

  // Only a sideways movement starts a drag, so the screen still scrolls over the bar.
  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-SLOP, SLOP],
    failOffsetY: [-SLOP, SLOP],
    onActivate: (event) => choose(event.x),
    onUpdate: (event) => choose(event.x),
  });
  const tap = useTapGesture({ runOnJS: true, onActivate: (event) => choose(event.x) });
  const gesture = useCompetingGestures(pan, tap);

  const step = (delta: number) => onChange(Math.min(max, Math.max(0, Math.round(value) + delta)));

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${label} slider`}
        accessibilityValue={{ min: 0, max, now: Math.round(Math.min(value, max)) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={styles.touchArea}
      >
        <View style={[styles.track, { backgroundColor: theme.surfaceRaised }]}>
          <View
            style={[styles.fill, { width: `${fraction * 100}%`, backgroundColor: theme.primary }]}
          />
        </View>
        <View
          style={[
            styles.thumb,
            { left: fraction * Math.max(0, width - THUMB), backgroundColor: theme.primary },
          ]}
        />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  touchArea: {
    height: 32,
    justifyContent: 'center',
  },
  track: {
    height: 8,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: radius.full,
  },
});
