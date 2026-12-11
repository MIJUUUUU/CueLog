import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import LegalDialog from '../components/LegalDialog';
import { Button, Icon, s } from '../components/ui';
import { ThemeFamily, ThemeMode } from '../platform/themeMode';
import { families, theme } from '../theme';
import { AlertPrefs } from '../hooks/useAlertPrefs';

const c = theme.colors;
const FAMILIES: { family: ThemeFamily; label: string }[] = [
  { family: 'default', label: '기본' },
  { family: 'mono', label: '흑백' },
];
const MODES: { mode: ThemeMode; label: string }[] = [
  { mode: 'system', label: '시스템 설정' },
  { mode: 'light', label: '라이트' },
  { mode: 'dark', label: '다크' },
];

export type AppSettings = { family: ThemeFamily; mode: ThemeMode; tour: boolean } & AlertPrefs;

type Props = {
  settings: AppSettings;
  /** false on native: themes and the feature guide are web-only for now. */
  webOnly: boolean;
  /** Applies every change at once (pressed "저장"). */
  onSave: (settings: AppSettings) => void;
  onSignOut: () => void;
  /** The save function while there are unsaved edits, otherwise null. */
  onUnsaved: (save: (() => Promise<boolean>) | null) => void;
  onBack: () => void;
};

/** App settings, separate from the profile: screen theme, feature guide, account. More (alerts…) can be added here. */
export default function SettingsScreen({ settings, webOnly, onSave, onSignOut, onUnsaved }: Props) {
  const [draft, setDraft] = useState(settings);
  const changed = (Object.keys(draft) as (keyof AppSettings)[]).some((k) => draft[k] !== settings[k]);
  const [reading, setReading] = useState<'terms' | 'privacy' | null>(null);
  const set = (patch: Partial<AppSettings>) => setDraft((d) => ({ ...d, ...patch }));
  useEffect(() => {
    onUnsaved(changed ? async () => (onSave(draft), true) : null);
  }, [changed, draft]);
  useEffect(() => () => onUnsaved(null), []);
  return (
    <View style={styles.root}>
      <Text style={s.h1}>설정</Text>

      <Section title="화면" note={webOnly ? '테마는 지금 웹에서만 바꿀 수 있어요.' : undefined}>
        <Text style={s.label}>테마</Text>
        <View style={styles.families} accessibilityRole="radiogroup">
          {FAMILIES.map(({ family, label }) => {
            const p = families[family].light.colors;
            const selected = draft.family === family;
            return (
              <Pressable
                key={family}
                accessibilityRole="radio"
                accessibilityLabel={`${label} 테마`}
                accessibilityState={{ checked: selected, disabled: webOnly }}
                disabled={webOnly}
                onPress={() => set({ family })}
                style={[styles.familyCard, selected && styles.familyActive]}
              >
                {/* a tiny worksheet drawn in that theme's own colors */}
                <View style={[styles.preview, { backgroundColor: p.surface, borderColor: p.border }]}>
                  <View style={[styles.previewHalf, { borderColor: p.border }]}>
                    <View style={[styles.previewBar, { backgroundColor: p.text, width: '60%' }]} />
                  </View>
                  <View style={styles.previewHalf}>
                    <View style={[styles.previewBar, { backgroundColor: p.text, width: '80%' }]} />
                    <View style={[styles.previewBar, { backgroundColor: p.muted, width: '55%', opacity: 0.5 }]} />
                    <View
                      style={[
                        styles.previewButton,
                        family === 'mono'
                          ? { borderColor: p.border, backgroundColor: p.surface }
                          : { borderColor: 'transparent', backgroundColor: '#43566F' },
                      ]}
                    />
                  </View>
                </View>
                <Text style={[styles.segmentText, selected && { color: c.text }]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={s.label}>밝기</Text>
        <View style={styles.segment} accessibilityRole="radiogroup">
          {MODES.map(({ mode, label }) => (
            <Pressable
              key={mode}
              accessibilityRole="radio"
              accessibilityState={{ checked: draft.mode === mode, disabled: webOnly }}
              disabled={webOnly}
              onPress={() => set({ mode })}
              style={[styles.segmentItem, draft.mode === mode && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, draft.mode === mode && { color: c.text }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="연습 화면" note="실전에는 적용되지 않아요.">
        <Toggle
          label="전체 타이머"
          detail="연습하는 동안 전체 시간과 목표 시간을 보여줘요."
          value={draft.showTimer}
          onChange={(showTimer) => set({ showTimer })}
        />
        <Toggle
          label="페이지별 시간"
          detail="지금 페이지에 머문 시간을 아래에 보여줘요."
          value={draft.showPageTime}
          onChange={(showPageTime) => set({ showPageTime })}
        />
        <Toggle
          label="체크 버튼"
          detail="다시 볼 부분을 표시하는 버튼을 보여줘요."
          value={draft.showCheck}
          onChange={(showCheck) => set({ showCheck })}
        />
      </Section>

      <Section title="알림" note="연습에서만 화면 위쪽에 잠깐 보였다가 사라져요. 실전에서는 알리지 않아요.">
        <Toggle
          label="목표 1분 전 알림"
          detail="연습하다 목표 시간까지 1분 남으면 알려줘요."
          value={draft.oneMinute}
          onChange={(oneMinute) => set({ oneMinute })}
        />
        <Toggle
          label="목표 시간 초과 알림"
          detail="연습 시간이 목표를 넘으면 알려줘요."
          value={draft.overTime}
          onChange={(overTime) => set({ overTime })}
        />
      </Section>

      <Section title="도움말">
        <View style={s.row}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.body}>기능 안내 보기</Text>
            <Text style={s.muted}>대본 작성 화면에 들어가면 주요 기능을 하나씩 짚어줘요.</Text>
          </View>
          <Switch
            accessibilityLabel="기능 안내 보기"
            disabled={webOnly}
            value={draft.tour}
            onValueChange={(tour) => set({ tour })}
            trackColor={{ true: c.primary }}
            thumbColor="#FFFFFF"
            {...({ activeThumbColor: '#FFFFFF' } as any)}
          />
        </View>
      </Section>

      <Section title="정보">
        <Pressable accessibilityRole="link" onPress={() => setReading('terms')} style={styles.infoRow}>
          <Text style={s.body}>이용약관</Text>
          <Icon name="chevron-right" />
        </Pressable>
        <Pressable accessibilityRole="link" onPress={() => setReading('privacy')} style={styles.infoRow}>
          <Text style={s.body}>개인정보 처리방침</Text>
          <Icon name="chevron-right" />
        </Pressable>
      </Section>

      <Section title="계정">
        <View style={s.row}>
          <Text style={s.body}>이 기기에서 로그아웃</Text>
          <Button variant="danger" icon="log-out" onPress={onSignOut}>
            로그아웃
          </Button>
        </View>
      </Section>

      <View style={[s.panel, styles.footer]}>
        <Text style={[s.muted, { flex: 1 }]}>{changed ? '저장하지 않은 변경 사항이 있어요.' : ''}</Text>
        <Button variant="primary" icon="check" disabled={!changed} onPress={() => onSave(draft)}>
          저장
        </Button>
      </View>
      <LegalDialog doc={reading} onClose={() => setReading(null)} />
    </View>
  );
}

function Toggle({
  label,
  detail,
  value,
  onChange,
}: {
  label: string;
  detail: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={s.row}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.body}>{label}</Text>
        <Text style={s.muted}>{detail}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: c.primary }}
        thumbColor="#FFFFFF"
        {...({ activeThumbColor: '#FFFFFF' } as any)}
      />
    </View>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <View style={[s.panel, { gap: 14 }]}>
      <Text style={s.h2}>{title}</Text>
      {children}
      {!!note && <Text style={s.muted}>{note}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' },
  infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    backgroundColor: c.secondary,
    alignSelf: 'flex-start',
  },
  segmentItem: { height: 36, paddingHorizontal: 16, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: c.surface },
  segmentText: { fontSize: 14, fontWeight: '600', color: c.muted },
  families: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  familyCard: {
    width: 160,
    gap: 8,
    padding: 8,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  familyActive: { borderColor: c.primary },
  preview: { width: '100%', height: 78, borderRadius: 10, borderWidth: 1, flexDirection: 'row', overflow: 'hidden' },
  previewHalf: { flex: 1, padding: 8, gap: 6, borderRightWidth: 1, borderColor: 'transparent' },
  previewBar: { height: 6, borderRadius: 3 },
  previewButton: { marginTop: 'auto', alignSelf: 'flex-end', width: 30, height: 12, borderRadius: 4, borderWidth: 1 },
});
