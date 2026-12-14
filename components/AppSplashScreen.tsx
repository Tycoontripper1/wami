import { Text } from '@/components/AppText';
import ChatBackdrop from '@/components/chat/ChatBackdrop';
import { useColorScheme } from '@/components/useColorScheme';
import { Brand } from '@/constants/Brand';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, StatusBar, StyleSheet, View } from 'react-native';

/* The opening screen. It starts exactly where the phone's own splash ends (the
   same Wami pin and wordmark, same size, same place) so there is no jump. Then
   the pin "finds you": two soft rings ping out from it like a location being
   found, the Wami pattern of pins and Ws rises faintly behind, and the promise
   appears underneath. When the app is ready, the mark lifts a little and the
   screen fades away. Reduce-motion skips the movement and just shows the mark. */

const MIN_SPLASH_MS = 1700;
const LOGO = 200; // the native splash draws wami-splash.png 200 wide (app.json)
// Where the pin's head sits inside that image, as a share of its size.
const PIN_X = 0.5;
const PIN_Y = 0.376;
const native = Platform.OS !== 'web';

type AppSplashScreenProps = {
  onReady: () => void;
};

export function AppSplashScreen({ onReady }: AppSplashScreenProps) {
  const isDark = useColorScheme() === 'dark';
  const backgroundColor = isDark ? Brand.splash.dark : Brand.splash.light;
  const [still, setStill] = useState(false);

  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const pattern = useRef(new Animated.Value(0)).current;
  const promise = useRef(new Animated.Value(0)).current;
  const leave = useRef(new Animated.Value(0)).current;

  const startedAt = useRef(Date.now());
  const called = useRef(false);

  // onReady must fire exactly once, whatever happens, or the app stays here.
  const finish = useCallback(() => {
    if (called.current) return;
    called.current = true;
    onReady();
  }, [onReady]);

  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => live && setStill(v))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (still) {
      pattern.setValue(1);
      promise.setValue(1);
      return;
    }
    const ping = (v: Animated.Value, delay: number) =>
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      ]);
    Animated.parallel([
      ping(ring1, 150),
      ping(ring2, 600),
      Animated.timing(pattern, { toValue: 1, duration: 1100, delay: 200, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.timing(promise, { toValue: 1, duration: 600, delay: 450, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
    ]).start();
  }, [still, ring1, ring2, pattern, promise]);

  // After the minimum time, lift the mark and fade out, then hand over.
  useEffect(() => {
    const wait = Math.max(0, MIN_SPLASH_MS - (Date.now() - startedAt.current));
    const timer = setTimeout(() => {
      Animated.timing(leave, { toValue: 1, duration: still ? 120 : 320, easing: Easing.in(Easing.quad), useNativeDriver: native }).start(() => finish());
    }, wait);
    // Fallback: some web drivers never report the end of an animation.
    const safety = setTimeout(finish, MIN_SPLASH_MS + 2500);
    return () => {
      clearTimeout(timer);
      clearTimeout(safety);
    };
  }, [leave, still, finish]);

  const ringStyle = (v: Animated.Value) => ({
    opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.45, 0] }),
    transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 3.2] }) }],
  });

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <StatusBar barStyle="light-content" />

      <Animated.View style={[StyleSheet.absoluteFill, { opacity: Animated.multiply(pattern, leave.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })) }]}>
        <ChatBackdrop isDark={isDark} color="#FFFFFF" opacity={isDark ? 0.05 : 0.12} />
      </Animated.View>

      <Animated.View
        style={{
          alignItems: 'center',
          opacity: leave.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ scale: leave.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
        }}
      >
        <View style={{ width: LOGO, height: LOGO }}>
          {/* the rings ping out from the pin's head, behind the mark */}
          {[ring1, ring2].map((v, i) => (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={[
                styles.ring,
                { left: LOGO * PIN_X - 40, top: LOGO * PIN_Y - 40, borderColor: isDark ? Brand.cyan : '#FFFFFF' },
                ringStyle(v),
              ]}
            />
          ))}
          <Image source={require('@/assets/images/wami-logo-white.png')} style={{ width: LOGO, height: LOGO }} resizeMode="contain" accessibilityLabel="Wami" />
        </View>

        <Animated.View
          style={{
            opacity: promise,
            transform: [{ translateY: promise.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
          }}
        >
          <Text style={styles.promise}>Find creatives near you</Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 80, height: 80, borderRadius: 40, borderWidth: 2 },
  promise: { color: '#FFFFFF', fontSize: 15, fontWeight: '600', letterSpacing: 0.2, opacity: 0.92, marginTop: -6 },
});
