import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChipGroup } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { ACTIVITY_OPTIONS, GOAL_OPTIONS, SEX_OPTIONS } from '@/components/options';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import type { IsoDate, Profile } from '@/domain/types';
import {
  validateProfileInput,
  type ProfileField,
  type ProfileFormInput,
  type ProfileValues,
} from '@/domain/validation';
import { spacing } from '@/theme/tokens';

interface ProfileFormProps {
  /** First use also asks for the weight, which becomes the first measurement. */
  mode: 'firstUse' | 'profile';
  initial: Profile | null;
  today: IsoDate;
  submitLabel: string;
  onSubmit: (values: ProfileValues) => Promise<void>;
  /** Extra actions under the submit button, such as "Skip for now". */
  secondaryAction?: { title: string; onPress: () => void };
}

const text = (value: number | undefined) => (value === undefined ? '' : String(value));

function initialInput(initial: Profile | null): ProfileFormInput {
  return {
    name: initial?.name ?? '',
    sex: initial?.sex ?? null,
    birthDate: initial?.birthDate ?? '',
    height: text(initial?.heightCm),
    weight: '',
    dailyActivityLevel: initial?.dailyActivityLevel ?? null,
    goal: initial?.goal ?? null,
  };
}

export function ProfileForm({
  mode,
  initial,
  today,
  submitLabel,
  onSubmit,
  secondaryAction,
}: ProfileFormProps) {
  const [input, setInput] = useState<ProfileFormInput>(() => initialInput(initial));
  const [errors, setErrors] = useState<Partial<Record<ProfileField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const set = <K extends keyof ProfileFormInput>(key: K, value: ProfileFormInput[K]) =>
    setInput((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    const result = validateProfileInput(input, today, { requireWeight: mode === 'firstUse' });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    setSaveError(null);
    try {
      await onSubmit(result.value);
    } catch (cause) {
      setSaveError(`Could not save: ${String(cause)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Card title="About you">
        <TextField
          label="Name"
          value={input.name}
          onChangeText={(value) => set('name', value)}
          error={errors.name}
          keyboardType="default"
        />
        <View style={{ gap: spacing.one }}>
          <ThemedText type="small">Sex</ThemedText>
          <ChipGroup options={SEX_OPTIONS} value={input.sex} onChange={(value) => set('sex', value)} />
          {errors.sex ? (
            <ThemedText type="small" themeColor="accentSoft">
              {errors.sex}
            </ThemedText>
          ) : null}
        </View>
        <DateField
          label="Birth date"
          value={input.birthDate}
          onChange={(value) => set('birthDate', value)}
          error={errors.birthDate}
          openAt="1996-01-01"
          maximumDate={today}
        />
        <TextField
          label="Height"
          unit="cm"
          value={input.height}
          onChangeText={(value) => set('height', value)}
          error={errors.height}
        />
        {mode === 'firstUse' ? (
          <TextField
            label="Weight"
            unit="kg"
            value={input.weight}
            onChangeText={(value) => set('weight', value)}
            error={errors.weight}
          />
        ) : null}
      </Card>

      <Card title="Daily activity">
        <ThemedText type="small" themeColor="textSecondary">
          Outside workouts. Workouts are counted from what you log.
        </ThemedText>
        <ChipGroup
          options={ACTIVITY_OPTIONS}
          value={input.dailyActivityLevel}
          onChange={(value) => set('dailyActivityLevel', value)}
        />
        {errors.dailyActivityLevel ? (
          <ThemedText type="small" themeColor="accentSoft">
            {errors.dailyActivityLevel}
          </ThemedText>
        ) : null}
      </Card>

      <Card title="Goal">
        <ChipGroup options={GOAL_OPTIONS} value={input.goal} onChange={(value) => set('goal', value)} />
        {errors.goal ? (
          <ThemedText type="small" themeColor="accentSoft">
            {errors.goal}
          </ThemedText>
        ) : null}
      </Card>

      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <Button title={saving ? 'Saving...' : submitLabel} onPress={submit} disabled={saving} />
      {secondaryAction ? (
        <Button title={secondaryAction.title} onPress={secondaryAction.onPress} variant="link" />
      ) : null}
    </>
  );
}
