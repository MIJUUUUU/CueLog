import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { User } from '../core/auth';
import { isLive, Screen } from '../screens/types';
import { theme } from '../theme';
import ProfileMenu from './ProfileMenu';
import { Button, Icon, IconButton, s } from './ui';

const c = theme.colors;

type Props = {
  screen: Screen;
  user: User;
  dark: boolean;
  /** Error or progress text; empty when all is well. */
  status: string;
  /** Last successful save; shown quietly as "저장됨" while editing. */
  savedAt: number | null;
  leaving: boolean;
  onHome: () => void;
  onOpenViewSettings: () => void;
  onFinish: () => void;
  onProfile: () => void;
  onSettings: () => void;
  onToggleTheme: () => void;
  onSignOut: () => void;
};

export default function AppHeader(props: Props) {
  const { screen, status, savedAt, leaving } = props;
  const live = isLive(screen);
  const editing = screen === 'editor' || screen === 'ready';
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cuelog 홈"
        disabled={leaving}
        onPress={props.onHome}
        style={styles.brandArea}
      >
        <Text style={styles.brand}>Cuelog</Text>
      </Pressable>
      {live ? (
        <View style={styles.actions}>
          <Text style={[s.label, { color: c.primary }]}>{screen === 'practice' ? '발표 연습' : '실전 연습'}</Text>
          <IconButton name="sliders" label="보기 설정" size={18} onPress={props.onOpenViewSettings} />
          <Button compact onPress={props.onFinish}>
            종료
          </Button>
        </View>
      ) : (
        <View style={styles.actions}>
          {status ? (
            <Text style={[s.muted, { maxWidth: 260 }]} numberOfLines={1}>
              {status}
            </Text>
          ) : (
            editing &&
            savedAt && (
              <View style={styles.saved} accessibilityLabel="모든 변경 사항이 저장됨">
                <Icon name="check" size={14} color={c.success} />
                <Text style={styles.savedText}>저장됨</Text>
              </View>
            )
          )}
          {screen !== 'home' && (
            <Button variant="ghost" compact icon="grid" loading={leaving} onPress={props.onHome}>
              내 발표
            </Button>
          )}
          <ProfileMenu
            user={props.user}
            dark={props.dark}
            onProfile={props.onProfile}
            onSettings={props.onSettings}
            onToggleTheme={props.onToggleTheme}
            onSignOut={props.onSignOut}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { height: 64, backgroundColor: c.surface, borderBottomWidth: 1, borderColor: c.border, zIndex: 30 },
  brandArea: { position: 'absolute', left: 24, top: 0, bottom: 0, justifyContent: 'center' },
  actions: {
    position: 'absolute',
    right: 24,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brand: { fontSize: 19, letterSpacing: -0.6, fontWeight: '700', color: c.text },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  savedText: { fontSize: 13, color: c.muted, fontWeight: '500' },
});
