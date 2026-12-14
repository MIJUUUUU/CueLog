import { Deck } from './model';

/**
 * On the web, a deck's `pdf` field holds a reference to a PDF stored separately
 * (e.g. `cuelog-pdf:abc123`) instead of the whole file, so saving a deck stays small.
 */
const PREFIX = 'cuelog-pdf:';
const SERVER_PREFIX = 'appwrite-pdf:';
const SHARE_PREFIX = 'share-pdf:';

export const toPdfRef = (id: string) => `${PREFIX}${id}`;
export const pdfIdOf = (ref: string | undefined) => (ref?.startsWith(PREFIX) ? ref.slice(PREFIX.length) : null);
export const toServerPdfRef = (id: string) => `${SERVER_PREFIX}${id}`;
export const serverPdfIdOf = (ref: string | undefined) =>
  ref?.startsWith(SERVER_PREFIX) ? ref.slice(SERVER_PREFIX.length) : null;
export const sharePdfIdOf = (ref: string | undefined) =>
  ref?.startsWith(SHARE_PREFIX) ? ref.slice(SHARE_PREFIX.length).split(':')[0] : null;
export const isDataUrl = (ref: string | undefined) => !!ref?.startsWith('data:');

/** Stored PDF ids that no deck points to anymore (deleted deck, replaced PDF). `keep` protects ids not yet saved in any deck. */
export function orphanPdfIds(storedIds: string[], decks: Deck[], keep: ReadonlySet<string> = new Set()) {
  const used = new Set(decks.map((d) => pdfIdOf(d.pdf)).filter((id): id is string => !!id));
  return storedIds.filter((id) => !used.has(id) && !keep.has(id));
}
