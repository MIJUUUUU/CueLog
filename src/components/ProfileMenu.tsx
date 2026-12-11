import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { User } from '../core/auth';
import { Avatar, ProviderBadge } from './Avatar';
import { theme } from '../theme';
import { Icon, IconName } from './ui';

const c = theme.colors;

type Props = {
  user: User;
  dark: boolean;
  onProfile: () => void;
  onSettings: () => void;
  onToggleTheme: () => void;
  onSignOut: () => void;
};

/**
 * Profile circle in the header. Hover shows a menu below it and hides it when the pointer leaves;
 * clicking the circle opens the profile page.
 */
export default function ProfileMenu({ user, dark, onProfile, onSettings, onToggleTheme, onSignOut }: Props) {
  const [open, setOpen] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setOpen(true);
  };
  // A short delay lets the pointer travel from the circle into the menu.
  const hide = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setOpen(false), 120);
  };
  const wrap = useRef<View>(null);
  // Web: plain mouseenter/mouseleave on the area that holds both the circle and the menu.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = wrap.current as unknown as HTMLElement | null;
    el?.addEventListener('mouseenter', show);
    el?.addEventListener('mouseleave', hide);
    return () => {
      el?.removeEventListener('mouseenter', show);
      el?.removeEventListener('mouseleave', hide);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  return (
    <View ref={wrap} style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="내 프로필"
        onPress={run(onProfile)}
        onFocus={show}
        onBlur={hide}
        style={({ hovered }: any) => [styles.circle, (hovered || open) && styles.circleActive]}
      >
        <Avatar avatar={user.avatar} name={user.name} />
      </Pressable>
      {open && (
        <View style={styles.menuArea}>
          <View style={styles.menu} accessibilityRole="menu">
            <View style={styles.menuHead}>
              <Avatar avatar={user.avatar} name={user.name} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {user.name}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <ProviderBadge provider={user.provider} size={14} />
                  <Text style={styles.email} numberOfLines={1}>
                    {user.email}
                  </Text>
                </View>
              </View>
            </View>
            <Item icon="user" label="내 프로필" onPress={run(onProfile)} />
            <Item icon="settings" label="설정" onPress={run(onSettings)} />
            <Item icon={dark ? 'sun' : 'moon'} label={dark ? '라이트 모드로' : '다크 모드로'} onPress={onToggleTheme} />
            <View style={styles.separator} />
            <Item icon="log-out" label="로그아웃" onPress={run(onSignOut)} />
          </View>
        </View>
      )}
    </View>
  );
}

function Item({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ hovered }: any) => [styles.item, hovered && { backgroundColor: c.secondary }]}
    >
      <Icon name={icon} size={16} color={c.muted} />
      <Text style={styles.itemText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative' },
  circle: { padding: 3, borderRadius: 24, borderWidth: 2, borderColor: 'transparent' },
  circleActive: { borderColor: c.softBorder },
  // paddingTop bridges the gap so the pointer can move from the circle to the menu without closing it.
  menuArea: { position: 'absolute', top: '100%', right: 0, paddingTop: 8, zIndex: 100 },
  menu: {
    width: 248,
    padding: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    shadowColor: '#0B1220',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 16,
  },
  menuHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, marginBottom: 4 },
  name: { fontSize: 15, fontWeight: '700', color: c.text },
  email: { fontSize: 13, color: c.muted },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 40, paddingHorizontal: 10, borderRadius: 8 },
  itemText: { fontSize: 14, color: c.text, fontWeight: '500' },
  separator: { height: 1, backgroundColor: c.border, marginVertical: 6, marginHorizontal: 6 },
});
