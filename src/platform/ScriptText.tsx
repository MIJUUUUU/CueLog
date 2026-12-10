import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { ScriptSelection, SelectionAnchor } from '../core/selection';
import { Annotation } from '../core/model';
import { highlightColors, segments, textColors } from '../core/annotations';
import { Button, s } from '../components/ui';
export type ScriptTextProps = {
  text: string;
  annotations: Annotation[];
  fontSize: number;
  onSelect?: (range: ScriptSelection) => void;
  onAnnotation?: (id: string, anchor?: SelectionAnchor) => void;
};
export default function ScriptText({ text, annotations, fontSize, onSelect, onAnnotation }: ScriptTextProps) {
  const [selecting, setSelecting] = useState(false);
  const [range, setRange] = useState({ start: 0, end: 0 });
  return (
    <View style={{ gap: 16 }}>
      {onSelect && (
        <Button variant="ghost" onPress={() => setSelecting((v) => !v)}>
          {selecting ? '표시된 대본 보기' : '문장 선택'}
        </Button>
      )}
      {selecting && onSelect ? (
        <>
          <Text style={s.muted}>문장을 길게 누른 뒤 선택 손잡이를 드래그하세요.</Text>
          <TextInput
            accessibilityLabel="메모할 대본 범위 선택"
            readOnly
            multiline
            scrollEnabled={false}
            value={text}
            onSelectionChange={(e) => setRange(e.nativeEvent.selection)}
            style={{ fontSize, lineHeight: fontSize * 1.85, minHeight: 220, color: '#191F28' }}
          />
          <Button
            disabled={range.start === range.end}
            onPress={() => {
              onSelect(range);
              setSelecting(false);
            }}
          >
            선택한 문장에 표시
          </Button>
        </>
      ) : (
        <Text selectable style={{ fontSize, lineHeight: fontSize * 1.85, color: '#191F28' }}>
          {segments(text, annotations).map((part) => (
            <Text
              key={part.start}
              onPress={part.annotation && onAnnotation ? () => onAnnotation(part.annotation!.id) : undefined}
              style={
                part.annotation
                  ? {
                      backgroundColor: highlightColors[part.annotation.color],
                      color: part.annotation.textColor ? textColors[part.annotation.textColor] : undefined,
                      fontWeight: part.annotation.bold ? '700' : '400',
                      fontSize: fontSize * (part.annotation.size || 1),
                      textDecorationLine: part.annotation.underline || part.annotation.memo ? 'underline' : 'none',
                    }
                  : undefined
              }
            >
              {part.text}
            </Text>
          ))}
        </Text>
      )}
    </View>
  );
}
