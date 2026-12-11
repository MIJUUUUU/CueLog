import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import FitScroll from '../components/FitScroll';
import { Button, s } from '../components/ui';
import { Deck, formatTime, previousSession, Session } from '../core/model';
import { theme } from '../theme';
import { shared } from './styles';

const c = theme.colors;
const mascot = require('../../assets/brand/cuelog-mascot-v1.png');

type Props = {
  deck: Deck;
  result: Session;
  wide: boolean;
  /** Fill the window without page scroll; the page table scrolls instead. */
  fit: boolean;
  onBack: () => void;
  onRetry: () => void;
  /** Delete this record (asks first). */
  onDelete: () => void;
};

export default function ResultScreen({ deck, result, wide, fit, onBack, onRetry, onDelete }: Props) {
  const previous = previousSession(deck, result);
  const isCurrent = result.version === deck.version;
  const difference = previous ? result.total - previous.total : 0;
  return (
    <View style={fit ? { flex: 1, minHeight: 0, gap: 20 } : { gap: 24 }}>
      <View style={s.row}>
        <View style={{ gap: 8 }}>
          <Text style={[s.label, { color: c.primary }]}>REHEARSAL COMPLETE</Text>
          <Text style={s.h1}>한 번 더, 자신감이 쌓였어요.</Text>
          <Text style={s.muted}>
            {deck.title} · {result.mode === 'present' ? '실전 연습' : '발표 연습'} ·{' '}
            {result.complete ? '전체 연습' : '부분 연습'}
            {!isCurrent ? ' · 이전 자료 버전' : ''}
          </Text>
        </View>
        {wide && <Image source={mascot} style={{ width: 110, height: 110 }} />}
      </View>
      <View style={[s.panel, { flexDirection: wide ? 'row' : 'column', gap: 32 }]}>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={s.label}>이번 연습</Text>
          <Text style={shared.clock}>{formatTime(result.total)}</Text>
          <Text style={s.muted}>
            {result.complete
              ? `전체 목표 ${formatTime((result.target ?? deck.target) * 1000)}`
              : '부분 연습은 전체 목표와 비교하지 않아요.'}
          </Text>
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={s.label}>지난 회차와 비교</Text>
          <Text style={s.h2}>{previous ? describeDifference(difference) : '첫 기록을 남겼어요'}</Text>
          <Text style={s.muted}>
            {previous
              ? '같은 자료 버전과 연습 유형의 기록을 비교했어요.'
              : '같은 자료로 한 번 더 연습하면 비교할 수 있어요.'}
          </Text>
        </View>
        <View style={{ gap: 8 }}>
          <Text style={s.label}>다시 볼 부분</Text>
          <Text style={s.h2}>{result.checks.length}번 체크</Text>
          <Text style={s.muted}>체크한 페이지부터 돌아보세요.</Text>
        </View>
      </View>
      <View style={[s.panel, { padding: 0, gap: 0, overflow: 'hidden' }, fit && { flexShrink: 1, minHeight: 0 }]}>
        <View style={[s.row, styles.tableHead]}>
          <Text style={[s.label, { flex: 1 }]}>페이지</Text>
          <Text style={[s.label, styles.cell]}>지난 회차</Text>
          <Text style={[s.label, styles.cell]}>이번 회차</Text>
        </View>
        <FitScroll fit={fit} fill={false}>
          {Object.entries(result.times).map(([id, time], i) => {
            const page = deck.pages.find((p) => p.id === id);
            const checks = result.checks.filter((check) => check.pageId === id);
            return (
              <View key={id} style={[s.row, styles.tableRow]}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={s.body}>
                    {result.pageTitles?.[id] || (isCurrent ? page?.title || `${i + 1}쪽` : `기록 페이지 ${i + 1}`)}
                  </Text>
                  {checks.length > 0 && (
                    <Text style={{ color: c.primary, fontSize: 14 }}>
                      체크 {checks.map((check) => formatTime(check.at)).join(', ')}
                    </Text>
                  )}
                </View>
                <Text style={[s.muted, styles.cell]}>
                  {previous?.times[id] != null ? formatTime(previous.times[id]) : '—'}
                </Text>
                <Text style={[s.body, styles.cell]}>{formatTime(time)}</Text>
              </View>
            );
          })}
        </FitScroll>
      </View>
      <View style={[s.actions, { justifyContent: 'flex-end' }]}>
        <Button variant="ghost" icon="trash-2" onPress={onDelete}>
          기록 삭제
        </Button>
        <Button onPress={onBack}>대본으로 돌아가기</Button>
        <Button variant="primary" icon="rotate-ccw" disabled={deck.status !== 'ready'} onPress={onRetry}>
          다시 연습하기
        </Button>
      </View>
    </View>
  );
}

function describeDifference(ms: number) {
  const seconds = Math.abs(Math.round(ms / 1000));
  return `${seconds}초 ${ms > 0 ? '늘었어요' : ms < 0 ? '줄었어요' : '차이예요'}`;
}

const styles = StyleSheet.create({
  tableHead: { padding: 20, backgroundColor: c.subtle },
  tableRow: { padding: 20, borderBottomWidth: 1, borderColor: c.border },
  cell: { width: 76, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
