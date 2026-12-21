import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, ImageSourcePropType, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';

/* A wall of creatives at work: three tilted columns of colour tiles, each with a
   pair of hands making something, drifting slowly past each other. The hands
   are placed against the tile edge their sleeves run off, so nothing floats
   cut in half. With reduce-motion on, the wall stands still. */

type Anchor = 'top' | 'bottom' | 'center';
type Tile = { art: ImageSourcePropType; ratio: number; anchor: Anchor; color: string };

const T: Record<string, Tile> = {
  photo: { art: require('@/assets/welcome/photo.png'), ratio: 900 / 829, anchor: 'bottom', color: '#8FE3EE' },
  hair: { art: require('@/assets/welcome/hair.png'), ratio: 781 / 900, anchor: 'top', color: '#FFC2D1' },
  sew: { art: require('@/assets/welcome/sew.png'), ratio: 900 / 706, anchor: 'center', color: '#FFD66B' },
  paint: { art: require('@/assets/welcome/paint.png'), ratio: 900 / 712, anchor: 'bottom', color: '#FFB4A6' },
  digital: { art: require('@/assets/welcome/digital.png'), ratio: 900 / 795, anchor: 'center', color: '#CFC3F7' },
  cake: { art: require('@/assets/welcome/cake.png'), ratio: 566 / 900, anchor: 'top', color: '#9FE0C5' },
  fix: { art: require('@/assets/welcome/fix.png'), ratio: 900 / 735, anchor: 'center', color: '#D9EB86' },
};

const COLUMNS: { tiles: Tile[]; up: boolean; seconds: number }[] = [
  { tiles: [T.hair, T.photo, T.paint], up: true, seconds: 40 },
  { tiles: [T.sew, T.cake, T.fix], up: false, seconds: 48 },
  { tiles: [T.digital, T.paint, T.hair], up: true, seconds: 44 },
];

const GAP = 12;
const native = Platform.OS !== 'web';

function Card({ tile, width }: { tile: Tile; width: number }) {
  const height = width * 1.18;
  const art =
    tile.anchor === 'top'
      ? { top: 0, height: height * 0.92, width: height * 0.92 * tile.ratio }
      : { width: width * (tile.anchor === 'bottom' ? 0.94 : 0.9), height: (width * (tile.anchor === 'bottom' ? 0.94 : 0.9)) / tile.ratio };
  const top = tile.anchor === 'top' ? 0 : tile.anchor === 'bottom' ? height - art.height : (height - art.height) / 2;
  return (
    <View style={[styles.card, { width, height, backgroundColor: tile.color }]}>
      <Image source={tile.art} style={{ position: 'absolute', top, left: (width - art.width) / 2, width: art.width, height: art.height }} resizeMode="contain" />
    </View>
  );
}

function Column({ tiles, up, seconds, width, still }: { tiles: Tile[]; up: boolean; seconds: number; width: number; still: boolean }) {
  const move = useRef(new Animated.Value(0)).current;
  const run = tiles.length * (width * 1.18 + GAP); // one full set, after which it repeats

  useEffect(() => {
    if (still) return;
    move.setValue(0);
    const loop = Animated.loop(Animated.timing(move, { toValue: 1, duration: seconds * 1000, easing: Easing.linear, useNativeDriver: native }));
    loop.start();
    return () => loop.stop();
  }, [move, seconds, still]);

  const translateY = move.interpolate({ inputRange: [0, 1], outputRange: up ? [0, -run] : [-run, 0] });
  return (
    <Animated.View style={{ width, gap: GAP, transform: [{ translateY }] }}>
      {[...tiles, ...tiles, ...tiles].map((tile, i) => (
        <Card key={i} tile={tile} width={width} />
      ))}
    </Animated.View>
  );
}

export default function WorkWall({ height }: { height: number }) {
  const { width } = useWindowDimensions();
  const [still, setStill] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {});
  }, []);

  const span = Math.min(width, 520) * 1.36; // wider than the screen, so the tilt leaves no corners bare
  const column = (span - GAP * 2) / 3;
  return (
    <View style={{ height, overflow: 'hidden' }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.wall, { width: span, left: (width - span) / 2, top: -column * 0.7, height: height + column * 2 }]}>
        {COLUMNS.map((c, i) => (
          <Column key={i} {...c} width={column} still={still} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wall: { position: 'absolute', flexDirection: 'row', gap: GAP, transform: [{ rotate: '-8deg' }] },
  card: { borderRadius: 22, overflow: 'hidden' },
});
