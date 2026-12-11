import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar, CharacterPicker } from '../components/Avatar';
import LegalDialog from '../components/LegalDialog';
import { Button, Field, Icon, s } from '../components/ui';
import { nicknameError, User } from '../core/auth';
import { theme } from '../theme';

const c = theme.colors;

type Props = {
  user: User;
  onDone: (name: string, avatar: number, marketing: boolean) => Promise<string>;
};

/**
 * Right after signing up (email now; Kakao, Google and Apple once the server is connected):
 * pick a character and a nickname, and accept the required terms. The nickname starts as the provider's name.
 */
export default function ProfileSetupScreen({ user, onDone }: Props) {
  const [avatar, setAvatar] = useState(0);
  const [name, setName] = useState(user.name);
  const [adult, setAdult] = useState(false);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [reading, setReading] = useState<'terms' | 'privacy' | null>(null);
  const [marketing, setMarketing] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const all = adult && terms && privacy && marketing;
  const ready = adult && terms && privacy && !nicknameError(name);

  async function submit() {
    setBusy(true);
    const message = await onDone(name, avatar, marketing);
    setBusy(false);
    setError(message);
  }

  return (
    <ScrollView contentContainerStyle={styles.root} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Text accessibilityRole="header" style={s.h1}>
            프로필을 만들어요
          </Text>
          <Text style={s.muted}>나를 나타낼 캐릭터와 닉네임을 정해주세요.</Text>
        </View>
        <Avatar avatar={avatar} name={name} size={112} />
        <CharacterPicker value={avatar} name={name} onChange={setAvatar} />
        <View style={{ width: '100%' }}>
          <Field label="닉네임" value={name} onChangeText={setName} maxLength={12} placeholder="12자 이하" />
        </View>
        <View style={styles.consents}>
          <Check
            label="모두 동의"
            strong
            checked={all}
            onChange={(v) => {
              setAdult(v);
              setTerms(v);
              setPrivacy(v);
              setMarketing(v);
            }}
          />
          <View style={styles.separator} />
          <Check label="[필수] 만 14세 이상이에요" checked={adult} onChange={setAdult} />
          <Check
            label="[필수] 이용약관에 동의해요"
            checked={terms}
            onChange={setTerms}
            onView={() => setReading('terms')}
          />
          <Check
            label="[필수] 개인정보 수집·이용에 동의해요"
            checked={privacy}
            onChange={setPrivacy}
            onView={() => setReading('privacy')}
          />
          <Check label="[선택] 새 기능 소식을 받을게요" checked={marketing} onChange={setMarketing} />
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <View style={{ width: '100%' }}>
          <Button variant="primary" disabled={!ready} loading={busy} onPress={() => void submit()}>
            시작하기
          </Button>
        </View>
      </View>
      <LegalDialog doc={reading} onClose={() => setReading(null)} />
    </ScrollView>
  );
}

function Check({
  label,
  checked,
  strong,
  onChange,
  onView,
}: {
  label: string;
  checked: boolean;
  strong?: boolean;
  onChange: (v: boolean) => void;
  /** Shows a "보기" link that opens the document. */
  onView?: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked }}
        onPress={() => onChange(!checked)}
        style={[styles.check, { flex: 1 }]}
      >
        <View style={[styles.box, checked && styles.boxOn]}>
          {checked && <Icon name="check" size={14} color={c.onPrimary} />}
        </View>
        <Text style={[styles.checkText, strong && { fontWeight: '700', color: c.text }]}>{label}</Text>
      </Pressable>
      {onView && (
        <Pressable accessibilityRole="link" accessibilityLabel={`${label} 보기`} onPress={onView} style={styles.view}>
          <Text style={styles.viewText}>보기</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: c.surface },
  card: { width: '100%', maxWidth: 420, alignItems: 'center', gap: 20 },
  consents: { width: '100%', gap: 4, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.border },
  separator: { height: 1, backgroundColor: c.border, marginVertical: 4 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 },
  box: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: c.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: c.primary, borderColor: c.primary },
  checkText: { fontSize: 14, color: c.muted, flexShrink: 1 },
  view: { paddingHorizontal: 8, paddingVertical: 6 },
  viewText: { fontSize: 13, color: c.muted, textDecorationLine: 'underline' },
  error: { alignSelf: 'stretch', color: c.danger, fontSize: 14 },
});
