import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

/** 설정 → 연습 화면 / 알림. Applies to 연습 only; 실전 keeps its own view. */
export type AlertPrefs = {
  /** Show the overall timer while practicing. */
  showTimer: boolean;
  /** Show this page's time at the bottom. */
  showPageTime: boolean;
  /** Show the 체크 button (mark spots to look at later). */
  showCheck: boolean;
  /** During rehearsal: "목표 시간까지 1분 남았어요". */
  oneMinute: boolean;
  /** During rehearsal: "목표 시간을 넘었어요". */
  overTime: boolean;
};
export const DEFAULT_ALERTS: AlertPrefs = {
  showTimer: true,
  showPageTime: true,
  showCheck: true,
  oneMinute: true,
  overTime: true,
};
const KEY = 'cuelog:alerts';

export function useAlertPrefs() {
  const [prefs, setPrefs] = useState<AlertPrefs>(DEFAULT_ALERTS);
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => v && setPrefs({ ...DEFAULT_ALERTS, ...JSON.parse(v) }))
      .catch(() => {});
  }, []);
  function save(next: AlertPrefs) {
    setPrefs(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }
  return { prefs, save };
}
