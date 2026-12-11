import { ThemeFamily } from '../theme';

export type ThemeMode = 'system' | 'light' | 'dark';
export type { ThemeFamily };

/** Native uses the default light palette for now; themes are web-only. */
export function installTheme() {}
export function getThemeMode(): ThemeMode {
  return 'light';
}
export function setThemeMode(_mode: ThemeMode) {}
export function getThemeFamily(): ThemeFamily {
  return 'default';
}
export function setThemeFamily(_family: ThemeFamily) {}
export function watchSystemDark(onChange: (dark: boolean) => void): () => void {
  onChange(false);
  return () => {};
}
export const canChangeTheme = false;
