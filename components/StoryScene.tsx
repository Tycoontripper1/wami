import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleProp, View, ViewStyle } from 'react-native';

/* The picture on a success or failure moment: one of Wami's own drawings that
   says what just happened (a stall opening, a parcel placed, a booking sent), in
   the same flat style as the icons. It pops into place once; failures give one
   small shake. Still under reduce-motion, and hidden from screen readers. */

const ART = {
  welcome: require('@/assets/story/s-welcome.png'),
  allset: require('@/assets/story/s-allset.png'),
  order: require('@/assets/story/s-order.png'),
  booking: require('@/assets/story/s-booking.png'),
  success: require('@/assets/story/s-success.png'),
  error: require('@/assets/story/s-error.png'),
  rated: require('@/assets/story/s-rated.png'),
  sent: require('@/assets/story/s-sent.png'),
  party: require('@/assets/story/s-party.png'),
};

export type StoryArt = keyof typeof ART;

type Props = {
  /** Picks the plain success or error drawing when `art` isn't given. */
  kind?: 'success' | 'error';
  /** The drawing for this particular moment. */
  art?: StoryArt;
  /** The drawing is a square 1.5 times this (the welcome map is wider, 2.5 times). */
  size?: number;
  style?: StyleProp<ViewStyle>;
};

const NATIVE = Platform.OS !== 'web';

export default function StoryScene({ kind = 'success', art, size = 120, style }: Props) {
  const name: StoryArt = art ?? kind;
  // The welcome map is a wide drawing; the rest are squares.
  const wide = name === 'welcome';
  const boxW = Math.round(size * (wide ? 2.5 : 1.5));
  const boxH = wide ? Math.round(boxW * 0.7) : boxW;
  const pop = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let live = true;
    pop.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!live) return;
      if (reduce) {
        pop.setValue(1);
        return;
      }
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: NATIVE }).start();
      if (name === 'error') {
        shake.setValue(0);
        Animated.sequence([
          Animated.delay(250),
          Animated.timing(shake, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: NATIVE }),
        ]).start();
      }
    });
    return () => {
      live = false;
    };
  }, [name, pop, shake]);

  return (
    <View
      style={[{ width: boxW, height: boxH, alignItems: 'center', justifyContent: 'center' }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.Image
        source={ART[name]}
        resizeMode="contain"
        style={{
          width: boxW,
          height: boxH,
          opacity: pop.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
          transform: [
            { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) },
            { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '0deg'] }) },
            { translateX: shake.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -7, 7, -5, 5, 0] }) },
          ],
        }}
      />
    </View>
  );
}
