import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import FitScroll from '../components/FitScroll';
import WorkspaceTour from '../platform/WorkspaceTour';
import { ScriptSnapshot, useScriptHistory } from '../hooks/useScriptHistory';
import FormatBar, { NumberField } from '../components/FormatBar';
import SlidePane from '../components/SlidePane';
import { Button, Dialog, Icon, IconButton, s } from '../components/ui';
import { applyStyle, selectionStyle, StylePatch } from '../core/annotations';
import { Annotation, Deck, formatTime, Page, Session } from '../core/model';
import ScriptEditor from '../platform/ScriptEditor';
import SelectionTools from '../platform/SelectionTools';
import { SelectionAnchor } from '../core/selection';
import { TextRange } from '../platform/scriptEditorTypes';
import { theme } from '../theme';
import { RehearsalMode, SCRIPT_FONT } from './types';
import { shared, workSheetLayout } from './styles';

const c = theme.colors;

type Props = {
  deck: Deck;
  page: Page;
  pageIndex: number;
  /** editor: writing the script. ready: script is finished and read-only (annotations allowed). */
  mode: 'editor' | 'ready';
  wide: boolean;
  width: number;
  /** Fill the window without page scroll; only the script area scrolls. */
  fit: boolean;
  fontSize: number;
  showTour: boolean;
  onTourDone: () => void;
  leaving: boolean;
  importing: boolean;
  /** Absolute base size in px. */
  onChangeFontSize: (px: number) => void;
  onTogglePages: () => void;
  onOpenSettings: () => void;
  onShare?: () => void;
  onRequestComplete: () => void;
  onEdit: () => void;
  onStart: (mode: RehearsalMode) => void;
  onRequestPdf: () => void;
  onCountPdf: (count: number) => void;
  onChangeScript: (script: string) => void;
  onChangeAnnotations: (annotations: Annotation[]) => void;
  /** Put back an earlier script + marks (undo / redo). */
  onRestore: (snapshot: ScriptSnapshot) => void;
  onOpenSession: (session: Session) => void;
  /** Remove a rehearsal record (can be undone from the message). */
  onDeleteSession: (session: Session) => void;
};

export default function WorkspaceScreen(props: Props) {
  const { deck, page, pageIndex, mode, wide, width, fit, fontSize } = props;
  const editing = mode === 'editor';
  const written = deck.pages.filter((p) => p.script.trim()).length;
  const [historyOpen, setHistoryOpen] = useState(false);
  const hasHistory = !editing && deck.sessions.length > 0;
  const [selection, setSelection] = useState<TextRange | null>(null);
  const [memo, setMemo] = useState<{ text: string; anchor?: SelectionAnchor } | null>(null);
  const onSelect = useCallback((range: TextRange | null) => setSelection(range), []);
  useEffect(() => setSelection(null), [page.id, mode]);
  useEffect(() => setMemo(null), [page.id, mode]);
  const annotations = page.annotations || [];
  const selected = useMemo(
    () =>
      selection && selection.end <= page.script.length
        ? selectionStyle(page.script, annotations, selection.start, selection.end)
        : null,
    [selection, page.script, annotations],
  );
  const history = useScriptHistory(page.id, { script: page.script, annotations }, props.onRestore);
  function apply(patch: StylePatch) {
    if (!selection) return;
    history.record('format');
    props.onChangeAnnotations(applyStyle(page.script, annotations, selection.start, selection.end, patch));
  }
  function changeScript(script: string) {
    if (script === page.script) return;
    history.record('typing');
    props.onChangeScript(script);
  }
  return (
    <View style={fit ? styles.fitRoot : { gap: 20 }}>
      <View style={[s.row, { flexWrap: 'wrap' }]}>
        <View style={[s.actions, { flex: 1, minWidth: 200 }]}>
          <View nativeID="tour-pages">
            <IconButton name="menu" label="페이지 목록" onPress={props.onTogglePages} />
          </View>
          <View style={{ gap: 6, flex: 1 }}>
            <Text style={s.h2}>{deck.title}</Text>
            <Text style={s.muted}>
              {editing ? '대본 작성 중' : '완성된 발표 대본'} · {written} / {deck.pages.length}쪽 작성
            </Text>
          </View>
        </View>
        <View style={s.actions}>
          {props.onShare && (
            <Button compact icon="share-2" onPress={props.onShare}>
              공유
            </Button>
          )}
          {editing ? (
            <>
              <View nativeID="tour-settings">
                <IconButton name="sliders" label="발표 설정" size={18} onPress={props.onOpenSettings} />
              </View>
              <View nativeID="tour-complete">
                <Button compact variant="primary" icon="check" onPress={props.onRequestComplete}>
                  완성
                </Button>
              </View>
            </>
          ) : (
            <>
              {fit && hasHistory && (
                <Button
                  variant="ghost"
                  icon="clock"
                  accessibilityLabel="연습 기록"
                  onPress={() => setHistoryOpen(true)}
                >
                  연습 기록 {deck.sessions.length}
                </Button>
              )}
              <Button icon="edit-3" onPress={props.onEdit}>
                수정
              </Button>
              <Button icon="monitor" onPress={() => props.onStart('present')}>
                실전
              </Button>
              <Button variant="primary" icon="play" onPress={() => props.onStart('practice')}>
                연습
              </Button>
            </>
          )}
        </View>
      </View>
      <View style={[shared.workSheet, workSheetLayout(wide, width, fit)]}>
        <View nativeID="tour-slide" style={[shared.sheetHalf, wide && shared.sheetDivider]}>
          <View style={shared.sheetHeading}>
            <Text style={s.label}>발표 자료</Text>
            {editing && deck.pdf ? (
              <Button compact variant="ghost" loading={props.importing} icon="upload" onPress={props.onRequestPdf}>
                PDF 교체
              </Button>
            ) : (
              <Text style={s.muted}>
                {pageIndex + 1} / {deck.pages.length}
              </Text>
            )}
          </View>
          <SlidePane
            deck={deck}
            page={page}
            wide={wide}
            fit={fit}
            canUpload={editing}
            importing={props.importing}
            onRequestPdf={props.onRequestPdf}
            onCount={props.onCountPdf}
          />
        </View>
        <View style={shared.sheetHalf}>
          <View style={shared.sheetHeading}>
            <Text style={s.label}>발표 대본</Text>
            <View nativeID="tour-font">
              <NumberField
                label="본문 크기"
                accessibilityLabel={`대본 글자 크기 (${SCRIPT_FONT.min}~${SCRIPT_FONT.max})`}
                value={fontSize}
                min={SCRIPT_FONT.min}
                max={SCRIPT_FONT.max}
                onCommit={props.onChangeFontSize}
              />
            </View>
          </View>
          <FormatBar
            fontSize={fontSize}
            selected={selected}
            onApply={apply}
            canUndo={history.canUndo}
            canRedo={history.canRedo}
            onUndo={history.undo}
            onRedo={history.redo}
          />
          <View nativeID="tour-script" style={fit ? { flex: 1, minHeight: 0 } : undefined}>
            <FitScroll fit={fit} style={{ padding: wide ? 20 : 12, gap: 20 }}>
              <ScriptEditor
                key={page.id}
                text={page.script}
                annotations={annotations}
                fontSize={fontSize}
                editable={editing && !props.leaving}
                label={`${pageIndex + 1}쪽 발표 대본`}
                placeholder="왼쪽 자료를 보며 이 페이지에서 할 말을 적어주세요. 글자를 드래그하면 위의 서식 바로 꾸밀 수 있어요."
                onChangeText={changeScript}
                onUndo={history.undo}
                onRedo={history.redo}
                onSelect={onSelect}
                onMemo={editing ? undefined : (text, anchor) => setMemo({ text, anchor })}
                onShortcut={(format) => {
                  const style = selected || {};
                  if (format === 'bold') apply({ bold: !style.bold });
                  if (format === 'underline') apply({ underline: !style.underline });
                  if (format === 'strike') apply({ strike: !style.strike });
                  if (format === 'highlight') apply({ color: style.color === 'yellow' ? 'none' : 'yellow' });
                }}
              />
              {!editing && !!page.note && (
                <View style={shared.note}>
                  <Text style={s.muted}>{page.note}</Text>
                </View>
              )}
            </FitScroll>
          </View>
        </View>
      </View>
      {hasHistory && !fit && (
        <View style={{ gap: 12, marginTop: 16 }}>
          <Text style={s.h2}>연습 기록</Text>
          <SessionList deck={deck} onOpen={props.onOpenSession} onDelete={props.onDeleteSession} />
        </View>
      )}
      {editing && props.showTour && <WorkspaceTour onDone={props.onTourDone} />}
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
      <Dialog visible={historyOpen} title="연습 기록" onClose={() => setHistoryOpen(false)}>
        <SessionList
          deck={deck}
          onOpen={(session) => {
            setHistoryOpen(false);
            props.onOpenSession(session);
          }}
          onDelete={(session) => {
            if (deck.sessions.length <= 1) setHistoryOpen(false);
            props.onDeleteSession(session);
          }}
        />
      </Dialog>
    </View>
  );
}

function SessionList({
  deck,
  onOpen,
  onDelete,
}: {
  deck: Deck;
  onOpen: (session: Session) => void;
  onDelete: (session: Session) => void;
}) {
  // Deleting asks right in the row: "삭제할까요? [삭제] [취소]".
  const [confirming, setConfirming] = useState<string | null>(null);
  return (
    <View style={{ gap: 12 }}>
      {deck.sessions.slice(0, 6).map((session) => (
        <View key={session.id} style={[shared.listRow, { paddingVertical: 0, paddingRight: 8 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${new Date(session.date).toLocaleString('ko-KR')} 연습 기록 열기`}
            onPress={() => onOpen(session)}
            style={styles.sessionMain}
          >
            <Icon name="clock" />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.body}>
                {session.mode === 'present' ? '실전' : '연습'} · {formatTime(session.total)}
              </Text>
              <Text style={s.muted}>
                {new Date(session.date).toLocaleString('ko-KR')} · {session.complete ? '전체' : '부분'}
                {session.version !== deck.version ? ' · 이전 자료' : ''}
              </Text>
            </View>
          </Pressable>
          {confirming === session.id ? (
            <View style={s.actions}>
              <Text style={[s.muted, { fontSize: 13 }]}>삭제할까요?</Text>
              <Button compact variant="danger" onPress={() => (setConfirming(null), onDelete(session))}>
                삭제
              </Button>
              <Button compact variant="ghost" onPress={() => setConfirming(null)}>
                취소
              </Button>
            </View>
          ) : (
            <>
              <IconButton name="trash-2" label="연습 기록 삭제" size={16} onPress={() => setConfirming(session.id)} />
              <Icon name="chevron-right" />
            </>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sessionMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  fitRoot: { flex: 1, minHeight: 0, gap: 16 },
});
