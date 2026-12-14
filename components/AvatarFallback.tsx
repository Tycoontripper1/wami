import { AVATARS, AVATAR_BACKGROUNDS, AvatarGender, avatarIndexes } from '@/constants/Avatars';
import React from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';

function hash(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * A Wami avatar for someone with no photo. The same seed (a name or id) always gives the
 * same character and colour, so a person looks the same everywhere. Pass `gender` when it is known so a man gets a man and a woman a woman. Drops into the place
 * of a round photo: pass the same size.
 */
export default function AvatarFallback({ seed, size, style, gender }: { seed?: string | number | null; size: number; style?: StyleProp<ViewStyle>; gender?: AvatarGender }) {
  const h = hash(String(seed ?? 'wami'));
  // when the person's gender is known, only characters of that gender are used
  const pool = gender ? avatarIndexes(gender) : AVATARS.map((_, i) => i);
  const src = AVATARS[pool[h % pool.length]];
  const bg = AVATAR_BACKGROUNDS[Math.floor(h / pool.length) % AVATAR_BACKGROUNDS.length];
  return (
    <View
      style={[{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: bg }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={src} style={{ width: size, height: size }} />
    </View>
  );
}
