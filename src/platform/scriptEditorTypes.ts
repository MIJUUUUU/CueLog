import { Annotation } from '../core/model';
import { SelectionAnchor } from '../core/selection';

export type TextRange = { start: number; end: number };
/** Formats with a keyboard shortcut (⌘/Ctrl + key). */
export type ShortcutFormat = 'bold' | 'underline' | 'strike' | 'highlight';
/** ⌘B bold · ⌘U underline · ⌘⇧X strikethrough · ⌘⇧H yellow highlight (Ctrl on Windows). */
export function shortcutOf(e: { key: string; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) {
  if (!(e.metaKey || e.ctrlKey) || e.altKey) return null;
  const key = e.key.toLowerCase();
  if (!e.shiftKey && key === 'b') return 'bold';
  if (!e.shiftKey && key === 'u') return 'underline';
  if (e.shiftKey && key === 'x') return 'strike';
  if (e.shiftKey && key === 'h') return 'highlight';
  return null;
}
/** The format bar keeps the script selection when it is clicked; any other click clears it. */
export const FORMAT_BAR_ID = 'script-format-bar';

export type ScriptEditorProps = {
  text: string;
  annotations?: Annotation[];
  fontSize: number;
  /** false: read-only, but still selectable for formatting. */
  editable: boolean;
  label: string;
  placeholder?: string;
  onChangeText?: (text: string) => void;
  onSelect: (range: TextRange | null) => void;
  /** Read-only: open a memo when its marked text is tapped. */
  onMemo?: (memo: string, anchor?: SelectionAnchor) => void;
  /** A format shortcut was pressed while text is selected. */
  onShortcut?: (format: ShortcutFormat) => void;
  /** ⌘Z / ⌘⇧Z (Ctrl+Z / Ctrl+Y) inside the script. */
  onUndo?: () => void;
  onRedo?: () => void;
};
