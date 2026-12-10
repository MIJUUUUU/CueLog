import React from 'react';
import { View } from 'react-native';
import { SelectionAnchor } from '../core/selection';
export default function SelectionTools({
  children,
}: {
  anchor?: SelectionAnchor;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <View style={{ borderWidth: 1, borderColor: '#E5E8EB', borderRadius: 26, backgroundColor: '#fff' }}>
      {children}
    </View>
  );
}
