import { useReducer, useRef } from 'react';
import { Annotation } from '../core/model';

export type ScriptSnapshot = { script: string; annotations: Annotation[] };
type Stack = { past: ScriptSnapshot[]; future: ScriptSnapshot[]; typedAt: number };

const LIMIT = 100;
/** Typing with pauses shorter than this counts as one step. */
const TYPING_GROUP_MS = 1000;

/**
 * Undo / redo for one page's script and marks. Each page keeps its own history while the workspace is open.
 * Call `record` right before a change, with the state as it is before the change.
 */
export function useScriptHistory(pageId: string, current: ScriptSnapshot, restore: (s: ScriptSnapshot) => void) {
  const stacks = useRef(new Map<string, Stack>());
  const [, refresh] = useReducer((x: number) => x + 1, 0);
  const stack = () => {
    let s = stacks.current.get(pageId);
    if (!s) stacks.current.set(pageId, (s = { past: [], future: [], typedAt: 0 }));
    return s;
  };

  function record(kind: 'typing' | 'format') {
    const s = stack();
    const now = Date.now();
    const continuing = kind === 'typing' && now - s.typedAt < TYPING_GROUP_MS;
    s.typedAt = kind === 'typing' ? now : 0;
    if (continuing) return;
    s.past.push(current);
    if (s.past.length > LIMIT) s.past.shift();
    s.future = [];
    refresh();
  }
  function undo() {
    const s = stack();
    const previous = s.past.pop();
    if (!previous) return;
    s.future.push(current);
    s.typedAt = 0;
    restore(previous);
    refresh();
  }
  function redo() {
    const s = stack();
    const next = s.future.pop();
    if (!next) return;
    s.past.push(current);
    s.typedAt = 0;
    restore(next);
    refresh();
  }
  const s = stack();
  return { record, undo, redo, canUndo: s.past.length > 0, canRedo: s.future.length > 0 };
}
