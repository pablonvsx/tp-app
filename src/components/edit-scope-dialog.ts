import { Alert } from 'react-native';

import type { EditScope } from '@/db/repositories/food-edit';

/**
 * Asks whether an edit of a food or recipe applies only from now on or also to the meals
 * already logged. Resolves to null when the user cancels or dismisses the dialog.
 */
export function askEditScope(name: string, mealCount: number): Promise<EditScope | null> {
  return new Promise((resolve) => {
    Alert.alert(
      'Apply to which entries?',
      `${name} appears in ${mealCount} ${mealCount === 1 ? 'meal' : 'meals'} already logged.`,
      [
        { text: 'Only from now on', onPress: () => resolve('from-now-on') },
        { text: 'Also to past entries', onPress: () => resolve('past-too') },
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}
