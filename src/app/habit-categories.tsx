import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CategoryBadge } from '@/components/category-badge';
import { CategoryForm } from '@/components/category-form';
import { ChipGroup } from '@/components/chip';
import { confirmDialog } from '@/components/confirm-dialog';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import {
  deleteHabitCategory,
  listHabitCategories,
  saveHabitCategory,
  type HabitCategoryWithCount,
} from '@/db/repositories/habit-category-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import { spacing } from '@/theme/tokens';

/** A category with habits being deleted, and the one its habits will move to. */
interface Deleting {
  id: string;
  moveTo: string | null;
}

export default function HabitCategoriesScreen() {
  const ctx = useDbContext();
  const { data, error, reload } = useScreenQuery(async ({ db }) => listHabitCategories(db));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const [newFormVersion, setNewFormVersion] = useState(0);

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load categories: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const namesExcept = (id: string | null) => data.filter((category) => category.id !== id).map((category) => category.name);

  const remove = async (category: HabitCategoryWithCount, moveTo?: string) => {
    const outcome = await deleteHabitCategory(ctx, category.id, moveTo);
    if (outcome !== 'deleted') {
      Alert.alert('Could not delete', 'Choose another category to move the habits to.');
      return;
    }
    setDeleting(null);
    reload();
  };

  const askDelete = async (category: HabitCategoryWithCount) => {
    if (category.habitCount > 0) {
      setEditingId(null);
      setDeleting({ id: category.id, moveTo: null });
      return;
    }
    const confirmed = await confirmDialog({
      title: `Delete "${category.name}"?`,
      message: 'This category has no habits.',
      confirm: 'Delete',
      destructive: true,
    });
    if (confirmed) await remove(category);
  };

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        A habit belongs to one category. The color and the icon tell categories apart in the lists.
      </ThemedText>

      {data.length === 0 ? (
        <ThemedText themeColor="textSecondary">No categories yet. Create the first one below.</ThemedText>
      ) : null}

      {data.map((category) => {
        const others = data.filter((other) => other.id !== category.id);
        const isDeleting = deleting?.id === category.id;

        return (
          <Card key={category.id}>
            <View style={styles.header}>
              <CategoryBadge color={category.color} icon={category.icon} />
              <View style={styles.grow}>
                <ThemedText>{category.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {category.habitCount} {category.habitCount === 1 ? 'habit' : 'habits'}
                </ThemedText>
              </View>
            </View>

            {editingId === category.id ? (
              <CategoryForm
                initial={category}
                otherNames={namesExcept(category.id)}
                submitLabel="Save category"
                onSubmit={async (values) => {
                  await saveHabitCategory(ctx, values, category.id);
                  setEditingId(null);
                  reload();
                }}
                onCancel={() => setEditingId(null)}
              />
            ) : isDeleting ? (
              <View style={{ gap: spacing.three }}>
                {others.length === 0 ? (
                  <ThemedText themeColor="textSecondary">
                    Create another category first, so the {category.habitCount}{' '}
                    {category.habitCount === 1 ? 'habit has' : 'habits have'} somewhere to go.
                  </ThemedText>
                ) : (
                  <>
                    <ThemedText>
                      Move the {category.habitCount} {category.habitCount === 1 ? 'habit' : 'habits'} to:
                    </ThemedText>
                    <ChipGroup
                      options={others.map((other) => ({ value: other.id, label: other.name }))}
                      value={deleting.moveTo}
                      onChange={(moveTo) => setDeleting({ id: category.id, moveTo })}
                    />
                    <Button
                      title="Move and delete"
                      disabled={deleting.moveTo === null}
                      onPress={() => remove(category, deleting.moveTo ?? undefined)}
                    />
                  </>
                )}
                <Button title="Cancel" variant="link" onPress={() => setDeleting(null)} />
              </View>
            ) : (
              <View style={styles.row}>
                <View style={styles.grow}>
                  <Button
                    title="Edit"
                    variant="secondary"
                    onPress={() => {
                      setDeleting(null);
                      setEditingId(category.id);
                    }}
                  />
                </View>
                <View style={styles.grow}>
                  <Button title="Delete" variant="secondary" onPress={() => askDelete(category)} />
                </View>
              </View>
            )}
          </Card>
        );
      })}

      <Card title="New category">
        <CategoryForm
          key={newFormVersion}
          initial={null}
          otherNames={namesExcept(null)}
          submitLabel="Create category"
          onSubmit={async (values) => {
            await saveHabitCategory(ctx, values);
            setNewFormVersion((version) => version + 1);
            reload();
          }}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.three,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.two,
  },
  grow: {
    flex: 1,
  },
});
