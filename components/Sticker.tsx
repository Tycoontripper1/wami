import { STICKERS, StickerName } from '@/constants/Stickers';
import React from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';

/* One of Wami's illustrated icons, drawn at `size` points square. Still, never
   animated: it is decoration, so it is hidden from screen readers. */
export default function Sticker({ name, size = 120, style }: { name: StickerName; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={STICKERS[name]} style={{ width: size, height: size }} resizeMode="contain" />
    </View>
  );
}
