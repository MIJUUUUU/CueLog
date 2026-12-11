import { useEffect, useState } from 'react';
import {
  getThemeFamily,
  getThemeMode,
  setThemeFamily,
  setThemeMode,
  ThemeFamily,
  ThemeMode,
  watchSystemDark,
} from '../platform/themeMode';

/** The saved theme (family + light/dark choice) and whether the screen is dark right now. */
export function useThemeMode() {
  const [mode, setMode] = useState<ThemeMode>(getThemeMode);
  const [family, setFamily] = useState<ThemeFamily>(getThemeFamily);
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => watchSystemDark(setSystemDark), []);
  const dark = mode === 'dark' || (mode === 'system' && systemDark);
  function change(next: ThemeMode) {
    setThemeMode(next);
    setMode(next);
  }
  function changeFamily(next: ThemeFamily) {
    setThemeFamily(next);
    setFamily(next);
  }
  return { mode, family, dark, change, changeFamily, toggle: () => change(dark ? 'light' : 'dark') };
}
