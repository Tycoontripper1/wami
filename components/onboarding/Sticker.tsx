import React, { useEffect, useRef } from 'react';
import { Animated, ImageSourcePropType, Platform } from 'react-native';

const native = Platform.OS !== 'web';

/** A drawing standing inside a headline: it springs into place when shown. */
export default function Sticker({
  source,
  ratio,
  size,
  tilt = 0,
  delay = 0,
  show = true,
  still = false,
}: {
  source: ImageSourcePropType;
  ratio: number; // width / height
  size: number; // height
  tilt?: number;
  delay?: number;
  show?: boolean;
  still?: boolean;
}) {
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return pop.setValue(1);
    if (!show) return pop.setValue(0);
    const anim = Animated.spring(pop, { toValue: 1, delay, friction: 5, tension: 90, useNativeDriver: native });
    anim.start();
    return () => anim.stop();
  }, [show, still, delay, pop]);

  return (
    <Animated.Image
      source={source}
      resizeMode="contain"
      style={{
        height: size,
        width: size * ratio,
        transform: [{ scale: pop }, { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${tilt}deg`] }) }],
      }}
    />
  );
}
