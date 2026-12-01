import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '../theme';
const c = theme.colors;
export type IconName = React.ComponentProps<typeof Feather>['name'];
export const Icon = ({ name, color = c.muted, size = 20 }: { name: IconName; color?: string; size?: number }) => <Feather name={name} color={color} size={size} />;
export function Button({ children, onPress, variant = 'secondary', icon, disabled, loading, compact = false }: { children?: React.ReactNode; onPress: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; icon?: IconName; disabled?: boolean; loading?: boolean; compact?: boolean }) {
  const [focus, setFocus] = useState(false); const color = variant === 'primary' ? '#fff' : variant === 'danger' ? c.danger : c.text;
  return <Pressable accessibilityRole="button" accessibilityLabel={typeof children === 'string' ? children : undefined} accessibilityState={{ disabled: disabled || loading }} disabled={disabled || loading} onPress={onPress} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={({ pressed, hovered }: any) => [s.button, { paddingHorizontal: compact ? 12 : 20, backgroundColor: variant === 'primary' ? pressed ? c.primaryPressed : hovered ? c.primaryHover : c.primary : variant === 'ghost' ? hovered ? c.secondary : 'transparent' : pressed ? c.border : c.secondary, borderColor: focus ? c.primary : 'transparent', opacity: disabled || loading ? .5 : 1 }]}>{loading ? <ActivityIndicator color={color} /> : icon ? <Icon name={icon} color={color} size={18} /> : null}<Text style={{ color, fontSize: 15, fontWeight: '600' }}>{children}</Text></Pressable>;
}
export function Field({ label, ...props }: TextInputProps & { label: string }) { const [focus, setFocus] = useState(false); return <View style={{ gap: 8 }}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} placeholderTextColor={c.muted} {...props} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={[s.input, props.multiline && { minHeight: 130, textAlignVertical: 'top', lineHeight: 26 }, props.style, focus && { borderColor: c.primary }]} /></View>; }
export function Dialog({ visible, title, children, onClose }: { visible: boolean; title: string; children: React.ReactNode; onClose: () => void }) { return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}><View style={s.scrim}><View accessibilityViewIsModal style={s.dialog}><View style={s.row}><Text accessibilityRole="header" style={s.h2}>{title}</Text><Button compact variant="ghost" onPress={onClose}>닫기</Button></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 20 }}>{children}</ScrollView></View></View></Modal>; }
export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' },
  button: { height: theme.buttonHeight, borderRadius: theme.radius, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  label: { fontSize: 14, color: c.muted, fontWeight: '600' }, body: { fontSize: 16, color: c.text, lineHeight: 26 }, muted: { fontSize: 14, color: c.muted, lineHeight: 23 },
  h1: { fontSize: 32, lineHeight: 43, fontWeight: '700', color: c.text, letterSpacing: -1 }, h2: { fontSize: 22, lineHeight: 30, color: c.text, fontWeight: '700', letterSpacing: -.5 },
  input: { minHeight: 48, borderWidth: 1, borderColor: c.inputBorder, borderRadius: 12, padding: 12, fontSize: 16, color: c.text, backgroundColor: c.surface },
  scrim: { flex: 1, backgroundColor: '#10182866', alignItems: 'center', justifyContent: 'center', padding: 24 }, dialog: { width: '100%', maxWidth: 520, maxHeight: '90%', backgroundColor: c.surface, borderRadius: 24, padding: 24, gap: 24 },
  panel: { backgroundColor: c.surface, borderRadius: theme.cardRadius, borderWidth: 1, borderColor: c.border, padding: 24, gap: 20 },
});
