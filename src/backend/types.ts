import { AuthProvider, User } from '../core/auth';
import { Deck } from '../core/model';
import { ShareLink, ShareRole, ShareScope, SharedView, LiveState } from '../core/sharing';

/**
 * The one place the app talks to a server. Screens and hooks only use these interfaces, so moving from one
 * server to another (local → Appwrite → Supabase …) means writing one new adapter, not touching the screens.
 *
 * Rules that keep a move easy:
 * - IDs (users aside) are made by the app (`uid()`), never by the server.
 * - Data is stored as plain JSON shaped like the types in `core/` — no server-only features in the data.
 */

/** A failure whose message can be shown to the user as is (e.g. "이미 가입된 이메일이에요"). */
export class BackendError extends Error {}

export type ProfilePatch = Partial<Pick<User, 'name' | 'avatar' | 'marketing' | 'agreedAt'>>;

export interface AuthBackend {
  /** The user still signed in from a previous visit, or null. */
  current(): Promise<User | null>;
  signUp(input: { name: string; email: string; password: string }): Promise<User>;
  signIn(input: { email: string; password: string }): Promise<User>;
  /** Start a browser OAuth redirect when this backend supports it. */
  startOAuth?(provider: AuthProvider): void;
  signOut(): Promise<void>;
  updateProfile(userId: string, patch: ProfilePatch): Promise<User>;
}

export interface DeckBackend {
  /** All decks of this user, or null when nothing was saved yet. */
  load(userId: string): Promise<Deck[] | null>;
  /** Replace this user's decks with `decks`. */
  save(userId: string, decks: Deck[]): Promise<void>;
}

export interface FileBackend {
  /** Keep a PDF and return the reference stored in `deck.pdf`. */
  savePdf(file: Blob): Promise<string>;
  loadPdf(ref: string): Promise<Blob>;
}

export interface ShareBackend {
  create(deckId: string, role: ShareRole, scope: ShareScope): Promise<ShareLink>;
  list(deckId: string): Promise<ShareLink[]>;
  revoke(id: string): Promise<void>;
  read(id: string, anonymous?: boolean): Promise<SharedView>;
  editPage(id: string, pageId: string, script: string, expectedUpdated: string): Promise<string>;
  loadPdf(id: string): Promise<Blob>;
  publishLive(deckId: string, pageId: string, status: LiveState['status']): Promise<void>;
  subscribeLive(liveChannelId: string, onChange: () => void): Promise<() => void>;
}

export type Backend = {
  /** Shown in docs/logs, e.g. 'local' or 'appwrite'. */
  name: string;
  auth: AuthBackend;
  decks: DeckBackend;
  files: FileBackend;
  share?: ShareBackend;
};
