import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { normalizeEmail, User } from '../core/auth';
import { uid } from '../core/model';
import { loadPdf, readDecks, savePdf, writeDecks } from '../platform/storage';
import { Backend, BackendError } from './types';

/**
 * Everything on this device (no server): accounts in AsyncStorage, decks and PDFs in the platform storage
 * (IndexedDB on the web, files on iPad). Decks are shared by the accounts on this device.
 */
const ACCOUNTS = 'cuelog:accounts';
const SESSION = 'cuelog:session';

type StoredAccount = User & { salt: string; hash: string };

const hash = (password: string, salt: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);
const publicUser = ({ salt: _salt, hash: _hash, ...user }: StoredAccount): User => user;

async function readAccounts(): Promise<StoredAccount[]> {
  const value = await AsyncStorage.getItem(ACCOUNTS);
  return value ? JSON.parse(value) : [];
}
const writeAccounts = (accounts: StoredAccount[]) => AsyncStorage.setItem(ACCOUNTS, JSON.stringify(accounts));

export const localBackend: Backend = {
  name: 'local',
  auth: {
    async current() {
      const [accounts, session] = await Promise.all([readAccounts(), AsyncStorage.getItem(SESSION)]);
      const account = accounts.find((a) => a.id === session);
      return account ? publicUser(account) : null;
    },
    async signUp({ name, email, password }) {
      const accounts = await readAccounts();
      const address = normalizeEmail(email);
      if (accounts.some((a) => a.email === address))
        throw new BackendError('이미 가입된 이메일이에요. 로그인해주세요.');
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
      await writeAccounts([...accounts, account]);
      await AsyncStorage.setItem(SESSION, account.id);
      return publicUser(account);
    },
    async signIn({ email, password }) {
      const account = (await readAccounts()).find((a) => a.email === normalizeEmail(email));
      if (!account || account.hash !== (await hash(password, account.salt)))
        throw new BackendError('이메일 또는 비밀번호가 맞지 않아요.');
      await AsyncStorage.setItem(SESSION, account.id);
      return publicUser(account);
    },
    async signOut() {
      await AsyncStorage.removeItem(SESSION);
    },
    async updateProfile(userId, patch) {
      const accounts = await readAccounts();
      const account = accounts.find((a) => a.id === userId);
      if (!account) throw new BackendError('계정을 찾지 못했어요. 다시 로그인해주세요.');
      const next = { ...account, ...patch };
      await writeAccounts(accounts.map((a) => (a.id === userId ? next : a)));
      return publicUser(next);
    },
  },
  decks: {
    load: () => readDecks(),
    save: (_userId, decks) => writeDecks(decks),
  },
  files: { savePdf, loadPdf },
};
