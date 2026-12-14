import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Button, s } from '../components/ui';
import ScriptText from './ScriptText';
import { theme } from '../theme';
import { ScriptEditorProps } from './scriptEditorTypes';

/**
 * Native: editing uses a plain TextInput (marks appear once the script is finished).
 * Read-only shows the marked script; "문장 선택" switches to a selectable copy for the format bar.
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
  onMemo,
}: ScriptEditorProps) {
  const [selecting, setSelecting] = useState(false);
  const report = (e: { nativeEvent: { selection: { start: number; end: number } } }) => {
    const { start, end } = e.nativeEvent.selection;
    onSelect(start === end ? null : { start, end });
  };
  const textStyle = { fontSize, lineHeight: fontSize * 1.75, color: theme.colors.text, padding: 8 };
  if (editable)
    return (
      <TextInput
        accessibilityLabel={label}
        multiline
        textAlignVertical="top"
        placeholder={placeholder}
        placeholderTextColor={theme.colors.placeholder}
        value={text}
        onChangeText={onChangeText}
        onSelectionChange={report}
        style={[textStyle, { flex: 1, minHeight: 380 }]}
      />
    );
  return (
    <View style={{ gap: 12 }}>
      <Button variant="ghost" onPress={() => (setSelecting((v) => !v), onSelect(null))}>
        {selecting ? '표시된 대본 보기' : '문장 선택'}
      </Button>
      {selecting ? (
        <>
          <Text style={s.muted}>문장을 길게 누른 뒤 선택 손잡이를 드래그하고, 위의 서식 바를 누르세요.</Text>
          <TextInput
            accessibilityLabel={label}
            readOnly
            multiline
            scrollEnabled={false}
            value={text}
            onSelectionChange={report}
            style={textStyle}
          />
        </>
      ) : (
        <ScriptText text={text} annotations={annotations} fontSize={fontSize} showMemos onMemo={onMemo} />
      )}
    </View>
  );
}
