import React, { useEffect, useLayoutEffect, useMemo, useReducer, useRef } from 'react';
import { isPlain, MarkStyle, Run, runs, styleKey } from '../core/annotations';
import { inkColor, markBackground, theme } from '../theme';
import { FORMAT_BAR_ID, ScriptEditorProps, shortcutOf, TextRange } from './scriptEditorTypes';

const PLAIN_KEY = styleKey({});

/**
 * The script as rich text. Editable: a plain-text contenteditable whose marks (highlight, underline…) stay visible
 * while typing. Read-only: the same view, still selectable for the format bar.
 *
 * React never renders the children: the DOM is rebuilt by hand only when it no longer matches the script, and never
 * during IME composition (Korean input), so typing is never interrupted.
 */
export default function ScriptEditor({
  text,
  annotations = [],
  fontSize,
  editable,
  label,
  placeholder,
  onChangeText,
  onSelect,
  onShortcut,
  onUndo,
  onRedo,
}: ScriptEditorProps) {
  const root = useRef<HTMLDivElement>(null);
  const composing = useRef(false);
  const lastSelection = useRef<TextRange | null>(null);
  const shortcut = useRef(onShortcut);
  shortcut.current = onShortcut;
  const history = useRef({ onUndo, onRedo });
  history.current = { onUndo, onRedo };
  const [tick, recheck] = useReducer((x: number) => x + 1, 0);
  const pieces = useMemo(() => runs(text, annotations), [text, annotations]);

  // Rebuild the DOM when it no longer shows the script as it should.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || composing.current) return;
    // Read-only shows each memo as a small sticky note after its text; while writing only the dotted line shows.
    const notes = !editable;
    if (matches(el, pieces, text, fontSize, notes)) return;
    const caret = currentRange(el) ?? (document.activeElement?.tagName === 'INPUT' ? null : lastSelection.current);
    build(el, pieces, text, fontSize, notes);
    if (caret && (document.activeElement === el || !editable)) setRange(el, caret);
  }, [pieces, text, fontSize, tick, editable]);

  // Report the selection to the format bar. Clicks in the bar keep it; clicks elsewhere clear it.
  useEffect(() => {
    const onChange = () => {
      const el = root.current;
      const selection = window.getSelection();
      if (!el || !selection?.rangeCount) return;
      const range = selection.getRangeAt(0);
      if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) return;
      const next = range.collapsed ? null : currentRange(el);
      lastSelection.current = next;
      onSelect(next);
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (root.current?.contains(target) || target?.closest?.(`#${FORMAT_BAR_ID}`)) return;
      lastSelection.current = null;
      onSelect(null);
    };
    // Format shortcuts work whenever text inside the script is selected (also read-only, which never has focus).
    const onKeyDown = (e: KeyboardEvent) => {
      // Undo / redo use our own history (the browser's would fight with the rebuilt marks).
      const key = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && !e.altKey && (key === 'z' || (key === 'y' && e.ctrlKey))) {
        const anchor = window.getSelection()?.anchorNode;
        if (!root.current || !anchor || !root.current.contains(anchor)) return;
        e.preventDefault();
        if (key === 'y' || e.shiftKey) history.current.onRedo?.();
        else history.current.onUndo?.();
        return;
      }
      const format = shortcutOf(e);
      const el = root.current;
      const selection = window.getSelection();
      if (!format || !el || !selection?.rangeCount || selection.isCollapsed) return;
      const range = selection.getRangeAt(0);
      if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) return;
      e.preventDefault();
      shortcut.current?.(format);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('selectionchange', onChange);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('selectionchange', onChange);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onSelect]);

  function emit() {
    const el = root.current;
    if (el && onChangeText) onChangeText(readText(el));
  }
  function insertText(value: string) {
    const selection = window.getSelection();
    if (!selection?.rangeCount) return;
    const range = selection.getRangeAt(0);
    range.deleteContents();
    const node = document.createTextNode(value);
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    emit();
  }

  return (
    <div style={{ position: 'relative', flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}>
      {editable && !text && placeholder && (
        <div
          aria-hidden
          style={{
            ...surface(fontSize),
            position: 'absolute',
            inset: 0,
            color: theme.colors.placeholder,
            pointerEvents: 'none',
          }}
        >
          {placeholder}
        </div>
      )}
      <div
        ref={root}
        role="textbox"
        aria-label={label}
        aria-multiline
        aria-readonly={!editable}
        contentEditable={editable ? ('plaintext-only' as any) : false}
        suppressContentEditableWarning
        spellCheck={false}
        style={{
          ...surface(fontSize),
          flex: '1 1 auto',
          outline: 'none',
          cursor: 'text',
          caretColor: theme.colors.text,
        }}
        onInput={() => emit()}
        onBeforeInput={(e) => {
          // Edit menu → Undo/Redo also goes through our history.
          const type = (e.nativeEvent as InputEvent).inputType;
          if (type === 'historyUndo' || type === 'historyRedo') {
            e.preventDefault();
            if (type === 'historyUndo') onUndo?.();
            else onRedo?.();
          }
        }}
        onCompositionStart={() => (composing.current = true)}
        onCompositionEnd={() => {
          composing.current = false;
          emit();
          // A new composition may start right away (next Korean syllable); check again once it has settled.
          setTimeout(() => !composing.current && recheck(), 0);
        }}
        onKeyDown={(e) => {
          if (!editable || e.nativeEvent.isComposing) return;
          if (e.key === 'Enter') {
            e.preventDefault();
            insertText('\n');
          }
        }}
        onPaste={(e) => {
          if (!editable) return;
          e.preventDefault();
          insertText(e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n'));
        }}
        onDrop={(e) => e.preventDefault()}
        onClick={() => {
          // Read-only: tapping marked text with a memo selects that mark so the bar shows its memo.
          if (editable || !window.getSelection()?.isCollapsed) return;
          const span = (window.getSelection()?.anchorNode?.parentElement as HTMLElement | null)?.closest?.(
            '[data-memo]',
          );
          if (span instanceof HTMLElement && root.current?.contains(span))
            setRange(root.current, { start: Number(span.dataset.start), end: Number(span.dataset.end) });
        }}
      />
    </div>
  );
}

function surface(fontSize: number): React.CSSProperties {
  return {
    padding: 8,
    fontFamily: 'inherit',
    fontSize,
    lineHeight: 1.75,
    color: theme.colors.text,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    minHeight: 180,
  };
}

export function markCss(style: MarkStyle, fontSize: number): Partial<CSSStyleDeclaration> {
  const lines = [style.underline && 'underline', style.strike && 'line-through'].filter(Boolean).join(' ');
  return {
    backgroundColor: style.color ? markBackground(style.color) : '',
    color: style.textColor ? inkColor(style.textColor) : '',
    fontWeight: style.bold ? '700' : '',
    fontSize: style.size ? `${Math.round(fontSize * style.size)}px` : '',
    textDecoration: lines,
    textDecorationThickness: lines ? '2px' : '',
    borderBottom: style.memo ? `2px dotted ${theme.colors.primary}` : '',
    borderRadius: style.color ? '3px' : '',
  };
}

// ---- DOM helpers ----

/** Sticky-note look for memos (read-only). Shared with the rehearsal view through the `cuelog-note` class. */
export const NOTE_CSS = `
[data-note]::after, .cuelog-note {
  content: attr(data-note);
  display: inline-block;
  margin: 0 4px 0 6px;
  padding: 1px 8px 2px;
  border-radius: 4px 4px 4px 0;
  background: ${theme.colors.note};
  color: ${theme.colors.noteText};
  font-size: 0.68em;
  font-weight: 500;
  line-height: 1.5;
  vertical-align: 0.15em;
  text-decoration: none;
  white-space: normal;
  max-width: 100%;
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.06);
}
[data-note]::before { content: none; }
`;
if (typeof document !== 'undefined' && !document.getElementById('cuelog-note-style')) {
  const style = document.createElement('style');
  style.id = 'cuelog-note-style';
  style.textContent = NOTE_CSS;
  document.head.appendChild(style);
}

const isEnd = (n: Node) => n.nodeName === 'BR' && (n as HTMLElement).dataset.end === '1';
const needsEnd = (text: string) => !text || text.endsWith('\n');

function build(el: HTMLElement, pieces: Run[], text: string, fontSize: number, notes: boolean) {
  el.replaceChildren();
  pieces.forEach((piece, i) => {
    if (isPlain(piece.style)) {
      el.appendChild(document.createTextNode(piece.text));
      return;
    }
    const span = document.createElement('span');
    span.textContent = piece.text;
    span.dataset.key = styleKey(piece.style);
    span.dataset.start = String(piece.start);
    span.dataset.end = String(piece.end);
    if (piece.style.memo) {
      span.dataset.memo = '1';
      span.title = piece.style.memo;
      // The note goes after the last piece of the memo's text. A CSS ::after keeps it out of the text itself.
      if (notes && pieces[i + 1]?.style.memo !== piece.style.memo) span.dataset.note = piece.style.memo;
    }
    Object.assign(span.style, markCss(piece.style, fontSize));
    el.appendChild(span);
  });
  // An empty last line needs something to hold its height and the caret.
  if (needsEnd(text)) {
    const br = document.createElement('br');
    br.dataset.end = '1';
    el.appendChild(br);
  }
  el.dataset.font = `${fontSize}|${notes}`;
}

/** Does the DOM already show these runs? Text nodes split by the browser count as one piece. */
function matches(el: HTMLElement, pieces: Run[], text: string, fontSize: number, notes: boolean) {
  if (el.dataset.font !== `${fontSize}|${notes}`) return false;
  const shown: [string, string][] = [];
  let hasEnd = false;
  for (const node of Array.from(el.childNodes)) {
    let item: [string, string];
    if (node.nodeType === Node.TEXT_NODE) item = [node.textContent || '', PLAIN_KEY];
    else if (isEnd(node) && node === el.lastChild) {
      hasEnd = true;
      continue;
    } else if (node instanceof HTMLElement && node.tagName === 'SPAN' && node.dataset.key && node.children.length === 0)
      item = [node.textContent || '', node.dataset.key];
    else return false;
    const last = shown.at(-1);
    if (last && last[1] === item[1]) last[0] += item[0];
    else shown.push(item);
  }
  const expected = pieces.map((p) => [p.text, styleKey(p.style)]);
  return hasEnd === needsEnd(text) && JSON.stringify(shown.filter((s) => s[0])) === JSON.stringify(expected);
}

function readText(el: HTMLElement) {
  let out = '';
  el.childNodes.forEach((node) => {
    if (isEnd(node)) return;
    out += node.nodeName === 'BR' ? '\n' : node.textContent || '';
  });
  return out;
}

function offsetOf(el: HTMLElement, node: Node, offset: number) {
  const range = document.createRange();
  range.selectNodeContents(el);
  range.setEnd(node, offset);
  return range.toString().length;
}

function currentRange(el: HTMLElement): TextRange | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return null;
  const range = selection.getRangeAt(0);
  if (!el.contains(range.startContainer) || !el.contains(range.endContainer)) return null;
  return {
    start: offsetOf(el, range.startContainer, range.startOffset),
    end: offsetOf(el, range.endContainer, range.endOffset),
  };
}

function pointAt(el: HTMLElement, offset: number): [Node, number] {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let left = offset;
  let last: Text | null = null;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    if (left <= node.length) return [node, left];
    left -= node.length;
    last = node;
  }
  return last ? [last, last.length] : [el, 0];
}

function setRange(el: HTMLElement, { start, end }: TextRange) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.setStart(...pointAt(el, start));
  range.setEnd(...pointAt(el, end));
  selection.removeAllRanges();
  selection.addRange(range);
}
