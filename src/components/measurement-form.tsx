import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChipGroup } from '@/components/chip';
import { DateField } from '@/components/date-field';
import { MeasurementIllustration } from '@/components/measurement-illustration';
import { BODY_FAT_SOURCE_OPTIONS } from '@/components/options';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { navyBodyFat } from '@/domain/body-fat';
import { formatNumber } from '@/domain/format';
import {
  GENERAL_RULES,
  MEASUREMENT_FIELDS,
  MODE_FIELDS,
  modeForMeasurement,
  type MeasurementMode,
} from '@/domain/measurement-fields';
import { previousValue } from '@/domain/measurements';
import { parseDecimal } from '@/domain/parse-number';
import {
  CIRCUMFERENCE_KEYS,
  type BodyFatSource,
  type CircumferenceKey,
  type IsoDate,
  type Measurement,
  type Profile,
} from '@/domain/types';
import {
  validateMeasurementInput,
  type MeasurementField,
  type MeasurementValues,
} from '@/domain/validation';
import { spacing } from '@/theme/tokens';

interface MeasurementFormProps {
  /** The entry being edited, or null for a new one. */
  initial: Measurement | null;
  /** Every entry, used to show the previous value next to each field. */
  entries: readonly Measurement[];
  profile: Profile | null;
  today: IsoDate;
  onSubmit: (values: MeasurementValues) => Promise<void>;
  /** Only for an existing entry. */
  onDelete?: () => Promise<void>;
}

const MODE_OPTIONS: readonly { value: MeasurementMode; label: string }[] = [
  { value: 'weightOnly', label: 'Weight only' },
  { value: 'basic', label: 'Basic' },
  { value: 'full', label: 'Full' },
];

const MODE_ORDER: readonly MeasurementMode[] = ['weightOnly', 'basic', 'full'];

const asText = (value: number | null | undefined) => (value == null ? '' : String(value));

export function MeasurementForm({
  initial,
  entries,
  profile,
  today,
  onSubmit,
  onDelete,
}: MeasurementFormProps) {
  const lowestMode = initial ? modeForMeasurement(initial) : 'weightOnly';
  // When editing, a mode that would hide a stored value is not offered.
  const modeOptions = MODE_OPTIONS.filter(
    (option) => MODE_ORDER.indexOf(option.value) >= MODE_ORDER.indexOf(lowestMode),
  );

  const [mode, setMode] = useState<MeasurementMode>(lowestMode);
  const [date, setDate] = useState<string>(initial?.date ?? today);
  const [weight, setWeight] = useState(asText(initial?.weight));
  const [circumferences, setCircumferences] = useState<Partial<Record<CircumferenceKey, string>>>(
    () =>
      Object.fromEntries(
        CIRCUMFERENCE_KEYS.map((key) => [key, asText(initial?.[key])]),
      ) as Partial<Record<CircumferenceKey, string>>,
  );
  const [showReported, setShowReported] = useState(initial?.bodyFatReported != null);
  const [bodyFatText, setBodyFatText] = useState(asText(initial?.bodyFatReported));
  const [bodyFatSource, setBodyFatSource] = useState<BodyFatSource | null>(
    initial?.bodyFatSource ?? null,
  );
  const [errors, setErrors] = useState<Partial<Record<MeasurementField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const visibleFields = MODE_FIELDS[mode];

  const estimate = (() => {
    if (!profile || mode === 'weightOnly') return null;
    const read = (key: CircumferenceKey) => parseDecimal(circumferences[key] ?? '');
    return navyBodyFat({
      sex: profile.sex,
      heightCm: profile.heightCm,
      neck: read('neck'),
      abdomen: read('abdomen'),
      waist: read('waist'),
      hip: read('hip'),
    });
  })();

  const submit = async () => {
    const visibleCircumferences = Object.fromEntries(
      CIRCUMFERENCE_KEYS.filter((key) => visibleFields.includes(key)).map((key) => [
        key,
        circumferences[key] ?? '',
      ]),
    );
    const result = validateMeasurementInput(
      {
        date,
        weight,
        circumferences: visibleCircumferences,
        bodyFatReported: showReported ? bodyFatText : '',
        bodyFatSource,
      },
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
    Alert.alert('Delete this entry?', 'Totals and comparisons are recalculated.', [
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

  const hintFor = (field: 'weight' | CircumferenceKey) => {
    const previous = previousValue(entries, field, {
      beforeDate: date,
      excludeId: initial?.id,
    });
    return previous ? `before ${formatNumber(previous.value)}` : undefined;
  };

  return (
    <>
      <ChipGroup options={modeOptions} value={mode} onChange={setMode} />

      <DateField
        label="Date"
        value={date}
        onChange={setDate}
        error={errors.date}
        openAt={today}
        maximumDate={today}
      />

      {mode !== 'weightOnly' ? (
        <Card>
          <ThemedText type="small" themeColor="textSecondary">
            {GENERAL_RULES}
          </ThemedText>
        </Card>
      ) : null}

      <Card>
        {visibleFields.map((field) => {
          const info = MEASUREMENT_FIELDS[field];
          const isWeight = field === 'weight';
          return (
            <TextField
              key={field}
              label={info.label}
              unit={info.unit}
              value={isWeight ? weight : (circumferences[field] ?? '')}
              onChangeText={(text) =>
                isWeight
                  ? setWeight(text)
                  : setCircumferences((current) => ({ ...current, [field]: text }))
              }
              error={errors[field]}
              hint={hintFor(field)}
              help={info.instruction}
              helpFigure={<MeasurementIllustration field={field} />}
            />
          );
        })}
      </Card>

      {mode !== 'weightOnly' ? (
        <Card title="Body fat">
          {!profile ? (
            <ThemedText themeColor="textSecondary">
              Set up your profile to see the body fat estimate.
            </ThemedText>
          ) : estimate !== null ? (
            <ThemedText>
              Estimated body fat {formatNumber(estimate)}% (US Navy method, from this entry)
            </ThemedText>
          ) : (
            <ThemedText themeColor="textSecondary">
              {profile.sex === 'male'
                ? 'Enter neck and abdomen to estimate body fat.'
                : 'Enter neck, waist and hip to estimate body fat.'}
            </ThemedText>
          )}
          {!showReported ? (
            <Button title="Enter another" variant="secondary" onPress={() => setShowReported(true)} />
          ) : (
            <View style={{ gap: spacing.two }}>
              <TextField
                label="Body fat from another source"
                unit="%"
                value={bodyFatText}
                onChangeText={setBodyFatText}
                error={errors.bodyFatReported}
              />
              <ChipGroup
                options={BODY_FAT_SOURCE_OPTIONS}
                value={bodyFatSource}
                onChange={setBodyFatSource}
              />
              {errors.bodyFatSource ? (
                <ThemedText type="small" themeColor="accentSoft">
                  {errors.bodyFatSource}
                </ThemedText>
              ) : null}
              <Button
                title="Use the estimate instead"
                variant="link"
                onPress={() => {
                  setShowReported(false);
                  setBodyFatText('');
                  setBodyFatSource(null);
                }}
              />
            </View>
          )}
        </Card>
      ) : null}

      {saveError ? (
        <ThemedText type="small" themeColor="accentSoft">
          {saveError}
        </ThemedText>
      ) : null}
      <Button title={saving ? 'Saving...' : 'Save measurements'} onPress={submit} disabled={saving} />
      {onDelete ? <Button title="Delete entry" variant="secondary" onPress={confirmDelete} /> : null}
    </>
  );
}
