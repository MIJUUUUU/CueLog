import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LEGAL, LEGAL_UPDATED, LegalDoc } from '../core/legal';
import { theme } from '../theme';
import { Button, Dialog } from './ui';

const c = theme.colors;

/** Terms of service / privacy policy in a scrollable popup. */
export default function LegalDialog({ doc, onClose }: { doc: LegalDoc['id'] | null; onClose: () => void }) {
  const d = doc ? LEGAL[doc] : null;
  return (
    <Dialog
      visible={!!d}
      wide
      title={d?.title ?? ''}
      description={d ? `${d.summary} · 시행일 ${LEGAL_UPDATED}` : undefined}
      icon={doc === 'privacy' ? 'shield' : 'file-text'}
      onClose={onClose}
      footer={
        <Button variant="primary" onPress={onClose}>
          확인
        </Button>
      }
    >
      {d?.sections.map((section) => (
        <View key={section.heading} style={{ gap: 6 }}>
          <Text style={styles.heading}>{section.heading}</Text>
          {section.body.map((line, i) => (
            <Text key={i} style={styles.body}>
              {section.body.length > 1 ? `· ${line}` : line}
            </Text>
          ))}
        </View>
      ))}
    </Dialog>
  );
}

/** "이용약관 · 개인정보 처리방침" links. */
export function LegalLinks({
  onOpen,
  align = 'center',
}: {
  onOpen: (doc: LegalDoc['id']) => void;
  align?: 'center' | 'flex-start';
}) {
  return (
    <View style={[styles.links, { justifyContent: align }]}>
      <Pressable accessibilityRole="link" onPress={() => onOpen('terms')}>
        <Text style={styles.link}>이용약관</Text>
      </Pressable>
      <Text style={styles.dot}>·</Text>
      <Pressable accessibilityRole="link" onPress={() => onOpen('privacy')}>
        <Text style={[styles.link, { fontWeight: '700' }]}>개인정보 처리방침</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 15, fontWeight: '700', color: c.text },
  body: { fontSize: 14, lineHeight: 22, color: c.muted },
  links: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  link: { fontSize: 12, color: c.muted, textDecorationLine: 'underline' },
  dot: { fontSize: 12, color: c.placeholder },
});
