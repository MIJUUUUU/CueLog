import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MARK_FONT, MarkStyle, sizeRatio, StylePatch, textColors } from '../core/annotations';
import { FORMAT_BAR_ID } from '../platform/scriptEditorTypes';
import { SCRIPT_FONT } from '../screens/types';
import { inkColor, theme } from '../theme';
import { ColorKind, useRecentColors } from '../hooks/useRecentColors';
import ColorWheel from '../platform/ColorWheel';
import { Icon, IconName } from './ui';

const c = theme.colors;

type Props = {
  /** Base script size, used to show and set the selected text's size. */
  fontSize: number;
  /** Style shared by the whole selection, or null when nothing is selected. */
  selected: MarkStyle | null;
  onApply: (patch: StylePatch) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
};

/** Fixed toolbar between the script heading and the script: highlighter, lines, color, size, memo. */
export default function FormatBar({ fontSize, selected, onApply, canUndo, canRedo, onUndo, onRedo }: Props) {
  const bar = useRef<View>(null);
  const [memoOpen, setMemoOpen] = useState(false);
  // Which color picker is open: the highlighter's or the text color's (each has its own rainbow button).
  const [palette, setPalette] = useState<ColorKind | null>(null);
  const rainbow = (kind: ColorKind) => (
    <View style={{ position: 'relative', zIndex: palette === kind ? 20 : 0 }}>
      <Tool
        label={kind === 'highlight' ? '형광펜 색 더 보기' : '글자 색 더 보기'}
        active={palette === kind}
        onPress={() => setPalette((v) => (v === kind ? null : kind))}
      >
        <View style={styles.rainbow} />
      </Tool>
      {palette === kind && (
        <ColorPopover
          kind={kind}
          style={style}
          disabled={off}
          recent={recent[kind]}
          onClose={() => setPalette(null)}
          onPick={(color) => {
            remember(kind, color);
            if (kind === 'highlight') onApply({ color });
            else onApply({ textColor: color });
          }}
        />
      )}
    </View>
  );
  const { recent, remember } = useRecentColors();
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
        <Tool label="되돌리기" shortcut={{ key: 'Z' }} icon="corner-up-left" disabled={!canUndo} onPress={onUndo} />
        <Divider />
        <Tool
          label="다시 하기"
          shortcut={{ key: 'Z', shift: true }}
          icon="corner-up-right"
          disabled={!canRedo}
          onPress={onRedo}
        />
        <Gap />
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
        {rainbow('highlight')}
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
        <Gap />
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
        {rainbow('text')}
        <Tool
          label="굵게"
          shortcut={{ key: 'B' }}
          icon="bold"
          active={!!style.bold}
          disabled={off}
          onPress={() => onApply({ bold: !style.bold })}
        />
        <NumberField
          label=""
          accessibilityLabel={`선택한 글자 크기 (${MARK_FONT.min}~${MARK_FONT.max})`}
          value={off ? null : markSize}
          min={MARK_FONT.min}
          max={MARK_FONT.max}
          disabled={off}
          onCommit={(px) => onApply({ size: sizeRatio(px, fontSize) ?? null })}
        />
        <Gap />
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
      {!!label && <Text style={styles.fieldLabel}>{label}</Text>}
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
const Gap = () => <View style={{ width: 4 }} />;

/**
 * Small window under a rainbow button: a color wheel (applies when you let go) and the 5 most recent colors.
 * Closes with Esc, the × button, or a click outside it.
 */
function ColorPopover({
  kind,
  style,
  disabled,
  recent,
  onPick,
  onClose,
}: {
  kind: ColorKind;
  style: MarkStyle;
  disabled: boolean;
  recent: string[];
  onPick: (color: string) => void;
  onClose: () => void;
}) {
  const box = useRef<View>(null);
  const current = kind === 'highlight' ? style.color : style.textColor;
  const label = kind === 'highlight' ? '형광펜 색' : '글자 색';
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = box.current as unknown as HTMLElement | null;
    const outside = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (el && !el.contains(target) && !target?.closest?.('[aria-label$="색 더 보기"]')) onClose();
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', esc);
    };
  }, [onClose]);
  return (
    <View ref={box} style={styles.popover} accessibilityLabel={`${label} 고르기`}>
      <View style={styles.popoverHead}>
        <Text style={styles.popoverTitle}>{label}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="색 선택 닫기" onPress={onClose} style={styles.close}>
          <Icon name="x" size={16} color={c.muted} />
        </Pressable>
      </View>
      <ColorWheel disabled={disabled} onPick={onPick} />
      <View style={styles.recentRow}>
        <Text style={styles.recentLabel}>최근</Text>
        {recent.length ? (
          recent.map((color) => (
            <Pressable
              key={color}
              accessibilityRole="button"
              accessibilityLabel={`${label} 최근 ${color}`}
              disabled={disabled}
              onPress={() => onPick(color)}
              style={[
                styles.recentSwatch,
                { backgroundColor: color, opacity: disabled ? 0.45 : 1 },
                current === color && styles.recentActive,
              ]}
            />
          ))
        ) : (
          <Text style={styles.panelHint}>아직 없어요</Text>
        )}
      </View>
      {disabled && <Text style={styles.panelHint}>글자를 드래그해 선택한 뒤 색을 골라주세요.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  popover: {
    position: 'absolute',
    top: 40,
    left: -80,
    width: 268,
    padding: 14,
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    shadowColor: '#0B1220',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 16,
  },
  popoverHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  popoverTitle: { fontSize: 14, fontWeight: '700', color: c.text },
  close: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  recentSwatch: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)' },
  recentActive: { borderWidth: 2, borderColor: c.text },
  // zIndex: the color window opens over the script below.
  wrap: { borderBottomWidth: 1, borderColor: c.border, backgroundColor: c.subtle, zIndex: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tool: {
    minWidth: 28,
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
  panelRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 2 },
  panelLabel: { fontSize: 12, fontWeight: '600', color: c.muted },
  panelHint: { fontSize: 12, color: c.placeholder, marginLeft: 8 },
  recentLabel: { width: 36, fontSize: 12, color: c.muted },
  rainbow: {
    width: 20,
    height: 20,
    borderRadius: 10,
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage: 'conic-gradient(#ff4d4d, #ffb84d, #ffe94d, #6ee26e, #4dc3ff, #6b6bff, #d24dff, #ff4d4d)',
        } as any)
      : { backgroundColor: '#9b7bff' }),
  },
  divider: { width: 1, height: 20, backgroundColor: c.border, marginHorizontal: 3 },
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
