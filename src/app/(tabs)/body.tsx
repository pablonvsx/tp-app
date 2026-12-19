import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { BodyChartCard } from '@/components/body-chart-card';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { todayIso } from '@/components/local-date';
import { Screen } from '@/components/screen';
import { StatRow } from '@/components/stat-row';
import { ThemedText } from '@/components/themed-text';
import { listMeasurements } from '@/db/repositories/measurement-repository';
import { getProfile } from '@/db/repositories/profile-repository';
import { useScreenQuery } from '@/db/use-db-context';
import { bmi } from '@/domain/bmi';
import { formatEntryDate } from '@/domain/dates';
import { formatNumber, formatSigned } from '@/domain/format';
import { latestBodyFat, latestWeight, weightChange } from '@/domain/measurements';
import { spacing } from '@/theme/tokens';

export default function BodyScreen() {
  const router = useRouter();
  const { data, error } = useScreenQuery(async ({ db }) => ({
    profile: await getProfile(db),
    entries: await listMeasurements(db),
  }));

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load measurements: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const { profile, entries } = data;
  const weight = latestWeight(entries);
  const change = weightChange(entries, 30);
  const bodyFat = profile ? latestBodyFat(entries, profile) : null;
  const bodyMassIndex = profile && weight ? bmi(weight.weight, profile.heightCm) : null;

  return (
    <Screen>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <ThemedText type="title">
              {weight ? `${formatNumber(weight.weight)} kg` : 'No weight yet'}
            </ThemedText>
            <ThemedText themeColor="textSecondary">
              {change
                ? `${formatSigned(change.kg)} kg in ${change.days} days`
                : weight
                  ? `Logged ${weight.date}`
                  : 'Log your first weight below'}
            </ThemedText>
          </View>
          <Button title="Profile" variant="secondary" onPress={() => router.push('/profile')} />
        </View>
        <StatRow
          label="Body fat"
          value={bodyFat ? `${formatNumber(bodyFat.value)}%` : null}
          detail={
            bodyFat
              ? `${bodyFat.origin === 'calculated' ? 'estimated' : 'reported'} · ${formatEntryDate(bodyFat.date, todayIso())}`
              : undefined
          }
        />
        <StatRow label="BMI" value={bodyMassIndex === null ? null : formatNumber(bodyMassIndex)} />
        {!profile ? (
          <ThemedText type="small" themeColor="textSecondary">
            Set up your profile to see BMI and body fat.
          </ThemedText>
        ) : null}
      </Card>

      <Button title="Log weight or measurements" onPress={() => router.push('/measurements/new')} />

      {entries.length > 0 ? (
        <BodyChartCard measurements={entries} profile={profile} today={todayIso()} />
      ) : null}

      <View style={{ gap: spacing.two }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <ThemedText type="subtitle">Entries</ThemedText>
          {entries.length >= 2 ? (
            <Button
              title="Compare two entries"
              variant="link"
              onPress={() => router.push('/measurements/compare')}
            />
          ) : null}
        </View>
        {entries.length === 0 ? (
          <ThemedText themeColor="textSecondary">No entries yet.</ThemedText>
        ) : (
          entries.map((entry) => (
            <Pressable
              key={entry.id}
              accessibilityRole="button"
              onPress={() =>
                router.push({ pathname: '/measurements/[id]', params: { id: entry.id } })
              }
            >
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <ThemedText>{entry.date}</ThemedText>
                  <ThemedText type="smallBold">{formatNumber(entry.weight)} kg</ThemedText>
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  Tap to edit
                </ThemedText>
              </Card>
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}
