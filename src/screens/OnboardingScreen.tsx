import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Icon } from '../components/ui';
import { theme } from '../theme';

const c = theme.colors;
const mascot = require('../../assets/brand/cuelog-mascot-v1.png');
const native = Platform.OS !== 'web';
const MASCOT = 172;

type Scene = 'hello' | 'write' | 'mark' | 'practice' | 'start';
const STEPS: { scene: Scene; title: string; body: string }[] = [
  { scene: 'hello', title: '안녕하세요, 큐로그예요!', body: '발표 준비부터 연습까지 옆에서 함께할게요.' },
  { scene: 'write', title: '자료 옆에 대본을 적어요', body: 'PDF를 넣으면 페이지마다 할 말을 나란히 적을 수 있어요.' },
  { scene: 'mark', title: '중요한 말은 표시해요', body: '드래그해서 형광펜, 밑줄, 색으로 강조하고 메모도 남겨요.' },
  { scene: 'practice', title: '연습하고 돌아봐요', body: '페이지별 시간을 재고 지난 연습과 비교해 점점 나아져요.' },
  { scene: 'start', title: '이제 시작해볼까요?', body: '계정을 만들면 발표 자료와 연습 기록을 모아둘 수 있어요.' },
];

/** First visit: the mascot acts out each step; tap anywhere to go on. The last step leads to sign up or log in. */
export default function OnboardingScreen({ onSignUp, onLogIn }: { onSignUp: () => void; onLogIn: () => void }) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const enter = useRef(new Animated.Value(0)).current;
  const loop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    enter.setValue(0);
    loop.setValue(0);
    Animated.spring(enter, { toValue: 1, friction: 5, tension: 80, useNativeDriver: native }).start();
    const repeat = Animated.loop(
      Animated.timing(loop, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: false }),
    );
    repeat.start();
    return () => repeat.stop();
  }, [step]);

  const next = () => !last && setStep((v) => v + 1);
  const { scene, title, body } = STEPS[step];
  return (
    <Pressable
      accessibilityRole={last ? undefined : 'button'}
      accessibilityLabel={last ? undefined : '다음'}
      onPress={next}
      style={styles.root}
    >
      {!last && (
        <View style={styles.skip}>
          <Button compact variant="ghost" onPress={() => setStep(STEPS.length - 1)}>
            건너뛰기
          </Button>
        </View>
      )}
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.stage,
            {
              opacity: enter,
              transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
            },
          ]}
        >
          <Stage scene={scene} loop={loop} />
        </Animated.View>
        <Animated.View
          style={[
            styles.copy,
            {
              opacity: enter,
              transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
            },
          ]}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          <Text style={styles.body}>{body}</Text>
        </Animated.View>
        {last ? (
          <View style={styles.actions}>
            <Button variant="primary" onPress={onSignUp}>
              회원가입하고 시작하기
            </Button>
            <Button variant="ghost" onPress={onLogIn}>
              이미 계정이 있어요 · 로그인
            </Button>
          </View>
        ) : (
          <Text style={styles.hint}>화면을 눌러 계속</Text>
        )}
      </View>
      <View style={styles.dots}>
        {STEPS.map((_, i) => (
          <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
        ))}
      </View>
    </Pressable>
  );
}

/** The mascot plus small props for each step, all driven by one repeating 0→1 value. */
function Stage({ scene, loop }: { scene: Scene; loop: Animated.Value }) {
  const at = (input: number[], output: (number | string)[]) =>
    loop.interpolate({ inputRange: input, outputRange: output as any });
  const bob = at([0, 0.5, 1], [0, -8, 0]);

  if (scene === 'hello')
    return (
      <>
        <Animated.Image
          source={mascot}
          resizeMode="contain"
          style={[
            styles.mascot,
            {
              transform: [
                { translateY: bob },
                { rotate: at([0, 0.15, 0.3, 0.45, 0.6, 1], ['0deg', '-8deg', '6deg', '-6deg', '0deg', '0deg']) },
              ],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.bubble,
            { right: 40, top: 8, transform: [{ scale: at([0, 0.12, 0.2, 1], [0.6, 1.08, 1, 1]) }] },
          ]}
        >
          <Text style={styles.bubbleText}>안녕! 👋</Text>
        </Animated.View>
      </>
    );

  if (scene === 'write') {
    const widths = [92, 80, 88, 55];
    return (
      <>
        {/* the slide on the left, the script paper on the right being written line by line */}
        <View style={[styles.slide, { left: 6 }]}>
          <View style={[styles.slideBar, { width: '70%' }]} />
          <View style={[styles.slideBar, { width: '45%', opacity: 0.5 }]} />
          <Icon name="file-text" size={20} color={c.primary} />
        </View>
        <View style={[styles.paper, { right: 6 }]}>
          {widths.map((w, i) => (
            <Animated.View
              key={i}
              style={[
                styles.line,
                { width: at([0, 0.2 * i + 0.001, 0.2 * (i + 1), 0.92, 1], ['0%', '0%', `${w}%`, `${w}%`, '0%']) },
              ]}
            />
          ))}
          <Animated.View
            style={[
              styles.pencil,
              {
                transform: [
                  {
                    translateX: at(
                      [0, 0.2, 0.2001, 0.4, 0.4001, 0.6, 0.6001, 0.8, 1],
                      [0, 100, 0, 88, 0, 96, 0, 60, 60],
                    ),
                  },
                  { translateY: at([0, 0.2, 0.2001, 0.4, 0.4001, 0.6, 0.6001, 1], [0, 0, 16, 16, 32, 32, 48, 48]) },
                ],
              },
            ]}
          >
            <Icon name="edit-2" size={18} color={c.text} />
          </Animated.View>
        </View>
        <Animated.Image
          source={mascot}
          resizeMode="contain"
          style={[styles.mascotSmall, { transform: [{ translateY: bob }] }]}
        />
      </>
    );
  }

  if (scene === 'mark')
    return (
      <>
        <View style={[styles.paper, styles.paperWide]}>
          <View style={styles.line} />
          <View style={styles.markRow}>
            <Animated.View style={[styles.highlight, { width: at([0, 0.35, 1], ['0%', '86%', '86%']) }]} />
            <View style={[styles.line, { width: '86%' }]} />
          </View>
          <View style={[styles.line, { width: '70%' }]} />
          <View style={styles.markRow}>
            <View style={[styles.line, { width: '60%' }]} />
            <Animated.View style={[styles.underline, { width: at([0, 0.45, 0.75, 1], ['0%', '0%', '60%', '60%']) }]} />
          </View>
          <Animated.View
            style={[
              styles.marker,
              {
                transform: [
                  { translateX: at([0, 0.35, 0.45, 0.75, 1], [0, 170, 0, 120, 120]) },
                  { translateY: at([0, 0.35, 0.45, 1], [4, 4, 52, 52]) },
                ],
              },
            ]}
          >
            <Icon name="edit-3" size={18} color="#B7791F" />
          </Animated.View>
        </View>
        <Animated.Image
          source={mascot}
          resizeMode="contain"
          style={[styles.mascotCorner, { transform: [{ translateY: bob }] }]}
        />
      </>
    );

  if (scene === 'practice')
    return (
      <>
        <View style={[styles.clock, { left: 14 }]}>
          <Animated.View style={[styles.hand, { transform: [{ rotate: at([0, 1], ['0deg', '360deg']) }] }]}>
            <View style={styles.handBar} />
          </Animated.View>
          <View style={styles.clockDot} />
        </View>
        <View style={[styles.bars, { right: 18 }]}>
          {[0.55, 0.8, 0.45, 0.95].map((h, i) => (
            <Animated.View
              key={i}
              style={[
                styles.bar,
                i === 3 && { backgroundColor: c.primary },
                { height: at([0, 0.15 * (i + 1), 1], [4, 64 * h, 64 * h]) },
              ]}
            />
          ))}
        </View>
        <Animated.Image
          source={mascot}
          resizeMode="contain"
          style={[styles.mascot, { transform: [{ translateY: bob }] }]}
        />
      </>
    );

  // start: a happy jump with sparkles
  const sparkles = [
    { pos: { left: 70, top: 30 }, d: 0 },
    { pos: { right: 64, top: 20 }, d: 0.3 },
    { pos: { left: 96, bottom: 40 }, d: 0.6 },
    { pos: { right: 90, bottom: 56 }, d: 0.15 },
  ];
  return (
    <>
      {sparkles.map(({ pos, d }, i) => (
        <Animated.View
          key={i}
          style={[
            styles.sparkle,
            pos,
            {
              opacity: at([0, d + 0.001, d + 0.15, d + 0.35, 1], [0, 0, 1, 0, 0]),
              transform: [{ scale: at([0, d + 0.001, d + 0.2, 1], [0.4, 0.4, 1.1, 1.1]) }],
            },
          ]}
        >
          <Icon name="star" size={16} color="#F5B700" />
        </Animated.View>
      ))}
      <Animated.Image
        source={mascot}
        resizeMode="contain"
        style={[styles.mascot, { transform: [{ translateY: at([0, 0.2, 0.35, 0.5, 1], [0, -26, 0, -8, 0]) }] }]}
      />
    </>
  );
}

const card = {
  position: 'absolute' as const,
  backgroundColor: c.surface,
  borderWidth: 1,
  borderColor: c.border,
  borderRadius: 12,
  shadowColor: '#0B1220',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 6 },
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', padding: 24 },
  skip: { position: 'absolute', top: 20, right: 20 },
  center: { alignItems: 'center', gap: 24, maxWidth: 440, width: '100%' },
  stage: { width: 360, height: 210, alignItems: 'center', justifyContent: 'center' },
  mascot: { width: MASCOT, height: MASCOT },
  mascotSmall: { position: 'absolute', bottom: -10, width: 118, height: 118 },
  mascotCorner: { position: 'absolute', right: -4, bottom: -10, width: 108, height: 108 },
  bubble: { ...card, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 15, fontWeight: '700', color: c.text },
  slide: {
    ...card,
    top: 20,
    width: 128,
    height: 92,
    padding: 12,
    gap: 8,
    backgroundColor: c.soft,
    borderColor: c.softBorder,
  },
  slideBar: { height: 8, borderRadius: 4, backgroundColor: c.primary, opacity: 0.8 },
  paper: { ...card, top: 14, width: 140, height: 112, padding: 14, gap: 8 },
  paperWide: { left: 24, width: 236, height: 120, top: 26 },
  line: { height: 8, borderRadius: 4, backgroundColor: c.border },
  pencil: { position: 'absolute', left: 14, top: 2 },
  markRow: { height: 8, justifyContent: 'center' },
  highlight: { position: 'absolute', height: 16, top: -4, borderRadius: 4, backgroundColor: theme.marks.yellow },
  underline: { position: 'absolute', height: 3, bottom: -6, borderRadius: 2, backgroundColor: theme.ink.red },
  marker: { position: 'absolute', left: 8, top: 6 },
  clock: {
    ...card,
    top: 36,
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hand: { position: 'absolute', width: 4, height: 64, alignItems: 'center' },
  handBar: { width: 3, height: 30, borderRadius: 2, backgroundColor: c.primary },
  clockDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.text },
  bars: { position: 'absolute', bottom: 40, height: 70, flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  bar: { width: 12, borderRadius: 4, backgroundColor: c.border },
  sparkle: { position: 'absolute' },
  copy: { alignItems: 'center', gap: 10, minHeight: 92 },
  title: { fontSize: 26, lineHeight: 36, fontWeight: '700', color: c.text, letterSpacing: -0.8, textAlign: 'center' },
  body: { fontSize: 16, lineHeight: 26, color: c.muted, textAlign: 'center' },
  hint: { fontSize: 13, color: c.placeholder },
  actions: { width: '100%', maxWidth: 320, gap: 10 },
  dots: { position: 'absolute', bottom: 36, flexDirection: 'row', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.border },
  dotActive: { width: 22, backgroundColor: c.primary },
});
