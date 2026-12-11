export type AuthProvider = 'email' | 'kakao' | 'google' | 'apple';
export type User = {
  id: string;
  /** Nickname shown in the app. Starts as the name from the sign-in provider (or the email's first part). */
  name: string;
  /** Name given at sign-up (or by Kakao / Google / Apple). Shown read-only; the app uses `name` (nickname). */
  signupName?: string;
  email: string;
  createdAt: string;
  provider?: AuthProvider;
  /** Chosen profile character. Missing until the profile setup is done. */
  avatar?: number;
  /** Required consents (14+ and terms/privacy), recorded when the profile setup is done. */
  agreedAt?: string;
  /** Optional: news about new features. */
  marketing?: boolean;
};

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Returns an error message for the sign-up form, or '' when it is fine. */
export function signUpError(name: string, email: string, password: string) {
  if (!name.trim()) return '이름을 입력해주세요.';
  if (name.trim().length > 20) return '이름은 20자 이하로 입력해주세요.';
  return signInError(email, password) || (password.length < 8 ? '비밀번호는 8자 이상으로 입력해주세요.' : '');
}

export function nicknameError(name: string) {
  const value = name.trim();
  if (!value) return '닉네임을 입력해주세요.';
  if (value.length > 12) return '닉네임은 12자 이하로 입력해주세요.';
  return '';
}

/** Default nickname for an email sign-up: the part before @. */
export const nameFromEmail = (email: string) => normalizeEmail(email).split('@')[0].slice(0, 12);

export function signInError(email: string, password: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email))) return '이메일 형식을 확인해주세요.';
  if (!password) return '비밀번호를 입력해주세요.';
  return '';
}

/** First letter for the profile circle. */
export const initialOf = (name: string) => name.trim().charAt(0).toUpperCase() || '?';
