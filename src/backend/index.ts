import { appwriteBackend } from './appwrite';
import { localBackend } from './local';
import { Backend } from './types';

/**
 * Which server the app uses, chosen by `EXPO_PUBLIC_BACKEND` in `.env` (see `.env.example`).
 * - `local` (default): no server, everything on this device.
 * - `appwrite`: the team lead's Appwrite while developing (EXPO_PUBLIC_APPWRITE_ENDPOINT / _PROJECT).
 * Adding a server = one new file next to `local.ts` that implements `Backend`, plus one line here.
 */
const choice = process.env.EXPO_PUBLIC_BACKEND || 'local';

const backends: Record<string, Backend> = { local: localBackend, appwrite: appwriteBackend };

export const backend: Backend = backends[choice] ?? localBackend;
export { BackendError } from './types';
export type { Backend } from './types';
