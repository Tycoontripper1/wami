import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, ImageSourcePropType, Platform, Pressable, StyleSheet, View } from 'react-native';

/* A delivered order: the parcel drops, rattles, opens, and what was in it pops
   out and gets ticked. Plays once; tap to see it again. */

const native = Platform.OS !== 'web';
const DURATION = 2400;
const OPEN_AT = 0.46;

export default function ParcelOpen({ item }: { item: ImageSourcePropType }) {
  const t = useRef(new Animated.Value(0)).current;
  const [still, setStill] = useState<boolean | null>(null);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setStill)
      .catch(() => setStill(false));
  }, []);

  const play = useCallback(() => {
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: DURATION, easing: Easing.linear, useNativeDriver: native }).start();
  }, [t]);

  useEffect(() => {
    if (still === null) return;
    if (still) t.setValue(1);
    else play();
  }, [still, play, t]);

  const at = (inputRange: number[], outputRange: number[]) => t.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const turn = t.interpolate({
    inputRange: [0.24, 0.29, 0.33, 0.37, 0.41, OPEN_AT],
    outputRange: ['0deg', '-6deg', '5deg', '-4deg', '2deg', '0deg'],
    extrapolate: 'clamp',
  });

  return (
    <Pressable onPress={still ? undefined : play} accessibilityRole="image" accessibilityLabel="Your parcel has arrived">
      <View style={styles.stage}>
        <View style={styles.shadow} />
        <Animated.View
          style={[
            styles.closed,
            {
              opacity: at([OPEN_AT - 0.001, OPEN_AT], [1, 0]),
              transform: [
                { translateY: at([0, 0.16, 0.2, 0.24], [-130, 0, -8, 0]) },
                { rotate: turn },
              ],
            },
          ]}
        >
          <Image source={require('@/assets/parcel/closed.png')} style={styles.fill} />
        </Animated.View>
        <Animated.View
          style={[
            styles.open,
            {
              opacity: at([OPEN_AT - 0.001, OPEN_AT], [0, 1]),
              transform: [{ scale: at([OPEN_AT, 0.51, 0.56], [1, 1.08, 1]) }],
            },
          ]}
        >
          <Image source={require('@/assets/parcel/open.png')} style={styles.fill} />
        </Animated.View>
        <Animated.View
          style={[
            styles.item,
            {
              opacity: at([0.49, 0.56], [0, 1]),
              transform: [
                { translateY: at([0.49, 0.66, 0.74], [56, -8, 0]) },
                { scale: at([0.49, 0.66, 0.74], [0.4, 1.12, 1]) },
                { rotate: t.interpolate({ inputRange: [0.49, 0.74], outputRange: ['0deg', '-8deg'], extrapolate: 'clamp' }) },
              ],
            },
          ]}
        >
          <Image source={item} style={styles.fill} />
        </Animated.View>
        <Animated.View
          style={[
            styles.tick,
            {
              opacity: at([0.76, 0.8], [0, 1]),
              transform: [{ scale: at([0.76, 0.86, 0.92], [0.2, 1.2, 1]) }],
            },
          ]}
        >
          <Image source={require('@/assets/parcel/tick.png')} style={styles.fill} />
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stage: { width: 180, height: 170, alignSelf: 'center' },
  fill: { width: '100%', height: '100%', resizeMode: 'contain' },
  shadow: { position: 'absolute', left: 48, bottom: 4, width: 84, height: 8, borderRadius: 42, backgroundColor: 'rgba(10,58,68,0.09)' },
  closed: { position: 'absolute', left: 42, bottom: 8, width: 96, height: 93 },
  open: { position: 'absolute', left: 28, bottom: 8, width: 124, height: 108 },
  item: { position: 'absolute', left: 57, top: 4, width: 66, height: 66 },
  tick: { position: 'absolute', right: 30, top: 52, width: 38, height: 38 },
});
