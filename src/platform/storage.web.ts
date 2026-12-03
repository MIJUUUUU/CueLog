import { Deck, uid } from '../core/model';
import { isDataUrl, orphanPdfIds, pdfIdOf, toPdfRef } from '../core/pdfRefs';

/**
 * IndexedDB layout
 * - `data`  → key 'decks': every deck (scripts, sessions…) with only a PDF reference.
 * - `pdfs`  → key <id>: the PDF file itself as a Blob, written once on import.
 *
 * Version 1 kept each PDF inside the deck as a data URL, so every autosave rewrote
 * the whole file. `readDecks` moves those into `pdfs` the first time it runs.
 */
const DB_NAME = 'cuelog';
const DB_VERSION = 2;
const DECKS = 'data';
const PDFS = 'pdfs';

/** PDFs saved this session that no saved deck points to yet; never cleaned up as orphans. */
const unsavedPdfIds = new Set<string>();

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DECKS)) db.createObjectStore(DECKS);
      if (!db.objectStoreNames.contains(PDFS)) db.createObjectStore(PDFS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

async function transaction<T>(
  stores: string[],
  mode: IDBTransactionMode,
  run: (tx: IDBTransaction, done: (value: T) => void) => void,
): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    let result: T;
    run(tx, (value) => (result = value));
    tx.oncomplete = () => {
      db.close();
      resolve(result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function readDecks(): Promise<Deck[] | null> {
  const decks = await transaction<Deck[] | null>([DECKS], 'readonly', (tx, done) => {
    const req = tx.objectStore(DECKS).get('decks');
    req.onsuccess = () => done(req.result ?? null);
  });
  if (!decks?.some((d) => isDataUrl(d.pdf))) return decks;
  return migrateDataUrls(decks);
}

/** Move v1 data-URL PDFs into the `pdfs` store. Decks and PDFs are written together, so a failure leaves v1 data untouched. */
async function migrateDataUrls(decks: Deck[]): Promise<Deck[]> {
  const files = new Map<string, Blob>();
  const migrated = await Promise.all(
    decks.map(async (deck) => {
      if (!isDataUrl(deck.pdf)) return deck;
      const id = uid();
      files.set(id, await (await fetch(deck.pdf!)).blob());
      return { ...deck, pdf: toPdfRef(id) };
    }),
  );
  await transaction<void>([DECKS, PDFS], 'readwrite', (tx) => {
    files.forEach((blob, id) => tx.objectStore(PDFS).put(blob, id));
    tx.objectStore(DECKS).put(migrated, 'decks');
  });
  return migrated;
}

/** Saves decks and, in the same transaction, removes PDFs that no deck uses anymore. */
export async function writeDecks(decks: Deck[]) {
  await transaction<void>([DECKS, PDFS], 'readwrite', (tx) => {
    tx.objectStore(DECKS).put(decks, 'decks');
    const pdfs = tx.objectStore(PDFS);
    const keys = pdfs.getAllKeys();
    keys.onsuccess = () => {
      for (const id of orphanPdfIds(keys.result as string[], decks, unsavedPdfIds)) pdfs.delete(id);
    };
  });
  for (const deck of decks) {
    const id = pdfIdOf(deck.pdf);
    if (id) unsavedPdfIds.delete(id);
  }
}

/** Stores a PDF file once and returns the reference to keep in `deck.pdf`. */
export async function savePdf(file: Blob): Promise<string> {
  const id = uid();
  unsavedPdfIds.add(id);
  await transaction<void>([PDFS], 'readwrite', (tx) => {
    tx.objectStore(PDFS).put(file, id);
  });
  return toPdfRef(id);
}

export async function loadPdf(ref: string): Promise<Blob> {
  const id = pdfIdOf(ref);
  if (!id) throw new Error('PDF 참조가 올바르지 않아요.');
  const blob = await transaction<Blob | undefined>([PDFS], 'readonly', (tx, done) => {
    const req = tx.objectStore(PDFS).get(id);
    req.onsuccess = () => done(req.result);
  });
  if (!blob) throw new Error('저장된 PDF를 찾지 못했어요.');
  return blob;
}
