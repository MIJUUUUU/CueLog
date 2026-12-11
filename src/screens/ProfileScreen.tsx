import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar, CharacterPicker } from '../components/Avatar';
import { Button, Field, s } from '../components/ui';
import { User } from '../core/auth';
import { Deck } from '../core/model';
import { ThemeFamily, ThemeMode } from '../platform/themeMode';
import { families, theme } from '../theme';

const c = theme.colors;
const FAMILIES: { family: ThemeFamily; label: string }[] = [
  { family: 'default', label: '기본' },
  { family: 'mono', label: '흑백' },
];
const THEMES: { mode: ThemeMode; label: string }[] = [
  { mode: 'system', label: '시스템 설정' },
  { mode: 'light', label: '라이트' },
  { mode: 'dark', label: '다크' },
];

type Props = {
  user: User;
  decks: Deck[];
  themeMode: ThemeMode;
  themeFamily: ThemeFamily;
  /** false on native: dark mode is web-only for now. */
  canChangeTheme: boolean;
  /** Applies every change at once (pressed "저장"). Resolves '' on success or an error message. */
  onSave: (changes: { name: string; avatar: number; family: ThemeFamily; mode: ThemeMode }) => Promise<string>;
  onSignOut: () => void;
  onBack: () => void;
};

export default function ProfileScreen(props: Props) {
  const { user, decks } = props;
  // Everything below is a draft until "저장" is pressed.
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar ?? 0);
  const [family, setFamily] = useState(props.themeFamily);
  const [mode, setMode] = useState(props.themeMode);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const changed =
    name.trim() !== user.name ||
    avatar !== (user.avatar ?? 0) ||
    family !== props.themeFamily ||
    mode !== props.themeMode;
  async function save() {
    setSaving(true);
    setError(await props.onSave({ name, avatar, family, mode }));
    setSaving(false);
  }
  const sessions = decks.reduce((sum, d) => sum + d.sessions.length, 0);
  return (
    <View style={styles.root}>
      <View style={[s.panel, styles.head]}>
        <Avatar avatar={user.avatar} name={user.name} size={72} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.h1}>{user.name}</Text>
          <Text style={s.muted}>
            {user.email} · {new Date(user.createdAt).toLocaleDateString('ko-KR')} 가입
          </Text>
        </View>
        <Button compact icon="grid" onPress={props.onBack}>
          내 발표
        </Button>
      </View>
      <View style={styles.stats}>
        <Stat label="발표" value={`${decks.length}개`} />
        <Stat label="연습" value={`${sessions}회`} />
      </View>
      <View style={[s.panel, { gap: 16 }]}>
        <Text style={s.h2}>프로필 설정</Text>
        <Text style={s.label}>캐릭터</Text>
        <CharacterPicker value={avatar} name={name} onChange={setAvatar} />
        <Field label="닉네임" value={name} onChangeText={setName} maxLength={12} />
      </View>
      <View style={[s.panel, { gap: 16 }]}>
        <Text style={s.h2}>화면 테마</Text>
        <View style={styles.families} accessibilityRole="radiogroup">
          {FAMILIES.map(({ family: option, label }) => {
            const p = families[option].light.colors;
            const selected = family === option;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityLabel={`${label} 테마`}
                accessibilityState={{ checked: selected, disabled: !props.canChangeTheme }}
                disabled={!props.canChangeTheme}
                onPress={() => setFamily(option)}
                style={[styles.familyCard, selected && styles.familyActive]}
              >
                {/* a tiny worksheet drawn in that theme's own colors */}
                <View style={[styles.preview, { backgroundColor: p.surface, borderColor: p.border }]}>
                  <View style={[styles.previewHalf, { borderColor: p.border }]}>
                    <View style={[styles.previewBar, { backgroundColor: p.text, width: '60%' }]} />
                  </View>
                  <View style={styles.previewHalf}>
                    <View style={[styles.previewBar, { backgroundColor: p.text, width: '80%' }]} />
                    <View style={[styles.previewBar, { backgroundColor: p.muted, width: '55%', opacity: 0.5 }]} />
                    <View
                      style={[
                        styles.previewButton,
                        option === 'mono'
                          ? { borderColor: p.border, backgroundColor: p.surface }
                          : { borderColor: 'transparent', backgroundColor: '#43566F' },
                      ]}
                    />
                  </View>
                </View>
                <Text style={[styles.segmentText, selected && { color: c.text }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={s.label}>밝기</Text>
        <View style={styles.segment} accessibilityRole="radiogroup">
          {THEMES.map(({ mode: option, label }) => (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: mode === option, disabled: !props.canChangeTheme }}
              disabled={!props.canChangeTheme}
              onPress={() => setMode(option)}
              style={[styles.segmentItem, mode === option && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, mode === option && { color: c.text }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {!props.canChangeTheme && <Text style={s.muted}>테마와 다크 모드는 지금 웹에서만 쓸 수 있어요.</Text>}
      </View>
      <View style={[s.panel, styles.footer]}>
        <Button variant="danger" icon="log-out" onPress={props.onSignOut}>
          로그아웃
        </Button>
        <View style={{ flex: 1 }}>
          {!!error && <Text style={styles.error}>{error}</Text>}
          {!error && changed && <Text style={s.muted}>저장하지 않은 변경 사항이 있어요.</Text>}
        </View>
        <Button variant="primary" icon="check" disabled={!changed} loading={saving} onPress={() => void save()}>
          저장
        </Button>
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={[s.panel, { flex: 1, gap: 4, padding: 20 }]}>
      <Text style={s.label}>{label}</Text>
      <Text style={s.h2}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 20, flexWrap: 'wrap' },
  stats: { flexDirection: 'row', gap: 16 },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    backgroundColor: c.secondary,
    alignSelf: 'flex-start',
  },
  segmentItem: { height: 36, paddingHorizontal: 16, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: c.surface },
  families: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  familyCard: {
    width: 160,
    gap: 8,
    padding: 8,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  familyActive: { borderColor: c.primary },
  preview: { width: '100%', height: 78, borderRadius: 10, borderWidth: 1, flexDirection: 'row', overflow: 'hidden' },
  previewHalf: { flex: 1, padding: 8, gap: 6, borderRightWidth: 1, borderColor: 'transparent' },
  previewBar: { height: 6, borderRadius: 3 },
  previewButton: { marginTop: 'auto', alignSelf: 'flex-end', width: 30, height: 12, borderRadius: 4, borderWidth: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, flexWrap: 'wrap' },
  error: { color: c.danger, fontSize: 14 },
  segmentText: { fontSize: 14, fontWeight: '600', color: c.muted },
});
