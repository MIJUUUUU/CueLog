import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Share, Text, View } from 'react-native';
import { backend } from '../backend';
import { ShareLink, ShareRole, ShareScope } from '../core/sharing';
import { theme } from '../theme';
import { Button, Dialog, Icon, s } from './ui';

const c = theme.colors;
const roleChoices: { id: ShareRole; title: string; detail: string }[] = [
  { id: 'view', title: '보기만', detail: '링크가 있으면 로그인 없이 볼 수 있어요.' },
  { id: 'practice', title: '함께 연습', detail: '로그인 후 자기 화면에서 연습해요.' },
  { id: 'edit', title: '대본 수정', detail: '로그인 후 대본을 수정할 수 있어요.' },
];

function linkUrl(id: string) {
  const base = process.env.EXPO_PUBLIC_WEB_URL || (Platform.OS === 'web' ? window.location.origin : '');
  return base ? `${base.replace(/\/$/, '')}/?share=${encodeURIComponent(id)}` : '';
}

export default function ShareDialog({
  deckId,
  livePageId,
  onClose,
}: {
  deckId: string;
  livePageId?: string;
  onClose: () => void;
}) {
  const [role, setRole] = useState<ShareRole>('view');
  const [scope, setScope] = useState<ShareScope>('slides');
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [syncFailed, setSyncFailed] = useState(false);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    if (!backend.share) return;
    let alive = true;
    backend.share
      .list(deckId)
      .then((items) => alive && setLinks(items))
      .catch((cause) => alive && setError(cause instanceof Error ? cause.message : '공유 링크를 불러오지 못했어요.'))
      .finally(() => {
        if (alive) setLoadingLinks(false);
      });
    return () => {
      alive = false;
    };
  }, [deckId]);

  async function syncLive() {
    if (!backend.share || !livePageId) return;
    setSyncFailed(false);
    await backend.share.publishLive(deckId, livePageId, 'presenting').catch(() => setSyncFailed(true));
  }

  async function create() {
    if (!backend.share) return;
    setBusy(true);
    setError('');
    try {
      const link = await backend.share.create(deckId, role, scope);
      setLinks((items) => [link, ...items]);
      await syncLive();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '공유 링크를 만들지 못했어요.');
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    if (!backend.share) return;
    setBusy(true);
    setError('');
    try {
      await backend.share.revoke(id);
      setLinks((items) => items.filter((item) => item.id !== id));
      if (copied === linkUrl(id)) setCopied('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '공유를 중지하지 못했어요.');
    } finally {
      setBusy(false);
    }
  }

  async function copy(url: string) {
    if (!url) {
      setError('공유할 웹 주소를 먼저 설정해주세요.');
      return;
    }
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(url);
        setCopied(url);
      } else await Share.share({ message: url });
    } catch {
      setError('링크를 공유하지 못했어요. 표시된 주소를 직접 복사해주세요.');
    }
  }

  return (
    <Dialog
      visible
      wide
      title="발표 공유하기"
      description="링크마다 권한과 보이는 내용을 정할 수 있어요."
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <Button variant="primary" loading={loadingLinks || busy} onPress={create}>
          링크 만들기
        </Button>
      }
    >
      <View style={{ gap: 8 }}>
        <Text style={s.label}>할 수 있는 일</Text>
        {roleChoices.map((choice) => (
          <Pressable
            key={choice.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: role === choice.id }}
            onPress={() => {
              setRole(choice.id);
              if (choice.id === 'edit') setScope('slides_and_script');
            }}
            style={[
              s.panel,
              {
                padding: 12,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                borderColor: role === choice.id ? c.primary : c.border,
              },
            ]}
          >
            <Icon
              name={role === choice.id ? 'check-circle' : 'circle'}
              color={role === choice.id ? c.primary : c.muted}
            />
            <View style={{ flex: 1 }}>
              <Text style={s.body}>{choice.title}</Text>
              <Text style={s.muted}>{choice.detail}</Text>
            </View>
          </Pressable>
        ))}
      </View>
      <View style={{ gap: 8 }}>
        <Text style={s.label}>보이는 내용</Text>
        {(
          [
            ['slides', '발표 자료만'],
            ['slides_and_script', '발표 자료와 대본'],
          ] as const
        ).map(([value, label]) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ checked: scope === value }}
            disabled={role === 'edit' && value === 'slides'}
            onPress={() => setScope(value)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              padding: 10,
              opacity: role === 'edit' && value === 'slides' ? 0.4 : 1,
            }}
          >
            <Icon name={scope === value ? 'check-circle' : 'circle'} color={scope === value ? c.primary : c.muted} />
            <Text style={s.body}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.muted}>
        개인 메모와 연습 기록은 공유되지 않아요. 실전 중에는 발표자의 페이지 이동을 따라갈 수 있어요.
      </Text>
      {Platform.OS === 'web' && !process.env.EXPO_PUBLIC_WEB_URL && window.location.hostname === 'localhost' && (
        <Text style={s.muted}>
          현재 링크는 localhost 주소라 다른 사람의 기기에서는 열리지 않아요. 웹 배포 주소를 설정한 뒤 공유해주세요.
        </Text>
      )}
      {!!error && <Text style={{ color: c.danger }}>{error}</Text>}
      {syncFailed && (
        <View style={{ gap: 8, alignItems: 'flex-start' }}>
          <Text style={{ color: c.danger }}>링크를 만들었지만 현재 페이지를 동기화하지 못했어요.</Text>
          <Button
            compact
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              await syncLive();
              setBusy(false);
            }}
          >
            페이지 동기화 다시 시도
          </Button>
        </View>
      )}
      {links.length > 0 && (
        <View style={{ gap: 10 }}>
          <Text style={s.label}>만든 링크</Text>
          {links.map((link) => (
            <View key={link.id} style={[s.panel, { padding: 12, gap: 8 }]}>
              <Text style={s.body}>
                {roleChoices.find((choice) => choice.id === link.role)?.title} ·{' '}
                {link.scope === 'slides' ? '자료만' : '자료와 대본'}
              </Text>
              <Text selectable style={s.muted}>
                {linkUrl(link.id)}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button compact disabled={busy} onPress={() => copy(linkUrl(link.id))}>
                  {Platform.OS === 'web' ? (copied === linkUrl(link.id) ? '복사됨' : '링크 복사') : '링크 공유'}
                </Button>
                <Button compact disabled={busy} variant="danger" onPress={() => revoke(link.id)}>
                  공유 중지
                </Button>
              </View>
            </View>
          ))}
        </View>
      )}
    </Dialog>
  );
}
