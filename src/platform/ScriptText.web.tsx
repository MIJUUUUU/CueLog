import React from 'react';
import { runs } from '../core/annotations';
import { inkColor, markBackground, theme } from '../theme';
import { Annotation } from '../core/model';
import { SelectionAnchor } from '../core/selection';

export type ScriptTextProps = {
  text: string;
  annotations: Annotation[];
  fontSize: number;
  /** Tapping marked text opens its memo when memo display is on. */
  onMemo?: (memo: string, anchor?: SelectionAnchor) => void;
  /** Show memo markers that open a popover when tapped. */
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
      {pieces.map(({ start, text: part, style }) => {
        const lines = [style.underline && 'underline', style.strike && 'line-through'].filter(Boolean).join(' ');
        const span = (
          <span
            key={start}
            onClick={
              style.memo && onMemo && showMemos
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
              borderBottom: style.memo && showMemos ? `2px dotted ${theme.colors.primary}` : undefined,
              borderRadius: style.color ? 3 : undefined,
              cursor: style.memo && onMemo && showMemos ? 'pointer' : undefined,
            }}
          >
            {part}
          </span>
        );
        return span;
      })}
    </div>
  );
}
