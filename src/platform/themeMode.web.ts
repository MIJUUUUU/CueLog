import { cssVariables, families, ThemeFamily } from '../theme';

export type ThemeMode = 'system' | 'light' | 'dark';
export type { ThemeFamily };
const MODE_KEY = 'cuelog:theme';
const FAMILY_KEY = 'cuelog:palette';

/**
 * Put every theme's color variables on the page and apply the saved choice. Call once before the first render.
 * `data-palette` picks the family (default / mono); `data-theme` forces light or dark (none = follow the system).
 */
export function installTheme() {
  if (document.getElementById('cuelog-theme')) return;
  const style = document.createElement('style');
  style.id = 'cuelog-theme';
  const dark = '@media (prefers-color-scheme: dark)';
  const rules = (Object.keys(families) as ThemeFamily[]).map((family) => {
    const { light, dark: night } = families[family];
    const root = family === 'default' ? ':root' : `:root[data-palette="${family}"]`;
    return `
${root}{${cssVariables(light)}color-scheme:light;}
${root}[data-theme="dark"]{${cssVariables(night)}color-scheme:dark;}
${dark}{${root}:not([data-theme="light"]){${cssVariables(night)}color-scheme:dark;}}`;
  });
  // The default family comes first so the others override it.
  // Keyboard focus rings follow the theme instead of the browser's default blue.
  style.textContent =
    rules.join('\n') +
    '\nhtml,body{background:var(--c-surface);}\n:focus-visible{outline-color:var(--c-primary);}[aria-modal="true"]:focus{outline:none;}div[tabindex="0"]:empty:focus{outline:none;}';
  document.head.appendChild(style);
  applyMode(getThemeMode());
  applyFamily(getThemeFamily());
}

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
};

export function getThemeMode(): ThemeMode {
  const value = read(MODE_KEY);
  return value === 'light' || value === 'dark' ? value : 'system';
}
export function setThemeMode(mode: ThemeMode) {
  write(MODE_KEY, mode === 'system' ? null : mode);
  applyMode(mode);
}
export function getThemeFamily(): ThemeFamily {
  const value = read(FAMILY_KEY);
  return value && value in families ? (value as ThemeFamily) : 'default';
}
export function setThemeFamily(family: ThemeFamily) {
  write(FAMILY_KEY, family === 'default' ? null : family);
  applyFamily(family);
}

function applyMode(mode: ThemeMode) {
  if (mode === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = mode;
}
function applyFamily(family: ThemeFamily) {
  if (family === 'default') delete document.documentElement.dataset.palette;
  else document.documentElement.dataset.palette = family;
}

/** Is the OS in dark mode? Calls `onChange` when it switches. */
export function watchSystemDark(onChange: (dark: boolean) => void): () => void {
  const query = window.matchMedia?.('(prefers-color-scheme: dark)');
  if (!query) return () => {};
  const listener = () => onChange(query.matches);
  onChange(query.matches);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}
export const canChangeTheme = true;
