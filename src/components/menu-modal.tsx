import { View } from 'react-native';

import { Button } from '@/components/button';
import { LogModal } from '@/components/log-modal';
import { spacing } from '@/theme/tokens';

interface MenuModalProps {
  title: string;
  items: readonly { label: string; onPress: () => void }[];
  onClose: () => void;
}

/** A short list of actions in a pop-up. Choosing one closes it. */
export function MenuModal({ title, items, onClose }: MenuModalProps) {
  return (
    <LogModal title={title} onClose={onClose}>
      <View style={{ gap: spacing.two }}>
        {items.map((item) => (
          <Button
            key={item.label}
            title={item.label}
            variant="secondary"
            onPress={() => {
              onClose();
              item.onPress();
            }}
          />
        ))}
        <Button title="Cancel" variant="link" onPress={onClose} />
      </View>
    </LogModal>
  );
}
