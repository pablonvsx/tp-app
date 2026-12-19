import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { LogModal } from '@/components/log-modal';
import { ThemedText } from '@/components/themed-text';
import { formatDisplayDate } from '@/domain/dates';
import type { Pending } from '@/domain/pending';
import { spacing } from '@/theme/tokens';

interface YesterdayReviewProps {
  pending: Pending;
  onOpenHabits: () => void;
  onSeeMeals: () => void;
  onMarkComplete: () => void;
  onClose: () => void;
}

/** What is still open on the previous day, and nothing else. */
export function YesterdayReview({
  pending,
  onOpenHabits,
  onSeeMeals,
  onMarkComplete,
  onClose,
}: YesterdayReviewProps) {
  const { uncheckedHabits, dietIncomplete } = pending;

  return (
    <LogModal title={`Yesterday, ${formatDisplayDate(pending.date)}`} onClose={onClose}>
      {uncheckedHabits > 0 ? (
        <View style={styles.section}>
          <ThemedText type="smallBold">Habits</ThemedText>
          <ThemedText themeColor="textSecondary">
            {uncheckedHabits} {uncheckedHabits === 1 ? 'habit' : 'habits'} unchecked
          </ThemedText>
          <Button title="Open yesterday's habits" variant="secondary" onPress={onOpenHabits} />
        </View>
      ) : null}
      {dietIncomplete ? (
        <View style={styles.section}>
          <ThemedText type="smallBold">Diet</ThemedText>
          <ThemedText themeColor="textSecondary">Incomplete day</ThemedText>
          <Button title="See meals" variant="secondary" onPress={onSeeMeals} />
          <Button title="Mark complete" onPress={onMarkComplete} />
        </View>
      ) : null}
      <Button title="Close" variant="link" onPress={onClose} />
    </LogModal>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.two,
  },
});
