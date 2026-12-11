import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

export type ColorKind = 'highlight' | 'text';
type Recent = Record<ColorKind, string[]>;
const KEY = 'cuelog:recentColors';
const MAX = 5;

/** Colors picked from the color panel, newest first, kept on this device. */
export function useRecentColors() {
  const [recent, setRecent] = useState<Recent>({ highlight: [], text: [] });
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => v && setRecent({ highlight: [], text: [], ...JSON.parse(v) }))
      .catch(() => {});
  }, []);
  function remember(kind: ColorKind, color: string) {
    setRecent((current) => {
      const next = { ...current, [kind]: [color, ...current[kind].filter((c) => c !== color)].slice(0, MAX) };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }
  return { recent, remember };
}
