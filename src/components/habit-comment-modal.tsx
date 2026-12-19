import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { LogModal } from '@/components/log-modal';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { formatDisplayDate } from '@/domain/dates';
import type { IsoDate } from '@/domain/types';
import { validateHabitComment } from '@/domain/validation-routine';
import { spacing } from '@/theme/tokens';

interface HabitCommentModalProps {
  habitName: string;
  date: IsoDate;
  initial: string | null;
  /** Called with the comment, or null to clear it. */
  onSubmit: (comment: string | null) => Promise<void>;
  onClose: () => void;
}

/** The pop-up to write or clear what happened on a marked day. */
export function HabitCommentModal({ habitName, date, initial, onSubmit, onClose }: HabitCommentModalProps) {
  const [text, setText] = useState(initial ?? '');
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const result = validateHabitComment(text);
    if (!result.ok) {
      setError(result.errors.comment);
      return;
    }
    setError(undefined);
    setSaving(true);
    try {
      await onSubmit(result.value);
    } catch (cause) {
      setError(`Could not save: ${String(cause)}`);
      setSaving(false);
    }
  };

  return (
    <LogModal title="Note" onClose={onClose}>
      <ThemedText type="small" themeColor="textSecondary">
        {habitName} · {formatDisplayDate(date)}
      </ThemedText>
      <TextField
        label="What happened that day?"
        value={text}
        onChangeText={setText}
        error={error}
        keyboardType="default"
        multiline
      />
      <View style={{ gap: spacing.two }}>
        <Button title={saving ? 'Saving...' : 'Save'} onPress={submit} disabled={saving} />
        <Button title="Cancel" variant="link" onPress={onClose} />
      </View>
    </LogModal>
  );
}
