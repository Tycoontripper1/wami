import { WAMILogo } from '@/components/logo';
import { Brand } from '@/constants/Brand';
import { authService } from '@/services/authService';
import { restoreSession } from '@/store/authSlice';
import { useNavigation, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, StatusBar, StyleSheet, TouchableOpacity, View, useColorScheme, useWindowDimensions } from 'react-native';
import { Text } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';

/**
 * The first screen. One picture says what Wami is: the app as a shelf stocked with what
 * creatives make, standing big on deep teal under the headline, with the way in below.
 * It is one screen on purpose; the tour of what the app does follows after sign-up.
 */

const NIGHT = '#0A3A44';
const TEAL = '#00BCD4';
const HAND = require('@/assets/illustrations/welcome-hand.png');
const HAND_RATIO = 1627 / 1000;

export default function WelcomeScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { width, height } = useWindowDimensions();
  const isDark = useColorScheme() === 'dark';
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      const session = await authService.restoreSession();
      if (session) {
        dispatch(restoreSession(session));
        // Only leave this screen when it is the one being shown. A deep link
        // (or notification) opens its target above this screen in the stack,
        // and redirecting from underneath would throw the user off the link.
        if (navigation.isFocused()) {
          router.replace('/(tabs)');
        }
      } else {
        setIsCheckingAuth(false);
      }
    };
    checkSession();
  }, []);

  // Show the brand splash while the saved session is being checked
  if (isCheckingAuth) {
    const loadingBg = isDark ? Brand.splash.dark : Brand.splash.light;
    return (
      <View style={[styles.container, styles.loadingContainer, { backgroundColor: loadingBg }]}>
        <StatusBar barStyle="light-content" />
        <WAMILogo size="large" variant="pin" color={Brand.white} cutoutColor={loadingBg} />
      </View>
    );
  }

  const small = height < 700;
  const artWidth = Math.min(width * (small ? 0.62 : 0.96), 440);
  const artHeight = artWidth * HAND_RATIO;

  return (
    <View style={[styles.container, { backgroundColor: TEAL }]}>
      <StatusBar barStyle="dark-content" />

      <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
        <View style={styles.copy}>
          <Text style={styles.title}>Everything made{'\n'}near you.</Text>
          {small ? null : <Text style={styles.line}>Book creatives. Buy their work.</Text>}
        </View>
        <Image source={require('@/assets/images/wami-logo-white.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Wami" />
      </View>

      {/* a hand holding the app, which is a shelf of what creatives make; the arm runs down behind the way in */}
      <View
        style={[styles.art, { paddingTop: insets.top + (small ? 100 : 136) }]}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Image source={HAND} style={{ width: artWidth, height: artHeight }} resizeMode="contain" />
      </View>

      <View style={[styles.panel, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity style={styles.primary} onPress={() => router.push('/(auth)/sign-up-email')} activeOpacity={0.88} accessibilityRole="button">
          <Text style={styles.primaryText}>Create an account</Text>
        </TouchableOpacity>
        <View style={styles.links}>
          <TouchableOpacity onPress={() => router.push('/(auth)/sign-in')} activeOpacity={0.7} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.linkText}>Sign in</Text>
          </TouchableOpacity>
          <Text style={styles.dot}>·</Text>
          <TouchableOpacity onPress={() => router.replace('/(tabs)' as any)} activeOpacity={0.7} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.linkText}>Browse first</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { alignItems: 'center', justifyContent: 'center' },
  top: { paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  copy: { flex: 1 },
  logo: { width: 56, height: 56, marginRight: -6, marginTop: -4 },
  title: { color: NIGHT, fontSize: 34, lineHeight: 38, fontWeight: '900', letterSpacing: -1 },
  line: { color: NIGHT, opacity: 0.8, fontSize: 15, lineHeight: 20, fontWeight: '600', marginTop: 8 },
  art: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center' },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, paddingTop: 20, backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  primary: { height: 48, borderRadius: 12, backgroundColor: NIGHT, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  links: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, paddingTop: 16 },
  linkText: { color: NIGHT, fontSize: 15, fontWeight: '700' },
  dot: { color: '#9AA5AE', fontSize: 15 },
});
