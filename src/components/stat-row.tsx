import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { spacing } from '@/theme/tokens';

interface StatRowProps {
  label: string;
  /** Null shows "Unavailable". */
  value: string | null;
  /** Small text under the value, such as the date or source it comes from. */
  detail?: string;
}

export function StatRow({ label, value, detail }: StatRowProps) {
  return (
    <View style={styles.row}>
      <ThemedText themeColor="textSecondary">{label}</ThemedText>
      <View style={styles.value}>
        <ThemedText type="smallBold" themeColor={value === null ? 'textSecondary' : 'text'}>
          {value ?? 'Unavailable'}
        </ThemedText>
        {detail ? (
          <ThemedText type="small" themeColor="textSecondary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.three,
  },
  value: {
    alignItems: 'flex-end',
    flexShrink: 1,
  },
});
