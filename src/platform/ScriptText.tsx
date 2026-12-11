import React from 'react';
import { Text } from 'react-native';
import { runs } from '../core/annotations';
import { theme } from '../theme';
import { Annotation } from '../core/model';
import { SelectionAnchor } from '../core/selection';

export type ScriptTextProps = {
  text: string;
  annotations: Annotation[];
  fontSize: number;
  onMemo?: (memo: string, anchor?: SelectionAnchor) => void;
};

/** Read-only marked script. */
export default function ScriptText({ text, annotations, fontSize, onMemo }: ScriptTextProps) {
  return (
    <Text selectable style={{ fontSize, lineHeight: fontSize * 1.75, color: theme.colors.text, padding: 8 }}>
      {runs(text, annotations).map(({ start, text: part, style }) => (
        <Text
          key={start}
          onPress={style.memo && onMemo ? () => onMemo(style.memo!) : undefined}
          style={{
            backgroundColor: style.color ? theme.marks[style.color] : undefined,
            color: style.textColor ? theme.ink[style.textColor] : undefined,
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
        </Text>
      ))}
    </Text>
  );
}
