import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Button, Dialog, Field, Icon, IconButton, s } from './src/components/ui';
import { Deck, exampleDeck, formatTime, newDeck, newPage, Page, previousSession, Session, uid } from './src/core/model';
import { RehearsalClock } from './src/core/timer';
import { readDecks, writeDecks } from './src/platform/storage';
import { PdfView, pickPdf } from './src/platform/pdf';
import { theme } from './src/theme';
import ScriptReader from './src/components/ScriptReader';
import PageDrawer from './src/components/PageDrawer';
import { remapAnnotations } from './src/core/annotations';

const c = theme.colors;
type Screen = 'home' | 'ready' | 'editor' | 'practice' | 'present' | 'result';
export default function App() { return <SafeAreaProvider><Cuelog /><StatusBar style="dark" /></SafeAreaProvider>; }
function Cuelog() {
  const { width, height } = useWindowDimensions(); const wide = width >= 760;
  const [decks, setDecks] = useState<Deck[]>([]); const [loaded, setLoaded] = useState(false); const [loadFailed, setLoadFailed] = useState(false);
  const [screen, setScreen] = useState<Screen>('home'); const [active, setActive] = useState(''); const [pageIndex, setPageIndex] = useState(0); const [pagePanelOpen, setPagePanelOpen] = useState(false); const [formatOpen, setFormatOpen] = useState(false);
  const [modal, setModal] = useState<'create' | 'settings' | 'finish' | 'delete' | 'replacePdf' | 'complete' | null>(null);
  const [title, setTitle] = useState(''); const [minutes, setMinutes] = useState('10');
  const [status, setStatus] = useState(''); const [message, setMessage] = useState<{ text: string; id: number } | null>(null); const [importing, setImporting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [scriptOnly, setScriptOnly] = useState(false); const [showTimer, setShowTimer] = useState(true);
  const [result, setResult] = useState<Session | null>(null); const [tick, setTick] = useState(0);
  const clock = useRef<RehearsalClock | null>(null); const saveQueue = useRef(Promise.resolve()); const latest = useRef(decks); const savedSnapshot = useRef<Deck[] | null>(null); const pendingSave = useRef<{ snapshot: Deck[]; task: Promise<boolean> } | null>(null); const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null); const saveReady = useRef(false); const toastId = useRef(0); latest.current = decks;
  const deck = decks.find(d => d.id === active); const page = deck?.pages[pageIndex]; const live = screen === 'practice' || screen === 'present'; const fontSize = deck?.scriptFontSize ?? 22;
  const snap = clock.current?.snapshot() || { times: {}, total: 0 }; const running = !!clock.current?.running;
  const notify = (text: string) => setMessage({ text, id: ++toastId.current });
  function persistDecks(snapshot: Deck[]): Promise<boolean> {
    if (savedSnapshot.current === snapshot) return Promise.resolve(true);
    if (pendingSave.current?.snapshot === snapshot) return pendingSave.current.task;
    const task = saveQueue.current.catch(() => {}).then(() => writeDecks(snapshot)).then(() => {
      savedSnapshot.current = snapshot;
      if (latest.current === snapshot) { setStatus(''); notify('저장되었습니다'); }
      return true;
    }).catch(() => {
      if (latest.current === snapshot) { const error = '저장에 실패했어요. 저장 공간을 확인한 뒤 다시 시도해주세요.'; setStatus(error); notify(error); }
      return false;
    });
    saveQueue.current = task.then(() => {});
    pendingSave.current = { snapshot, task };
    void task.then(() => { if (pendingSave.current?.task === task) pendingSave.current = null; });
    return task;
  }
  useEffect(() => { readDecks().then(value => { const initial = value || []; savedSnapshot.current = initial; setDecks(initial); setLoaded(true); }).catch(() => { setLoadFailed(true); setLoaded(true); setStatus('저장소를 열지 못했어요. 새로고침 후 다시 시도해주세요.'); }); }, []);
  useEffect(() => { if (!loaded || loadFailed) return; if (!saveReady.current) { saveReady.current = true; return; } const current = decks; const timer = setTimeout(() => { saveTimer.current = null; void persistDecks(current); }, 600); saveTimer.current = timer; return () => { clearTimeout(timer); if (saveTimer.current === timer) saveTimer.current = null; }; }, [decks, loaded, loadFailed]);
  useEffect(() => { if (!message) return; const timer = setTimeout(() => setMessage(null), 2500); return () => clearTimeout(timer); }, [message?.id]);
  useEffect(() => { if (!live) return; const timer = setInterval(() => setTick(v => v + 1), 200); const pause = () => { if (clock.current?.running) { clock.current.pause(); notify('화면을 벗어나 시간을 일시정지했어요.'); setTick(v => v + 1); } }; const subscription = AppState.addEventListener('change', state => { if (state !== 'active') pause(); }); const hidden = () => { if (document.hidden) pause(); }; const unload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; }; if (Platform.OS === 'web') { document.addEventListener('visibilitychange', hidden); window.addEventListener('beforeunload', unload); } return () => { clearInterval(timer); subscription.remove(); if (Platform.OS === 'web') { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('beforeunload', unload); } }; }, [live]);
  useEffect(() => { if (!live || Platform.OS !== 'web') return; const handler = (e: KeyboardEvent) => { if (modal || ['INPUT', 'TEXTAREA', 'BUTTON'].includes((e.target as HTMLElement)?.tagName)) return; if (e.key === 'ArrowRight') { e.preventDefault(); move(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); } }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler); }, [live, pageIndex, deck, modal]);
  function update(patch: Partial<Deck>, content = false) { if (!deck) return; setDecks(items => items.map(item => item.id === deck.id ? { ...item, ...patch, version: content && item.sessions.some(x => x.version === item.version) ? item.version + 1 : item.version, updated: new Date().toISOString() } : item)); }
  function updatePage(patch: Partial<Page>, content = false) { if (deck && page) update({ pages: deck.pages.map(p => p.id === page.id ? { ...p, ...patch } : p) }, content); }
  function changeFontSize(delta: number) { if (deck) update({ scriptFontSize: Math.max(18, Math.min(40, fontSize + delta)) }); }
  function selectPage(index: number) { if (!deck?.pages[index]) return; setPageIndex(index); if (!live && deck.lastPageId !== deck.pages[index].id) setDecks(items => items.map(item => item.id === deck.id ? { ...item, lastPageId: deck.pages[index].id } : item)); }
  function openDeck(d: Deck) { setActive(d.id); setPageIndex(Math.max(0, d.pages.findIndex(p => p.id === d.lastPageId))); setPagePanelOpen(false); setFormatOpen(false); setScreen(d.status === 'ready' ? 'ready' : 'editor'); }
  async function goHome() {
    if (live) { setModal('finish'); return; }
    if (screen === 'home' || leaving) return;
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    setLeaving(true);
    setPagePanelOpen(false);
    setFormatOpen(false);
    setStatus('저장 중…');
    let snapshot = latest.current;
    for (;;) {
      const saved = await persistDecks(snapshot);
      if (!saved) {
        if (latest.current !== snapshot) { snapshot = latest.current; continue; }
        break;
      }
      if (latest.current === snapshot) { setStatus(''); setPagePanelOpen(false); setFormatOpen(false); setScreen('home'); break; }
      snapshot = latest.current;
    }
    setLeaving(false);
  }
  function create() {
    if (!title.trim()) return notify('발표 제목을 입력해주세요.');
    const target = Number(minutes);
    if (!Number.isInteger(target) || target < 1 || target > 180) return notify('목표 시간은 1~180분 이내로 입력해주세요.');
    const d = newDeck(title.trim(), target * 60);
    setDecks(items => [d, ...items]); openDeck(d); setModal(null);
  }
  function start(mode: 'practice' | 'present') { if (!deck || deck.status !== 'ready') return; setPagePanelOpen(false); setFormatOpen(false); setPageIndex(0); clock.current = new RehearsalClock(deck.pages[0].id); clock.current.resume(); setScreen(mode); setModal(null); }
  function move(delta: number) { if (!deck) return; const next = Math.min(deck.pages.length - 1, Math.max(0, pageIndex + delta)); if (next === pageIndex) return; if (live) { clock.current?.move(deck.pages[next].id); setPageIndex(next); } else selectPage(next); }
  function finish() {
    if (!deck || !clock.current) return;
    clock.current.pause(); const snapshot = clock.current.snapshot();
    const session: Session = { id: uid(), date: new Date().toISOString(), version: deck.version, total: snapshot.total, times: { ...Object.fromEntries(deck.pages.map(p=>[p.id,0])), ...snapshot.times }, checks: [...clock.current.checks], complete: deck.pages.every(p => (snapshot.times[p.id] || 0) >= 1000), mode: screen === 'present' ? 'present' : 'practice', pageTitles: Object.fromEntries(deck.pages.map(p=>[p.id,p.title])), target: deck.target };
    update({ sessions: [session, ...deck.sessions] }); setResult(session); setScreen('result'); setModal(null);
  }
  function complete() { update({ status: 'ready' }); setScreen('ready'); setModal(null); notify('페이지별 발표 대본이 완성됐어요. 연습을 시작해보세요.'); }
  function edit() { update({ status: 'draft' }); setScreen('editor'); }
  async function importPdf() { setImporting(true); try { const pdf = await pickPdf(); if (!pdf || !deck) return; const pages = Array.from({ length: pdf.count || 1 }, (_, i) => ({ ...newPage(`${i + 1}쪽`), pdfPage: i + 1 })); update({ status: 'draft', pdf: pdf.uri, pdfName: pdf.name, pages, lastPageId: pages[0].id }, true); setPageIndex(0); notify('자료를 불러왔어요. 페이지마다 대본을 적어보세요.'); } catch (error) { notify(error instanceof Error ? error.message : 'PDF를 불러오지 못했어요.'); } finally { setImporting(false); } }
  function countPdf(count: number) { if (!deck?.pdf || deck.pages.length !== 1 || deck.pages[0].pdfPage !== 1 || count === 1) return; if (count > 100) { const first = newPage('도입'); update({ pdf: undefined, pdfName: undefined, pages: [first], lastPageId: first.id }, true); notify('PDF는 100쪽 이하로 선택해주세요.'); return; } const pages = Array.from({ length: count }, (_, i) => ({ ...newPage(`${i + 1}쪽`), pdfPage: i + 1 })); update({ pages, lastPageId: pages[0].id }); }
  function slide() {
    if (!deck || !page) return null;
    return <View style={{ flex: 1, minHeight: wide ? 420 : 300, justifyContent: 'center' }}>{deck.pdf && page.pdfPage ? <PdfView uri={deck.pdf} page={page.pdfPage || 1} onCount={countPdf} /> : screen === 'editor' && !deck.pdf ? <View style={styles.uploadArea}><Icon name="upload" size={32} color={c.primary}/><Text style={s.h2}>발표 PDF를 넣어주세요</Text><Text style={[s.muted,{textAlign:'center'}]}>왼쪽에는 자료, 오른쪽에는 대본.{'\n'}페이지를 넘기며 한 장씩 준비해요.</Text><Button variant="primary" loading={importing} onPress={()=>setModal('replacePdf')}>PDF 불러오기</Button><Text style={s.muted}>최대 20MB · 100쪽</Text></View> : <View style={{padding:32,gap:24}}><Text style={[s.label,{color:c.primary}]}>발표 자료</Text><Text style={s.h1}>{page.title}</Text><Text style={s.muted}>PDF 없이 작성한 대본 페이지예요.</Text></View>}</View>;
  }
  function scriptHeading() {
    return <View nativeID="script-format-controls" style={styles.formatHeader}>
      <View style={styles.sheetHeading}><Text style={s.label}>발표 대본</Text><IconButton name="edit-3" label="대본 서식 설정" size={16} onPress={() => setFormatOpen(open => !open)} /></View>
      {formatOpen && <View style={styles.formatPanel}>
        <Text style={s.label}>대본 글자 크기</Text>
        <View style={styles.fontControls}><Button compact variant="ghost" disabled={fontSize <= 18} onPress={() => changeFontSize(-2)}>A−</Button><Text style={[s.muted, styles.fontValue]}>{fontSize}</Text><Button compact variant="ghost" disabled={fontSize >= 40} onPress={() => changeFontSize(2)}>A+</Button></View>
        {screen === 'ready' && <Text style={[s.muted, { fontSize: 12, lineHeight: 18 }]}>문장을 드래그하면 굵게·메모 등 자세한 서식도 보여요.</Text>}
      </View>}
    </View>;
  }
  if (Platform.OS === 'web' && height > width) return <SafeAreaView style={styles.loading}><Icon name="rotate-cw" color={c.primary} size={32} /><Text style={s.h2}>화면을 가로로 돌려주세요</Text><Text style={[s.muted, { textAlign: 'center', paddingHorizontal: 28 }]}>Cuelog는 발표 자료와 대본을 나란히 보여줍니다.</Text></SafeAreaView>;
  if (!loaded) return <SafeAreaView style={styles.loading}><ActivityIndicator color={c.primary} /><Text style={s.muted}>작업실을 열고 있어요</Text></SafeAreaView>;
  return <SafeAreaView style={styles.root}>
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Cuelog 홈" disabled={leaving} onPress={() => { void goHome(); }} style={styles.headerBrand}><Text style={styles.brand}>Cuelog</Text></Pressable>
      {screen === 'home' ? null : live ? <View style={styles.headerActions}><Text style={[s.label, { color: c.primary }]}>{screen === 'practice' ? '발표 연습' : '실전 연습'}</Text><IconButton name="sliders" label="보기 설정" size={18} onPress={() => setModal('settings')} /><Button compact onPress={() => setModal('finish')}>종료</Button></View> : <View style={styles.headerActions}>{!!status && <Text style={[s.muted, { maxWidth: 210 }]} numberOfLines={1}>{status}</Text>}<Button variant="ghost" compact icon="grid" loading={leaving} onPress={() => { void goHome(); }}>내 발표</Button></View>}
    </View>
    {loadFailed && <View style={styles.notice}><Text style={s.body}>{status}</Text><Button onPress={() => { setLoaded(false); readDecks().then(value => { const initial = value || []; savedSnapshot.current = initial; setDecks(initial); setLoadFailed(false); setLoaded(true); }).catch(() => setLoaded(true)); }}>다시 시도</Button></View>}
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingHorizontal: wide ? 48 : 20 }]}>
      {screen === 'home' && <View style={{ gap: 28 }}>
        <View style={[styles.hero, { flexDirection: wide ? 'row' : 'column', paddingVertical: wide ? 38 : 18 }]}>
          <View style={{ flex: 1, gap: 16, justifyContent: 'center' }}>
            <Text style={[s.h1, { fontSize: wide ? 30 : 26, lineHeight: wide ? 40 : 36 }]}>발표 준비를 한곳에서.</Text>
            <Text style={[s.body, { color: c.muted }]}>자료 옆에 대본을 쓰고, 완성한 뒤 연습해보세요.</Text>
            <View style={[s.actions, { marginTop: 8 }]}><Button disabled={loadFailed} variant="primary" icon="plus" onPress={() => { setTitle(''); setMinutes('10'); setModal('create'); }}>새 발표 만들기</Button>{decks.length === 0 && <Button variant="ghost" onPress={() => { const d = exampleDeck(); setDecks([d]); openDeck(d); }}>예제로 보기</Button>}</View>
          </View>
          <Image source={require('./assets/brand/cuelog-mascot-v1.png')} resizeMode="contain" style={{ width: wide ? 158 : 112, height: wide ? 158 : 112, alignSelf: wide ? 'auto' : 'center' }} />
        </View>
        <View style={s.row}><View style={s.actions}><Text style={s.h2}>내 발표</Text><Text style={[s.label, { color: c.primary }]}>{decks.length}</Text></View><Text style={s.muted}>최근 수정순</Text></View>
        {decks.length === 0 ? <View style={styles.empty}><Text style={s.h2}>첫 발표를 준비해볼까요?</Text><Text style={[s.muted, { textAlign: 'center' }]}>PDF를 가져오거나 대본부터 시작해보세요.{'\n'}연습 기록은 이 기기에 차곡차곡 쌓여요.</Text></View> : <View style={{ gap: 12 }}>{[...decks].sort((a,b) => b.updated.localeCompare(a.updated)).map(d => <Pressable key={d.id} accessibilityRole="button" accessibilityLabel={`${d.title} 열기`} onPress={() => openDeck(d)} style={({ hovered }: any) => [styles.deckRow, hovered && { backgroundColor: '#F8FAFD' }]}><View style={{ flex: 1, gap: 8 }}><Text style={[s.body, { fontWeight: '600' }]}>{d.title}</Text><Text style={s.muted}>{d.pages.length}쪽 · 목표 {Math.round(d.target / 60)}분 · {d.sessions.length ? `${d.sessions.length}회 연습` : '아직 연습 전'}</Text></View>{wide && <Text style={s.muted}>{new Date(d.updated).toLocaleDateString('ko-KR')}</Text>}<Icon name="chevron-right" /></Pressable>)}</View>}
      </View>}
      {(screen === 'editor' || screen === 'ready') && deck && page && <View style={{ gap: 20 }}>
        <View style={[s.row,{flexWrap:'wrap'}]}><View style={[s.actions,{flex:1,minWidth:200}]}><IconButton name="menu" label="페이지 목록" onPress={()=>setPagePanelOpen(open=>!open)} /><View style={{gap:6,flex:1}}><Text style={s.h2}>{deck.title}</Text><Text style={s.muted}>{screen === 'editor' ? '대본 작성 중' : '완성된 발표 대본'} · {deck.pages.filter(p=>p.script.trim()).length} / {deck.pages.length}쪽 작성</Text></View></View><View style={s.actions}>{screen === 'editor' ? <><IconButton name="sliders" label="발표 설정" size={18} onPress={()=>{setTitle(deck.title);setMinutes(String(deck.target/60));setModal('settings');}} /><Button compact variant="primary" icon="check" onPress={()=>setModal('complete')}>완성</Button></> : <><Button icon="edit-3" onPress={edit}>수정</Button><Button icon="monitor" onPress={()=>start('present')}>실전 연습</Button><Button variant="primary" icon="play" onPress={()=>start('practice')}>연습 시작</Button></>}</View></View>
        <View style={[styles.workSheet,{flexDirection:wide?'row':'column',minHeight:wide?Math.min(760,(width-96)*210/297):undefined}]}>
          <View style={[styles.sheetHalf,wide && {borderRightWidth:1,borderRightColor:c.border}]}><View style={styles.sheetHeading}><Text style={s.label}>발표 자료</Text>{screen === 'editor' && deck.pdf ? <Button compact variant="ghost" loading={importing} icon="upload" onPress={()=>setModal('replacePdf')}>PDF 교체</Button>:<Text style={s.muted}>{pageIndex+1} / {deck.pages.length}</Text>}</View>{slide()}</View>
          <View style={styles.sheetHalf}>{scriptHeading()}<View style={{padding:wide?28:20,gap:20,flex:1}}>{screen==='editor'?<>
            <TextInput accessibilityLabel={`${pageIndex+1}쪽 발표 대본`} editable={!leaving} multiline textAlignVertical="top" placeholder="왼쪽 자료를 보며 이 페이지에서 할 말을 적어주세요." placeholderTextColor="#7B8799" value={page.script} onChangeText={script=>updatePage({script,annotations:remapAnnotations(page.script,script,page.annotations||[])},true)} style={{flex:1,minHeight:380,fontSize,lineHeight:fontSize*1.75,color:c.text,padding:8}}/>
            {!!page.annotations?.length && <Text style={s.muted}>표시된 문장을 고치면 해당 형광펜·메모가 지워져요. 다른 문장의 표시는 유지돼요.</Text>}
          </>:<><ScriptReader key={page.id} text={page.script} annotations={page.annotations} fontSize={fontSize} advancedOpen={formatOpen} onChange={annotations=>updatePage({annotations})}/>{!!page.note&&<View style={styles.note}><Text style={s.muted}>{page.note}</Text></View>}</>}</View></View>
        </View>
        {screen==='ready' && !!deck.sessions.length && <View style={{gap:12,marginTop:16}}><Text style={s.h2}>연습 기록</Text>{deck.sessions.slice(0,6).map((session,i)=><Pressable key={session.id} accessibilityRole="button" onPress={()=>{setResult(session);setScreen('result');}} style={styles.deckRow}><Icon name="clock"/><View style={{flex:1,gap:4}}><Text style={s.body}>{session.mode==='present'?'실전 연습':'발표 연습'} · {formatTime(session.total)}</Text><Text style={s.muted}>{new Date(session.date).toLocaleString('ko-KR')} · {session.complete?'전체':'부분'}{session.version!==deck.version?' · 이전 자료':''}</Text></View><Icon name="chevron-right"/></Pressable>)}</View>}
      </View>}
      {live && deck && page && <View style={{ gap: 24 }}><View style={[s.row, { flexWrap: 'wrap' }]}><View style={{ gap: 6 }}><Text style={s.h2}>{deck.title}</Text><Text style={s.muted}>{pageIndex + 1} / {deck.pages.length}쪽 · {page.title}</Text></View>{(screen === 'practice' || showTimer) && <View style={{ alignItems: 'flex-end', gap: 4 }}><Text style={[styles.clock, screen === 'practice' && snap.total > deck.target * 1000 && { color: c.warning }]}>{formatTime(snap.total)}<Text style={{ fontSize: 16, color: c.muted }}> / {formatTime(deck.target * 1000)}</Text></Text><Text style={s.muted}>{!running ? '일시정지됨' : screen === 'practice' && snap.total > deck.target * 1000 ? '목표 시간을 넘겼어요' : '전체 시간'}</Text></View>}</View>
        <View style={[styles.workSheet,{flexDirection:wide?'row':'column',minHeight:wide?Math.min(760,(width-96)*210/297):undefined}]}>{!scriptOnly && <View style={[styles.sheetHalf,wide&&{borderRightWidth:1,borderRightColor:c.border}]}><View style={styles.sheetHeading}><Text style={s.label}>발표 자료</Text><Text style={s.muted}>{pageIndex+1} / {deck.pages.length}</Text></View>{slide()}</View>}<View style={styles.sheetHalf}><View style={styles.sheetHeading}><Text style={s.label}>발표 대본</Text><Text style={s.muted}>읽기 전용</Text></View><View style={{padding:28,gap:20}}><ScriptReader key={page.id} text={page.script} annotations={page.annotations} fontSize={fontSize}/>{!!page.note && <View style={styles.note}><Text style={s.muted}>{page.note}</Text></View>}</View></View></View>
        <View style={[s.panel, s.row, { flexWrap: 'wrap', padding: 16 }]}><View style={s.actions}><Button disabled={pageIndex === 0} onPress={() => move(-1)}>이전</Button><Button disabled={pageIndex === deck.pages.length - 1} onPress={() => move(1)}>다음 페이지</Button></View>{screen === 'practice' && <Text style={s.muted}>이 페이지 {formatTime(snap.times[page.id] || 0)}{page.target ? ` / ${formatTime(page.target * 1000)}` : ''}</Text>}<View style={s.actions}>{screen === 'practice' && <Button icon="flag" onPress={() => { clock.current?.check(); setTick(tick + 1); notify(`${pageIndex + 1}쪽에 체크했어요. 연습 후 다시 확인해보세요.`); }}>체크 {clock.current?.checks.filter(x => x.pageId === page.id).length || ''}</Button>}<Button icon={running ? 'pause' : 'play'} onPress={() => { running ? clock.current?.pause() : clock.current?.resume(); setTick(tick + 1); }}>{running ? '일시정지' : '계속하기'}</Button><Button variant="primary" onPress={() => { clock.current?.pause(); setModal('finish'); }}>발표 마치기</Button></View></View><Text style={[s.muted, { textAlign: 'center' }]}>{Platform.OS === 'web' ? '키보드 방향키로 페이지를 넘길 수 있어요.' : '페이지를 넘기며 내 속도로 진행하세요.'}</Text>
      </View>}
      {screen === 'result' && deck && result && (() => { const previous = previousSession(deck, result); const isCurrent = result.version === deck.version; const difference = previous ? result.total - previous.total : 0; return <View style={{ gap: 24 }}><View style={s.row}><View style={{ gap: 8 }}><Text style={[s.label, { color: c.primary }]}>REHEARSAL COMPLETE</Text><Text style={s.h1}>한 번 더, 자신감이 쌓였어요.</Text><Text style={s.muted}>{deck.title} · {result.mode==='present'?'실전 연습':'발표 연습'} · {result.complete ? '전체 연습' : '부분 연습'}{!isCurrent ? ' · 이전 자료 버전' : ''}</Text></View>{wide && <Image source={require('./assets/brand/cuelog-mascot-v1.png')} style={{ width: 110, height: 110 }} />}</View><View style={[s.panel, { flexDirection: wide ? 'row' : 'column', gap: 32 }]}><View style={{ flex: 1, gap: 8 }}><Text style={s.label}>이번 연습</Text><Text style={styles.clock}>{formatTime(result.total)}</Text><Text style={s.muted}>{result.complete ? `전체 목표 ${formatTime((result.target ?? deck.target) * 1000)}` : '부분 연습은 전체 목표와 비교하지 않아요.'}</Text></View><View style={{ flex: 1, gap: 8 }}><Text style={s.label}>지난 회차와 비교</Text><Text style={s.h2}>{previous ? `${Math.abs(Math.round(difference / 1000))}초 ${difference > 0 ? '늘었어요' : difference < 0 ? '줄었어요' : '차이예요'}` : '첫 기록을 남겼어요'}</Text><Text style={s.muted}>{previous ? '같은 자료 버전과 연습 유형의 기록을 비교했어요.' : '같은 자료로 한 번 더 연습하면 비교할 수 있어요.'}</Text></View><View style={{ gap: 8 }}><Text style={s.label}>다시 볼 부분</Text><Text style={s.h2}>{result.checks.length}번 체크</Text><Text style={s.muted}>체크한 페이지부터 돌아보세요.</Text></View></View><View style={[s.panel, { padding: 0, overflow: 'hidden' }]}><View style={[s.row, styles.tableHead]}><Text style={[s.label, { flex: 1 }]}>페이지</Text><Text style={[s.label, styles.cell]}>지난 회차</Text><Text style={[s.label, styles.cell]}>이번 회차</Text></View>{Object.entries(result.times).map(([id, time], i) => { const p = deck.pages.find(p => p.id === id); return <View key={id} style={[s.row, styles.tableRow]}><View style={{ flex: 1, gap: 4 }}><Text style={s.body}>{result.pageTitles?.[id] || (isCurrent ? p?.title || `${i + 1}쪽` : `기록 페이지 ${i + 1}`)}</Text>{result.checks.some(check => check.pageId === id) && <Text style={{ color: c.primary, fontSize: 14 }}>체크 {result.checks.filter(check => check.pageId === id).map(check => formatTime(check.at)).join(', ')}</Text>}</View><Text style={[s.muted, styles.cell]}>{previous?.times[id] != null ? formatTime(previous.times[id]) : '—'}</Text><Text style={[s.body, styles.cell]}>{formatTime(time)}</Text></View>; })}</View><View style={[s.actions, { justifyContent: 'flex-end' }]}><Button onPress={()=>setScreen(deck.status==='ready'?'ready':'editor')}>대본으로 돌아가기</Button><Button variant="primary" icon="rotate-ccw" disabled={deck.status!=='ready'} onPress={() => start(result.mode==='present'?'present':'practice')}>다시 연습하기</Button></View></View>; })()}
    </ScrollView>
    {(screen === 'editor' || screen === 'ready') && deck && <PageDrawer open={pagePanelOpen && !leaving} pages={deck.pages} pdf={deck.pdf} selected={pageIndex} editable={screen === 'editor'} onClose={() => setPagePanelOpen(false)} onSelect={index => { selectPage(index); setPagePanelOpen(false); }} onAdd={() => { const next = newPage(`${deck.pages.length + 1}쪽`); update({ pages: [...deck.pages, next], lastPageId: next.id }, true); setPageIndex(deck.pages.length); setPagePanelOpen(false); }} />}
    {!!message && !modal && <View accessibilityLiveRegion="polite" style={styles.toast}><Text style={{ color: '#fff', fontSize: 14, lineHeight: 20 }}>{message.text}</Text></View>}
    <Dialog toast={message?.text} visible={modal === 'create'} title="새 발표 만들기" onClose={() => setModal(null)}><Text style={s.muted}>제목과 목표 시간을 정해주세요.</Text><Field label="발표 제목" autoFocus value={title} onChangeText={setTitle} placeholder="예: 팀 프로젝트 최종 발표" /><Field label="전체 목표 시간 (분)" keyboardType="numeric" value={minutes} onChangeText={setMinutes} /><Button variant="primary" onPress={create}>만들기</Button></Dialog>
    <Dialog toast={message?.text} visible={modal === 'settings'} title={live ? '보기 설정' : '발표 설정'} onClose={() => setModal(null)}>{live ? <><View style={s.row}><Text style={s.body}>대본만 보기</Text><Switch accessibilityLabel="대본만 보기" value={scriptOnly} onValueChange={setScriptOnly} trackColor={{ true: c.primary }} /></View>{screen === 'present' && <View style={s.row}><Text style={s.body}>타이머 표시</Text><Switch accessibilityLabel="타이머 표시" value={showTimer} onValueChange={setShowTimer} trackColor={{ true: c.primary }} /></View>}<Text style={s.label}>대본 글자 크기</Text><View style={s.row}><Button disabled={fontSize <= 18} onPress={() => changeFontSize(-2)}>작게</Button><Text style={s.body}>{fontSize}</Text><Button disabled={fontSize >= 40} onPress={() => changeFontSize(2)}>크게</Button></View></> : <><Field label="발표 제목" value={title} onChangeText={setTitle} /><Field label="전체 목표 시간 (분)" keyboardType="numeric" value={minutes} onChangeText={setMinutes} /><Button variant="primary" onPress={() => { const n = Number(minutes); if (!title.trim() || !Number.isFinite(n) || n <= 0 || n > 180) return notify('제목과 1~180분 사이 시간을 입력해주세요.'); update({ title: title.trim(), target: n * 60 }); setModal(null); }}>저장</Button><Button variant="danger" icon="trash-2" onPress={() => setModal('delete')}>발표 삭제</Button></>}</Dialog>
    <Dialog toast={message?.text} visible={modal === 'finish'} title="연습을 마칠까요?" onClose={() => setModal(null)}><Text style={s.body}>지금까지의 전체 시간과 페이지별 시간을 저장합니다. 1초 이상 연습하지 않은 페이지가 있으면 부분 연습으로 남겨요.</Text><Button variant="primary" onPress={finish}>저장하고 결과 보기</Button><Button onPress={() => setModal(null)}>돌아가기</Button></Dialog>
    <Dialog toast={message?.text} visible={modal === 'complete'} title="발표 대본을 완성할까요?" onClose={()=>setModal(null)}><Text style={s.body}>PDF의 각 페이지와 작성한 대본을 한 장씩 묶어 읽기 전용으로 전환해요. 이후에도 수정 버튼으로 다시 작성할 수 있어요.</Text>{!!deck?.pages.some(p=>!p.script.trim())&&<Text style={[s.body,{color:c.warning}]}>대본이 비어 있는 페이지가 {deck.pages.filter(p=>!p.script.trim()).length}쪽 있어요. 빈 페이지로 남겨두고 완성할 수 있어요.</Text>}<Button variant="primary" onPress={complete}>완성하기</Button></Dialog>
    <Dialog toast={message?.text} visible={modal === 'replacePdf'} title="PDF를 불러올까요?" onClose={() => setModal(null)}><Text style={s.body}>새 PDF의 페이지로 교체합니다. 현재 페이지의 대본과 메모는 초기화되고, 이전 연습 기록은 별도 자료 버전으로 남아요.</Text><Button variant="primary" onPress={() => { setModal(null); importPdf(); }}>파일 선택</Button></Dialog>
    <Dialog toast={message?.text} visible={modal === 'delete'} title="발표를 삭제할까요?" onClose={() => setModal(null)}><Text style={s.body}>대본과 모든 연습 기록을 삭제합니다. 되돌릴 수 없어요.</Text><Button variant="danger" onPress={() => { setDecks(items => items.filter(d => d.id !== active)); setScreen('home'); setModal(null); }}>삭제하기</Button></Dialog>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  formatHeader: { position: 'relative', zIndex: 10 }, formatPanel: { position: 'absolute', top: 52, right: 14, width: 260, maxWidth: '90%', padding: 16, gap: 10, borderWidth: 1, borderColor: theme.glass.rim, borderRadius: 14, backgroundColor: theme.glass.panel, shadowColor: '#1E293B', shadowOpacity: 0.14, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10 },
  fontControls: { flexDirection: 'row', alignItems: 'center', gap: 2 }, fontValue: { minWidth: 26, textAlign: 'center', fontVariant: ['tabular-nums'] },
  workSheet: { backgroundColor:'#fff', borderWidth:1, borderColor:c.border, borderRadius:18, overflow:'hidden' }, sheetHalf: { flex:1, minWidth:0 }, sheetHeading: { height:56, paddingHorizontal:24, flexDirection:'row', alignItems:'center', justifyContent:'space-between', borderBottomWidth:1, borderColor:c.border }, uploadArea: { flex:1, alignItems:'center', justifyContent:'center', gap:20, padding:28, minHeight:380 },
  root: { flex: 1, backgroundColor: c.surface }, loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  header: { height: 64, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: c.border }, headerBrand: { position: 'absolute', left: 24, top: 0, bottom: 0, justifyContent: 'center' }, headerActions: { position: 'absolute', right: 24, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }, brand: { fontSize: 19, letterSpacing: -0.6, fontWeight: '700', color: c.text },
  content: { width: '100%', maxWidth: 1200, alignSelf: 'center', paddingTop: 32, paddingBottom: 64, flexGrow: 1 },
  hero: { backgroundColor: '#fff', alignItems: 'center', gap: 24 },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 56, borderWidth: 1, borderColor: c.border, borderRadius: 16, backgroundColor: '#fff' },
  deckRow: { paddingVertical: 18, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: c.surface, borderRadius: 12, borderWidth: 1, borderColor: c.border },
  pageTab: { width: 48, height: 48, borderWidth: 1, borderColor: c.border, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
  slide: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: c.border, minHeight: 380, overflow: 'hidden' },
  clock: { fontSize: 38, fontWeight: '600', color: c.text, fontVariant: ['tabular-nums'], letterSpacing: -1 }, note: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 12, backgroundColor: c.soft, marginTop: 12 },
  tableHead: { padding: 20, backgroundColor: '#F2F5F9' }, tableRow: { padding: 20, borderBottomWidth: 1, borderColor: c.border }, cell: { width: 76, textAlign: 'right', fontVariant: ['tabular-nums'] },
  toast: { position: 'absolute', alignSelf: 'center', bottom: 24, maxWidth: '90%', minHeight: 44, justifyContent: 'center', backgroundColor: '#191F28', paddingHorizontal: 18, paddingVertical: 8, borderRadius: 12 }, notice: { padding: 20, backgroundColor: '#FFF4E5', gap: 12 }
});
