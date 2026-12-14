import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import FitScroll from '../components/FitScroll';
import { Button, Icon, IconName, s } from '../components/ui';
import { Deck } from '../core/model';
import { theme } from '../theme';
import { shared } from './styles';

const c = theme.colors;
const mascot = require('../../assets/brand/cuelog-mascot-v1.png');
const PAGE_SIZE = 20;

type Props = {
  decks: Deck[];
  wide: boolean;
  /** Fill the window without page scroll; the deck list scrolls instead. */
  fit: boolean;
  disabled: boolean;
  onCreate: () => void;
  onExample: () => void;
  onOpen: (deck: Deck) => void;
};

export default function HomeScreen({ decks, wide, fit, disabled, onCreate, onExample, onOpen }: Props) {
  const sorted = [...decks].sort((a, b) => b.updated.localeCompare(a.updated));
  const [view, setView] = useState<HomeView>('list');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const filtered = query.trim()
    ? sorted.filter((deck) => deck.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
    : sorted;
  const visible = filtered.slice(0, visibleCount);
  useEffect(() => {
    AsyncStorage.getItem(VIEW_KEY)
      .then((v) => (v === 'album' || v === 'list') && setView(v))
      .catch(() => {});
  }, []);
  function changeView(next: HomeView) {
    setView(next);
    AsyncStorage.setItem(VIEW_KEY, next).catch(() => {});
  }
  const { width } = useWindowDimensions();
  const columns = width >= 1100 ? 4 : width >= 760 ? 3 : 2;
  return (
    <View style={fit ? { flex: 1, minHeight: 0, gap: 28 } : { gap: 28 }}>
      <View style={[styles.hero, { flexDirection: wide ? 'row' : 'column', paddingVertical: wide ? 38 : 18 }]}>
        <View style={{ flex: 1, gap: 16, justifyContent: 'center' }}>
          <Text style={[s.h1, { fontSize: wide ? 30 : 26, lineHeight: wide ? 40 : 36 }]}>발표 준비를 한곳에서.</Text>
          <Text style={[s.body, { color: c.muted }]}>자료 옆에 대본을 쓰고, 완성한 뒤 연습해보세요.</Text>
          <View style={[s.actions, { marginTop: 8 }]}>
            <Button disabled={disabled} variant="primary" icon="plus" onPress={onCreate}>
              새 발표 만들기
            </Button>
            {decks.length === 0 && (
              <Button variant="ghost" onPress={onExample}>
                예제로 보기
              </Button>
            )}
          </View>
        </View>
        <Image
          source={mascot}
          resizeMode="contain"
          style={{ width: wide ? 158 : 112, height: wide ? 158 : 112, alignSelf: wide ? 'auto' : 'center' }}
        />
      </View>
      <View style={s.row}>
        <View style={s.actions}>
          <Text style={s.h2}>내 발표</Text>
          <Text style={[s.label, { color: c.primary }]}>{decks.length}</Text>
        </View>
        <View style={[s.actions, { gap: 12 }]}>
          <Text style={s.muted}>최근 수정순</Text>
          <View style={styles.toggle} accessibilityRole="radiogroup">
            {VIEWS.map((v) => (
              <Pressable
                key={v.id}
                accessibilityRole="radio"
                accessibilityLabel={v.label}
                accessibilityState={{ checked: view === v.id }}
                onPress={() => changeView(v.id)}
                style={[styles.toggleItem, view === v.id && styles.toggleActive]}
              >
                <Icon name={v.icon} size={16} color={view === v.id ? c.text : c.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      {decks.length > 0 && (
        <View style={styles.search}>
          <Icon name="search" size={18} />
          <TextInput
            value={query}
            onChangeText={(value) => {
              setQuery(value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="발표 제목 검색"
            placeholderTextColor={c.muted}
            accessibilityLabel="발표 제목 검색"
            style={styles.searchInput}
          />
          {query.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="검색어 지우기"
              onPress={() => {
                setQuery('');
                setVisibleCount(PAGE_SIZE);
              }}
            >
              <Icon name="x" size={18} />
            </Pressable>
          )}
        </View>
      )}
      {decks.length === 0 ? (
        <View style={styles.empty}>
          <Text style={s.h2}>첫 발표를 준비해볼까요?</Text>
          <Text style={[s.muted, { textAlign: 'center' }]}>
            PDF를 가져오거나 대본부터 시작해보세요.{'\n'}연습 기록은 이 기기에 차곡차곡 쌓여요.
          </Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.empty}>
          <Text style={s.h2}>검색 결과가 없어요</Text>
          <Text style={s.muted}>다른 제목으로 찾아보세요.</Text>
        </View>
      ) : (
        <FitScroll fit={fit} fill={false} style={{ gap: 12 }}>
          {view === 'album' ? (
            <View style={styles.album}>
              {visible.map((d) => (
                <AlbumCard key={d.id} deck={d} width={`${(100 - (columns - 1) * 1.6) / columns}%`} onOpen={onOpen} />
              ))}
            </View>
          ) : (
            visible.map((d) => (
              <Pressable
                key={d.id}
                accessibilityRole="button"
                accessibilityLabel={`${d.title} 열기`}
                onPress={() => onOpen(d)}
                style={({ hovered }: any) => [shared.listRow, hovered && { backgroundColor: c.subtle }]}
              >
                <View style={{ flex: 1, gap: 8 }}>
                  <Text style={[s.body, { fontWeight: '600' }]}>{d.title}</Text>
                  <Text style={s.muted}>
                    {d.pages.length}쪽 · 목표 {Math.round(d.target / 60)}분 ·{' '}
                    {d.sessions.length ? `${d.sessions.length}회 연습` : '아직 연습 전'}
                  </Text>
                </View>
                {wide && <Text style={s.muted}>{new Date(d.updated).toLocaleDateString('ko-KR')}</Text>}
                <Icon name="chevron-right" />
              </Pressable>
            ))
          )}
          {visibleCount < filtered.length && (
            <View style={styles.more}>
              <Button onPress={() => setVisibleCount((count) => count + PAGE_SIZE)}>
                더 보기 ({filtered.length - visibleCount}개 남음)
              </Button>
            </View>
          )}
        </FitScroll>
      )}
    </View>
  );
}

type HomeView = 'list' | 'album';
const VIEW_KEY = 'cuelog:homeView';
const VIEWS: { id: HomeView; label: string; icon: IconName }[] = [
  { id: 'list', label: '리스트로 보기', icon: 'list' },
  { id: 'album', label: '앨범으로 보기', icon: 'grid' },
];

/** Album view: a cover card per deck (title, status, pages) instead of a row. */
function AlbumCard({ deck, width, onOpen }: { deck: Deck; width: string; onOpen: (deck: Deck) => void }) {
  const ready = deck.status === 'ready';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${deck.title} 열기`}
      onPress={() => onOpen(deck)}
      style={({ hovered }: any) => [styles.card, { width: width as any }, hovered && styles.cardHover]}
    >
      <View style={styles.cover}>
        <View style={styles.coverTop}>
          <View style={[styles.badge, ready && styles.badgeReady]}>
            <Text style={[styles.badgeText, ready && { color: c.primary }]}>{ready ? '완성' : '작성 중'}</Text>
          </View>
          {!!deck.pdf && <Icon name="file-text" size={16} color={c.muted} />}
        </View>
        <Text numberOfLines={3} style={styles.coverTitle}>
          {deck.pages[0]?.title && deck.pages[0].title !== deck.title ? deck.pages[0].title : deck.title}
        </Text>
      </View>
      <View style={{ gap: 4, padding: 14 }}>
        <Text numberOfLines={1} style={[s.body, { fontWeight: '600' }]}>
          {deck.title}
        </Text>
        <Text numberOfLines={1} style={[s.muted, { fontSize: 13 }]}>
          {deck.pages.length}쪽 · {deck.sessions.length ? `${deck.sessions.length}회 연습` : '연습 전'} ·{' '}
          {new Date(deck.updated).toLocaleDateString('ko-KR')}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', padding: 3, borderRadius: 10, backgroundColor: c.secondary },
  toggleItem: { width: 34, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  toggleActive: { backgroundColor: c.surface },
  album: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    backgroundColor: c.surface,
  },
  searchInput: { flex: 1, minHeight: 44, color: c.text, fontSize: 15 },
  more: { alignItems: 'center', paddingVertical: 12 },
  card: { borderWidth: 1, borderColor: c.border, borderRadius: 16, backgroundColor: c.surface, overflow: 'hidden' },
  cardHover: { borderColor: c.softBorder },
  cover: { height: 132, padding: 14, gap: 10, backgroundColor: c.soft, justifyContent: 'space-between' },
  coverTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  coverTitle: { fontSize: 17, lineHeight: 24, fontWeight: '700', color: c.text, letterSpacing: -0.4 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: c.surface },
  badgeReady: { backgroundColor: c.surface },
  badgeText: { fontSize: 12, fontWeight: '700', color: c.muted },
  hero: { backgroundColor: c.surface, alignItems: 'center', gap: 24 },
  empty: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 56,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    backgroundColor: c.surface,
  },
});
