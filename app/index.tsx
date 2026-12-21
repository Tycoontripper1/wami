import { WAMILogo } from '@/components/logo';
import WorkWall from '@/components/welcome/WorkWall';
import { Brand } from '@/constants/Brand';
import { PREVIEW_INTRO } from '@/constants/Features';
import { authService } from '@/services/authService';
import { restoreSession } from '@/store/authSlice';
import { useNavigation, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, StatusBar, StyleSheet, TouchableOpacity, View, useColorScheme, useWindowDimensions } from 'react-native';
import { Text } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';

/**
 * The first screen. A moving wall of creatives' hands at work says what Wami is,
 * and a clean white sheet below holds the promise and the way in, with the Wami
 * mark sitting where the two meet.
 */

const NIGHT = '#0A3A44';
const TEAL = '#00BCD4';

// Preview mode opens the slides once per launch; coming back here afterwards shows the welcome.
let slidesShown = false;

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
      if (session) dispatch(restoreSession(session));
      if (PREVIEW_INTRO && !slidesShown && navigation.isFocused()) {
        slidesShown = true;
        router.replace('/(auth)/onboarding-discover' as any);
        return;
      }
      if (session) {
        // Only leave this screen when it is the one being shown. A deep link
        // (or notification) opens its target above this screen in the stack,
        // and redirecting from underneath would throw the user off the link.
        if (PREVIEW_INTRO && slidesShown) {
          setIsCheckingAuth(false);
        } else if (navigation.isFocused()) {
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

  return (
    <View style={[styles.container, { backgroundColor: NIGHT }]}>
      <StatusBar barStyle="light-content" />

      {/* runs under the sheet's rounded corners */}
      <View style={styles.wall}>
        <WorkWall height={height} />
        {isDark ? <View style={styles.dim} pointerEvents="none" /> : null}
      </View>
      <View style={styles.space} />

      <View style={[styles.panel, isDark && styles.panelDark, { paddingBottom: insets.bottom + 12, paddingTop: small ? 40 : 52 }]}>
        <View style={styles.mark}>
          <Image source={require('@/assets/images/wami-logo-white.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Wami" />
        </View>

        <Text style={[styles.title, small && styles.titleSmall, isDark && styles.inkDark]}>Everything made{'\n'}near you.</Text>
        <Text style={[styles.line, isDark && styles.subDark]}>Book creatives. Buy their work.</Text>

        <TouchableOpacity style={[styles.primary, isDark && styles.primaryDark]} onPress={() => router.push('/(auth)/sign-up-email')} activeOpacity={0.88} accessibilityRole="button">
          <Text style={[styles.primaryText, isDark && styles.primaryTextDark]}>Create an account</Text>
        </TouchableOpacity>
        <View style={styles.links}>
          <TouchableOpacity onPress={() => router.push('/(auth)/sign-in')} activeOpacity={0.7} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.linkText, isDark && styles.inkDark]}>Sign in</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.replace('/(tabs)' as any)} activeOpacity={0.7} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.linkText, isDark && styles.inkDark]}>Browse first</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { alignItems: 'center', justifyContent: 'center' },
  wall: { position: 'absolute', left: 0, right: 0, top: 0 },
  space: { flex: 1 },
  dim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(6, 20, 26, 0.38)' },
  panelDark: { backgroundColor: '#111A1E' },
  inkDark: { color: '#FFFFFF' },
  subDark: { color: '#A9B6BC' },
  primaryDark: { backgroundColor: TEAL },
  primaryTextDark: { color: NIGHT },
  panel: { paddingHorizontal: 24, backgroundColor: '#FFFFFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, alignItems: 'stretch' },
  mark: { position: 'absolute', top: -36, alignSelf: 'center', width: 72, height: 72, borderRadius: 36, backgroundColor: TEAL, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 64, height: 64 },
  title: { color: NIGHT, fontSize: 36, lineHeight: 40, fontWeight: '900', letterSpacing: -1.2, textAlign: 'center' },
  titleSmall: { fontSize: 30, lineHeight: 34 },
  line: { color: '#5E6670', fontSize: 16, lineHeight: 22, fontWeight: '600', textAlign: 'center', marginTop: 10, marginBottom: 24 },
  primary: { height: 48, borderRadius: 12, backgroundColor: NIGHT, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  links: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 18, paddingBottom: 4 },
  linkText: { color: NIGHT, fontSize: 15, fontWeight: '700' },
});
