import React from 'react';
import { ScrollView, StyleProp, View, ViewStyle } from 'react-native';

/**
 * A region that scrolls on its own when the screen is fitted to the window (no page scroll).
 * When not fitted, it is a plain View and the page scrolls as usual.
 *
 * `fill` (default): take all remaining height, e.g. the script area.
 * `fill={false}`: be as tall as the content, shrinking and scrolling only when space runs out, e.g. lists.
 */
export default function FitScroll({
  fit,
  fill = true,
  style,
  children,
}: {
  fit: boolean;
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  if (!fit) return <View style={[fill && { flex: 1 }, style]}>{children}</View>;
  return (
    <ScrollView
      style={fill ? { flex: 1 } : { flexGrow: 0, flexShrink: 1, minHeight: 0 }}
      contentContainerStyle={[fill && { flexGrow: 1 }, style]}
    >
      {children}
    </ScrollView>
  );
}
