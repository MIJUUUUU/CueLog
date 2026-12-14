import { useEffect, useRef, useState } from 'react';
import { Deck } from '../core/model';
import { backend, BackendError } from '../backend';

const AUTOSAVE_DELAY = 600;
const SAVE_ERROR = '저장에 실패했어요. 저장 공간을 확인한 뒤 다시 시도해주세요.';
const LOAD_ERROR = '저장소를 열지 못했어요. 새로고침 후 다시 시도해주세요.';
const loadMessage = (error: unknown) => (error instanceof BackendError ? error.message : LOAD_ERROR);

/**
 * Loads decks from device storage and keeps them saved.
 * - Changes are autosaved after a short pause.
 * - Saves run one at a time, in order.
 * - `flush()` waits until the latest decks are saved (used before leaving the editor).
 */
/** `userId`: whose decks to load and save (the backend keeps them per user). */
export function useDeckStore(userId: string, notify: (text: string, kind?: 'error') => void) {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [status, setStatus] = useState('');
  /** When the latest change reached storage. The header shows it quietly instead of a message per save. */
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const saveQueue = useRef(Promise.resolve());
  const latest = useRef(decks);
  const savedSnapshot = useRef<Deck[] | null>(null);
  const pendingSave = useRef<{ snapshot: Deck[]; task: Promise<boolean> } | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveReady = useRef(false);
  latest.current = decks;

  function persist(snapshot: Deck[]): Promise<boolean> {
    if (savedSnapshot.current === snapshot) return Promise.resolve(true);
    if (pendingSave.current?.snapshot === snapshot) return pendingSave.current.task;
    const task = saveQueue.current
      .catch(() => {})
      .then(() => backend.decks.save(userId, snapshot))
      .then(() => {
        savedSnapshot.current = snapshot;
        if (latest.current === snapshot) {
          setStatus('');
          setSavedAt(Date.now());
        }
        return true;
      })
      .catch((error) => {
        if (latest.current === snapshot) {
          const message = error instanceof BackendError ? error.message : SAVE_ERROR;
          setStatus(message);
          notify(message, 'error');
        }
        return false;
      });
    saveQueue.current = task.then(() => {});
    pendingSave.current = { snapshot, task };
    void task.then(() => {
      if (pendingSave.current?.task === task) pendingSave.current = null;
    });
    return task;
  }

  function load() {
    return backend.decks.load(userId).then((value) => {
      const initial = value || [];
      savedSnapshot.current = initial;
      setDecks(initial);
    });
  }

  useEffect(() => {
    load()
      .then(() => setLoaded(true))
      .catch((error) => {
        setLoadFailed(true);
        setLoaded(true);
        setStatus(loadMessage(error));
      });
  }, []);

  useEffect(() => {
    if (!loaded || loadFailed) return;
    if (!saveReady.current) {
      saveReady.current = true;
      return;
    }
    const current = decks;
    const timer = setTimeout(() => {
      saveTimer.current = null;
      void persist(current);
    }, AUTOSAVE_DELAY);
    saveTimer.current = timer;
    return () => {
      clearTimeout(timer);
      if (saveTimer.current === timer) saveTimer.current = null;
    };
  }, [decks, loaded, loadFailed]);

  /** Retry opening storage after a load failure. */
  function reload() {
    setLoaded(false);
    load()
      .then(() => {
        setLoadFailed(false);
        setLoaded(true);
        setStatus('');
      })
      .catch((error) => {
        setLoaded(true);
        setStatus(loadMessage(error));
      });
  }

  /**
   * Saves right away and resolves true once the newest decks are on disk.
   * Keeps retrying while the decks keep changing; resolves false if the latest save fails.
   */
  async function flush(): Promise<boolean> {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    let snapshot = latest.current;
    for (;;) {
      const saved = await persist(snapshot);
      if (latest.current !== snapshot) {
        snapshot = latest.current;
        continue;
      }
      return saved;
    }
  }

  return { decks, setDecks, loaded, loadFailed, status, setStatus, savedAt, reload, flush };
}
