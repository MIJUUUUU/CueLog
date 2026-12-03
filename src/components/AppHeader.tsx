import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { isLive, Screen } from '../screens/types';
import { theme } from '../theme';
import { Button, IconButton, s } from './ui';

const c = theme.colors;

type Props = {
  screen: Screen;
  status: string;
  leaving: boolean;
  onHome: () => void;
  onOpenViewSettings: () => void;
  onFinish: () => void;
};

export default function AppHeader({ screen, status, leaving, onHome, onOpenViewSettings, onFinish }: Props) {
  const live = isLive(screen);
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cuelog 홈"
        disabled={leaving}
        onPress={onHome}
        style={styles.brandArea}
      >
        <Text style={styles.brand}>Cuelog</Text>
      </Pressable>
      {screen === 'home' ? null : live ? (
        <View style={styles.actions}>
          <Text style={[s.label, { color: c.primary }]}>{screen === 'practice' ? '발표 연습' : '실전 연습'}</Text>
          <IconButton name="sliders" label="보기 설정" size={18} onPress={onOpenViewSettings} />
          <Button compact onPress={onFinish}>
            종료
          </Button>
        </View>
      ) : (
        <View style={styles.actions}>
          {!!status && (
            <Text style={[s.muted, { maxWidth: 210 }]} numberOfLines={1}>
              {status}
            </Text>
          )}
          <Button variant="ghost" compact icon="grid" loading={leaving} onPress={onHome}>
            내 발표
          </Button>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { height: 64, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: c.border },
  brandArea: { position: 'absolute', left: 24, top: 0, bottom: 0, justifyContent: 'center' },
  actions: {
    position: 'absolute',
    right: 24,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brand: { fontSize: 19, letterSpacing: -0.6, fontWeight: '700', color: c.text },
});
