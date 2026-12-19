import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import {
  addMealType,
  deleteMealType,
  isOtherMealType,
  listMealTypes,
  moveMealType,
  renameMealType,
} from '@/db/repositories/meal-type-repository';
import { useDbContext, useScreenQuery } from '@/db/use-db-context';
import type { MealType } from '@/domain/types';
import { validateMealTypeName } from '@/domain/validation-diet';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export default function MealTypesScreen() {
  const ctx = useDbContext();
  const theme = useTheme();
  const { data, error, reload } = useScreenQuery(async ({ db }) => listMealTypes(db));
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [newName, setNewName] = useState('');
  const [fieldError, setFieldError] = useState<{ id: string | 'new'; message: string } | null>(null);

  if (error) {
    return (
      <Screen>
        <ThemedText themeColor="accentSoft">Could not load meal types: {error}</ThemedText>
      </Screen>
    );
  }
  if (!data) return null;

  const namesExcept = (id: string | null) => data.filter((type) => type.id !== id).map((type) => type.name);

  const add = async () => {
    const result = validateMealTypeName(newName, namesExcept(null));
    if (!result.ok) {
      setFieldError({ id: 'new', message: result.errors.name! });
      return;
    }
    await addMealType(ctx, result.value);
    setNewName('');
    setFieldError(null);
    reload();
  };

  const rename = async (type: MealType) => {
    const result = validateMealTypeName(renameText, namesExcept(type.id));
    if (!result.ok) {
      setFieldError({ id: type.id, message: result.errors.name! });
      return;
    }
    await renameMealType(ctx, type.id, result.value);
    setRenamingId(null);
    setFieldError(null);
    reload();
  };

  const move = async (type: MealType, direction: 'up' | 'down') => {
    await moveMealType(ctx, type.id, direction);
    reload();
  };

  const confirmDelete = (type: MealType) => {
    if (isOtherMealType(type.id)) {
      Alert.alert('Cannot delete', '"Other" is always available, so it cannot be deleted.');
      return;
    }
    Alert.alert(`Delete "${type.name}"?`, 'Meals already logged are not changed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const outcome = await deleteMealType(ctx, type.id);
          if (outcome === 'in-use') {
            Alert.alert(
              'Cannot delete',
              `"${type.name}" is used by logged meals or by the meal plan. Rename it instead.`,
            );
          }
          reload();
        },
      },
    ]);
  };

  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        The order here is the order of the diary and the meal list.
      </ThemedText>

      {data.map((type, index) => (
        <Card key={type.id}>
          {renamingId === type.id ? (
            <>
              <TextField
                label="Name"
                value={renameText}
                onChangeText={setRenameText}
                error={fieldError?.id === type.id ? fieldError.message : undefined}
                keyboardType="default"
              />
              <View style={styles.row}>
                <View style={styles.grow}>
                  <Button title="Save" onPress={() => rename(type)} />
                </View>
                <View style={styles.grow}>
                  <Button
                    title="Cancel"
                    variant="secondary"
                    onPress={() => {
                      setRenamingId(null);
                      setFieldError(null);
                    }}
                  />
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={styles.row}>
                <ThemedText style={styles.grow}>{type.name}</ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${type.name} up`}
                  disabled={index === 0}
                  onPress={() => move(type, 'up')}
                  hitSlop={spacing.two}
                >
                  <SymbolView
                    name={{ android: 'arrow_upward' }}
                    size={24}
                    tintColor={index === 0 ? theme.border : theme.text}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${type.name} down`}
                  disabled={index === data.length - 1}
                  onPress={() => move(type, 'down')}
                  hitSlop={spacing.two}
                >
                  <SymbolView
                    name={{ android: 'arrow_downward' }}
                    size={24}
                    tintColor={index === data.length - 1 ? theme.border : theme.text}
                  />
                </Pressable>
              </View>
              <View style={styles.row}>
                <View style={styles.grow}>
                  <Button
                    title="Rename"
                    variant="secondary"
                    onPress={() => {
                      setRenamingId(type.id);
                      setRenameText(type.name);
                      setFieldError(null);
                    }}
                  />
                </View>
                <View style={styles.grow}>
                  <Button title="Delete" variant="secondary" onPress={() => confirmDelete(type)} />
                </View>
              </View>
            </>
          )}
        </Card>
      ))}

      <Card title="New meal type">
        <TextField
          label="Name"
          value={newName}
          onChangeText={setNewName}
          error={fieldError?.id === 'new' ? fieldError.message : undefined}
          keyboardType="default"
        />
        <Button title="Add" onPress={add} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.two,
  },
  grow: {
    flex: 1,
  },
});
