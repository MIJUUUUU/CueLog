import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import FitScroll from '../components/FitScroll';
import { Button, Icon, s } from '../components/ui';
import { Deck } from '../core/model';
import { theme } from '../theme';
import { shared } from './styles';

const c = theme.colors;
const mascot = require('../../assets/brand/cuelog-mascot-v1.png');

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
        <Text style={s.muted}>최근 수정순</Text>
      </View>
      {decks.length === 0 ? (
        <View style={styles.empty}>
          <Text style={s.h2}>첫 발표를 준비해볼까요?</Text>
          <Text style={[s.muted, { textAlign: 'center' }]}>
            PDF를 가져오거나 대본부터 시작해보세요.{'\n'}연습 기록은 이 기기에 차곡차곡 쌓여요.
          </Text>
        </View>
      ) : (
        <FitScroll fit={fit} fill={false} style={{ gap: 12 }}>
          {sorted.map((d) => (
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
          ))}
        </FitScroll>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
