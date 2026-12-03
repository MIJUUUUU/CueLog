import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

/**
 * While a rehearsal is running:
 * - re-renders every 200ms so the clock updates,
 * - pauses when the app goes to the background or the browser tab is hidden,
 * - asks before the browser tab is closed.
 */
export function useRehearsalGuards(live: boolean, tick: () => void, pauseIfRunning: () => void) {
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(tick, 200);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') pauseIfRunning();
    });
    const hidden = () => {
      if (document.hidden) pauseIfRunning();
    };
    const unload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    if (Platform.OS === 'web') {
      document.addEventListener('visibilitychange', hidden);
      window.addEventListener('beforeunload', unload);
    }
    return () => {
      clearInterval(timer);
      subscription.remove();
      if (Platform.OS === 'web') {
        document.removeEventListener('visibilitychange', hidden);
        window.removeEventListener('beforeunload', unload);
      }
    };
  }, [live]);
}

/** Left/right arrow keys turn pages on the web (ignored while typing or when a dialog is open). */
export function useArrowKeys(enabled: boolean, onMove: (delta: number) => void, deps: unknown[]) {
  useEffect(() => {
    if (!enabled || Platform.OS !== 'web') return;
    const handler = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'BUTTON'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onMove(1);
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onMove(-1);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [enabled, ...deps]);
}
