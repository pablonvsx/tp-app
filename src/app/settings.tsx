import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ChipGroup } from '@/components/chip';
import { confirmDialog } from '@/components/confirm-dialog';
import { todayIso } from '@/components/local-date';
import { MarginForm } from '@/components/margin-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { pickBackupText, shareBackup, shareCsv } from '@/db/backup-files';
import { importBackup, readBackup } from '@/db/repositories/backup-repository';
import { getSettings, setMarginKcal } from '@/db/repositories/settings-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import {
  describeBackup,
  describeImportQuestion,
  describeImportResult,
  type ImportMode,
} from '@/domain/backup';
import type { ThemeSetting } from '@/theme/resolve-scheme';
import { useThemeSetting } from '@/theme/theme-provider';
import type { CsvArea } from '@/domain/csv-export';

const MODE_OPTIONS: readonly { value: ImportMode; label: string }[] = [
  { value: 'merge', label: 'Merge' },
  { value: 'replace', label: 'Replace' },
];

const THEME_OPTIONS: readonly { value: ThemeSetting; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const CSV_OPTIONS: readonly { value: CsvArea; label: string }[] = [
  { value: 'diet', label: 'Diet' },
  { value: 'water', label: 'Water' },
  { value: 'workouts', label: 'Workouts' },
  { value: 'stretching', label: 'Stretching' },
  { value: 'habits', label: 'Habits' },
  { value: 'body', label: 'Body' },
];

const MODE_HINT: Record<ImportMode, string> = {
  merge: 'Keeps what is on this phone and adds what is new or newer in the file.',
  replace: 'Deletes what is on this phone and uses the file instead.',
};

interface Message {
  error: boolean;
  text: string;
}

export default function SettingsScreen() {
  const ctx = useDbContext();
  const theme = useThemeSetting();
  const router = useRouter();
  const [mode, setMode] = useState<ImportMode>('merge');
  const [area, setArea] = useState<CsvArea>('diet');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const { data: settings, reload } = useScreenQuery(async ({ db }) => getSettings(db));

  const exportBackupFile = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const outcome = await shareBackup(ctx.db, todayIso());
      if (outcome === 'unavailable') {
        setMessage({ error: true, text: 'Sharing files is not available on this phone.' });
      }
    } catch (cause) {
      setMessage({ error: true, text: `Could not export: ${String(cause)}` });
    } finally {
      setBusy(false);
    }
  };

  const exportCsvFile = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const outcome = await shareCsv(ctx.db, area, todayIso());
      if (outcome === 'unavailable') {
        setMessage({ error: true, text: 'Sharing files is not available on this phone.' });
      }
    } catch (cause) {
      setMessage({ error: true, text: `Could not export: ${String(cause)}` });
    } finally {
      setBusy(false);
    }
  };

  const importBackupFile = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await pickBackupText();
      if (text === null) return;

      const parsed = readBackup(text);
      if (!parsed.ok) {
        setMessage({ error: true, text: parsed.errors.file! });
        return;
      }

      const question = describeImportQuestion(mode, describeBackup(parsed.value));
      const confirmed = await confirmDialog({ ...question, destructive: mode === 'replace' });
      if (!confirmed) return;

      const summary = await importBackup(ctx, parsed.value, mode);
      reload(); // The margin and the theme may have come with the file.
      theme.refresh();
      setMessage({ error: false, text: describeImportResult(summary, mode) });
    } catch (cause) {
      setMessage({ error: true, text: `Could not import: ${String(cause)}` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Button title="Notifications" variant="secondary" onPress={() => router.push('/notifications')} />
      <Button title="Meal types" variant="secondary" onPress={() => router.push('/meal-types')} />

      <Card title="Theme">
        <ChipGroup options={THEME_OPTIONS} value={theme.setting} onChange={theme.choose} />
      </Card>

      {settings ? (
        <MarginForm
          key={settings.marginKcal}
          initial={settings.marginKcal}
          onSave={async (marginKcal) => {
            await setMarginKcal(ctx, marginKcal);
            reload();
          }}
        />
      ) : null}

      <Card title="Backup">
        <ThemedText type="small" themeColor="textSecondary">
          Your data lives only on this phone. Export a copy to keep it safe or to move to another phone.
        </ThemedText>
        <Button title="Export backup (JSON)" onPress={exportBackupFile} disabled={busy} />
      </Card>

      <Card title="Spreadsheet (CSV)">
        <ThemedText type="small" themeColor="textSecondary">
          One area at a time, to open in a spreadsheet. It cannot be imported back.
        </ThemedText>
        <ChipGroup options={CSV_OPTIONS} value={area} onChange={setArea} />
        <Button title="Export spreadsheet (CSV)" variant="secondary" onPress={exportCsvFile} disabled={busy} />
      </Card>

      <Card title="Import">
        <ThemedText type="small">When importing</ThemedText>
        <ChipGroup options={MODE_OPTIONS} value={mode} onChange={setMode} />
        <ThemedText type="small" themeColor="textSecondary">
          {MODE_HINT[mode]}
        </ThemedText>
        <Button
          title={busy ? 'Working...' : 'Import backup (JSON)'}
          variant="secondary"
          onPress={importBackupFile}
          disabled={busy}
        />
      </Card>

      {message ? (
        <ThemedText themeColor={message.error ? 'accentSoft' : 'text'}>{message.text}</ThemedText>
      ) : null}
    </Screen>
  );
}
