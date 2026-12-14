import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { backend, BackendError } from '../backend';
import { AuthProvider, nicknameError, signInError, signUpError, User } from '../core/auth';

/**
 * Account and session for the screens. Checks the form first, then asks the backend (see src/backend),
 * so switching servers never touches this hook or the screens.
 */
const ONBOARDED = 'cuelog:onboarded';
const OFFLINE = '서버에 연결하지 못했어요. 잠시 후 다시 시도해주세요.';

/** Run a backend call and turn the result into '' (ok) or a message for the form. */
async function attempt(task: () => Promise<unknown>): Promise<string> {
  try {
    await task();
    return '';
  } catch (error) {
    return error instanceof BackendError ? error.message : OFFLINE;
  }
}

export function useAuth() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');
  const [onboarded, setOnboarded] = useState(false);

  useEffect(() => {
    Promise.all([
      backend.auth.current().catch((error) => {
        setAuthError(error instanceof BackendError ? error.message : OFFLINE);
        return null;
      }),
      AsyncStorage.getItem(ONBOARDED).catch(() => null),
    ])
      .then(([current, seen]) => {
        setUser(current);
        setOnboarded(seen === '1');
      })
      .finally(() => setReady(true));
  }, []);

  /** Resolves '' on success, or an error message for the form. */
  async function signUp(name: string, email: string, password: string): Promise<string> {
    setAuthError('');
    const error = signUpError(name, email, password);
    if (error) return error;
    return attempt(async () => setUser(await backend.auth.signUp({ name, email, password })));
  }

  async function signIn(email: string, password: string): Promise<string> {
    setAuthError('');
    const error = signInError(email, password);
    if (error) return error;
    return attempt(async () => setUser(await backend.auth.signIn({ email, password })));
  }

  function startSocialSignIn(provider: AuthProvider): string {
    setAuthError('');
    if (!backend.auth.startOAuth) return '소셜 로그인은 서버를 연결한 뒤 사용할 수 있어요.';
    try {
      backend.auth.startOAuth(provider);
      return '';
    } catch (error) {
      return error instanceof BackendError ? error.message : OFFLINE;
    }
  }

  async function signOut() {
    await backend.auth.signOut().catch(() => {});
    setUser(null);
  }

  /** First-time profile: nickname, character and consents. Resolves '' on success or an error message. */
  async function completeProfile(name: string, avatar: number, marketing: boolean): Promise<string> {
    const error = nicknameError(name);
    if (error || !user) return error;
    return attempt(async () =>
      setUser(
        await backend.auth.updateProfile(user.id, {
          name: name.trim(),
          avatar,
          marketing,
          agreedAt: new Date().toISOString(),
        }),
      ),
    );
  }

  async function updateProfile(patch: { name?: string; avatar?: number }): Promise<string> {
    const error = patch.name !== undefined ? nicknameError(patch.name) : '';
    if (error || !user) return error;
    const clean = patch.name !== undefined ? { ...patch, name: patch.name.trim() } : patch;
    return attempt(async () => setUser(await backend.auth.updateProfile(user.id, clean)));
  }

  async function finishOnboarding() {
    setOnboarded(true);
    await AsyncStorage.setItem(ONBOARDED, '1').catch(() => {});
  }

  return {
    ready,
    user,
    authError,
    onboarded,
    signUp,
    signIn,
    startSocialSignIn,
    signOut,
    completeProfile,
    updateProfile,
    finishOnboarding,
  };
}
