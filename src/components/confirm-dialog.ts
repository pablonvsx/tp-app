import { Alert } from 'react-native';

/**
 * A yes or no question. Resolves to true on confirm and to false on cancel or when the dialog
 * is dismissed. `destructive` draws the confirm button as a warning.
 */
export function confirmDialog(options: {
  title: string;
  message: string;
  confirm: string;
  destructive?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      options.title,
      options.message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        {
          text: options.confirm,
          style: options.destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
