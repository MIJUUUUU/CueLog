import React from 'react';
import { Switch, Text, View } from 'react-native';
import { SCRIPT_FONT } from '../screens/types';
import { theme } from '../theme';
import { Button, Dialog, Field, s } from './ui';

const c = theme.colors;

type Base = { visible: boolean; toast: string; onClose: () => void };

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
    <Dialog {...base} title="새 발표 만들기">
      <Text style={s.muted}>제목과 목표 시간을 정해주세요.</Text>
      <Field
        label="발표 제목"
        autoFocus
        value={title}
        onChangeText={onChangeTitle}
        placeholder="예: 팀 프로젝트 최종 발표"
      />
      <Field label="전체 목표 시간 (분)" keyboardType="numeric" value={minutes} onChangeText={onChangeMinutes} />
      <Button variant="primary" onPress={onSubmit}>
        만들기
      </Button>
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
    <Dialog {...base} title="발표 설정">
      <Field label="발표 제목" value={title} onChangeText={onChangeTitle} />
      <Field label="전체 목표 시간 (분)" keyboardType="numeric" value={minutes} onChangeText={onChangeMinutes} />
      <Button variant="primary" onPress={onSave}>
        저장
      </Button>
      <Button variant="danger" icon="trash-2" onPress={onDelete}>
        발표 삭제
      </Button>
    </Dialog>
  );
}

export function ViewSettingsDialog({
  showTimerOption,
  scriptOnly,
  showTimer,
  fontSize,
  onChangeScriptOnly,
  onChangeShowTimer,
  onChangeFontSize,
  ...base
}: Base & {
  showTimerOption: boolean;
  scriptOnly: boolean;
  showTimer: boolean;
  fontSize: number;
  onChangeScriptOnly: (v: boolean) => void;
  onChangeShowTimer: (v: boolean) => void;
  onChangeFontSize: (delta: number) => void;
}) {
  return (
    <Dialog {...base} title="보기 설정">
      <View style={s.row}>
        <Text style={s.body}>대본만 보기</Text>
        <Switch
          accessibilityLabel="대본만 보기"
          value={scriptOnly}
          onValueChange={onChangeScriptOnly}
          trackColor={{ true: c.primary }}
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

export function FinishDialog({ onConfirm, ...base }: Base & { onConfirm: () => void }) {
  return (
    <Dialog {...base} title="연습을 마칠까요?">
      <Text style={s.body}>
        지금까지의 전체 시간과 페이지별 시간을 저장합니다. 1초 이상 연습하지 않은 페이지가 있으면 부분 연습으로 남겨요.
      </Text>
      <Button variant="primary" onPress={onConfirm}>
        저장하고 결과 보기
      </Button>
      <Button onPress={base.onClose}>돌아가기</Button>
    </Dialog>
  );
}

export function CompleteDialog({
  emptyPages,
  onConfirm,
  ...base
}: Base & { emptyPages: number; onConfirm: () => void }) {
  return (
    <Dialog {...base} title="발표 대본을 완성할까요?">
      <Text style={s.body}>
        PDF의 각 페이지와 작성한 대본을 한 장씩 묶어 읽기 전용으로 전환해요. 이후에도 수정 버튼으로 다시 작성할 수
        있어요.
      </Text>
      {emptyPages > 0 && (
        <Text style={[s.body, { color: c.warning }]}>
          대본이 비어 있는 페이지가 {emptyPages}쪽 있어요. 빈 페이지로 남겨두고 완성할 수 있어요.
        </Text>
      )}
      <Button variant="primary" onPress={onConfirm}>
        완성하기
      </Button>
    </Dialog>
  );
}

export function ReplacePdfDialog({ onConfirm, ...base }: Base & { onConfirm: () => void }) {
  return (
    <Dialog {...base} title="PDF를 불러올까요?">
      <Text style={s.body}>
        새 PDF의 페이지로 교체합니다. 현재 페이지의 대본과 메모는 초기화되고, 이전 연습 기록은 별도 자료 버전으로
        남아요.
      </Text>
      <Button variant="primary" onPress={onConfirm}>
        파일 선택
      </Button>
    </Dialog>
  );
}

export function DeleteDeckDialog({ onConfirm, ...base }: Base & { onConfirm: () => void }) {
  return (
    <Dialog {...base} title="발표를 삭제할까요?">
      <Text style={s.body}>대본과 모든 연습 기록을 삭제합니다. 되돌릴 수 없어요.</Text>
      <Button variant="danger" onPress={onConfirm}>
        삭제하기
      </Button>
    </Dialog>
  );
}

export function SignOutDialog({ onConfirm, ...base }: Base & { onConfirm: () => void }) {
  return (
    <Dialog {...base} title="로그아웃하시겠습니까?">
      <Text style={s.body}>작성 중인 내용은 저장한 뒤 로그아웃해요. 다시 로그인하면 이어서 볼 수 있어요.</Text>
      <Button variant="danger" icon="log-out" onPress={onConfirm}>
        로그아웃
      </Button>
      <Button onPress={base.onClose}>취소</Button>
    </Dialog>
  );
}
