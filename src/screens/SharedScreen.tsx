import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { backend } from '../backend';
import { Button, s } from '../components/ui';
import { SharedView } from '../core/sharing';
import { PdfView } from '../platform/pdf';
import { theme } from '../theme';

const c = theme.colors;

export default function SharedScreen({
  id,
  signedIn,
  onLogin,
}: {
  id: string;
  signedIn: boolean;
  onLogin: () => void;
}) {
  const [view, setView] = useState<SharedView | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [follow, setFollow] = useState(true);
  const [error, setError] = useState('');
  const [needLogin, setNeedLogin] = useState(false);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const lastPage = useRef('');
  const lastLiveRevision = useRef(-1);
  const refreshRef = useRef<() => void>(() => {});

  useEffect(() => {
    let alive = true;
    async function refresh() {
      if (!backend.share) return setError('공유 서버가 연결되지 않았어요.');
      try {
        const next = await backend.share.read(id, !signedIn);
        if (!alive) return;
        if (next.live.revision < lastLiveRevision.current) return;
        lastLiveRevision.current = next.live.revision;
        setNeedLogin(false);
        setError('');
        setView(next);
        if (follow && next.live.status === 'presenting' && next.role !== 'edit') {
          const index = next.deck.pages.findIndex((page) => page.id === next.live.pageId);
          if (index >= 0) setPageIndex(index);
        }
      } catch (cause) {
        if (!alive) return;
        const status = (cause as Error & { code?: number }).code;
        if (status === 401 || status === 403 || status === 404 || status === 410) setView(null);
        setNeedLogin(status === 401);
        setError(cause instanceof Error ? cause.message : '공유 발표를 불러오지 못했어요.');
      }
    }
    refreshRef.current = () => {
      if (!editing) void refresh();
    };
    void refresh();
    return () => {
      alive = false;
    };
  }, [id, signedIn, follow, editing]);

  useEffect(() => {
    if (!view?.liveChannelId || !backend.share) return;
    let active = true;
    let close: (() => void) | undefined;
    backend.share
      .subscribeLive(view.liveChannelId, () => refreshRef.current())
      .then((unsubscribe) => {
        if (active) {
          close = unsubscribe;
          refreshRef.current();
        } else unsubscribe();
      })
      .catch(() => {
        if (active) setError('실시간 연결에 실패했어요. 페이지를 새로고침해주세요.');
      });
    return () => {
      active = false;
      close?.();
    };
  }, [view?.liveChannelId]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setElapsed((time) => time + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const page = view?.deck.pages[pageIndex] || view?.deck.pages[0];
  useEffect(() => {
    if (!page) return;
    if (lastPage.current !== page.id) {
      lastPage.current = page.id;
      setEditing(false);
      setDraft(page.script || '');
    } else if (!editing) setDraft(page.script || '');
  }, [page?.id, page?.script, editing]);

  async function saveScript() {
    if (!view || !page || !backend.share) return;
    setError('');
    try {
      await backend.share.editPage(id, page.id, draft, view.updated);
      const next = await backend.share.read(id);
      setView(next);
      setEditing(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '대본을 저장하지 못했어요.');
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <View style={{ borderBottomWidth: 1, borderColor: c.border, paddingHorizontal: 24, paddingVertical: 16 }}>
        <Text style={[s.h2, { fontSize: 20 }]}>Cuelog · 공유 발표</Text>
      </View>
      {!view ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }}>
          {error ? <Text style={s.body}>{error}</Text> : <ActivityIndicator />}
          {needLogin && (
            <Button variant="primary" onPress={onLogin}>
              로그인하고 열기
            </Button>
          )}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ width: '100%', maxWidth: 1200, alignSelf: 'center', padding: 20, gap: 16 }}
        >
          <View style={[s.row, { flexWrap: 'wrap' }]}>
            <View style={{ gap: 4 }}>
              <Text style={s.h2}>{view.deck.title}</Text>
              <Text style={s.muted}>
                {pageIndex + 1} / {view.deck.pages.length}쪽 · {page?.title}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {view.role === 'practice' && (
                <Button onPress={() => setRunning((value) => !value)}>{running ? '일시정지' : '연습 시작'}</Button>
              )}
              {view.role === 'practice' && (
                <Text style={[s.body, { alignSelf: 'center' }]}>
                  {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
                </Text>
              )}
              {view.role !== 'edit' && (
                <Button onPress={() => setFollow((value) => !value)}>
                  {follow ? '자동 따라가기 끄기' : '발표자 따라가기'}
                </Button>
              )}
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, minHeight: 440 }}>
            <View style={[s.panel, { flex: 1, minWidth: 280, minHeight: 440, overflow: 'hidden' }]}>
              {view.deck.pdf && page?.pdfPage ? (
                <PdfView uri={view.deck.pdf} page={page.pdfPage} />
              ) : (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={s.muted}>이 페이지에는 PDF가 없어요.</Text>
                </View>
              )}
            </View>
            {view.scope === 'slides_and_script' && (
              <View style={[s.panel, { flex: 1, minWidth: 280, padding: 20, gap: 12 }]}>
                <Text style={s.label}>발표 대본</Text>
                {view.role === 'edit' ? (
                  <>
                    <TextInput
                      multiline
                      value={draft}
                      onChangeText={(text) => {
                        setDraft(text);
                        setEditing(true);
                      }}
                      style={[s.body, { flex: 1, minHeight: 320, textAlignVertical: 'top' }]}
                      accessibilityLabel="공유 발표 대본"
                    />
                    <Button variant="primary" onPress={() => void saveScript()}>
                      대본 저장
                    </Button>
                  </>
                ) : (
                  <Text style={[s.body, { fontSize: 18, lineHeight: 30 }]}>
                    {page?.script || '작성된 대본이 없어요.'}
                  </Text>
                )}
              </View>
            )}
          </View>
          {!!error && <Text style={{ color: c.danger }}>{error}</Text>}
          <View style={[s.row, { flexWrap: 'wrap' }]}>
            <Button
              disabled={pageIndex === 0}
              onPress={() => {
                setFollow(false);
                setPageIndex((index) => index - 1);
              }}
            >
              이전
            </Button>
            <Button
              disabled={pageIndex >= view.deck.pages.length - 1}
              onPress={() => {
                setFollow(false);
                setPageIndex((index) => index + 1);
              }}
            >
              다음 페이지
            </Button>
          </View>
          {view.role === 'practice' && (
            <Text style={s.muted}>공유 링크에서 진행한 연습은 개인 연습 기록에 저장되지 않아요.</Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}
