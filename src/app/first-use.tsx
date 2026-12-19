import { useRouter } from 'expo-router';

import { ProfileForm } from '@/components/profile-form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { todayIso } from '@/components/local-date';
import { completeFirstUse } from '@/db/repositories/profile-setup';
import { dismissFirstUse } from '@/db/repositories/settings-repository';
import { useDbContext } from '@/db/use-db-context';

export default function FirstUseScreen() {
  const ctx = useDbContext();
  const router = useRouter();
  const today = todayIso();

  return (
    <Screen insetTop>
      <ThemedText type="title">Let&apos;s get started</ThemedText>
      <ThemedText themeColor="textSecondary">
        Without this data, the calculations stay unavailable.
      </ThemedText>
      <ProfileForm
        mode="firstUse"
        initial={null}
        today={today}
        submitLabel="Save and start"
        onSubmit={async (values) => {
          await completeFirstUse(ctx, values, today);
          router.replace('/');
        }}
        secondaryAction={{
          title: 'Skip for now',
          onPress: () => {
            dismissFirstUse(ctx, today).then(() => router.replace('/'));
          },
        }}
      />
    </Screen>
  );
}
