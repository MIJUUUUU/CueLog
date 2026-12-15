import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AppHeader from './src/components/AppHeader';
import ShareDialog from './src/components/ShareDialog';
import {
  CompleteDialog,
  CreateDeckDialog,
  DeckSettingsDialog,
  DeleteDeckDialog,
  FinishDialog,
  ReplacePdfDialog,
  SignOutDialog,
  DeletePageDialog,
  DeleteSessionDialog,
  UnsavedDialog,
  ViewSettingsDialog,
} from './src/components/DeckDialogs';
import PageDrawer from './src/components/PageDrawer';
import { Button, Icon, s } from './src/components/ui';
import { remapAnnotations } from './src/core/annotations';
import { Deck, exampleDeck, formatTime, newDeck, newPage, Page, Session, uid } from './src/core/model';
import { pagesForPdf } from './src/core/pdfPages';
import { RehearsalClock } from './src/core/timer';
import { useRehearsalGuards, useRehearsalKeys } from './src/hooks/useRehearsalGuards';
import { useDeckStore } from './src/hooks/useDeckStore';
import { useToast } from './src/hooks/useToast';
import { useAlertPrefs } from './src/hooks/useAlertPrefs';
import { pickPdf } from './src/platform/pdf';
import HomeScreen from './src/screens/HomeScreen';
import RehearsalScreen from './src/screens/RehearsalScreen';
import ResultScreen from './src/screens/ResultScreen';
import { isLive, RehearsalMode, Screen, SCRIPT_FONT } from './src/screens/types';
import WorkspaceScreen from './src/screens/WorkspaceScreen';
import { theme } from './src/theme';
import Snackbar from './src/components/Snackbar';
import { useAuth } from './src/hooks/useAuth';
import { backend } from './src/backend';
import SharedScreen from './src/screens/SharedScreen';
import { useThemeMode } from './src/hooks/useThemeMode';
import { canChangeTheme, installTheme, ThemeFamily, ThemeMode } from './src/platform/themeMode';
import AuthScreen, { AuthMode } from './src/screens/AuthScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ProfileSetupScreen from './src/screens/ProfileSetupScreen';
import SettingsScreen, { AppSettings } from './src/screens/SettingsScreen';
import { isTourOn, setTourOn } from './src/platform/WorkspaceTour';

installTheme();

const c = theme.colors;
const MAX_PDF_PAGES = 100;
type Modal =
  | 'create'
  | 'settings'
  | 'finish'
  | 'delete'
  | 'replacePdf'
  | 'complete'
  | 'signOut'
  | 'deletePage'
  | 'deleteSession'
  | 'prepareShare'
  | 'share'
  | 'unsaved';

export default function App() {
  const shareId =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('share')
      : null;
  return shareId ? <SharedEntry id={shareId} /> : <MainApp />;
}

function SharedEntry({ id }: { id: string }) {
  const auth = useAuth();
  const [login, setLogin] = useState(false);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        {!auth.ready ? (
          <View style={styles.center}>
            <ActivityIndicator />
          </View>
        ) : login && !auth.user ? (
          <AuthScreen
            initialMode="logIn"
            onSignUp={auth.signUp}
            onLogIn={auth.signIn}
            onSocialSignIn={auth.startSocialSignIn}
            initialError={auth.authError}
            onBack={() => setLogin(false)}
          />
        ) : (
          <SharedScreen id={id} signedIn={!!auth.user} onLogin={() => setLogin(true)} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function MainApp() {
  const themeMode = useThemeMode();
  const auth = useAuth();
  const [authView, setAuthView] = useState<'intro' | 'replay' | AuthMode>('intro');
  // After logging out, come back to the login form rather than sign up.
  const signedIn = !!auth.user;
  useEffect(() => {
    if (!signedIn) setAuthView((view) => (view === 'signUp' ? 'logIn' : view));
  }, [signedIn]);
  let body: React.ReactNode;
  if (!auth.ready) body = <View style={styles.center} />;
  else if (!auth.user) {
    const showIntro = authView === 'replay' || (authView === 'intro' && !auth.onboarded);
    const leaveIntro = (mode: AuthMode) => {
      void auth.finishOnboarding();
      setAuthView(mode);
    };
    body = (
      <SafeAreaView style={styles.root}>
        {showIntro ? (
          <OnboardingScreen onSignUp={() => leaveIntro('signUp')} onLogIn={() => leaveIntro('logIn')} />
        ) : (
          <AuthScreen
            key={authView}
            initialMode={authView === 'signUp' ? 'signUp' : 'logIn'}
            onSignUp={auth.signUp}
            onLogIn={auth.signIn}
            onSocialSignIn={auth.startSocialSignIn}
            initialError={auth.authError}
            onBack={() => setAuthView('replay')}
          />
        )}
      </SafeAreaView>
    );
  } else if (auth.user.avatar == null)
    body = (
      <SafeAreaView style={styles.root}>
        <ProfileSetupScreen user={auth.user} onDone={auth.completeProfile} />
      </SafeAreaView>
    );
  // keyed by user: signing in as someone else starts fresh (their own decks, screens and undo history)
  else body = <Cuelog key={auth.user.id} auth={auth as Signed} themeMode={themeMode} />;
  return (
    <SafeAreaProvider>
      {body}
      <StatusBar style={themeMode.dark ? 'light' : 'dark'} />
    </SafeAreaProvider>
  );
}

type Signed = ReturnType<typeof useAuth> & { user: NonNullable<ReturnType<typeof useAuth>['user']> };

function Cuelog({ auth, themeMode }: { auth: Signed; themeMode: ReturnType<typeof useThemeMode> }) {
  const { width, height } = useWindowDimensions();
  const wide = width >= 760;
  const { toast, message, notify, dismiss } = useToast();
  const store = useDeckStore(auth.user.id, notify);
  const { decks, setDecks, status, setStatus } = store;

  const [screen, setScreen] = useState<Screen>('home');
  const [active, setActive] = useState('');
  const [tourDeckId, setTourDeckId] = useState<string | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [pagePanelOpen, setPagePanelOpen] = useState(false);
  const [modal, setModal] = useState<Modal | null>(null);
  const [pendingDelete, setPendingDelete] = useState(0);
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState('10');
  const [importing, setImporting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [scriptOnly, setScriptOnly] = useState(false);
  const [showTimer, setShowTimer] = useState(true);
  const [showMemos, setShowMemos] = useState(true);
  const [result, setResult] = useState<Session | null>(null);
  const [, setTick] = useState(0);
  const clock = useRef<RehearsalClock | null>(null);

  const deck = decks.find((d) => d.id === active);
  const page = deck?.pages[pageIndex];
  const live = isLive(screen);
  const canShare = Boolean(
    backend.share &&
      process.env.EXPO_PUBLIC_SHARE_API_URL &&
      process.env.EXPO_PUBLIC_APPWRITE_LIVE_TABLE &&
      (Platform.OS === 'web' || process.env.EXPO_PUBLIC_WEB_URL),
  );
  // On wide screens the work screens fill the window; only inner areas (script, lists) scroll.
  // Pages like the profile and settings scroll as a whole instead.
  const fit = wide && screen !== 'profile' && screen !== 'settings';
  const fontSize = deck?.scriptFontSize ?? SCRIPT_FONT.default;
  const snap = clock.current?.snapshot() || { times: {}, total: 0 };
  const alerts = useAlertPrefs();
  /** Profile / settings: their save function while they have unsaved edits, and where the user wanted to go. */
  const unsaved = useRef<(() => Promise<boolean>) | null>(null);
  const leaveTo = useRef<(() => void) | null>(null);
  /** Run a navigation, but first ask about unsaved profile / settings edits. */
  function leave(action: () => void) {
    if ((screen === 'profile' || screen === 'settings') && unsaved.current) {
      leaveTo.current = action;
      setModal('unsaved');
    } else action();
  }
  function finishLeave(save: boolean) {
    const go = leaveTo.current;
    leaveTo.current = null;
    const run = () => {
      unsaved.current = null;
      setModal(null);
      go?.();
    };
    if (!save || !unsaved.current) return run();
    void unsaved.current().then((ok) => (ok ? run() : setModal(null)));
  }
  /** Rehearsal alerts already shown in this run (reset when a rehearsal starts). */
  const warned = useRef({ oneMinute: false, overTime: false });
  const seconds = Math.floor(snap.total / 1000);
  useEffect(() => {
    // Alerts are for 연습 only; 실전 stays quiet.
    if (screen !== 'practice' || !deck) return;
    const target = deck.target * 1000;
    if (alerts.prefs.oneMinute && !warned.current.oneMinute && target > 60000) {
      if (snap.total >= target - 60000 && snap.total < target) {
        warned.current.oneMinute = true;
        notify('목표 시간까지 1분 남았어요.', 'info');
      }
    }
    if (alerts.prefs.overTime && !warned.current.overTime && snap.total >= target) {
      warned.current.overTime = true;
      notify(`목표 시간 ${formatTime(target)}을 넘었어요.`, 'error');
    }
  }, [live, seconds]);
  const running = !!clock.current?.running;
  const rerender = () => setTick((v) => v + 1);
  const closeOverlays = () => {
    setPagePanelOpen(false);
  };

  useRehearsalGuards(live, rerender, () => {
    if (clock.current?.running) {
      clock.current.pause();
      notify('화면을 벗어나 시간을 일시정지했어요.');
      rerender();
    }
  });
  useRehearsalKeys(live && !modal, { onMove: move, onToggleRunning: screen === 'practice' ? toggleRunning : undefined }, [
    pageIndex,
    deck,
    screen,
  ]);

  async function openShare() {
    if (modal) return;
    if (!canShare) {
      notify('Appwrite 공유 서버를 연결하면 발표 링크를 만들 수 있어요.');
      return;
    }
    setModal('prepareShare');
    const saved = await store.flush();
    setModal((current) => (current === 'prepareShare' ? (saved ? 'share' : null) : current));
    if (!saved) notify('발표를 저장한 뒤 공유할 수 있어요.', 'error');
  }

  // ---- deck updates ----

  /** Patch the open deck. `content` bumps the version when the script/PDF changes after a rehearsal was recorded. */
  function update(patch: Partial<Deck>, content = false) {
    if (!deck) return;
    setDecks((items) =>
      items.map((item) =>
        item.id === deck.id
          ? {
              ...item,
              ...patch,
              version:
                content && item.sessions.some((x) => x.version === item.version) ? item.version + 1 : item.version,
              updated: new Date().toISOString(),
            }
          : item,
      ),
    );
  }
  function updatePage(patch: Partial<Page>, content = false) {
    if (deck && page) update({ pages: deck.pages.map((p) => (p.id === page.id ? { ...p, ...patch } : p)) }, content);
  }
  function changeFontSize(delta: number) {
    if (deck) update({ scriptFontSize: Math.max(SCRIPT_FONT.min, Math.min(SCRIPT_FONT.max, fontSize + delta)) });
  }

  // ---- navigation ----

  function selectPage(index: number) {
    if (!deck?.pages[index]) return;
    setPageIndex(index);
    if (!live && deck.lastPageId !== deck.pages[index].id)
      setDecks((items) =>
        items.map((item) => (item.id === deck.id ? { ...item, lastPageId: deck.pages[index].id } : item)),
      );
  }
  function openDeck(d: Deck) {
    setTourDeckId(null);
    setActive(d.id);
    setPageIndex(
      Math.max(
        0,
        d.pages.findIndex((p) => p.id === d.lastPageId),
      ),
    );
    closeOverlays();
    setScreen(d.status === 'ready' ? 'ready' : 'editor');
  }
  /** Go home only after every pending change is saved; stay put if saving fails. */
  async function goHome(): Promise<boolean> {
    if (live) {
      setModal('finish');
      return false;
    }
    if (screen === 'home') return true;
    if (leaving) return false;
    setLeaving(true);
    closeOverlays();
    setStatus('저장 중…');
    if (await store.flush()) {
      setStatus('');
      closeOverlays();
      // Leaving a deck: say it was saved, so a mistaken click is easy to notice and nothing feels lost.
      if (deck && (screen === 'editor' || screen === 'ready')) notify(`자동 저장됨 · ${deck.title}`, 'success');
      setScreen('home');
      setTourDeckId(null);
      setLeaving(false);
      return true;
    }
    setLeaving(false);
    return false;
  }
  /** Leave the current screen (saving first, like going home) and open the profile page. */
  async function openProfile(target: 'profile' | 'settings' = 'profile') {
    if (live || leaving) return;
    if (screen !== 'home' && screen !== 'profile' && screen !== 'settings' && !(await goHome())) return;
    closeOverlays();
    setScreen(target);
  }
  async function saveProfile(changes: { name: string; avatar: number }) {
    const error = await auth.updateProfile(changes);
    if (error) return error;
    notify('프로필을 저장했어요.', 'success');
    return '';
  }
  function saveAppSettings(next: AppSettings) {
    themeMode.changeFamily(next.family);
    themeMode.change(next.mode);
    setTourOn(next.tour);
    alerts.save({
      showTimer: next.showTimer,
      showPageTime: next.showPageTime,
      showCheck: next.showCheck,
      oneMinute: next.oneMinute,
      overTime: next.overTime,
    });
    notify('설정을 저장했어요.', 'success');
  }
  async function signOut() {
    setModal(null);
    if (live) return;
    if (!(await store.flush())) return;
    closeOverlays();
    setScreen('home');
    await auth.signOut();
  }
  function move(delta: number) {
    if (!deck) return;
    const next = Math.min(deck.pages.length - 1, Math.max(0, pageIndex + delta));
    if (next === pageIndex) return;
    if (live) {
      clock.current?.move(deck.pages[next].id);
      setPageIndex(next);
      if (screen === 'present')
        void backend.share?.publishLive(deck.id, deck.pages[next].id, 'presenting').catch(() => {});
    } else selectPage(next);
  }

  // ---- deck lifecycle ----

  function create() {
    if (!title.trim()) return notify('발표 제목을 입력해주세요.');
    const target = Number(minutes);
    if (!Number.isInteger(target) || target < 1 || target > 180)
      return notify('목표 시간은 1~180분 이내로 입력해주세요.');
    const d = newDeck(title.trim(), target * 60);
    setDecks((items) => [d, ...items]);
    openDeck(d);
    setTourDeckId(d.id);
    setModal(null);
  }
  function saveSettings() {
    const n = Number(minutes);
    if (!title.trim() || !Number.isFinite(n) || n <= 0 || n > 180)
      return notify('제목과 1~180분 사이 시간을 입력해주세요.');
    update({ title: title.trim(), target: n * 60 });
    setModal(null);
  }
  function deleteDeck() {
    setDecks((items) => items.filter((d) => d.id !== active));
    setScreen('home');
    setModal(null);
  }
  function complete() {
    update({ status: 'ready' });
    setTourDeckId(null);
    setScreen('ready');
    setModal(null);
    notify('페이지별 발표 대본이 완성됐어요. 연습을 시작해보세요.', 'success');
  }
  function edit() {
    update({ status: 'draft' });
    setTourDeckId(null);
    setScreen('editor');
  }
  /** Ask first only when the page has script; empty pages go right away. Either way it can be undone. */
  function requestDeletePage(index: number) {
    if (!deck || deck.pages.length <= 1) return;
    if (deck.pages[index].script.trim()) {
      setPendingDelete(index);
      setModal('deletePage');
    } else deletePage(index);
  }
  function deletePage(index: number) {
    if (!deck || deck.pages.length <= 1) return;
    const deckId = deck.id;
    const removed = deck.pages[index];
    const pages = deck.pages.filter((_, i) => i !== index);
    // Stay on the page being viewed; only when that page itself is deleted, move to the one after it.
    const wasCurrent = index === pageIndex;
    const nextIndex = wasCurrent ? Math.min(index, pages.length - 1) : index < pageIndex ? pageIndex - 1 : pageIndex;
    update({ pages, lastPageId: pages[nextIndex].id }, true);
    setPageIndex(nextIndex);
    setModal(null);
    notify(`${index + 1}쪽을 삭제했어요.`, 'info', {
      label: '되돌리기',
      onPress: () => {
        setDecks((items) =>
          items.map((d) =>
            d.id === deckId && !d.pages.some((p) => p.id === removed.id)
              ? { ...d, pages: [...d.pages.slice(0, index), removed, ...d.pages.slice(index)] }
              : d,
          ),
        );
        // Putting the page back shifts the pages after it by one.
        setPageIndex((i) => (wasCurrent ? index : i >= index ? i + 1 : i));
      },
    });
  }

  /** Remove a rehearsal record; the message offers to put it back. */
  function deleteSession(session: Session) {
    if (!deck) return;
    const deckId = deck.id;
    const index = deck.sessions.findIndex((x) => x.id === session.id);
    if (index < 0) return;
    update({ sessions: deck.sessions.filter((x) => x.id !== session.id) });
    setModal(null);
    if (screen === 'result') setScreen(deck.status === 'ready' ? 'ready' : 'editor');
    notify('연습 기록을 삭제했어요.', 'info', {
      label: '되돌리기',
      onPress: () =>
        setDecks((items) =>
          items.map((d) =>
            d.id === deckId && !d.sessions.some((x) => x.id === session.id)
              ? { ...d, sessions: [...d.sessions.slice(0, index), session, ...d.sessions.slice(index)] }
              : d,
          ),
        ),
    });
  }
  function addPage() {
    if (!deck) return;
    const next = newPage(`${deck.pages.length + 1}쪽`);
    update({ pages: [...deck.pages, next], lastPageId: next.id }, true);
    setPageIndex(deck.pages.length);
    setPagePanelOpen(false);
  }

  // ---- PDF ----

  async function importPdf() {
    setImporting(true);
    try {
      const pdf = await pickPdf();
      if (!pdf || !deck) return;
      // Keep the script of every page that still exists in the new PDF.
      const { pages, kept, leftover } = pagesForPdf(deck.pages, pdf.count || 1);
      update({ status: 'draft', pdf: pdf.uri, pdfName: pdf.name, pages, lastPageId: pages[0].id }, true);
      setPageIndex(0);
      notify(
        kept || leftover
          ? `자료를 바꿨어요. 대본 ${kept}쪽은 그대로 두었어요.${leftover ? ` 남는 대본 ${leftover}쪽은 맨 뒤에 있어요.` : ''}`
          : '자료를 불러왔어요. 페이지마다 대본을 적어보세요.',
        'success',
      );
    } catch (error) {
      notify(error instanceof Error ? error.message : 'PDF를 불러오지 못했어요.', 'error');
    } finally {
      setImporting(false);
    }
  }
  /** Native pickers can't count pages up front; once the viewer reports the count, expand the single placeholder page. */
  function countPdf(count: number) {
    const tied = deck?.pages.filter((p) => p.pdfPage) ?? [];
    if (!deck?.pdf || tied.length !== 1 || tied[0].pdfPage !== 1 || count === 1) return;
    if (count > MAX_PDF_PAGES) {
      const first = newPage('도입');
      update({ pdf: undefined, pdfName: undefined, pages: [first], lastPageId: first.id }, true);
      notify('PDF는 100쪽 이하로 선택해주세요.', 'error');
      return;
    }
    const { pages } = pagesForPdf(deck.pages, count);
    update({ pages, lastPageId: pages[0].id });
  }

  // ---- rehearsal ----

  function start(mode: RehearsalMode) {
    if (!deck || deck.status !== 'ready') return;
    closeOverlays();
    setPageIndex(0);
    warned.current = { oneMinute: false, overTime: false };
    // 실전 is the real presentation: no timer and no record. 연습 times every page.
    clock.current = mode === 'practice' ? new RehearsalClock(deck.pages[0].id) : null;
    clock.current?.resume();
    setScreen(mode);
    if (mode === 'present') void backend.share?.publishLive(deck.id, deck.pages[0].id, 'presenting').catch(() => {});
    setModal(null);
  }
  function toggleRunning() {
    const current = clock.current;
    if (!current) return;
    if (current.running) current.pause();
    else current.resume();
    rerender();
  }
  function finish() {
    if (!deck) return;
    if (screen === 'present') {
      void backend.share?.publishLive(deck.id, deck.pages[pageIndex].id, 'ended').catch(() => {});
      setModal(null);
      setScreen(deck.status === 'ready' ? 'ready' : 'editor');
      return;
    }
    if (!clock.current) return;
    clock.current.pause();
    const snapshot = clock.current.snapshot();
    const session: Session = {
      id: uid(),
      date: new Date().toISOString(),
      version: deck.version,
      total: snapshot.total,
      times: { ...Object.fromEntries(deck.pages.map((p) => [p.id, 0])), ...snapshot.times },
      checks: [...clock.current.checks],
      complete: deck.pages.every((p) => (snapshot.times[p.id] || 0) >= 1000),
      mode: 'practice',
      pageTitles: Object.fromEntries(deck.pages.map((p) => [p.id, p.title])),
      target: deck.target,
    };
    update({ sessions: [session, ...deck.sessions] });
    setResult(session);
    setScreen('result');
    setModal(null);
  }

  // ---- render ----

  if (Platform.OS === 'web' && height > width)
    return (
      <SafeAreaView style={styles.center}>
        <Icon name="rotate-cw" color={c.primary} size={32} />
        <Text style={s.h2}>화면을 가로로 돌려주세요</Text>
        <Text style={[s.muted, { textAlign: 'center', paddingHorizontal: 28 }]}>
          Cuelog는 발표 자료와 대본을 나란히 보여줍니다.
        </Text>
      </SafeAreaView>
    );
  if (!store.loaded)
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={c.primary} />
        <Text style={s.muted}>작업실을 열고 있어요</Text>
      </SafeAreaView>
    );

  const closeModal = () => setModal(null);
  const dialog = (name: Modal) => ({ visible: modal === name, toast: message, onClose: closeModal });

  return (
    <SafeAreaView style={styles.root}>
      <AppHeader
        screen={screen}
        user={auth.user}
        dark={themeMode.dark}
        status={status}
        savedAt={store.savedAt}
        leaving={leaving}
        onHome={() => leave(() => void goHome())}
        onOpenViewSettings={() => setModal('settings')}
        onFinish={() => setModal('finish')}
        onProfile={() => leave(() => void openProfile())}
        onSettings={() => leave(() => void openProfile('settings'))}
        onToggleTheme={themeMode.toggle}
        onSignOut={() => !live && leave(() => setModal('signOut'))}
      />
      {store.loadFailed && (
        <View style={styles.notice}>
          <Text style={s.body}>{status}</Text>
          <Button onPress={store.reload}>다시 시도</Button>
        </View>
      )}
      <Body fit={fit} style={[fit ? styles.fitContent : styles.content, { paddingHorizontal: wide ? 48 : 20 }]}>
        {screen === 'home' && (
          <HomeScreen
            decks={decks}
            wide={wide}
            fit={fit}
            disabled={store.loadFailed}
            onCreate={() => {
              setTitle('');
              setMinutes('10');
              setModal('create');
            }}
            onExample={() => {
              const d = exampleDeck();
              setDecks([d]);
              openDeck(d);
            }}
            onOpen={openDeck}
          />
        )}
        {screen === 'profile' && (
          <ProfileScreen
            user={auth.user}
            decks={decks}
            onSave={saveProfile}
            onSignOut={() => leave(() => setModal('signOut'))}
            onUnsaved={(save) => (unsaved.current = save)}
            onBack={() => setScreen('home')}
          />
        )}
        {screen === 'settings' && (
          <SettingsScreen
            settings={{ family: themeMode.family, mode: themeMode.mode, tour: isTourOn(), ...alerts.prefs }}
            webOnly={!canChangeTheme}
            onSave={saveAppSettings}
            onSignOut={() => leave(() => setModal('signOut'))}
            onUnsaved={(save) => (unsaved.current = save)}
            onBack={() => setScreen('home')}
          />
        )}
        {(screen === 'editor' || screen === 'ready') && deck && page && (
          <WorkspaceScreen
            deck={deck}
            page={page}
            pageIndex={pageIndex}
            mode={screen}
            wide={wide}
            width={width}
            fit={fit}
            fontSize={fontSize}
            showTour={screen === 'editor' && tourDeckId === deck.id}
            onTourDone={() => setTourDeckId(null)}
            leaving={leaving}
            importing={importing}
            onChangeFontSize={(px) => changeFontSize(px - fontSize)}
            onTogglePages={() => setPagePanelOpen((open) => !open)}
            onOpenSettings={() => {
              setTitle(deck.title);
              setMinutes(String(deck.target / 60));
              setModal('settings');
            }}
            onShare={canShare ? openShare : undefined}
            onRequestComplete={() => setModal('complete')}
            onEdit={edit}
            onStart={start}
            onRequestPdf={() => setModal('replacePdf')}
            onCountPdf={countPdf}
            onChangeScript={(script) =>
              updatePage({ script, annotations: remapAnnotations(page.script, script, page.annotations || []) }, true)
            }
            onChangeAnnotations={(annotations) => updatePage({ annotations })}
            onRestore={({ script, annotations }) => updatePage({ script, annotations }, true)}
            onDeleteSession={deleteSession}
            onOpenSession={(session) => {
              setResult(session);
              setScreen('result');
            }}
          />
        )}
        {live && deck && page && (
          <RehearsalScreen
            deck={deck}
            page={page}
            pageIndex={pageIndex}
            mode={screen}
            wide={wide}
            width={width}
            fit={fit}
            fontSize={fontSize}
            scriptOnly={scriptOnly}
            showMemos={showMemos}
            showTimer={showTimer}
            practiceView={alerts.prefs}
            total={snap.total}
            pageTime={snap.times[page.id] || 0}
            running={running}
            checkCount={clock.current?.checks.filter((x) => x.pageId === page.id).length || 0}
            onMove={move}
            onCheck={() => {
              clock.current?.check();
              rerender();
              notify(`${pageIndex + 1}쪽에 체크했어요. 연습 후 다시 확인해보세요.`, 'success');
            }}
            onToggleRunning={toggleRunning}
            onShare={openShare}
            preparingShare={modal === 'prepareShare'}
            onFinish={() => {
              clock.current?.pause();
              setModal('finish');
            }}
            onCountPdf={countPdf}
          />
        )}
        {screen === 'result' && deck && result && (
          <ResultScreen
            deck={deck}
            result={result}
            wide={wide}
            fit={fit}
            onBack={() => setScreen(deck.status === 'ready' ? 'ready' : 'editor')}
            onRetry={() => start(result.mode === 'present' ? 'present' : 'practice')}
            onDelete={() => setModal('deleteSession')}
          />
        )}
      </Body>
      {(screen === 'editor' || screen === 'ready') && deck && (
        <PageDrawer
          open={pagePanelOpen && !leaving}
          pages={deck.pages}
          pdf={deck.pdf}
          selected={pageIndex}
          editable={screen === 'editor'}
          onClose={() => setPagePanelOpen(false)}
          onSelect={(index) => {
            selectPage(index);
            setPagePanelOpen(false);
          }}
          onAdd={addPage}
          onDelete={requestDeletePage}
        />
      )}
      {!modal && <Snackbar toast={toast} top={live} onDismiss={dismiss} />}
      <CreateDeckDialog
        {...dialog('create')}
        title={title}
        minutes={minutes}
        onChangeTitle={setTitle}
        onChangeMinutes={setMinutes}
        onSubmit={create}
      />
      {live ? (
        <ViewSettingsDialog
          {...dialog('settings')}
          showTimerOption={false}
          scriptOnly={scriptOnly}
          showTimer={showTimer}
          showMemos={showMemos}
          fontSize={fontSize}
          onChangeScriptOnly={setScriptOnly}
          onChangeShowTimer={setShowTimer}
          onChangeShowMemos={setShowMemos}
          onChangeFontSize={changeFontSize}
        />
      ) : (
        <DeckSettingsDialog
          {...dialog('settings')}
          title={title}
          minutes={minutes}
          onChangeTitle={setTitle}
          onChangeMinutes={setMinutes}
          onSave={saveSettings}
          onDelete={() => setModal('delete')}
        />
      )}
      {modal === 'finish' && <FinishDialog {...dialog('finish')} live={screen === 'present'} onConfirm={finish} />}
      <CompleteDialog
        {...dialog('complete')}
        emptyPages={deck?.pages.filter((p) => !p.script.trim()).length ?? 0}
        onConfirm={complete}
      />
      <ReplacePdfDialog
        {...dialog('replacePdf')}
        onConfirm={() => {
          setModal(null);
          importPdf();
        }}
      />
      <DeleteDeckDialog {...dialog('delete')} onConfirm={deleteDeck} />
      <SignOutDialog {...dialog('signOut')} onConfirm={() => void signOut()} />
      <DeleteSessionDialog {...dialog('deleteSession')} onConfirm={() => result && deleteSession(result)} />
      <UnsavedDialog
        {...dialog('unsaved')}
        onClose={() => {
          leaveTo.current = null;
          setModal(null);
        }}
        onDiscard={() => finishLeave(false)}
        onSave={() => finishLeave(true)}
      />
      <DeletePageDialog
        {...dialog('deletePage')}
        pageNumber={pendingDelete + 1}
        fromPdf={!!deck?.pages[pendingDelete]?.pdfPage}
        onConfirm={() => deletePage(pendingDelete)}
      />
      {modal === 'share' && deck && (
        <ShareDialog deckId={deck.id} livePageId={screen === 'present' ? page?.id : undefined} onClose={closeModal} />
      )}
    </SafeAreaView>
  );
}

/** Page container: scrolls normally, or (fit) fills the window without scrolling. */
function Body({ fit, style, children }: { fit: boolean; style: StyleProp<ViewStyle>; children: React.ReactNode }) {
  if (fit) return <View style={style}>{children}</View>;
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={style}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  content: { width: '100%', maxWidth: 1200, alignSelf: 'center', paddingTop: 32, paddingBottom: 64, flexGrow: 1 },
  fitContent: { flex: 1, minHeight: 0, width: '100%', maxWidth: 1200, alignSelf: 'center', paddingVertical: 20 },
  notice: { padding: 20, backgroundColor: c.notice, gap: 12 },
});
