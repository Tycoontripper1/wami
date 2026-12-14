import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, View, useColorScheme } from 'react-native';

/* The picture on an empty, error or signed-out screen: one of Wami's own drawings
   on a soft round backdrop, in the same style as the icons. Decorative, so it is
   hidden from screen readers. */

export type IllustrationName =
  | 'town'
  | 'calendar'
  | 'chat'
  | 'bag'
  | 'bell'
  | 'heart'
  | 'offline'
  | 'search'
  | 'check'
  | 'goodbye'
  | 'coins';

const ART: Record<IllustrationName, number> = {
  town: require('@/assets/icons/city.png'),
  calendar: require('@/assets/steps/calendar.png'),
  chat: require('@/assets/story/chats.png'),
  bag: require('@/assets/icons/orders.png'),
  bell: require('@/assets/icons/notifications.png'),
  heart: require('@/assets/icons/saved.png'),
  offline: require('@/assets/illustrations/offline.png'),
  search: require('@/assets/illustrations/no-results.png'),
  check: require('@/assets/steps/medal.png'),
  goodbye: require('@/assets/icons/logout.png'),
  coins: require('@/assets/steps/coins.png'),
};

type Props = {
  name: IllustrationName;
  /** Width in px; height follows the 4:3 box. */
  width?: number;
  /** A soft round backdrop behind the drawing. Omit when it sits on a bold colour. */
  tint?: string;
  /** Use the standard soft backdrop for the current light/dark scheme. */
  soft?: boolean;
  /** Let the drawing float gently. Stays still under reduce-motion. */
  animated?: boolean;
};

export default function FlatIllustration({ name, width = 200, tint, soft, animated = false }: Props) {
  const isDark = useColorScheme() === 'dark';
  const backdrop = tint ?? (soft ? (isDark ? '#12333B' : '#E3F7FA') : undefined);
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) return;
    let live = true;
    let loop: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!live || reduce) return;
      const half = (toValue: number) =>
        // the web runs a native-driver loop only once, so it is driven from JS there
        Animated.timing(float, { toValue, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' });
      loop = Animated.loop(Animated.sequence([half(1), half(0)]));
      loop.start();
    });
    return () => {
      live = false;
      loop?.stop();
    };
  }, [animated, float]);

  const disc = Math.round(width * 0.667);
  const size = Math.min(Math.round(width * 0.56), 200);

  return (
    <View
      style={{ width, height: (width * 180) / 240, alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {backdrop ? <View style={{ position: 'absolute', width: disc, height: disc, borderRadius: disc / 2, backgroundColor: backdrop }} /> : null}
      <Animated.View style={{ transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }}>
        <Image source={ART[name]} style={{ width: size, height: size }} resizeMode="contain" />
      </Animated.View>
    </View>
  );
}
