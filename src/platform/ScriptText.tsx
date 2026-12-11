import React from 'react';
import { Text } from 'react-native';
import { runs } from '../core/annotations';
import { inkColor, markBackground, theme } from '../theme';
import { Annotation } from '../core/model';
import { SelectionAnchor } from '../core/selection';

export type ScriptTextProps = {
  text: string;
  annotations: Annotation[];
  fontSize: number;
  onMemo?: (memo: string, anchor?: SelectionAnchor) => void;
  showMemos?: boolean;
};

/** Read-only marked script. */
export default function ScriptText({ text, annotations, fontSize, onMemo, showMemos = false }: ScriptTextProps) {
  const pieces = runs(text, annotations);
  return (
    <Text selectable style={{ fontSize, lineHeight: fontSize * 1.75, color: theme.colors.text, padding: 8 }}>
      {pieces.map(({ start, text: part, style }, i) => [
        <Text
          key={start}
          onPress={style.memo && onMemo ? () => onMemo(style.memo!) : undefined}
          style={{
            backgroundColor: style.color ? markBackground(style.color) : undefined,
            color: style.textColor ? inkColor(style.textColor) : undefined,
            fontWeight: style.bold ? '700' : undefined,
            fontSize: style.size ? Math.round(fontSize * style.size) : undefined,
            textDecorationLine:
              style.underline && style.strike
                ? 'underline line-through'
                : style.underline || style.memo
                  ? 'underline'
                  : style.strike
                    ? 'line-through'
                    : 'none',
          }}
        >
          {part}
        </Text>,
        showMemos && style.memo && pieces[i + 1]?.style.memo !== style.memo ? (
          <Text
            key={`${start}-note`}
            style={{ fontSize: fontSize * 0.68, backgroundColor: theme.colors.note, color: theme.colors.noteText }}
          >
            {`  ${style.memo}  `}
          </Text>
        ) : null,
      ])}
    </Text>
  );
}
