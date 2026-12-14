import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/* Wide zigzag bands in a lighter tone of the card's own colour: the W of the logo,
   repeated like the print on a market bag. Fills its parent; pass the band colour. */

const STEP = 30; // half a zig, across
const RISE = 18; // how far each zig climbs
const GAP = 34; // from one band to the next

export default function ZigzagBackdrop({ width, height, band }: { width: number; height: number; band: string }) {
  const points = Math.ceil(width / STEP) + 2;
  const bands = Math.ceil(height / GAP) + 2;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height}>
        {Array.from({ length: bands }, (_, b) => (
          <Path
            key={b}
            d={Array.from({ length: points }, (_, i) => `${i ? 'L' : 'M'}${(i - 1) * STEP} ${b * GAP - (i % 2) * RISE}`).join(' ')}
            stroke={band}
            strokeWidth={14}
            fill="none"
          />
        ))}
      </Svg>
    </View>
  );
}
