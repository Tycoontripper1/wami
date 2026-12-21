import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, ImageSourcePropType, ImageStyle, Platform, StyleProp, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/* A drawing that moves only when it has something to tell you: a bell with unread
   notifications, a cart with items in it. It moves, rests, and moves again. Still
   when the phone asks for less motion. */

export type Move =
  | 'swing' // the bell
  | 'roll'; // the cart

const native = Platform.OS !== 'web';

type Frames = { x?: number[]; y?: number[]; r?: number[]; s?: number[] };
const AT = [0, 0.15, 0.35, 0.55, 0.75, 1];
const MOVES: Record<Move, Frames> = {
  swing: { r: [0, 18, -14, 9, -4, 0] },
  roll: { x: [0, -3, 4, -2, 1, 0], r: [0, -6, 5, -2, 0, 0] },
};

export default function LiveArt({
  source,
  style,
  move,
  on = true,
  delay = 0,
  every = 4200,
}: {
  source: ImageSourcePropType;
  style?: StyleProp<ImageStyle>;
  move: Move;
  on?: boolean;
  delay?: number;
  every?: number;
}) {
  const t = useRef(new Animated.Value(0)).current;
  const [still, setStill] = useState(true);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setStill)
      .catch(() => setStill(false));
  }, []);

  useEffect(() => {
    if (still || !on) {
      t.setValue(0);
      return;
    }
    let loop: Animated.CompositeAnimation | undefined;
    const start = setTimeout(() => {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(t, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: native }),
          Animated.delay(every),
          Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: native }),
        ])
      );
      loop.start();
    }, delay);
    return () => {
      clearTimeout(start);
      loop?.stop();
    };
  }, [still, on, delay, every, t]);

  const frames = MOVES[move];
  const along = (values: number[]) => t.interpolate({ inputRange: AT, outputRange: values });
  const transform: any[] = [];
  if (frames.x) transform.push({ translateX: along(frames.x) });
  if (frames.y) transform.push({ translateY: along(frames.y) });
  if (frames.r) transform.push({ rotate: t.interpolate({ inputRange: AT, outputRange: frames.r.map((d) => `${d}deg`) }) });
  if (frames.s) transform.push({ scale: along(frames.s) });

  return (
    <View>
      <Animated.View style={{ transform }}>
        <Image source={source} style={style} />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -3,
          right: -3,
          opacity: t.interpolate({ inputRange: [0, 0.2, 0.5, 0.8, 1], outputRange: [0, 0, 1, 0, 0] }),
          transform: [{ scale: t.interpolate({ inputRange: [0, 0.2, 0.55, 1], outputRange: [0.3, 0.3, 1.2, 0.4] }) }],
        }}
      >
        <Svg width={10} height={10} viewBox="0 0 10 10">
          <Path d="M5 0 L6.3 3.7 L10 5 L6.3 6.3 L5 10 L3.7 6.3 L0 5 L3.7 3.7 Z" fill="#FFB300" />
        </Svg>
      </Animated.View>
    </View>
  );
}
