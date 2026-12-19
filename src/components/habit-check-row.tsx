import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { HABIT_STATE_OPTIONS } from '@/components/habit-state';
import { ThemedText } from '@/components/themed-text';
import type { Habit, HabitState } from '@/domain/types';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface HabitCheckRowProps {
  habit: Habit;
  /** The current streak, in days marked done. */
  streak: number;
  /** The mark on the day being viewed, or null when the day is empty. */
  state: HabitState | null;
  hasComment: boolean;
  /** Called with the tapped state, or null when the marked one was tapped again to clear it. */
  onMark: (state: HabitState | null) => void;
  onOpen: () => void;
  onComment: () => void;
}

/** The buttons are small to look at; the area that answers the finger is still 44 high. */
const HIT_SLOP = { top: 4, bottom: 4 };

/** One habit of the day: its name and streak, the three marks and the note button. */
export function HabitCheckRow({
  habit,
  streak,
  state,
  hasComment,
  onMark,
  onOpen,
  onComment,
}: HabitCheckRowProps) {
  const theme = useTheme();

  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${habit.name}`}
        onPress={onOpen}
        style={styles.header}
      >
        <ThemedText style={styles.name}>{habit.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {streak === 0 ? 'no streak' : `streak ${streak}`}
        </ThemedText>
      </Pressable>

      <View style={styles.marks}>
        {HABIT_STATE_OPTIONS.map((option) => {
          const selected = option.value === state;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={`${option.label}: ${habit.name}`}
              accessibilityState={{ selected }}
              onPress={() => onMark(selected ? null : option.value)}
              hitSlop={HIT_SLOP}
              style={[
                styles.mark,
                {
                  backgroundColor: selected ? theme[option.color] : theme.surfaceRaised,
                  borderColor: selected ? theme[option.color] : theme.border,
                },
              ]}
            >
              <SymbolView
                name={{ android: option.symbol }}
                // The triangles fill only the middle of their box, so they need a bigger one.
                size={option.value === 'neutral' ? 20 : 34}
                tintColor={selected ? theme.background : theme.text}
              />
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Note: ${habit.name}`}
          accessibilityState={{ disabled: state === null }}
          disabled={state === null}
          onPress={onComment}
          hitSlop={HIT_SLOP}
          style={[
            styles.mark,
            {
              backgroundColor: theme.surfaceRaised,
              borderColor: hasComment ? theme.primarySoft : theme.border,
              opacity: state === null ? 0.4 : 1,
            },
          ]}
        >
          <ThemedText type="small" themeColor={hasComment ? 'primarySoft' : 'text'}>
            Note
          </ThemedText>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
  },
  // A long name wraps and leaves the streak whole.
  name: {
    flex: 1,
  },
  marks: {
    flexDirection: 'row',
    gap: spacing.one,
  },
  mark: {
    flex: 1,
    height: 36,
    borderRadius: radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.one,
  },
});
