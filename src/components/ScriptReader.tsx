import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Annotation } from '../core/model';
import { SelectionAnchor } from '../core/selection';
import ScriptText from '../platform/ScriptText';
import SelectionTools from '../platform/SelectionTools';
import { IconButton, s } from './ui';

/** Read-only script for rehearsal. Tapping marked text with a memo shows the memo. */
export default function ScriptReader({
  text,
  annotations = [],
  fontSize = 18,
  showMemos = true,
}: {
  text: string;
  annotations?: Annotation[];
  fontSize?: number;
  /** Show memos as sticky notes; when off, tapping marked text shows its memo. */
  showMemos?: boolean;
}) {
  const [memo, setMemo] = useState<{ text: string; anchor?: SelectionAnchor } | null>(null);
  if (!text) return <Text style={s.muted}>이 페이지의 대본이 비어 있어요.</Text>;
  return (
    <View>
      <ScriptText
        text={text}
        annotations={annotations}
        fontSize={fontSize}
        showMemos={showMemos}
        onMemo={(memoText, anchor) => setMemo({ text: memoText, anchor })}
      />
      {memo && (
        <SelectionTools anchor={memo.anchor} onClose={() => setMemo(null)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 16, maxWidth: 360 }}>
            <Text style={[s.body, { flex: 1 }]}>{memo.text}</Text>
            <IconButton name="x" label="메모 닫기" size={16} onPress={() => setMemo(null)} />
          </View>
        </SelectionTools>
      )}
    </View>
  );
}
