import ZigzagBackdrop from '@/components/ZigzagBackdrop';
import { Illo } from '@/constants/Illustration';
import { authService } from '@/services/authService';
import { setDontShowSuccessAgain } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { Ionicons } from '@/components/FlatIcon';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const STALL = require('@/assets/story/stall.png');

/**
 * Shown once after a sign-in: the creative marketplace opening for you. The
 * stall rises into place under the zigzag print, then the words arrive.
 */
export default function LoginSuccessScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const { width, height } = useWindowDimensions();
  const firstName = useAppSelector((s) => s.auth.user?.first_name)?.trim();

  const rise = useRef(new Animated.Value(0)).current;
  const words = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!live) return;
      if (reduce) {
        rise.setValue(1);
        words.setValue(1);
      } else {
        Animated.sequence([
          Animated.spring(rise, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }),
          Animated.timing(words, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]).start();
      }
      timer = setTimeout(handleContinue, 4500);
    });
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const handleContinue = async () => {
    dispatch(setDontShowSuccessAgain(true));
    await authService.setDontShowSuccess(true);
    router.replace('/(tabs)');
  };

  const stallW = Math.min(width * 0.7, 300);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ZigzagBackdrop width={width} height={height} band="#0D4452" />

      <View style={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.stage}>
          <View style={[styles.glow, { width: stallW * 1.1, height: stallW * 1.1, borderRadius: stallW * 0.55 }]} />
          <Animated.Image
            source={STALL}
            resizeMode="contain"
            accessibilityElementsHidden
            style={{
              width: stallW,
              height: stallW * 0.945,
              opacity: rise,
              transform: [
                { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) },
                { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) },
              ],
            }}
          />
        </View>

        <Animated.View style={[styles.words, { opacity: words, transform: [{ translateY: words.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>
          <Text style={styles.title}>{firstName ? `Welcome back, ${firstName}` : 'Welcome back'}</Text>
          <Text style={styles.subtitle}>
            Your chats, orders and saved creatives are right where you left them.
          </Text>
        </Animated.View>

        <Animated.View style={[styles.buttonWrap, { opacity: words }]}>
          <TouchableOpacity style={styles.button} onPress={handleContinue} activeOpacity={0.85}>
            <Text style={styles.buttonText}>Open Wami</Text>
            <Ionicons name="arrow-forward" size={18} color={Illo.ink} />
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Illo.tealNight },
  content: { flex: 1, paddingHorizontal: 24, alignItems: 'center' },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', backgroundColor: '#0F5463' },
  words: { alignItems: 'center', marginBottom: 28 },
  title: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', textAlign: 'center', lineHeight: 36 },
  subtitle: { fontSize: 16, lineHeight: 24, color: '#BFE3E9', textAlign: 'center', marginTop: 10, maxWidth: 320 },
  buttonWrap: { width: '100%' },
  button: {
    backgroundColor: Illo.teal,
    borderRadius: 12,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonText: { fontSize: 16, fontWeight: '800', color: Illo.ink },
});
