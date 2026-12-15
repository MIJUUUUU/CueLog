import React from 'react';
import { Platform, Text, View } from 'react-native';
import FitScroll from '../components/FitScroll';
import ScriptReader from '../components/ScriptReader';
import SlidePane from '../components/SlidePane';
import { Button, s } from '../components/ui';
import { Deck, formatTime, Page } from '../core/model';
import { theme } from '../theme';
import { RehearsalMode } from './types';
import { shared, workSheetLayout } from './styles';

const c = theme.colors;

type Props = {
  deck: Deck;
  page: Page;
  pageIndex: number;
  mode: RehearsalMode;
  wide: boolean;
  width: number;
  /** Fill the window without page scroll; only the script area scrolls. */
  fit: boolean;
  fontSize: number;
  scriptOnly: boolean;
  showMemos: boolean;
  /** 실전: the timer switch from 보기 설정. */
  showTimer: boolean;
  /** 연습: what to show, from 설정 → 연습 화면. */
  practiceView: { showTimer: boolean; showPageTime: boolean; showCheck: boolean };
  total: number;
  pageTime: number;
  running: boolean;
  checkCount: number;
  onMove: (delta: number) => void;
  onCheck: () => void;
  onToggleRunning: () => void;
  onShare: () => void;
  preparingShare: boolean;
  onFinish: () => void;
  onCountPdf: (count: number) => void;
};

export default function RehearsalScreen(props: Props) {
  const { deck, page, pageIndex, mode, wide, width, fit, total, running } = props;
  const practice = mode === 'practice';
  const overTarget = practice && total > deck.target * 1000;
  return (
    <View style={fit ? { flex: 1, minHeight: 0, gap: 16 } : { gap: 24 }}>
      <View style={[s.row, { flexWrap: 'wrap' }]}>
        <View style={{ gap: 6 }}>
          <Text style={s.h2}>{deck.title}</Text>
          <Text style={s.muted}>
            {pageIndex + 1} / {deck.pages.length}쪽 · {page.title}
          </Text>
        </View>
        {practice && props.practiceView.showTimer && (
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <Text style={[shared.clock, overTarget && { color: c.warning }]}>
              {formatTime(total)}
              <Text style={{ fontSize: 16, color: c.muted }}> / {formatTime(deck.target * 1000)}</Text>
            </Text>
            <Text style={s.muted}>{!running ? '일시정지됨' : overTarget ? '목표 시간을 넘겼어요' : '전체 시간'}</Text>
          </View>
        )}
        {!practice && (
          <Button compact icon="share-2" loading={props.preparingShare} onPress={props.onShare}>
            공유
          </Button>
        )}
      </View>
      <View style={[shared.workSheet, workSheetLayout(wide, width, fit)]}>
        {!props.scriptOnly && (
          <View style={[shared.sheetHalf, wide && shared.sheetDivider]}>
            <View style={shared.sheetHeading}>
              <Text style={s.label}>발표 자료</Text>
              <Text style={s.muted}>
                {pageIndex + 1} / {deck.pages.length}
              </Text>
            </View>
            <SlidePane deck={deck} page={page} wide={wide} fit={fit} onCount={props.onCountPdf} />
          </View>
        )}
        <View style={shared.sheetHalf}>
          <View style={shared.sheetHeading}>
            <Text style={s.label}>발표 대본</Text>
            <Text style={s.muted}>읽기 전용</Text>
          </View>
          <FitScroll fit={fit} style={{ padding: 28, gap: 20 }}>
            <ScriptReader
              key={page.id}
              text={page.script}
              annotations={page.annotations}
              fontSize={props.fontSize}
              showMemos={props.showMemos}
            />
            {!!page.note && (
              <View style={shared.note}>
                <Text style={s.muted}>{page.note}</Text>
              </View>
            )}
          </FitScroll>
        </View>
      </View>
      <View style={[s.panel, s.row, { flexWrap: 'wrap', padding: 16 }]}>
        <View style={s.actions}>
          <Button disabled={pageIndex === 0} onPress={() => props.onMove(-1)}>
            이전
          </Button>
          <Button disabled={pageIndex === deck.pages.length - 1} onPress={() => props.onMove(1)}>
            다음 페이지
          </Button>
        </View>
        {/* 실전: just where you are; 연습: this page's time if turned on */}
        {!practice && (
          <Text style={s.muted}>
            {pageIndex + 1} / {deck.pages.length}쪽
          </Text>
        )}
        {practice && props.practiceView.showPageTime && (
          <Text style={s.muted}>
            이 페이지 {formatTime(props.pageTime)}
            {page.target ? ` / ${formatTime(page.target * 1000)}` : ''}
          </Text>
        )}
        <View style={s.actions}>
          {practice && props.practiceView.showCheck && (
            <Button icon="flag" accessibilityLabel="체크" onPress={props.onCheck}>
              체크 {props.checkCount || ''}
            </Button>
          )}
          {practice && (
            <Button icon={running ? 'pause' : 'play'} onPress={props.onToggleRunning}>
              {running ? '일시정지' : '계속하기'}
            </Button>
          )}
          <Button variant="primary" onPress={props.onFinish}>
            {practice ? '발표 마치기' : '발표 종료'}
          </Button>
        </View>
      </View>
      {practice && (
        <Text style={[s.muted, { textAlign: 'center' }]}>
          {Platform.OS === 'web'
            ? '방향키로 페이지를 넘기고, 스페이스로 일시정지·계속할 수 있어요.'
            : '페이지를 넘기며 내 속도로 진행하세요.'}
        </Text>
      )}
    </View>
  );
}
