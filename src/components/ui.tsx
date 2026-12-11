import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '../theme';
const c = theme.colors;
export type IconName = React.ComponentProps<typeof Feather>['name'];
export const Icon = ({ name, color = c.muted, size = 20 }: { name: IconName; color?: string; size?: number }) => (
  <Feather name={name} color={color} size={size} />
);
export function IconButton({
  name,
  label,
  onPress,
  size = 20,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed, hovered }: any) => [
        s.iconButton,
        (pressed || hovered) && { backgroundColor: theme.glass.hover },
      ]}
    >
      <Icon name={name} color={c.text} size={size} />
    </Pressable>
  );
}
export function Button({
  children,
  onPress,
  variant = 'secondary',
  icon,
  disabled,
  loading,
  compact = false,
  accessibilityLabel,
}: {
  children?: React.ReactNode;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  accessibilityLabel?: string;
}) {
  const [focus, setFocus] = useState(false);
  const color = variant === 'primary' ? theme.glass.primaryText : variant === 'danger' ? c.danger : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (typeof children === 'string' ? children : undefined)}
      accessibilityState={{ disabled: disabled || loading }}
      disabled={disabled || loading}
      onPress={onPress}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      style={({ pressed, hovered }: any) => {
        const backgroundColor =
          variant === 'primary'
            ? pressed
              ? theme.glass.primaryPressed
              : hovered
                ? theme.glass.primaryHover
                : theme.glass.primary
            : variant === 'danger'
              ? pressed
                ? theme.glass.dangerPressed
                : theme.glass.danger
              : pressed
                ? theme.glass.secondaryPressed
                : hovered
                  ? theme.glass.secondaryHover
                  : variant === 'ghost'
                    ? theme.glass.ghost
                    : theme.glass.secondary;
        return [
          s.button,
          {
            paddingHorizontal: compact ? 12 : 20,
            backgroundColor,
            borderColor: focus ? c.primary : variant === 'primary' ? theme.glass.rim : theme.glass.line,
            opacity: disabled || loading ? 0.48 : 1,
          },
          Platform.OS === 'web' &&
            ({
              backdropFilter: 'blur(12px) saturate(135%)',
              WebkitBackdropFilter: 'blur(12px) saturate(135%)',
              boxShadow: variant === 'primary' ? '0 4px 12px rgba(31,49,77,.13)' : '0 3px 10px rgba(31,49,77,.07)',
            } as any),
        ];
      }}
    >
      {loading ? <ActivityIndicator color={color} /> : icon ? <Icon name={icon} color={color} size={18} /> : null}
      {children != null && <Text style={{ color, fontSize: 14, fontWeight: '600' }}>{children}</Text>}
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.muted}
        {...props}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={[
          s.input,
          props.multiline && { minHeight: 130, textAlignVertical: 'top', lineHeight: 26 },
          props.style,
          focus && { borderColor: c.primary },
        ]}
      />
    </View>
  );
}
export function Dialog({
  visible,
  title,
  children,
  onClose,
  toast,
}: {
  visible: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  toast?: string;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.scrim}>
        <View
          accessibilityViewIsModal
          style={[
            s.dialog,
            Platform.OS === 'web' &&
              ({
                backdropFilter: 'blur(24px) saturate(145%)',
                WebkitBackdropFilter: 'blur(24px) saturate(145%)',
                backgroundImage: theme.glass.dialog,
                boxShadow: `inset 0 1px 0 ${theme.glass.rim}, 0 24px 64px rgba(10,16,28,.28)`,
              } as any),
          ]}
        >
          <View style={s.row}>
            <Text accessibilityRole="header" style={s.h2}>
              {title}
            </Text>
            <Button compact variant="ghost" onPress={onClose}>
              닫기
            </Button>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 20 }}>
            {children}
          </ScrollView>
        </View>
        {!!toast && (
          <View pointerEvents="none" accessibilityLiveRegion="polite" style={s.modalToast}>
            <Text style={s.modalToastText}>{toast}</Text>
          </View>
        )}
      </View>
    </Modal>
  );
}
export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' },
  button: {
    height: theme.buttonHeight,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
    shadowColor: '#26374F',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  iconButton: {
    width: theme.buttonHeight,
    height: theme.buttonHeight,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 14, color: c.muted, fontWeight: '600' },
  body: { fontSize: 16, color: c.text, lineHeight: 26 },
  muted: { fontSize: 14, color: c.muted, lineHeight: 23 },
  h1: { fontSize: 28, lineHeight: 38, fontWeight: '700', color: c.text, letterSpacing: -1 },
  h2: { fontSize: 20, lineHeight: 28, color: c.text, fontWeight: '700', letterSpacing: -0.5 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: theme.glass.inputLine,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: c.text,
    backgroundColor: theme.glass.input,
  },
  scrim: { flex: 1, backgroundColor: theme.glass.scrim, alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    backgroundColor: theme.glass.panel,
    borderWidth: 1,
    borderColor: theme.glass.rim,
    borderRadius: 24,
    padding: 24,
    gap: 24,
    shadowColor: '#1E293B',
    shadowOpacity: 0.18,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 },
    elevation: 12,
  },
  modalToast: {
    position: 'absolute',
    bottom: 24,
    maxWidth: '90%',
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: c.toast,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 12,
    elevation: 20,
  },
  modalToastText: { color: c.toastText, fontSize: 14, lineHeight: 20 },
  panel: {
    backgroundColor: c.surface,
    borderRadius: theme.cardRadius,
    borderWidth: 1,
    borderColor: c.border,
    padding: 24,
    gap: 20,
  },
});
