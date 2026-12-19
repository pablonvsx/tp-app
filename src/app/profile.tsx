import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { todayIso } from '@/components/local-date';
import { ProfileForm } from '@/components/profile-form';
import { Screen } from '@/components/screen';
import { StatRow } from '@/components/stat-row';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { getEffectiveFactor } from '@/db/repositories/activity-factor-repository';
import { listMeasurements } from '@/db/repositories/measurement-repository';
import { getProfile } from '@/db/repositories/profile-repository';
import {
  adjustFactorManually,
  completeFirstUse,
  createProfile,
  updateProfile,
} from '@/db/repositories/profile-setup';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import { profileSummary } from '@/domain/body-summary';
import { formatEntryDate } from '@/domain/dates';
import { formatKcal, formatNumber } from '@/domain/format';
import { latestBodyFat, latestWeight } from '@/domain/measurements';
import type { ActivityFactorSource } from '@/domain/types';
import { validateActivityFactorInput } from '@/domain/validation';
import { spacing } from '@/theme/tokens';

const SOURCE_LABEL: Record<ActivityFactorSource, string> = {
  routine: 'from your daily activity',
  manual: 'adjusted by hand',
  suggestion: 'suggested',
};

const BODY_FAT_SOURCE_LABEL = {
  bioimpedance: 'bioimpedance',
  skinfolds: 'skinfolds',
  lab_exam: 'lab exam',
  other: 'reported',
} as const;

export default function ProfileScreen() {
  const ctx = useDbContext();
  const today = todayIso();
  const { data, error, reload } = useScreenQuery(async ({ db }) => ({
    profile: await getProfile(db),
    measurements: await listMeasurements(db),
    factor: await getEffectiveFactor(db, todayIso()),
  }));
  const [notice, setNotice] = useState<string | null>(null);
  const [adjusting, setAdjusting] = useState(false);
  const [factorText, setFactorText] = useState('');
  const [factorError, setFactorError] = useState<string | undefined>();

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load the profile: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const { profile, measurements, factor } = data;
  const weight = latestWeight(measurements);
  const summary = profileSummary(profile, weight?.weight ?? null, factor?.value ?? null, today);
  const bodyFat = profile ? latestBodyFat(measurements, profile) : null;

  const saveFactor = async () => {
    const result = validateActivityFactorInput(factorText);
    if (!result.ok) {
      setFactorError(result.errors.value);
      return;
    }
    await adjustFactorManually(ctx, result.value, today);
    setAdjusting(false);
    setFactorError(undefined);
    setNotice(`Activity factor set to ${result.value.toFixed(2)}.`);
    reload();
  };

  const submitProfile = async (values: Parameters<typeof updateProfile>[1]) => {
    if (profile) {
      const result = await updateProfile(ctx, values, today);
      if (result.factor.kind === 'updated') {
        setNotice(`Profile saved. Activity factor updated to ${result.factor.value.toFixed(2)}.`);
      } else if (result.factor.kind === 'kept') {
        setNotice(
          `Profile saved. Your activity factor stays at ${factor?.value.toFixed(2)} (${SOURCE_LABEL[factor?.source ?? 'manual']}). ` +
            `Your daily activity would give ${result.factor.routineValue.toFixed(2)}: tap Adjust to change it.`,
        );
      } else {
        setNotice('Profile saved.');
      }
    } else if (measurements.length === 0) {
      await completeFirstUse(ctx, values, today);
      setNotice('Profile saved.');
    } else {
      await createProfile(ctx, values, today);
      setNotice('Profile saved.');
    }
    reload();
  };

  return (
    <Screen>
      <Card title="Your numbers">
        <StatRow
          label="BMI"
          value={summary.bmi === null ? null : formatNumber(summary.bmi)}
          detail={weight ? `weight ${formatNumber(weight.weight)} kg, ${weight.date}` : undefined}
        />
        <StatRow
          label="Body fat"
          value={bodyFat ? `${formatNumber(bodyFat.value)}%` : null}
          detail={
            bodyFat
              ? `${
                  bodyFat.origin === 'calculated'
                    ? 'estimated'
                    : BODY_FAT_SOURCE_LABEL[bodyFat.reportedSource ?? 'other']
                } · ${formatEntryDate(bodyFat.date, today)}`
              : undefined
          }
        />
        <StatRow
          label="BMR"
          value={summary.bmr === null ? null : `${formatKcal(summary.bmr)} kcal`}
        />
        <StatRow
          label="Expenditure without workouts"
          value={summary.expenditure === null ? null : `${formatKcal(summary.expenditure)} kcal/day`}
        />
        {!profile ? (
          <ThemedText type="small" themeColor="textSecondary">
            Fill in the profile below to see these numbers.
          </ThemedText>
        ) : weight === null ? (
          <ThemedText type="small" themeColor="textSecondary">
            Log a weight to see them.
          </ThemedText>
        ) : null}
      </Card>

      {profile ? (
        <Card title="Activity factor">
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText>
              {factor ? `${factor.value.toFixed(2)} (${SOURCE_LABEL[factor.source]})` : 'Not set'}
            </ThemedText>
            {!adjusting ? (
              <Button
                title="Adjust"
                variant="secondary"
                onPress={() => {
                  setFactorText(factor ? factor.value.toFixed(2) : '');
                  setAdjusting(true);
                }}
              />
            ) : null}
          </View>
          {adjusting ? (
            <View style={{ gap: spacing.two }}>
              <TextField
                label="Activity factor"
                value={factorText}
                onChangeText={setFactorText}
                error={factorError}
              />
              <Button title="Save factor" onPress={saveFactor} />
              <Button
                title="Cancel"
                variant="link"
                onPress={() => {
                  setAdjusting(false);
                  setFactorError(undefined);
                }}
              />
            </View>
          ) : null}
        </Card>
      ) : null}

      {notice ? <ThemedText themeColor="primarySoft">{notice}</ThemedText> : null}

      <ProfileForm
        key={profile?.id ?? 'new'}
        mode={profile === null && measurements.length === 0 ? 'firstUse' : 'profile'}
        initial={profile}
        today={today}
        submitLabel="Save"
        onSubmit={submitProfile}
      />
    </Screen>
  );
}
