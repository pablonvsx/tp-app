import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button } from '@/components/button';
import { ChipGroup } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { LogModal } from '@/components/log-modal';
import { EFFORT_OPTIONS } from '@/components/options';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { weightOn } from '@/domain/balance';
import { isValidIsoDate } from '@/domain/dates';
import type { Effort, IsoDate, Measurement, Workout, WorkoutLog } from '@/domain/types';
import {
  validateWorkoutLogInput,
  type WorkoutLogField,
  type WorkoutLogValues,
} from '@/domain/validation-routine';
import { parseDecimal } from '@/domain/parse-number';
import { workoutEnergy } from '@/domain/workout-energy';
import { describeEnergy, rateLabel } from '@/domain/workout-metrics';
import { spacing } from '@/theme/tokens';

interface WorkoutLogModalProps {
  workout: Pick<Workout, 'id' | 'name' | 'type' | 'cardioMode'>;
  /** When given, the pop-up shows these to choose which workout is being logged. */
  choices?: { workouts: readonly Pick<Workout, 'id' | 'name'>[]; onChoose: (id: string) => void };
  /** The log being edited, or null to log a new one (dated today, and the date can change). */
  initial: WorkoutLog | null;
  today: IsoDate;
  /** To estimate the calories with the weight of the chosen date. */
  weighIns: readonly Pick<Measurement, 'date' | 'weight'>[];
  onSubmit: (values: WorkoutLogValues) => Promise<void>;
  /** Only for an existing log. */
  onDelete?: () => Promise<void>;
  onClose: () => void;
}

const asText = (value: number | null | undefined) => (value == null ? '' : String(value));

/** The pop-up of "Log" on a workout, and of "Edit" on a history line. */
export function WorkoutLogModal({
  workout,
  choices,
  initial,
  today,
  weighIns,
  onSubmit,
  onDelete,
  onClose,
}: WorkoutLogModalProps) {
  const [date, setDate] = useState<string>(initial?.date ?? today);
  const [duration, setDuration] = useState(asText(initial?.durationMin));
  const [distance, setDistance] = useState(asText(initial?.distanceKm));
  const [note, setNote] = useState(initial?.note ?? '');
  const [activeKcal, setActiveKcal] = useState(asText(initial?.activeKcal));
  const [effort, setEffort] = useState<Effort | null>(initial?.effort ?? null);
  const [errors, setErrors] = useState<Partial<Record<WorkoutLogField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isCardio = workout.type === 'cardio';
  const minutes = parseDecimal(duration);
  const rate = isCardio && minutes !== null ? rateLabel(workout.cardioMode, minutes, parseDecimal(distance)) : null;

  // Shown while no value is typed: what the app would count for this workout.
  const estimate =
    activeKcal.trim() === '' && minutes !== null && minutes > 0 && isValidIsoDate(date)
      ? workoutEnergy(
          { durationMin: minutes, activeKcal: null, effort },
          workout,
          weightOn(weighIns, date),
        )
      : undefined;

  const submit = async () => {
    const result = validateWorkoutLogInput(
      { date, duration, distance, note, activeKcal, effort },
      workout.type,
      today,
    );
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
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    Alert.alert('Delete this entry?', 'The month count is recalculated.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          onDelete?.().catch((cause) => setSaveError(`Could not delete: ${String(cause)}`));
        },
      },
    ]);
  };

  return (
    <LogModal
      title={choices ? 'Log workout' : initial ? `Edit ${workout.name}` : `Log ${workout.name}`}
      onClose={onClose}
    >
      {choices ? (
        <ChipGroup
          options={choices.workouts.map((option) => ({ value: option.id, label: option.name }))}
          value={workout.id}
          onChange={choices.onChoose}
        />
      ) : null}
      <TextField
        label="Duration"
        unit="min"
        value={duration}
        onChangeText={setDuration}
        error={errors.duration}
        keyboardType="number-pad"
      />
      {isCardio ? (
        <TextField
          label="Distance (optional)"
          unit="km"
          value={distance}
          onChangeText={setDistance}
          error={errors.distance}
        />
      ) : null}
      {rate ? (
        <ThemedText type="small" themeColor="textSecondary">
          {workout.cardioMode === 'cycling' ? 'Speed' : 'Pace'} {rate}
        </ThemedText>
      ) : null}
      <View style={{ gap: spacing.one }}>
        <ThemedText type="small">Effort (optional)</ThemedText>
        <ChipGroup
          options={EFFORT_OPTIONS}
          value={effort}
          // Tapping the chosen one again clears it.
          onChange={(value) => setEffort(value === effort ? null : value)}
        />
      </View>
      <View style={{ gap: spacing.one }}>
        <TextField
          label="Active calories (optional)"
          unit="kcal"
          value={activeKcal}
          onChangeText={setActiveKcal}
          error={errors.activeKcal}
          keyboardType="number-pad"
        />
        <ThemedText type="small" themeColor="textSecondary">
          Only what the exercise burned, not the day&apos;s total. Leave empty to estimate.
        </ThemedText>
        {estimate === undefined ? null : (
          <ThemedText type="small" themeColor="textSecondary">
            {estimate
              ? describeEnergy(estimate)
              : 'Log a weight on or before this date to estimate calories.'}
          </ThemedText>
        )}
      </View>
      <DateField
        label="Date"
        value={date}
        onChange={setDate}
        error={errors.date}
        openAt={today}
        maximumDate={today}
      />
      <TextField
        label="Note (optional)"
        value={note}
        onChangeText={setNote}
        error={errors.note}
        keyboardType="default"
      />
      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <View style={{ gap: spacing.two }}>
        <Button title={saving ? 'Saving...' : 'Save'} onPress={submit} disabled={saving} />
        {onDelete ? <Button title="Delete entry" variant="secondary" onPress={confirmDelete} /> : null}
        <Button title="Cancel" variant="link" onPress={onClose} />
      </View>
    </LogModal>
  );
}
