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

const isTyping = (target: EventTarget | null) =>
  !!(target as HTMLElement | null)?.closest?.('input, textarea, [contenteditable="true"]');

/**
 * Rehearsal keyboard shortcuts on the web (off while a dialog is open):
 * - Left/right arrows turn pages.
 * - Space pauses and resumes the timer.
 */
export function useRehearsalKeys(
  enabled: boolean,
  { onMove, onToggleRunning }: { onMove: (delta: number) => void; onToggleRunning?: () => void },
  deps: unknown[],
) {
  useEffect(() => {
    if (!enabled || Platform.OS !== 'web') return;
    const arrows = (e: KeyboardEvent) => {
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
    // Capture phase + stopPropagation: otherwise Space would also "press" whichever button has focus
    // (e.g. the pause button just clicked) and toggle twice. preventDefault stops the page from scrolling.
    const space = (e: KeyboardEvent) => {
      if (!onToggleRunning || e.code !== 'Space' || isTyping(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) onToggleRunning();
    };
    const blockSpaceUp = (e: KeyboardEvent) => {
      if (onToggleRunning && e.code === 'Space' && !isTyping(e.target)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', arrows);
    window.addEventListener('keydown', space, true);
    window.addEventListener('keyup', blockSpaceUp, true);
    return () => {
      window.removeEventListener('keydown', arrows);
      window.removeEventListener('keydown', space, true);
      window.removeEventListener('keyup', blockSpaceUp, true);
    };
  }, [enabled, ...deps]);
}
