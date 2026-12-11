import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MARK_FONT, MarkStyle, sizeRatio, StylePatch, textColors } from '../core/annotations';
import { FORMAT_BAR_ID } from '../platform/scriptEditorTypes';
import { SCRIPT_FONT } from '../screens/types';
import { theme } from '../theme';
import { Icon, IconName } from './ui';

const c = theme.colors;

type Props = {
  /** Base script size, used to show and set the selected text's size. */
  fontSize: number;
  /** Style shared by the whole selection, or null when nothing is selected. */
  selected: MarkStyle | null;
  onApply: (patch: StylePatch) => void;
};

/** Fixed toolbar between the script heading and the script: highlighter, lines, color, size, memo. */
export default function FormatBar({ fontSize, selected, onApply }: Props) {
  const bar = useRef<View>(null);
  const [memoOpen, setMemoOpen] = useState(false);
  const off = !selected;
  const style = selected || {};
  const markSize = Math.round(fontSize * (style.size || 1));

  // Web: pressing a tool must not move the text selection out of the script.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = bar.current as unknown as HTMLElement | null;
    const keep = (e: Event) => {
      if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) e.preventDefault();
    };
    el?.addEventListener('mousedown', keep);
    return () => el?.removeEventListener('mousedown', keep);
  }, []);
  useEffect(() => {
    if (!selected) setMemoOpen(false);
  }, [selected]);

  return (
    <View ref={bar} nativeID={FORMAT_BAR_ID} style={styles.wrap}>
      <View style={styles.row}>
        {(['yellow', 'blue', 'pink'] as const).map((color) => (
          <Tool
            key={color}
            label={`${{ yellow: '노랑', blue: '파랑', pink: '분홍' }[color]} 형광펜`}
            shortcut={color === 'yellow' ? { key: 'H', shift: true } : undefined}
            active={style.color === color}
            disabled={off}
            onPress={() => onApply({ color: style.color === color ? 'none' : color })}
          >
            <View style={[styles.marker, { backgroundColor: theme.marks[color] }]} />
          </Tool>
        ))}
        <Tool
          label="밑줄"
          shortcut={{ key: 'U' }}
          icon="underline"
          active={!!style.underline}
          disabled={off}
          onPress={() => onApply({ underline: !style.underline })}
        />
        <Tool
          label="취소선"
          shortcut={{ key: 'X', shift: true }}
          active={!!style.strike}
          disabled={off}
          onPress={() => onApply({ strike: !style.strike })}
        >
          <Text style={[styles.glyph, { textDecorationLine: 'line-through' }]}>가</Text>
        </Tool>
        <Divider />
        {(Object.keys(textColors) as (keyof typeof textColors)[]).map((color) => (
          <Tool
            key={color}
            label={`글자 ${{ red: '빨강', blue: '파랑', green: '초록' }[color]}`}
            active={style.textColor === color}
            disabled={off}
            onPress={() => onApply({ textColor: style.textColor === color ? null : color })}
          >
            <Text style={[styles.glyph, { color: theme.ink[color] }]}>가</Text>
          </Tool>
        ))}
        <Tool
          label="굵게"
          shortcut={{ key: 'B' }}
          icon="bold"
          active={!!style.bold}
          disabled={off}
          onPress={() => onApply({ bold: !style.bold })}
        />
        <NumberField
          label="크기"
          accessibilityLabel={`선택한 글자 크기 (${MARK_FONT.min}~${MARK_FONT.max})`}
          value={off ? null : markSize}
          min={MARK_FONT.min}
          max={MARK_FONT.max}
          disabled={off}
          onCommit={(px) => onApply({ size: sizeRatio(px, fontSize) ?? null })}
        />
        <Divider />
        <Tool
          label="메모"
          icon="message-square"
          active={memoOpen || !!style.memo}
          disabled={off}
          onPress={() => setMemoOpen((v) => !v)}
        />
        <Tool
          label="서식 지우기"
          icon="slash"
          disabled={off}
          onPress={() =>
            onApply({ color: 'none', underline: null, strike: null, textColor: null, bold: null, size: null })
          }
        />
      </View>
      {memoOpen && selected && (
        <MemoEditor
          initial={style.memo || ''}
          onSave={(memo) => (onApply({ memo: memo || null }), setMemoOpen(false))}
        />
      )}
    </View>
  );
}

function MemoEditor({ initial, onSave }: { initial: string; onSave: (memo: string) => void }) {
  const [memo, setMemo] = useState(initial);
  return (
    <View style={styles.memo}>
      <TextInput
        accessibilityLabel="선택한 문장 메모"
        placeholder="이 부분에서 잠깐 쉬기…"
        placeholderTextColor={c.muted}
        value={memo}
        onChangeText={setMemo}
        onSubmitEditing={() => onSave(memo.trim())}
        style={styles.memoInput}
      />
      {!!initial && (
        <Pressable accessibilityRole="button" onPress={() => onSave('')} style={styles.memoButton}>
          <Text style={[styles.glyph, { fontSize: 14, color: c.danger }]}>삭제</Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" onPress={() => onSave(memo.trim())} style={styles.memoButton}>
        <Text style={[styles.glyph, { fontSize: 14, color: c.primary }]}>저장</Text>
      </Pressable>
    </View>
  );
}

export function NumberField({
  label,
  accessibilityLabel,
  value,
  min,
  max,
  disabled,
  onCommit,
}: {
  label: string;
  accessibilityLabel: string;
  value: number | null;
  min: number;
  max: number;
  disabled?: boolean;
  onCommit: (px: number) => void;
}) {
  const [draft, setDraft] = useState(value == null ? '' : String(value));
  useEffect(() => setDraft(value == null ? '' : String(value)), [value]);
  function commit() {
    const n = Number(draft);
    if (!draft || !Number.isFinite(n)) return setDraft(value == null ? '' : String(value));
    const px = Math.round(Math.min(max, Math.max(min, n)));
    setDraft(String(px));
    if (px !== value) onCommit(px);
  }
  return (
    <View style={[styles.field, disabled && { opacity: 0.4 }]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={accessibilityLabel}
        editable={!disabled}
        inputMode="numeric"
        keyboardType="number-pad"
        maxLength={2}
        selectTextOnFocus
        placeholder="–"
        placeholderTextColor={c.muted}
        value={draft}
        onChangeText={(v) => setDraft(v.replace(/[^0-9]/g, ''))}
        onSubmitEditing={commit}
        onBlur={commit}
        style={styles.fieldInput}
      />
    </View>
  );
}

const MOD = Platform.OS === 'web' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl+';
const SHIFT = MOD === '⌘' ? '⇧' : 'Shift+';

function Tool({
  label,
  icon,
  children,
  active,
  disabled,
  shortcut,
  onPress,
}: {
  label: string;
  /** e.g. 'B' or '⇧X' style keys after the modifier, shown in the hover tooltip. */
  shortcut?: { key: string; shift?: boolean };
  icon?: IconName;
  children?: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  // Web: a native tooltip with the tool's name and shortcut (also shown while the tool is disabled).
  const ref = useRef<View>(null);
  const tip = shortcut ? `${label} (${MOD}${shortcut.shift ? SHIFT : ''}${shortcut.key})` : label;
  useEffect(() => {
    if (Platform.OS === 'web') (ref.current as unknown as HTMLElement | null)?.setAttribute('title', tip);
  }, [tip]);
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ hovered }: any) => [
        styles.tool,
        hovered && !disabled && { backgroundColor: c.secondary },
        active && styles.toolActive,
        disabled && { opacity: 0.35 },
      ]}
    >
      {icon ? <Icon name={icon} size={17} color={active ? c.primary : c.text} /> : children}
    </Pressable>
  );
}

const Divider = () => <View style={styles.divider} />;

const styles = StyleSheet.create({
  wrap: { borderBottomWidth: 1, borderColor: c.border, backgroundColor: c.subtle },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tool: {
    minWidth: 32,
    height: 34,
    paddingHorizontal: 4,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolActive: { backgroundColor: c.soft, borderWidth: 1, borderColor: c.softBorder },
  marker: {
    width: 18,
    height: 12,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
    transform: [{ skewX: '-12deg' }],
  },
  glyph: { fontSize: 15, fontWeight: '700', color: c.text },
  divider: { width: 1, height: 20, backgroundColor: c.border, marginHorizontal: 4 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  fieldLabel: { fontSize: 12, color: c.muted, fontWeight: '600' },
  fieldInput: {
    width: 40,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    textAlign: 'center',
    fontSize: 14,
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  memo: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingBottom: 8 },
  memoInput: {
    flex: 1,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    fontSize: 14,
    color: c.text,
  },
  memoButton: { height: 36, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 8 },
});
