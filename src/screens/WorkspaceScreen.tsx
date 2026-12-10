import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import FitScroll from '../components/FitScroll';
import ScriptReader from '../components/ScriptReader';
import SlidePane from '../components/SlidePane';
import { Button, Dialog, Icon, IconButton, s } from '../components/ui';
import { Annotation, Deck, formatTime, Page, Session } from '../core/model';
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
  formatOpen: boolean;
  leaving: boolean;
  importing: boolean;
  onToggleFormat: () => void;
  onChangeFontSize: (delta: number) => void;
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
  return (
    <View style={fit ? styles.fitRoot : { gap: 20 }}>
      <View style={[s.row, { flexWrap: 'wrap' }]}>
        <View style={[s.actions, { flex: 1, minWidth: 200 }]}>
          <IconButton name="menu" label="페이지 목록" onPress={props.onTogglePages} />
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
              <IconButton name="sliders" label="발표 설정" size={18} onPress={props.onOpenSettings} />
              <Button compact variant="primary" icon="check" onPress={props.onRequestComplete}>
                완성
              </Button>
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
        <View style={[shared.sheetHalf, wide && shared.sheetDivider]}>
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
          <ScriptHeading
            open={props.formatOpen}
            fontSize={fontSize}
            showHint={!editing}
            onToggle={props.onToggleFormat}
            onChangeFontSize={props.onChangeFontSize}
          />
          <FitScroll fit={fit} style={{ padding: wide ? 28 : 20, gap: 20 }}>
            {editing ? (
              <>
                <TextInput
                  accessibilityLabel={`${pageIndex + 1}쪽 발표 대본`}
                  editable={!props.leaving}
                  multiline
                  textAlignVertical="top"
                  placeholder="왼쪽 자료를 보며 이 페이지에서 할 말을 적어주세요."
                  placeholderTextColor="#7B8799"
                  value={page.script}
                  onChangeText={props.onChangeScript}
                  style={[styles.scriptInput, fit && styles.scriptInputFit, { fontSize, lineHeight: fontSize * 1.75 }]}
                />
                {!!page.annotations?.length && (
                  <Text style={s.muted}>
                    표시된 문장을 고치면 해당 형광펜·메모가 지워져요. 다른 문장의 표시는 유지돼요.
                  </Text>
                )}
              </>
            ) : (
              <>
                <ScriptReader
                  key={page.id}
                  text={page.script}
                  annotations={page.annotations}
                  fontSize={fontSize}
                  advancedOpen={props.formatOpen}
                  onChange={props.onChangeAnnotations}
                />
                {!!page.note && (
                  <View style={shared.note}>
                    <Text style={s.muted}>{page.note}</Text>
                  </View>
                )}
              </>
            )}
          </FitScroll>
        </View>
      </View>
      {hasHistory && !fit && (
        <View style={{ gap: 12, marginTop: 16 }}>
          <Text style={s.h2}>연습 기록</Text>
          <SessionList deck={deck} onOpen={props.onOpenSession} />
        </View>
      )}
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

function ScriptHeading({
  open,
  fontSize,
  showHint,
  onToggle,
  onChangeFontSize,
}: {
  open: boolean;
  fontSize: number;
  showHint: boolean;
  onToggle: () => void;
  onChangeFontSize: (delta: number) => void;
}) {
  // nativeID lets the web selection toolbar ignore clicks inside this panel.
  return (
    <View nativeID="script-format-controls" style={styles.formatHeader}>
      <View style={shared.sheetHeading}>
        <Text style={s.label}>발표 대본</Text>
        <IconButton name="edit-3" label="대본 서식 설정" size={16} onPress={onToggle} />
      </View>
      {open && (
        <View style={styles.formatPanel}>
          <Text style={s.label}>대본 글자 크기</Text>
          <View style={styles.fontControls}>
            <Button
              compact
              variant="ghost"
              disabled={fontSize <= SCRIPT_FONT.min}
              onPress={() => onChangeFontSize(-SCRIPT_FONT.step)}
            >
              A−
            </Button>
            <Text style={[s.muted, styles.fontValue]}>{fontSize}</Text>
            <Button
              compact
              variant="ghost"
              disabled={fontSize >= SCRIPT_FONT.max}
              onPress={() => onChangeFontSize(SCRIPT_FONT.step)}
            >
              A+
            </Button>
          </View>
          {showHint && (
            <Text style={[s.muted, { fontSize: 12, lineHeight: 18 }]}>
              이 창을 연 채로 문장을 드래그하면 형광펜·굵게·메모도 쓸 수 있어요.
            </Text>
          )}
        </View>
      )}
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
  scriptInput: { flex: 1, minHeight: 380, color: c.text, padding: 8 },
  scriptInputFit: { minHeight: 0 },
  formatHeader: { position: 'relative', zIndex: 10 },
  formatPanel: {
    position: 'absolute',
    top: 52,
    right: 14,
    width: 260,
    maxWidth: '90%',
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: theme.glass.rim,
    borderRadius: 14,
    backgroundColor: theme.glass.panel,
    shadowColor: '#1E293B',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  fontControls: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  fontValue: { minWidth: 26, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
