import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar, CharacterPicker, ProviderBadge, providerLabel } from '../components/Avatar';
import { Button, Dialog, Field, Icon, s } from '../components/ui';
import { User } from '../core/auth';
import { Deck } from '../core/model';
import { theme } from '../theme';

const c = theme.colors;

type Props = {
  user: User;
  decks: Deck[];
  /** Applies every change at once (pressed "저장"). Resolves '' on success or an error message. */
  onSave: (changes: { name: string; avatar: number }) => Promise<string>;
  onSignOut: () => void;
  /** The save function while there are unsaved edits, otherwise null. */
  onUnsaved: (save: (() => Promise<boolean>) | null) => void;
  onBack: () => void;
};

export default function ProfileScreen(props: Props) {
  const { user, decks } = props;
  // Everything below is a draft until "저장" is pressed.
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar ?? 0);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const changed = name.trim() !== user.name || avatar !== (user.avatar ?? 0);
  async function save() {
    setSaving(true);
    const message = await props.onSave({ name, avatar });
    setError(message);
    setSaving(false);
    return !message;
  }
  // Tell the app about unsaved edits, so leaving this page can ask "저장할까요?" first.
  useEffect(() => {
    props.onUnsaved(changed ? save : null);
  }, [changed, name, avatar]);
  useEffect(() => () => props.onUnsaved(null), []);
  const sessions = decks.reduce((sum, d) => sum + d.sessions.length, 0);
  return (
    <View style={styles.root}>
      <View style={[s.panel, styles.head]}>
        {/* tap the circle (or the pencil) to change the character; the badge shows the sign-in account */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="프로필 사진 바꾸기"
          onPress={() => setPicking(true)}
          style={styles.avatarWrap}
        >
          <Avatar avatar={avatar} name={name} size={84} />
          <View style={styles.editBadge}>
            <Icon name="edit-2" size={13} color={c.text} />
          </View>
          <View style={styles.providerBadge}>
            <ProviderBadge provider={user.provider} size={26} />
          </View>
        </Pressable>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.h1}>{user.name}</Text>
          <View style={styles.signedIn}>
            <ProviderBadge provider={user.provider} size={18} />
            <Text style={s.muted}>{providerLabel(user.provider)}로 로그인</Text>
          </View>
        </View>
      </View>
      <View style={styles.stats}>
        <Stat label="발표" value={`${decks.length}개`} />
        <Stat label="연습" value={`${sessions}회`} />
      </View>
      <View style={[s.panel, { gap: 16 }]}>
        <Text style={s.h2}>프로필 설정</Text>
        <Field label="닉네임" value={name} onChangeText={setName} maxLength={12} />
        <Text style={[s.muted, { fontSize: 13, marginTop: -8 }]}>앱에서는 닉네임으로 보여요.</Text>
      </View>
      <View style={[s.panel, { gap: 12 }]}>
        <Text style={s.h2}>계정 정보</Text>
        <ReadOnly label="가입 이름" value={user.signupName || '—'} />
        <ReadOnly label="가입 이메일" value={user.email} />
        <ReadOnly
          label="로그인 방식"
          value={providerLabel(user.provider)}
          badge={<ProviderBadge provider={user.provider} size={18} />}
        />
        <ReadOnly label="가입 날짜" value={new Date(user.createdAt).toLocaleDateString('ko-KR')} />
      </View>
      <Dialog
        visible={picking}
        title="프로필 사진 바꾸기"
        description="나를 나타낼 캐릭터를 골라주세요. 하단의 저장을 눌러야 적용돼요."
        onClose={() => setPicking(false)}
        footer={
          <Button variant="primary" onPress={() => setPicking(false)}>
            선택
          </Button>
        }
      >
        <View style={{ alignItems: 'center', gap: 16 }}>
          <Avatar avatar={avatar} name={name} size={96} />
          <CharacterPicker value={avatar} name={name} onChange={setAvatar} />
        </View>
      </Dialog>
      <View style={[s.panel, styles.footer]}>
        <Button variant="danger" icon="log-out" onPress={props.onSignOut}>
          로그아웃
        </Button>
        <View style={{ flex: 1 }}>
          {!!error && <Text style={styles.error}>{error}</Text>}
          {!error && changed && <Text style={s.muted}>저장하지 않은 변경 사항이 있어요.</Text>}
        </View>
        <Button variant="primary" icon="check" disabled={!changed} loading={saving} onPress={() => void save()}>
          저장
        </Button>
      </View>
    </View>
  );
}

/** Account details that can't be changed: grey, with a lock. */
function ReadOnly({ label, value, badge }: { label: string; value: string; badge?: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }} accessibilityLabel={`${label} ${value} (변경 불가)`}>
      <Text style={s.label}>{label}</Text>
      <View style={styles.readOnly}>
        {badge}
        <Text style={styles.readOnlyText} numberOfLines={1}>
          {value}
        </Text>
        <Icon name="lock" size={14} color={c.placeholder} />
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={[s.panel, { flex: 1, gap: 4, padding: 20 }]}>
      <Text style={s.label}>{label}</Text>
      <Text style={s.h2}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 20, flexWrap: 'wrap' },
  avatarWrap: { position: 'relative' },
  editBadge: {
    position: 'absolute',
    left: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
  },
  providerBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: c.surface,
  },
  signedIn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  readOnly: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: c.secondary,
  },
  readOnlyText: { flex: 1, fontSize: 15, color: c.muted },
  stats: { flexDirection: 'row', gap: 16 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, flexWrap: 'wrap' },
  error: { color: c.danger, fontSize: 14 },
});
