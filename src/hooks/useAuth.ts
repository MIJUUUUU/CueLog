import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useEffect, useState } from 'react';
import { nicknameError, normalizeEmail, signInError, signUpError, User } from '../core/auth';
import { uid } from '../core/model';

/**
 * Account and session. For now accounts live on this device (no server yet); the screens only use this hook,
 * so a server-backed version can replace the storage below without touching them.
 */
const ACCOUNTS = 'cuelog:accounts';
const SESSION = 'cuelog:session';
const ONBOARDED = 'cuelog:onboarded';

type StoredAccount = User & { salt: string; hash: string };

const hash = (password: string, salt: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);
const publicUser = ({ salt, hash: _hash, ...user }: StoredAccount): User => user;

async function readAccounts(): Promise<StoredAccount[]> {
  const value = await AsyncStorage.getItem(ACCOUNTS);
  return value ? JSON.parse(value) : [];
}

export function useAuth() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [onboarded, setOnboarded] = useState(false);

  useEffect(() => {
    Promise.all([readAccounts(), AsyncStorage.getItem(SESSION), AsyncStorage.getItem(ONBOARDED)])
      .then(([accounts, session, seen]) => {
        const account = accounts.find((a) => a.id === session);
        setUser(account ? publicUser(account) : null);
        setOnboarded(seen === '1');
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  async function startSession(account: StoredAccount) {
    await AsyncStorage.setItem(SESSION, account.id);
    setUser(publicUser(account));
  }

  /** Resolves '' on success, or an error message for the form. */
  async function signUp(name: string, email: string, password: string): Promise<string> {
    const error = signUpError(name, email, password);
    if (error) return error;
    const accounts = await readAccounts();
    const address = normalizeEmail(email);
    if (accounts.some((a) => a.email === address)) return '이미 가입된 이메일이에요. 로그인해주세요.';
    const salt = uid();
    const account: StoredAccount = {
      id: uid(),
      // The nickname starts as the sign-up name and can be changed later.
      name: name.trim().slice(0, 12),
      signupName: name.trim(),
      email: address,
      provider: 'email',
      createdAt: new Date().toISOString(),
      salt,
      hash: await hash(password, salt),
    };
    await AsyncStorage.setItem(ACCOUNTS, JSON.stringify([...accounts, account]));
    await startSession(account);
    return '';
  }

  async function signIn(email: string, password: string): Promise<string> {
    const error = signInError(email, password);
    if (error) return error;
    const account = (await readAccounts()).find((a) => a.email === normalizeEmail(email));
    if (!account || account.hash !== (await hash(password, account.salt))) return '이메일 또는 비밀번호가 맞지 않아요.';
    await startSession(account);
    return '';
  }

  async function signOut() {
    await AsyncStorage.removeItem(SESSION);
    setUser(null);
  }

  async function saveUser(patch: Partial<User>) {
    if (!user) return;
    const accounts = await readAccounts();
    await AsyncStorage.setItem(
      ACCOUNTS,
      JSON.stringify(accounts.map((a) => (a.id === user.id ? { ...a, ...patch } : a))),
    );
    setUser({ ...user, ...patch });
  }

  /** First-time profile: nickname, character and consents. Resolves '' on success or an error message. */
  async function completeProfile(name: string, avatar: number, marketing: boolean): Promise<string> {
    const error = nicknameError(name);
    if (error) return error;
    await saveUser({ name: name.trim(), avatar, marketing, agreedAt: new Date().toISOString() });
    return '';
  }

  async function updateProfile(patch: { name?: string; avatar?: number }): Promise<string> {
    const error = patch.name !== undefined ? nicknameError(patch.name) : '';
    if (error) return error;
    await saveUser(patch.name !== undefined ? { ...patch, name: patch.name.trim() } : patch);
    return '';
  }

  async function finishOnboarding() {
    setOnboarded(true);
    await AsyncStorage.setItem(ONBOARDED, '1').catch(() => {});
  }

  return { ready, user, onboarded, signUp, signIn, signOut, completeProfile, updateProfile, finishOnboarding };
}
