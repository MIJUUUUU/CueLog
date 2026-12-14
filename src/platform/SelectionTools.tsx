import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SelectionAnchor } from '../core/selection';
import { theme } from '../theme';
export default function SelectionTools({
  children,
  onClose,
}: {
  anchor?: SelectionAnchor;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.scrim}>
        <Pressable accessibilityLabel="메모 닫기" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.card}>{children}</View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.glass.scrim },
  card: {
    minWidth: 240,
    maxWidth: 360,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
  },
});
