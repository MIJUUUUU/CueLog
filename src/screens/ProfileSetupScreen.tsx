import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar, CharacterPicker } from '../components/Avatar';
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
  const [marketing, setMarketing] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const all = adult && terms && marketing;
  const ready = adult && terms && !nicknameError(name);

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
              setMarketing(v);
            }}
          />
          <View style={styles.separator} />
          <Check label="[필수] 만 14세 이상이에요" checked={adult} onChange={setAdult} />
          <Check label="[필수] 이용약관과 개인정보 처리방침에 동의해요" checked={terms} onChange={setTerms} />
          <Check label="[선택] 새 기능 소식을 받을게요" checked={marketing} onChange={setMarketing} />
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <View style={{ width: '100%' }}>
          <Button variant="primary" disabled={!ready} loading={busy} onPress={() => void submit()}>
            시작하기
          </Button>
        </View>
      </View>
    </ScrollView>
  );
}

function Check({
  label,
  checked,
  strong,
  onChange,
}: {
  label: string;
  checked: boolean;
  strong?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={styles.check}
    >
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked && <Icon name="check" size={14} color={c.onPrimary} />}
      </View>
      <Text style={[styles.checkText, strong && { fontWeight: '700', color: c.text }]}>{label}</Text>
    </Pressable>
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
  error: { alignSelf: 'stretch', color: c.danger, fontSize: 14 },
});
