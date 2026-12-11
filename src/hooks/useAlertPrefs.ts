import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

/** In-app alerts the user can turn off in 설정 → 알림. */
export type AlertPrefs = {
  /** During rehearsal: "목표 시간까지 1분 남았어요". */
  oneMinute: boolean;
  /** During rehearsal: "목표 시간을 넘었어요". */
  overTime: boolean;
};
export const DEFAULT_ALERTS: AlertPrefs = { oneMinute: true, overTime: true };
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
