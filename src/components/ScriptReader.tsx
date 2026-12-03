import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Annotation, uid } from '../core/model';
import { highlightColors } from '../core/annotations';
import { ScriptSelection } from '../core/selection';
import ScriptText from '../platform/ScriptText';
import SelectionTools from '../platform/SelectionTools';
import { Icon, IconName, s } from './ui';
import { theme } from '../theme';
function Tool({
  label,
  icon,
  children,
  active,
  onPress,
  disabled = false,
}: {
  label: string;
  icon?: IconName;
  children?: React.ReactNode;
  active?: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, hovered }: any) => ({
        minWidth: 44,
        height: 44,
        paddingHorizontal: 10,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? '#EFF6FF' : pressed || hovered ? '#F2F4F6' : 'transparent',
        opacity: disabled ? 0.35 : 1,
      })}
    >
      {icon ? <Icon name={icon} size={18} color={active ? theme.colors.primary : theme.colors.text} /> : children}
    </Pressable>
  );
}
export default function ScriptReader({
  text,
  annotations = [],
  fontSize = 22,
  onChange,
  advancedOpen = false,
}: {
  text: string;
  annotations?: Annotation[];
  fontSize?: number;
  onChange?: (annotations: Annotation[]) => void;
  advancedOpen?: boolean;
}) {
  const [selection, setSelection] = useState<ScriptSelection | null>(null);
  const [annotationId, setAnnotationId] = useState<string | null>(null);
  const [memo, setMemo] = useState('');
  const [showMemo, setShowMemo] = useState(false);
  const current = annotations.find((a) => a.id === annotationId);
  function close() {
    setSelection(null);
    setShowMemo(false);
    setAnnotationId(null);
  }
  function choose(range: ScriptSelection, id?: string) {
    const existing = id
      ? annotations.find((a) => a.id === id)
      : annotations.find((a) => a.start === range.start && a.end === range.end);
    setSelection(range);
    setAnnotationId(existing?.id || null);
    setMemo(existing?.memo || '');
    setShowMemo(false);
  }
  function apply(patch: Partial<Annotation>) {
    if (!selection || !onChange) return;
    const base: Annotation = current || {
      id: uid(),
      start: selection.start,
      end: selection.end,
      quote: text.slice(selection.start, selection.end),
      color: 'none',
      memo: '',
    };
    const next = { ...base, ...patch };
    onChange(current ? annotations.map((a) => (a.id === current.id ? next : a)) : [...annotations, next]);
    setAnnotationId(next.id);
  }
  return (
    <View style={{ gap: 16 }}>
      {text ? (
        <ScriptText
          text={text}
          annotations={annotations}
          fontSize={fontSize}
          onSelect={onChange ? (r) => choose(r) : undefined}
          onAnnotation={(id, anchor) => {
            const a = annotations.find((a) => a.id === id);
            if (a) {
              choose({ start: a.start, end: a.end, anchor }, id);
              if (!onChange) setShowMemo(true);
            }
          }}
        />
      ) : (
        <Text style={s.muted}>이 페이지의 대본이 비어 있어요.</Text>
      )}
      {selection && (
        <SelectionTools anchor={selection.anchor} onClose={close}>
          <View style={{ padding: 6, gap: 6, maxWidth: 400 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
              {onChange && (
                <>
                  {(['yellow', 'blue'] as const).map((color) => (
                    <Tool
                      key={color}
                      label={`${{ yellow: '노랑', blue: '파랑' }[color]} 형광펜`}
                      active={current?.color === color}
                      onPress={() => apply({ color: current?.color === color ? 'none' : color })}
                    >
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          backgroundColor: highlightColors[color],
                          borderWidth: 1,
                          borderColor: '#B7BFCA',
                        }}
                      />
                    </Tool>
                  ))}
                  <Tool
                    label="선택한 문장 밑줄"
                    icon="underline"
                    active={!!current?.underline}
                    onPress={() => apply({ underline: !current?.underline })}
                  />
                  {advancedOpen && (
                    <>
                      <View
                        style={{ height: 24, width: 1, backgroundColor: theme.colors.border, marginHorizontal: 4 }}
                      />
                      <Tool
                        label="분홍 형광펜"
                        active={current?.color === 'pink'}
                        onPress={() => apply({ color: current?.color === 'pink' ? 'none' : 'pink' })}
                      >
                        <View
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 10,
                            backgroundColor: highlightColors.pink,
                            borderWidth: 1,
                            borderColor: '#B7BFCA',
                          }}
                        />
                      </Tool>
                      <Tool
                        label="선택한 글자 굵게"
                        icon="bold"
                        active={!!current?.bold}
                        onPress={() => apply({ bold: !current?.bold })}
                      />
                      <Tool
                        label="선택한 글자 작게"
                        disabled={(current?.size || 1) <= 0.8}
                        onPress={() => apply({ size: Math.max(0.8, Number(((current?.size || 1) - 0.1).toFixed(1))) })}
                      >
                        <Text style={{ fontSize: 14, color: theme.colors.text }}>A−</Text>
                      </Tool>
                      <Tool
                        label="선택한 글자 크게"
                        disabled={(current?.size || 1) >= 1.5}
                        onPress={() => apply({ size: Math.min(1.5, Number(((current?.size || 1) + 0.1).toFixed(1))) })}
                      >
                        <Text style={{ fontSize: 17, color: theme.colors.text }}>A+</Text>
                      </Tool>
                      <Tool
                        label="문장 메모"
                        icon="message-square"
                        active={showMemo}
                        onPress={() => setShowMemo((v) => !v)}
                      />
                      {current && (
                        <Tool
                          label="선택한 표시 삭제"
                          icon="trash-2"
                          onPress={() => {
                            onChange(annotations.filter((a) => a.id !== current.id));
                            close();
                          }}
                        />
                      )}
                    </>
                  )}
                </>
              )}
              <Tool label="편집 도구 닫기" icon="x" onPress={close} />
            </View>
            {showMemo && (
              <View
                style={{
                  padding: 8,
                  gap: 10,
                  width: 340,
                  maxWidth: '100%',
                  borderTopWidth: 1,
                  borderColor: theme.colors.border,
                }}
              >
                <Text numberOfLines={2} style={[s.muted, { fontSize: 13 }]}>
                  {text.slice(selection.start, selection.end)}
                </Text>
                {onChange ? (
                  <>
                    <TextInput
                      accessibilityLabel="선택한 문장 메모"
                      multiline
                      placeholder="이 부분에서 잠깐 쉬기…"
                      placeholderTextColor={theme.colors.muted}
                      value={memo}
                      onChangeText={setMemo}
                      style={[s.input, { height: 92, textAlignVertical: 'top', fontSize: 14, lineHeight: 22 }]}
                    />
                    <View style={[s.row, { justifyContent: 'flex-end' }]}>
                      {current && (
                        <Tool
                          label="선택한 표시 삭제"
                          icon="trash-2"
                          onPress={() => {
                            onChange(annotations.filter((a) => a.id !== current.id));
                            close();
                          }}
                        />
                      )}
                      <Tool
                        label="메모 저장"
                        onPress={() => {
                          apply({ memo: memo.trim() });
                          setShowMemo(false);
                        }}
                      >
                        <Text style={{ color: theme.colors.primary, fontWeight: '600', fontSize: 14 }}>저장</Text>
                      </Tool>
                    </View>
                  </>
                ) : (
                  <Text style={s.body}>{current?.memo || '형광펜으로 표시한 문장이에요.'}</Text>
                )}
              </View>
            )}
          </View>
        </SelectionTools>
      )}
    </View>
  );
}
