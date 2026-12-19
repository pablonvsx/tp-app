import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { darkColors } from '@/theme/tokens';

// Must match backgroundColor and imageWidth of expo-splash-screen in app.json.
const SPLASH_BACKGROUND = darkColors.background;
const SPLASH_SIZE = 200;

// The flame images are drawn on a 238.1 unit canvas; the logo offsets below are in logo units.
const UNIT = SPLASH_SIZE / 238.1;
const TOP_OFFSET = { x: 5 * UNIT, y: -7 * UNIT };
const BOTTOM_OFFSET = { x: -4 * UNIT, y: 5 * UNIT };
const EXIT_DISTANCE = 48;

const CUT_DURATION = 350;
const HOLD_DURATION = 300;
const EXIT_DURATION = 450;

// Starts as the whole flame, identical to the native splash image. Once the native splash is
// hidden the flame is cut along its diagonal, then both halves drift apart and fade out.
export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);
  const started = useRef(false);
  const cut = useSharedValue(0);
  const exit = useSharedValue(0);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.get() }));
  const topStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: TOP_OFFSET.x * cut.get() + EXIT_DISTANCE * exit.get() },
      { translateY: TOP_OFFSET.y * cut.get() - EXIT_DISTANCE * exit.get() },
    ],
  }));
  const bottomStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: BOTTOM_OFFSET.x * cut.get() - EXIT_DISTANCE * exit.get() },
      { translateY: BOTTOM_OFFSET.y * cut.get() + EXIT_DISTANCE * exit.get() },
    ],
  }));

  if (!visible) return null;

  const start = () => {
    if (started.current) return;
    started.current = true;
    SplashScreen.hideAsync().finally(() => {
      cut.set(withTiming(1, { duration: CUT_DURATION, easing: Easing.out(Easing.back(3)) }));
      exit.set(
        withDelay(
          CUT_DURATION + HOLD_DURATION,
          withTiming(
            1,
            { duration: EXIT_DURATION, easing: Easing.in(Easing.cubic) },
            (finished) => {
              'worklet';
              if (finished) {
                scheduleOnRN(setVisible, false);
              }
            },
          ),
        ),
      );
    });
  };

  return (
    <Animated.View onLayout={start} style={[styles.overlay, overlayStyle]}>
      <View style={styles.flame}>
        <Animated.View style={[styles.half, topStyle]}>
          <Image style={styles.half} source={require('@/assets/images/flame-top.png')} />
        </Animated.View>
        <Animated.View style={[styles.half, bottomStyle]}>
          <Image style={styles.half} source={require('@/assets/images/flame-bottom.png')} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: SPLASH_BACKGROUND,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  flame: {
    width: SPLASH_SIZE,
    height: SPLASH_SIZE,
  },
  half: {
    ...StyleSheet.absoluteFill,
  },
});
