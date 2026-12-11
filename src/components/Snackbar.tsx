import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Toast } from '../hooks/useToast';
import { theme } from '../theme';
import { Icon, IconName } from './ui';

const c = theme.colors;
const icons: Record<Toast['kind'], { name: IconName; color: string }> = {
  info: { name: 'info', color: c.primary },
  success: { name: 'check', color: c.success },
  error: { name: 'alert-circle', color: c.danger },
};

/** Floating message that slides in and fades out. `top`: show under the header instead of at the bottom. */
export default function Snackbar({
  toast,
  top,
  onDismiss,
}: {
  toast: Toast | null;
  top?: boolean;
  onDismiss: () => void;
}) {
  const [shown, setShown] = useState<Toast | null>(toast);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (toast) setShown(toast);
    Animated.timing(anim, {
      toValue: toast ? 1 : 0,
      duration: toast ? 220 : 180,
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => finished && !toast && setShown(null));
  }, [toast?.id, !!toast]);
  if (!shown) return null;
  const icon = icons[shown.kind];
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        top ? { top: 76 } : { bottom: 28 },
        {
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [top ? -10 : 12, 0] }) }],
        },
      ]}
    >
      <Pressable accessibilityLiveRegion="polite" accessibilityRole="alert" onPress={onDismiss} style={styles.bar}>
        <View style={styles.iconWrap}>
          <Icon name={icon.name} size={14} color={icon.color} />
        </View>
        <Text style={styles.text}>{shown.text}</Text>
        {shown.action && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              shown.action!.onPress();
              onDismiss();
            }}
            style={({ hovered }: any) => [styles.action, hovered && { opacity: 0.8 }]}
          >
            <Text style={styles.actionText}>{shown.action.label}</Text>
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 50 },
  bar: {
    maxWidth: 520,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 10,
    paddingRight: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: c.toast,
    shadowColor: '#0B1220',
    shadowOpacity: 0.22,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  iconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.toastText,
  },
  action: { marginLeft: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: c.toastText },
  actionText: { color: c.toast, fontSize: 13, fontWeight: '700' },
  text: { color: c.toastText, fontSize: 14, lineHeight: 20, fontWeight: '600', flexShrink: 1 },
});
