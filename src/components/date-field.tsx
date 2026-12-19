import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, StyleSheet, View } from 'react-native';

import { fromIsoDate, toIsoDate } from '@/components/local-date';
import { ThemedText } from '@/components/themed-text';
import { addDays, isValidIsoDate } from '@/domain/dates';
import type { IsoDate } from '@/domain/types';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface DateFieldProps {
  label: string;
  /** An ISO date, or an empty string when nothing is chosen yet. */
  value: string;
  onChange: (date: IsoDate) => void;
  error?: string;
  /** Where the picker opens when `value` is empty. */
  openAt: IsoDate;
  /** The latest date that can be chosen, usually today. */
  maximumDate: IsoDate;
}

export function DateField({ label, value, onChange, error, openAt, maximumDate }: DateFieldProps) {
  const theme = useTheme();

  const open = () => {
    DateTimePickerAndroid.open({
      mode: 'date',
      // Weeks start on Sunday everywhere in the app, whatever the phone language says.
      firstDayOfWeek: 0,
      value: fromIsoDate(isValidIsoDate(value) ? value : openAt),
      maximumDate: fromIsoDate(maximumDate),
      minimumDate: fromIsoDate(addDays(maximumDate, -365 * 120)),
      onValueChange: (_event, date) => onChange(toIsoDate(date)),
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
        <ThemedText themeColor={value ? 'text' : 'textSecondary'}>
          {value || 'Choose a date'}
        </ThemedText>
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
