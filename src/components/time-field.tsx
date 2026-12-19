import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, StyleSheet, View } from 'react-native';

import { fromTime, nowTime, toTime } from '@/components/local-date';
import { ThemedText } from '@/components/themed-text';
import { isValidTime } from '@/domain/dates';
import type { TimeOfDay } from '@/domain/types';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface TimeFieldProps {
  label: string;
  /** HH:MM, or an empty string when nothing is chosen yet. */
  value: string;
  onChange: (time: TimeOfDay) => void;
  error?: string;
}

export function TimeField({ label, value, onChange, error }: TimeFieldProps) {
  const theme = useTheme();

  const open = () => {
    DateTimePickerAndroid.open({
      mode: 'time',
      is24Hour: true,
      value: fromTime(isValidTime(value) ? value : nowTime()),
      onValueChange: (_event, date) => onChange(toTime(date)),
    });
  };

  return (
    <View style={styles.field}>
      <ThemedText type="small">{label}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={open}
        style={[
          styles.input,
          {
            backgroundColor: theme.surfaceRaised,
            borderColor: error ? theme.accent : theme.border,
          },
        ]}
      >
        <ThemedText themeColor={value ? 'text' : 'textSecondary'}>{value || 'Choose a time'}</ThemedText>
      </Pressable>
      {error ? (
        <ThemedText type="small" themeColor="accentSoft">
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.one,
  },
  input: {
    minHeight: 48,
    borderRadius: radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.three,
    justifyContent: 'center',
  },
});
