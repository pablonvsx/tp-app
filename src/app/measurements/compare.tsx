import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Card } from '@/components/card';
import { Chip } from '@/components/chip';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { listMeasurements } from '@/db/repositories/measurement-repository';
import { useScreenQuery } from '@/db/use-db-context';
import { formatNumber, formatSigned } from '@/domain/format';
import { MEASUREMENT_FIELDS } from '@/domain/measurement-fields';
import { compareMeasurements, type ComparedField } from '@/domain/measurements';
import type { Measurement } from '@/domain/types';
import { spacing } from '@/theme/tokens';

const labelFor = (field: ComparedField) =>
  field === 'bodyFatReported' ? 'Body fat (reported, %)' : `${MEASUREMENT_FIELDS[field].label} (${MEASUREMENT_FIELDS[field].unit})`;

const show = (value: number | null) => (value === null ? '–' : formatNumber(value));

function EntryPicker({
  title,
  entries,
  selectedId,
  onSelect,
}: {
  title: string;
  entries: readonly Measurement[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={{ gap: spacing.one }}>
      <ThemedText type="small">{title}</ThemedText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {entries.map((entry) => (
          <Chip
            key={entry.id}
            label={`${entry.date} · ${formatNumber(entry.weight)} kg`}
            selected={entry.id === selectedId}
            onPress={() => onSelect(entry.id)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

export default function CompareScreen() {
  const { data } = useScreenQuery(({ db }) => listMeasurements(db));
  const [aId, setAId] = useState<string | undefined>();
  const [bId, setBId] = useState<string | undefined>();

  if (!data) return null;

  if (data.length < 2) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">Log at least two entries to compare them.</ThemedText>
      </Screen>
    );
  }

  // Newest first: by default compare the one before the latest (A) with the latest (B).
  const a = data.find((entry) => entry.id === (aId ?? data[1].id)) ?? data[1];
  const b = data.find((entry) => entry.id === (bId ?? data[0].id)) ?? data[0];
  const rows = compareMeasurements(a, b).filter((row) => row.a !== null || row.b !== null);

  return (
    <Screen>
      <EntryPicker title="A" entries={data} selectedId={a.id} onSelect={setAId} />
      <EntryPicker title="B" entries={data} selectedId={b.id} onSelect={setBId} />

      <Card>
        <View style={styles.row}>
          <ThemedText type="smallBold" style={styles.name}>
            Measurement
          </ThemedText>
          <ThemedText type="smallBold" style={styles.cell}>
            A
          </ThemedText>
          <ThemedText type="smallBold" style={styles.cell}>
            B
          </ThemedText>
          <ThemedText type="smallBold" style={styles.cell}>
            Diff.
          </ThemedText>
        </View>
        {rows.map((row) => (
          <View key={row.field} style={styles.row}>
            <ThemedText type="small" style={styles.name}>
              {labelFor(row.field)}
            </ThemedText>
            <ThemedText type="small" style={styles.cell}>
              {show(row.a)}
            </ThemedText>
            <ThemedText type="small" style={styles.cell}>
              {show(row.b)}
            </ThemedText>
            <ThemedText type="small" style={styles.cell}>
              {row.difference === null ? '–' : formatSigned(row.difference)}
            </ThemedText>
          </View>
        ))}
        <ThemedText type="small" themeColor="textSecondary">
          A difference (B minus A) only exists when both entries have the measurement.
        </ThemedText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: {
    gap: spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
  },
  name: {
    flex: 2,
  },
  cell: {
    flex: 1,
    textAlign: 'right',
  },
});
