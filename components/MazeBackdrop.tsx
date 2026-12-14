import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/* Wami's second pattern, beside the zigzag: angled panels, each one ringed inward
   in two tones, with gutters between them like cloth cut and pieced together.
   Stretches to fill its parent; pass the two tones of the card's own colour. */

type Point = [number, number];

const PANELS: Point[][] = [
  [[-20, -20], [128, -20], [92, 84], [-20, 126]],
  [[128, -20], [268, -20], [218, 108], [92, 84]],
  [[268, -20], [380, -20], [380, 128], [218, 108]],
  [[-20, 126], [92, 84], [156, 240], [-20, 240]],
  [[92, 84], [218, 108], [264, 240], [156, 240]],
  [[218, 108], [380, 128], [380, 240], [264, 240]],
];

// Shrink toward the middle: the bands come out wider on one side than the other,
// which keeps them from looking machine-ruled.
const ring = (panel: Point[], scale: number) => {
  const cx = panel.reduce((a, p) => a + p[0], 0) / panel.length;
  const cy = panel.reduce((a, p) => a + p[1], 0) / panel.length;
  return panel.map(([x, y], i) => `${i ? 'L' : 'M'}${(cx + (x - cx) * scale).toFixed(1)} ${(cy + (y - cy) * scale).toFixed(1)}`).join(' ') + 'Z';
};

const RINGS = [0.93, 0.68, 0.44, 0.2];

export default function MazeBackdrop({ base, band }: { base: string; band: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice">
        {PANELS.map((panel, p) =>
          RINGS.map((scale, i) => <Path key={`${p}-${i}`} d={ring(panel, scale)} fill={i % 2 ? base : band} />)
        )}
      </Svg>
    </View>
  );
}
