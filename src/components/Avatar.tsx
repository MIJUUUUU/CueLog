import React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { initialOf } from '../core/auth';
import { theme } from '../theme';
import { Icon } from './ui';

const mascot = require('../../assets/brand/cuelog-mascot-v1.png');

/**
 * Profile characters. For now they are color variations of the Cuelog mascot (web tints the image; native shows
 * the original on a colored circle). Separate illustrations can replace `hue` with their own image later.
 */
export const CHARACTERS = [
  { name: '블루', hue: 0, bg: '#E6F0FF' },
  { name: '핑크', hue: 100, bg: '#FFE6F1' },
  { name: '퍼플', hue: 45, bg: '#EFE8FF' },
  { name: '민트', hue: -70, bg: '#E0F7EF' },
  { name: '옐로', hue: -170, bg: '#FFF4D6' },
  { name: '코랄', hue: 140, bg: '#FFE9DF' },
];

export function Avatar({ avatar, name, size = 36 }: { avatar?: number; name: string; size?: number }) {
  const character = avatar == null ? null : CHARACTERS[avatar] || CHARACTERS[0];
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: character?.bg ?? theme.colors.soft },
      ]}
    >
      {character ? (
        // The tint goes on a wrapper: on web, a filter on Image itself is applied twice.
        <View
          style={Platform.OS === 'web' && character.hue ? ({ filter: `hue-rotate(${character.hue}deg)` } as any) : null}
        >
          <Image
            source={mascot}
            resizeMode="contain"
            style={{ width: size * 0.86, height: size * 0.86, marginTop: size * 0.1 }}
          />
        </View>
      ) : (
        <Text style={[styles.initial, { fontSize: size * 0.42 }]}>{initialOf(name)}</Text>
      )}
    </View>
  );
}

/** A row of characters to choose from. */
export function CharacterPicker({
  value,
  name,
  onChange,
}: {
  value: number;
  name: string;
  onChange: (i: number) => void;
}) {
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {CHARACTERS.map((character, i) => (
        <Pressable
          key={character.name}
          accessibilityRole="radio"
          accessibilityLabel={`${character.name} 캐릭터`}
          accessibilityState={{ checked: value === i }}
          onPress={() => onChange(i)}
          style={[styles.option, value === i && styles.optionActive]}
        >
          <Avatar avatar={i} name={name} size={48} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initial: { color: theme.colors.primary, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  option: { padding: 3, borderRadius: 30, borderWidth: 2, borderColor: 'transparent' },
  optionActive: { borderColor: theme.colors.primary },
});

const BRAND: Record<
  string,
  { label: string; bg: string; fg: string; border?: string; glyph?: string; icon?: 'mail' | 'message-circle' }
> = {
  kakao: { label: '카카오', bg: '#FEE500', fg: '#191600', icon: 'message-circle' },
  google: { label: 'Google', bg: '#FFFFFF', fg: '#4285F4', border: '#DADCE0', glyph: 'G' },
  apple: { label: 'Apple', bg: '#000000', fg: '#FFFFFF', glyph: '' },
  email: { label: '이메일', bg: '#E5E8EB', fg: '#596579', icon: 'mail' },
};

/** Which account the user signed in with: a small brand-colored circle. */
export function ProviderBadge({ provider = 'email', size = 20 }: { provider?: string; size?: number }) {
  const b = BRAND[provider] ?? BRAND.email;
  // The Apple logo character only renders on Apple devices; elsewhere show a plain "A".
  const appleGlyph = Platform.OS === 'web' && !/Mac|iPhone|iPad/.test(navigator.userAgent) ? 'A' : '';
  return (
    <View
      accessibilityLabel={`${b.label}로 로그인`}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: b.bg,
        borderWidth: b.border ? 1 : 0,
        borderColor: b.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {b.icon ? (
        <Icon name={b.icon} size={size * 0.55} color={b.fg} />
      ) : (
        <Text style={{ color: b.fg, fontSize: size * 0.6, fontWeight: '800', lineHeight: size * 0.75 }}>
          {provider === 'apple' ? appleGlyph : b.glyph}
        </Text>
      )}
    </View>
  );
}
export const providerLabel = (provider?: string) => (BRAND[provider ?? 'email'] ?? BRAND.email).label;
