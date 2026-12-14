import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Annotation } from '../core/model';
import { SelectionAnchor } from '../core/selection';
import { SCRIPT_FONT } from '../screens/types';
import ScriptText from '../platform/ScriptText';
import SelectionTools from '../platform/SelectionTools';
import { IconButton, s } from './ui';

/** Read-only script for rehearsal. Tapping marked text with a memo shows the memo. */
export default function ScriptReader({
  text,
  annotations = [],
  fontSize = SCRIPT_FONT.default,
  showMemos = true,
}: {
  text: string;
  annotations?: Annotation[];
  fontSize?: number;
  /** Show tappable memo marks; when off, hide them. */
  showMemos?: boolean;
}) {
  const [memo, setMemo] = useState<{ text: string; anchor?: SelectionAnchor } | null>(null);
  useEffect(() => setMemo(null), [showMemos, text]);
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
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 14, maxWidth: 360 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.label}>메모</Text>
              <Text style={s.body}>{memo.text}</Text>
            </View>
            <IconButton name="x" label="메모 닫기" size={16} onPress={() => setMemo(null)} />
          </View>
        </SelectionTools>
      )}
    </View>
  );
}
