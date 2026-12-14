import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { backend } from '../backend';
import { AuthProvider } from '../core/auth';
import LegalDialog, { LegalLinks } from '../components/LegalDialog';
import { Button, Field, s } from '../components/ui';
import { theme } from '../theme';

const c = theme.colors;
const mascot = require('../../assets/brand/cuelog-mascot-v1.png');

export type AuthMode = 'signUp' | 'logIn';

/** Social sign-in providers; Apple stays informational until its server setup is ready. */
const SOCIAL = [
  {
    id: 'kakao',
    label: '카카오',
    mark: '●',
    text: '#191600',
    style: { backgroundColor: '#FEE500', borderColor: '#FEE500' },
  },
  {
    id: 'google',
    label: 'Google',
    mark: 'G',
    text: '#1F1F1F',
    style: { backgroundColor: '#FFFFFF', borderColor: '#DADCE0' },
  },
  {
    id: 'apple',
    label: 'Apple',
    mark: '',
    text: '#FFFFFF',
    style: { backgroundColor: '#000000', borderColor: '#000000' },
  },
] as const;

type Props = {
  initialMode: AuthMode;
  initialError?: string;
  onSignUp: (name: string, email: string, password: string) => Promise<string>;
  onLogIn: (email: string, password: string) => Promise<string>;
  onSocialSignIn: (provider: AuthProvider) => string;
  onBack?: () => void;
};

/** Sign up or log in. Required before using the app. */
export default function AuthScreen({
  initialMode,
  initialError = '',
  onSignUp,
  onLogIn,
  onSocialSignIn,
  onBack,
}: Props) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [reading, setReading] = useState<'terms' | 'privacy' | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const signUp = mode === 'signUp';

  async function submit() {
    if (busy) return;
    setBusy(true);
    const message = signUp ? await onSignUp(name, email, password) : await onLogIn(email, password);
    setBusy(false);
    setError(message);
  }
  function switchMode(next: AuthMode) {
    setMode(next);
    setError('');
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      {onBack && (
        <View style={styles.back}>
          <Button compact variant="ghost" icon="chevron-left" onPress={onBack}>
            소개 다시 보기
          </Button>
        </View>
      )}
      <View style={styles.card}>
        <Image source={mascot} resizeMode="contain" style={styles.mascot} />
        <View style={{ gap: 6, alignItems: 'center' }}>
          <Text accessibilityRole="header" style={s.h1}>
            {signUp ? '큐로그 시작하기' : '다시 만나서 반가워요'}
          </Text>
          <Text style={s.muted}>
            {signUp ? '계정을 만들고 첫 발표를 준비해요.' : '이메일과 비밀번호로 로그인해요.'}
          </Text>
        </View>
        <View style={styles.tabs} accessibilityRole="tablist">
          {(['signUp', 'logIn'] as const).map((m) => (
            <Pressable
              key={m}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === m }}
              onPress={() => switchMode(m)}
              style={[styles.tab, mode === m && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === m && { color: c.text }]}>
                {m === 'signUp' ? '회원가입' : '로그인'}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.social}>
          {SOCIAL.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`${p.label}로 ${signUp ? '가입하기' : '로그인'}`}
              onPress={() => {
                if ((p.id === 'google' || p.id === 'kakao') && backend.name === 'appwrite') {
                  setError(onSocialSignIn(p.id));
                  return;
                }
                setError(
                  backend.name === 'local'
                    ? `${p.label} 로그인은 서버를 연결한 뒤 사용할 수 있어요. 지금은 이메일로 ${signUp ? '가입' : '로그인'}해주세요.`
                    : `${p.label} 로그인은 아직 준비 중이에요. 이메일로 ${signUp ? '가입' : '로그인'}해주세요.`,
                );
              }}
              style={({ hovered }: any) => [styles.socialButton, p.style, hovered && { opacity: 0.88 }]}
            >
              <Text style={[styles.socialMark, { color: p.text }]}>{p.mark}</Text>
              <Text style={[styles.socialText, { color: p.text }]}>{p.label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.or}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>또는 이메일로</Text>
          <View style={styles.orLine} />
        </View>
        <View style={{ gap: 14, width: '100%' }}>
          {signUp && (
            <Field
              label="이름"
              value={name}
              onChangeText={setName}
              placeholder="실명 또는 이름"
              autoComplete="name"
              maxLength={20}
            />
          )}
          <Field
            label="이메일"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            inputMode="email"
          />
          <Field
            label="비밀번호"
            value={password}
            onChangeText={setPassword}
            placeholder={signUp ? '8자 이상' : '비밀번호'}
            secureTextEntry
            autoComplete={signUp ? 'new-password' : 'current-password'}
            onSubmitEditing={() => void submit()}
          />
        </View>
        {!!error && (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        )}
        <View style={{ width: '100%' }}>
          <Button variant="primary" loading={busy} onPress={() => void submit()}>
            {signUp ? '가입하고 시작하기' : '로그인'}
          </Button>
        </View>
        <LegalLinks onOpen={setReading} />
        {backend.name === 'local' && (
          <Text style={styles.note}>
            지금은 계정이 이 기기에만 저장돼요. 서버가 연결되면 다른 기기에서도 쓸 수 있어요.
          </Text>
        )}
      </View>
      <LegalDialog doc={reading} onClose={() => setReading(null)} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', padding: 24 },
  back: { position: 'absolute', top: 20, left: 20 },
  card: { width: '100%', maxWidth: 400, alignItems: 'center', gap: 16 },
  mascot: { width: 64, height: 64 },
  social: { flexDirection: 'row', gap: 8, width: '100%' },
  socialButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  socialMark: { fontSize: 13, fontWeight: '800' },
  socialText: { fontSize: 14, fontWeight: '600' },
  or: { flexDirection: 'row', alignItems: 'center', gap: 10, width: '100%' },
  orLine: { flex: 1, height: 1, backgroundColor: c.border },
  orText: { fontSize: 12, color: c.placeholder },
  tabs: { flexDirection: 'row', width: '100%', padding: 4, borderRadius: 12, backgroundColor: c.secondary },
  tab: { flex: 1, height: 38, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  tabActive: {
    backgroundColor: c.surface,
    shadowColor: '#0B1220',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  tabText: { fontSize: 14, fontWeight: '600', color: c.muted },
  error: { alignSelf: 'stretch', color: c.danger, fontSize: 14, lineHeight: 20 },
  note: { fontSize: 12, lineHeight: 18, color: c.placeholder, textAlign: 'center' },
});
