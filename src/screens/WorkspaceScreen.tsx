import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import FitScroll from '../components/FitScroll';
import WorkspaceTour from '../platform/WorkspaceTour';
import FormatBar, { NumberField } from '../components/FormatBar';
import SlidePane from '../components/SlidePane';
import { Button, Dialog, Icon, IconButton, s } from '../components/ui';
import { applyStyle, selectionStyle, StylePatch } from '../core/annotations';
import { Annotation, Deck, formatTime, Page, Session } from '../core/model';
import ScriptEditor from '../platform/ScriptEditor';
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
  leaving: boolean;
  importing: boolean;
  /** Absolute base size in px. */
  onChangeFontSize: (px: number) => void;
  onTogglePages: () => void;
  onOpenSettings: () => void;
  onRequestComplete: () => void;
  onEdit: () => void;
  onStart: (mode: RehearsalMode) => void;
  onRequestPdf: () => void;
  onCountPdf: (count: number) => void;
  onChangeScript: (script: string) => void;
  onChangeAnnotations: (annotations: Annotation[]) => void;
  onOpenSession: (session: Session) => void;
};

export default function WorkspaceScreen(props: Props) {
  const { deck, page, pageIndex, mode, wide, width, fit, fontSize } = props;
  const editing = mode === 'editor';
  const written = deck.pages.filter((p) => p.script.trim()).length;
  const [historyOpen, setHistoryOpen] = useState(false);
  const hasHistory = !editing && deck.sessions.length > 0;
  const [selection, setSelection] = useState<TextRange | null>(null);
  const onSelect = useCallback((range: TextRange | null) => setSelection(range), []);
  useEffect(() => setSelection(null), [page.id, mode]);
  const annotations = page.annotations || [];
  const selected = useMemo(
    () =>
      selection && selection.end <= page.script.length
        ? selectionStyle(page.script, annotations, selection.start, selection.end)
        : null,
    [selection, page.script, annotations],
  );
  function apply(patch: StylePatch) {
    if (selection)
      props.onChangeAnnotations(applyStyle(page.script, annotations, selection.start, selection.end, patch));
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
                실전 연습
              </Button>
              <Button variant="primary" icon="play" onPress={() => props.onStart('practice')}>
                연습 시작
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
          <FormatBar fontSize={fontSize} selected={selected} onApply={apply} />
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
                onChangeText={props.onChangeScript}
                onSelect={onSelect}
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
          <SessionList deck={deck} onOpen={props.onOpenSession} />
        </View>
      )}
      {editing && <WorkspaceTour />}
      <Dialog visible={historyOpen} title="연습 기록" onClose={() => setHistoryOpen(false)}>
        <SessionList
          deck={deck}
          onOpen={(session) => {
            setHistoryOpen(false);
            props.onOpenSession(session);
          }}
        />
      </Dialog>
    </View>
  );
}

function SessionList({ deck, onOpen }: { deck: Deck; onOpen: (session: Session) => void }) {
  return (
    <View style={{ gap: 12 }}>
      {deck.sessions.slice(0, 6).map((session) => (
        <Pressable key={session.id} accessibilityRole="button" onPress={() => onOpen(session)} style={shared.listRow}>
          <Icon name="clock" />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.body}>
              {session.mode === 'present' ? '실전 연습' : '발표 연습'} · {formatTime(session.total)}
            </Text>
            <Text style={s.muted}>
              {new Date(session.date).toLocaleString('ko-KR')} · {session.complete ? '전체' : '부분'}
              {session.version !== deck.version ? ' · 이전 자료' : ''}
            </Text>
          </View>
          <Icon name="chevron-right" />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fitRoot: { flex: 1, minHeight: 0, gap: 16 },
});
