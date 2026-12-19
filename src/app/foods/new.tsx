import { useRouter } from 'expo-router';

import { FoodForm } from '@/components/food-form';
import { Screen } from '@/components/screen';
import { createFood } from '@/db/repositories/food-edit';
import { useDbContext } from '@/db/use-db-context';

export default function NewFoodScreen() {
  const ctx = useDbContext();
  const router = useRouter();

  return (
    <Screen>
      <FoodForm
        initial={null}
        onSubmit={async (values) => {
          await createFood(ctx, values);
          router.back();
          return 'saved';
        }}
      />
    </Screen>
  );
}
