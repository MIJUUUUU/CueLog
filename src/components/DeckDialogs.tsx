import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SCRIPT_FONT } from '../screens/types';
import { theme } from '../theme';
import { Button, Dialog, Icon, IconName, s } from './ui';

const c = theme.colors;

type Base = { visible: boolean; toast: string; onClose: () => void };

/** Input limits: typing simply stops at the limit (no error message). */
export const DECK_LIMITS = { title: 40, minutes: 180 };

function TitleField({
  value,
  onChange,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
}) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>발표 제목</Text>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel="발표 제목"
          autoFocus={autoFocus}
          value={value}
          maxLength={DECK_LIMITS.title}
          onChangeText={(v) => onChange(v.slice(0, DECK_LIMITS.title))}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          placeholder="예: 팀 프로젝트 최종 발표"
          placeholderTextColor={c.placeholder}
          style={[styles.titleInput, focus && styles.titleFocus]}
        />
        {/* the count sits inside the box, on the right */}
        <Text pointerEvents="none" style={styles.counter}>
          {value.length}/{DECK_LIMITS.title}
        </Text>
      </View>
    </View>
  );
}

const QUICK_MINUTES = [5, 10, 15, 20];

/** Whole minutes, 1–180: [−] 10분 [+] plus quick picks. Non-digits are ignored and larger numbers stop at 180. */
function MinutesField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const n = Number(value) || 0;
  const set = (m: number) => onChange(String(Math.max(1, Math.min(DECK_LIMITS.minutes, m))));
  return (
    <View style={{ gap: 10 }}>
      <Text style={s.label}>전체 목표 시간</Text>
      <View style={styles.stepper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="1분 줄이기"
          disabled={n <= 1}
          onPress={() => set(n - 1)}
          style={({ hovered }: any) => [styles.step, hovered && styles.stepHover, n <= 1 && { opacity: 0.35 }]}
        >
          <Icon name="minus" size={18} color={c.text} />
        </Pressable>
        <View style={styles.minutes}>
          <TextInput
            accessibilityLabel="전체 목표 시간 (분)"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={3}
            value={value}
            onChangeText={(v) => {
              const digits = v.replace(/[^0-9]/g, '').replace(/^0+/, '');
              onChange(digits && Number(digits) > DECK_LIMITS.minutes ? String(DECK_LIMITS.minutes) : digits);
            }}
            style={styles.minutesInput}
          />
          <Text style={styles.minutesUnit}>분</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="1분 늘리기"
          disabled={n >= DECK_LIMITS.minutes}
          onPress={() => set(n + 1)}
          style={({ hovered }: any) => [
            styles.step,
            hovered && styles.stepHover,
            n >= DECK_LIMITS.minutes && { opacity: 0.35 },
          ]}
        >
          <Icon name="plus" size={18} color={c.text} />
        </Pressable>
      </View>
      <View style={styles.chips}>
        {QUICK_MINUTES.map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityLabel={`${m}분`}
            onPress={() => set(m)}
            style={[styles.chip, n === m && styles.chipActive]}
          >
            <Text style={[styles.chipText, n === m && { color: c.text }]}>{m}분</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function CreateDeckDialog({
  title,
  minutes,
  onChangeTitle,
  onChangeMinutes,
  onSubmit,
  ...base
}: Base & {
  title: string;
  minutes: string;
  onChangeTitle: (v: string) => void;
  onChangeMinutes: (v: string) => void;
  onSubmit: () => void;
}) {
  return (
    <Dialog
      {...base}
      title="새 발표 만들기"
      icon="plus"
      description="제목과 목표 시간을 정해주세요."
      footer={
        <>
          <Button variant="ghost" onPress={base.onClose}>
            취소
          </Button>
          <Button variant="primary" onPress={onSubmit}>
            만들기
          </Button>
        </>
      }
    >
      <TitleField autoFocus value={title} onChange={onChangeTitle} />
      <MinutesField value={minutes} onChange={onChangeMinutes} />
    </Dialog>
  );
}

export function DeckSettingsDialog({
  title,
  minutes,
  onChangeTitle,
  onChangeMinutes,
  onSave,
  onDelete,
  ...base
}: Base & {
  title: string;
  minutes: string;
  onChangeTitle: (v: string) => void;
  onChangeMinutes: (v: string) => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  return (
    <Dialog
      {...base}
      title="발표 설정"
      icon="sliders"
      description="제목과 목표 시간을 바꿀 수 있어요."
      footerStart={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="발표 삭제"
          onPress={onDelete}
          style={styles.dangerLink}
        >
          <Icon name="trash-2" size={15} color={c.danger} />
          <Text style={styles.dangerText}>발표 삭제</Text>
        </Pressable>
      }
      footer={
        <>
          <Button variant="ghost" onPress={base.onClose}>
            취소
          </Button>
          <Button variant="primary" onPress={onSave}>
            저장
          </Button>
        </>
      }
    >
      <TitleField value={title} onChange={onChangeTitle} />
      <MinutesField value={minutes} onChange={onChangeMinutes} />
    </Dialog>
  );
}

export function ViewSettingsDialog({
  showTimerOption,
  scriptOnly,
  showTimer,
  showMemos,
  fontSize,
  onChangeScriptOnly,
  onChangeShowTimer,
  onChangeShowMemos,
  onChangeFontSize,
  ...base
}: Base & {
  showTimerOption: boolean;
  scriptOnly: boolean;
  showTimer: boolean;
  showMemos: boolean;
  fontSize: number;
  onChangeScriptOnly: (v: boolean) => void;
  onChangeShowTimer: (v: boolean) => void;
  onChangeShowMemos: (v: boolean) => void;
  onChangeFontSize: (delta: number) => void;
}) {
  return (
    <Dialog {...base} title="보기 설정" icon="eye">
      <View style={s.row}>
        <Text style={s.body}>대본만 보기</Text>
        <Switch
          accessibilityLabel="대본만 보기"
          value={scriptOnly}
          onValueChange={onChangeScriptOnly}
          trackColor={{ true: c.primary }}
          thumbColor="#FFFFFF"
          {...({ activeThumbColor: '#FFFFFF' } as any)}
        />
      </View>
      <View style={s.row}>
        <Text style={s.body}>메모 보기</Text>
        <Switch
          accessibilityLabel="메모 보기"
          value={showMemos}
          onValueChange={onChangeShowMemos}
          trackColor={{ true: c.primary }}
          thumbColor="#FFFFFF"
          {...({ activeThumbColor: '#FFFFFF' } as any)}
        />
      </View>
      {showTimerOption && (
        <View style={s.row}>
          <Text style={s.body}>타이머 표시</Text>
          <Switch
            accessibilityLabel="타이머 표시"
            value={showTimer}
            onValueChange={onChangeShowTimer}
            trackColor={{ true: c.primary }}
            thumbColor="#FFFFFF"
            {...({ activeThumbColor: '#FFFFFF' } as any)}
          />
        </View>
      )}
      <Text style={s.label}>대본 글자 크기</Text>
      <View style={s.row}>
        <Button disabled={fontSize <= SCRIPT_FONT.min} onPress={() => onChangeFontSize(-SCRIPT_FONT.step)}>
          작게
        </Button>
        <Text style={s.body}>{fontSize}</Text>
        <Button disabled={fontSize >= SCRIPT_FONT.max} onPress={() => onChangeFontSize(SCRIPT_FONT.step)}>
          크게
        </Button>
      </View>
    </Dialog>
  );
}

/** Footer for yes/no popups: [취소] [action] at the bottom right. */
function ConfirmFooter({
  cancel = '취소',
  label,
  variant = 'primary',
  icon,
  onCancel,
  onConfirm,
}: {
  cancel?: string;
  label: string;
  variant?: 'primary' | 'danger';
  icon?: IconName;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <>
      <Button variant="ghost" onPress={onCancel}>
        {cancel}
      </Button>
      <Button variant={variant} icon={icon} onPress={onConfirm}>
        {label}
      </Button>
    </>
  );
}

export function FinishDialog({ live, onConfirm, ...base }: Base & { live?: boolean; onConfirm: () => void }) {
  if (live)
    return (
      <Dialog
        {...base}
        title="발표를 마칠까요?"
        icon="flag"
        footer={<ConfirmFooter cancel="계속하기" label="발표 종료" onCancel={base.onClose} onConfirm={onConfirm} />}
      >
        <Text style={s.body}>실전은 기록을 남기지 않아요. 대본 화면으로 돌아가요.</Text>
      </Dialog>
    );
  return (
    <Dialog
      {...base}
      title="연습을 마칠까요?"
      icon="flag"
      footer={
        <ConfirmFooter cancel="돌아가기" label="저장하고 결과 보기" onCancel={base.onClose} onConfirm={onConfirm} />
      }
    >
      <Text style={s.body}>
        지금까지의 전체 시간과 페이지별 시간을 저장합니다. 1초 이상 연습하지 않은 페이지가 있으면 부분 연습으로 남겨요.
      </Text>
    </Dialog>
  );
}

export function CompleteDialog({
  emptyPages,
  onConfirm,
  ...base
}: Base & { emptyPages: number; onConfirm: () => void }) {
  return (
    <Dialog
      {...base}
      title="발표 대본을 완성할까요?"
      icon="check-circle"
      footer={<ConfirmFooter label="완성하기" icon="check" onCancel={base.onClose} onConfirm={onConfirm} />}
    >
      <Text style={s.body}>
        PDF의 각 페이지와 작성한 대본을 한 장씩 묶어 읽기 전용으로 전환해요. 이후에도 수정 버튼으로 다시 작성할 수
        있어요.
      </Text>
      {emptyPages > 0 && (
        <Text style={[s.body, { color: c.warning }]}>
          대본이 비어 있는 페이지가 {emptyPages}쪽 있어요. 빈 페이지로 남겨두고 완성할 수 있어요.
        </Text>
      )}
    </Dialog>
  );
}

export function ReplacePdfDialog({ onConfirm, ...base }: Base & { onConfirm: () => void }) {
  return (
    <Dialog
      {...base}
      title="PDF를 불러올까요?"
      icon="file-text"
      footer={<ConfirmFooter label="파일 선택" icon="upload" onCancel={base.onClose} onConfirm={onConfirm} />}
    >
      <Text style={s.body}>
        같은 번호의 페이지에 쓴 대본과 메모는 그대로 남아요. 새 PDF가 더 짧으면 남는 대본은 맨 뒤에 대본만 있는 페이지로
        두어요. 이전 연습 기록은 별도 자료 버전으로 남아요.
      </Text>
    </Dialog>
  );
}

export function DeleteDeckDialog({ onConfirm, ...base }: Base & { onConfirm: () => void }) {
  return (
    <Dialog
      {...base}
      title="발표를 삭제할까요?"
      icon="trash-2"
      tone="danger"
      footer={
        <ConfirmFooter label="삭제하기" variant="danger" icon="trash-2" onCancel={base.onClose} onConfirm={onConfirm} />
      }
    >
      <Text style={s.body}>대본과 모든 연습 기록을 삭제합니다. 되돌릴 수 없어요.</Text>
    </Dialog>
  );
}

export function SignOutDialog({ onConfirm, ...base }: Base & { onConfirm: () => void }) {
  return (
    <Dialog
      {...base}
      title="로그아웃하시겠습니까?"
      icon="log-out"
      tone="danger"
      footer={
        <ConfirmFooter label="로그아웃" variant="danger" icon="log-out" onCancel={base.onClose} onConfirm={onConfirm} />
      }
    >
      <Text style={s.body}>작성 중인 내용은 저장한 뒤 로그아웃해요. 다시 로그인하면 이어서 볼 수 있어요.</Text>
    </Dialog>
  );
}

export function DeletePageDialog({
  pageNumber,
  fromPdf,
  onConfirm,
  ...base
}: Base & { pageNumber: number; fromPdf: boolean; onConfirm: () => void }) {
  return (
    <Dialog
      {...base}
      title={`${pageNumber}쪽을 삭제할까요?`}
      icon="trash-2"
      tone="danger"
      footer={
        <ConfirmFooter label="삭제하기" variant="danger" icon="trash-2" onCancel={base.onClose} onConfirm={onConfirm} />
      }
    >
      <Text style={s.body}>
        작성한 대본도 함께 지워져요.
        {fromPdf ? ' PDF 파일은 그대로이고, 이 장만 발표에서 빠져요.' : ''} 지운 직후에는 되돌릴 수 있어요.
      </Text>
    </Dialog>
  );
}

export function DeleteSessionDialog({ onConfirm, ...base }: Base & { onConfirm: () => void }) {
  return (
    <Dialog
      {...base}
      title="이 연습 기록을 삭제할까요?"
      icon="trash-2"
      tone="danger"
      footer={
        <ConfirmFooter label="삭제하기" variant="danger" icon="trash-2" onCancel={base.onClose} onConfirm={onConfirm} />
      }
    >
      <Text style={s.body}>전체 시간과 페이지별 시간이 지워져요. 지운 직후에는 되돌릴 수 있어요.</Text>
    </Dialog>
  );
}

export function UnsavedDialog({ onDiscard, onSave, ...base }: Base & { onDiscard: () => void; onSave: () => void }) {
  return (
    <Dialog
      {...base}
      title="변경 사항을 저장할까요?"
      icon="save"
      footerStart={
        <Pressable accessibilityRole="button" onPress={onDiscard} style={styles.dangerLink}>
          <Text style={styles.dangerText}>저장하지 않고 나가기</Text>
        </Pressable>
      }
      footer={<ConfirmFooter label="저장하고 나가기" icon="check" onCancel={base.onClose} onConfirm={onSave} />}
    >
      <Text style={s.body}>저장하지 않은 변경 사항이 있어요. 나가기 전에 저장하지 않으면 사라져요.</Text>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  titleInput: {
    height: 52,
    paddingHorizontal: 16,
    paddingRight: 64,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: c.secondary,
    fontSize: 16,
    color: c.text,
  },
  titleFocus: { borderColor: c.primary, backgroundColor: c.surface },
  counter: {
    position: 'absolute',
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: c.surface,
    fontSize: 12,
    color: c.muted,
    fontVariant: ['tabular-nums'],
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    padding: 6,
    borderRadius: 16,
    backgroundColor: c.secondary,
  },
  step: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
    shadowColor: '#0B1220',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  stepHover: { backgroundColor: c.soft },
  minutes: { flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 4 },
  minutesInput: {
    width: 64,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'right',
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  minutesUnit: { fontSize: 15, fontWeight: '600', color: c.muted },
  chips: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, backgroundColor: c.secondary },
  chip: { flex: 1, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  chipActive: {
    backgroundColor: c.surface,
    shadowColor: '#0B1220',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  chipText: { fontSize: 13, fontWeight: '600', color: c.muted },
  dangerLink: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingHorizontal: 4 },
  dangerText: { fontSize: 14, fontWeight: '600', color: c.danger },
});
