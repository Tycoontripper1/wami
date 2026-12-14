import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

/* Wami's pattern, behind the chat: the pin with the W inside (as in the logo)
   and the W zigzag on its own, alternating on a checkerboard and tilted a
   little, so the whole surface is evenly covered and repeats without seams.
   Brand teal at about a tenth strength: seen once in a while, it says "Wami".
   Decorative only. */

const TILE = 120;
const PATHS = [
  'M30 48 C25 39 17 33 17 24 A13 13 0 1 1 43 24 C43 33 35 39 30 48 Z',
  'M23 21 L26.5 28 L30 22.5 L33.5 28 L37 21',
  'M74 22 L82 38 L90 26 L98 38 L106 22',
  'M14 82 L22 98 L30 86 L38 98 L46 82',
  'M90 108 C85 99 77 93 77 84 A13 13 0 1 1 103 84 C103 93 95 99 90 108 Z',
  'M83 81 L86.5 88 L90 82.5 L93.5 88 L97 81',
];

export default function ChatBackdrop({ isDark, color, opacity: strength }: { isDark: boolean; color?: string; opacity?: number }) {
  const stroke = color ?? (isDark ? '#00BCD4' : '#00838F');
  const opacity = strength ?? (isDark ? 0.11 : 0.09);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="wamiChatPattern" width={TILE} height={TILE} patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
            {PATHS.map((d, i) => (
              <Path key={i} d={d} fill="none" stroke={stroke} strokeOpacity={opacity} strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round" />
            ))}
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#wamiChatPattern)" />
      </Svg>
    </View>
  );
}
