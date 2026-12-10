import React, { useRef } from 'react';
import { ScriptSelection, SelectionAnchor } from '../core/selection';
import { Annotation } from '../core/model';
import { highlightColors, segments, textColors } from '../core/annotations';
export type ScriptTextProps = {
  text: string;
  annotations: Annotation[];
  fontSize: number;
  onSelect?: (range: ScriptSelection) => void;
  onAnnotation?: (id: string, anchor?: SelectionAnchor) => void;
};
export default function ScriptText({ text, annotations, fontSize, onSelect, onAnnotation }: ScriptTextProps) {
  const root = useRef<HTMLDivElement>(null);
  function selected() {
    if (!onSelect || !root.current) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    if (!root.current.contains(range.startContainer) || !root.current.contains(range.endContainer)) return;
    const prefix = document.createRange();
    prefix.selectNodeContents(root.current);
    prefix.setEnd(range.startContainer, range.startOffset);
    const start = prefix.toString().length;
    const end = start + range.toString().length;
    if (end > start && end <= text.length) {
      const rect = range.getBoundingClientRect();
      onSelect({ start, end, anchor: { left: rect.left, top: rect.top, bottom: rect.bottom } });
    }
  }
  return (
    <div
      ref={root}
      onPointerUp={selected}
      onTouchEnd={selected}
      onKeyUp={selected}
      style={{
        fontFamily: 'inherit',
        fontSize,
        lineHeight: 1.85,
        color: '#191F28',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        userSelect: 'text',
        minHeight: 180,
      }}
    >
      {segments(text, annotations).map((part) => (
        <span
          key={part.start}
          onClick={(e) => {
            if (window.getSelection()?.isCollapsed && part.annotation) {
              const rect = e.currentTarget.getBoundingClientRect();
              onAnnotation?.(part.annotation.id, { left: rect.left, top: rect.top, bottom: rect.bottom });
            }
          }}
          title={part.annotation?.memo || undefined}
          style={
            part.annotation
              ? {
                  backgroundColor: highlightColors[part.annotation.color],
                  color: part.annotation.textColor ? textColors[part.annotation.textColor] : undefined,
                  fontWeight: part.annotation.bold ? 700 : 400,
                  fontSize: fontSize * (part.annotation.size || 1),
                  textDecoration: part.annotation.underline ? 'underline' : undefined,
                  borderBottom: part.annotation.memo ? '2px solid #2563EB' : undefined,
                  borderRadius: 2,
                  cursor: onAnnotation ? 'pointer' : 'text',
                }
              : undefined
          }
        >
          {part.text}
        </span>
      ))}
    </div>
  );
}
