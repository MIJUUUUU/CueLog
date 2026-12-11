import React from 'react';
import { runs } from '../core/annotations';
import { inkColor, markBackground, theme } from '../theme';
import { Annotation } from '../core/model';
import { SelectionAnchor } from '../core/selection';

export type ScriptTextProps = {
  text: string;
  annotations: Annotation[];
  fontSize: number;
  /** Tapping marked text that has a memo (used when the notes are hidden). */
  onMemo?: (memo: string, anchor?: SelectionAnchor) => void;
  /** Show each memo as a small sticky note right after its text. */
  showMemos?: boolean;
};

/** Read-only marked script (rehearsal). */
export default function ScriptText({ text, annotations, fontSize, onMemo, showMemos = false }: ScriptTextProps) {
  const pieces = runs(text, annotations);
  return (
    <div
      style={{
        fontSize,
        lineHeight: 1.75,
        color: theme.colors.text,
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        padding: 8,
      }}
    >
      {pieces.map(({ start, text: part, style }, i) => {
        const lines = [style.underline && 'underline', style.strike && 'line-through'].filter(Boolean).join(' ');
        const span = (
          <span
            key={start}
            title={style.memo || undefined}
            onClick={
              style.memo && onMemo && !showMemos
                ? (e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    onMemo(style.memo!, { left: r.left, top: r.top, bottom: r.bottom });
                  }
                : undefined
            }
            style={{
              backgroundColor: style.color ? markBackground(style.color) : undefined,
              color: style.textColor ? inkColor(style.textColor) : undefined,
              fontWeight: style.bold ? 700 : undefined,
              fontSize: style.size ? Math.round(fontSize * style.size) : undefined,
              textDecoration: lines || undefined,
              textDecorationThickness: lines ? 2 : undefined,
              borderBottom: style.memo ? `2px dotted ${theme.colors.primary}` : undefined,
              borderRadius: style.color ? 3 : undefined,
              cursor: style.memo && onMemo && !showMemos ? 'pointer' : undefined,
            }}
          >
            {part}
          </span>
        );
        const note =
          showMemos && style.memo && pieces[i + 1]?.style.memo !== style.memo ? (
            <span key={`${start}-note`} style={noteStyle}>
              {style.memo}
            </span>
          ) : null;
        return note ? [span, note] : span;
      })}
    </div>
  );
}

/** Small sticky note after memo'd text, like a note written in a book. */
const noteStyle: React.CSSProperties = {
  display: 'inline-block',
  margin: '0 4px 0 6px',
  padding: '1px 8px 2px',
  borderRadius: '4px 4px 4px 0',
  background: theme.colors.note,
  color: theme.colors.noteText,
  fontSize: '0.68em',
  fontWeight: 500,
  lineHeight: 1.5,
  verticalAlign: '0.15em',
  whiteSpace: 'normal',
  maxWidth: '100%',
  boxShadow: '0 1px 0 rgba(0, 0, 0, 0.06)',
};
