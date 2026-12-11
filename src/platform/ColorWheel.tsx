import React from 'react';
import { Pressable, View } from 'react-native';

const COLORS = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#00C7BE', '#007AFF', '#5856D6', '#AF52DE', '#FF2D92'];

/** Native: a row of colors in place of the color wheel (web-only for now). */
export default function ColorWheel({ disabled, onPick }: { disabled?: boolean; onPick: (color: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, opacity: disabled ? 0.45 : 1 }}>
      {COLORS.map((color) => (
        <Pressable
          key={color}
          accessibilityRole="button"
          accessibilityLabel={color}
          disabled={disabled}
          onPress={() => onPick(color)}
          style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color }}
        />
      ))}
    </View>
  );
}
