import React from 'react';
import { runs } from '../core/annotations';
import { theme } from '../theme';
import { Annotation } from '../core/model';
import { SelectionAnchor } from '../core/selection';

export type ScriptTextProps = {
  text: string;
  annotations: Annotation[];
  fontSize: number;
  /** Tapping marked text that has a memo. */
  onMemo?: (memo: string, anchor?: SelectionAnchor) => void;
};

/** Read-only marked script (rehearsal). */
export default function ScriptText({ text, annotations, fontSize, onMemo }: ScriptTextProps) {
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
      {runs(text, annotations).map(({ start, text: part, style }) => {
        const lines = [style.underline && 'underline', style.strike && 'line-through'].filter(Boolean).join(' ');
        return (
          <span
            key={start}
            title={style.memo || undefined}
            onClick={
              style.memo && onMemo
                ? (e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    onMemo(style.memo!, { left: r.left, top: r.top, bottom: r.bottom });
                  }
                : undefined
            }
            style={{
              backgroundColor: style.color ? theme.marks[style.color] : undefined,
              color: style.textColor ? theme.ink[style.textColor] : undefined,
              fontWeight: style.bold ? 700 : undefined,
              fontSize: style.size ? Math.round(fontSize * style.size) : undefined,
              textDecoration: lines || undefined,
              textDecorationThickness: lines ? 2 : undefined,
              borderBottom: style.memo ? `2px dotted ${theme.colors.primary}` : undefined,
              borderRadius: style.color ? 3 : undefined,
              cursor: style.memo && onMemo ? 'pointer' : undefined,
            }}
          >
            {part}
          </span>
        );
      })}
    </div>
  );
}
