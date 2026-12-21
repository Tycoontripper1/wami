import { Text } from '@/components/AppText';
import Sticker from '@/components/onboarding/Sticker';
import { PREVIEW_INTRO } from '@/constants/Features';
import { PAYMENTS_ENABLED } from '@/constants/Payments';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/* The opening slides. The headline is the artwork: big words with Wami's own
   drawings standing inside the sentence, popping into place as each slide
   arrives. No frames or panels; the page colour melts from one slide to the
   next. Light and dark. Only things that work today are promised. */

const NIGHT = '#0A3A44';
const TEAL = '#00BCD4';

const ART = {
  camera: { src: require('@/assets/welcome/w-camera.png'), ratio: 300 / 221 },
  cake: { src: require('@/assets/welcome/w-cake.png'), ratio: 300 / 299 },
  scissors: { src: require('@/assets/welcome/w-scissors.png'), ratio: 251 / 300 },
  mic: { src: require('@/assets/welcome/w-mic.png'), ratio: 155 / 300 },
  headphones: { src: require('@/assets/welcome/w-headphones.png'), ratio: 297 / 300 },
  calendar: { src: require('@/assets/welcome/w-calendar.png'), ratio: 300 / 233 },
  rider: { src: require('@/assets/welcome/w-rider.png'), ratio: 360 / 297 },
  wallet: { src: require('@/assets/welcome/w-wallet.png'), ratio: 300 / 263 },
  parcel: { src: require('@/assets/welcome/w-parcel.png'), ratio: 300 / 289 },
};

/** A line of the headline: words, and the names of drawings standing among them. */
type Part = string | { art: keyof typeof ART; tilt: number };

type Slide = { id: string; light: string; dark: string; lines: Part[][]; body: string; soon?: string };

const SLIDES: Slide[] = [
  {
    id: 'find',
    light: '#E3F8FB',
    dark: '#08191F',
    lines: [
      ['Find a', { art: 'camera', tilt: -8 }],
      ['photographer,'],
      ['a', { art: 'cake', tilt: 6 }, 'baker,'],
      ['a', { art: 'scissors', tilt: -12 }, 'tailor,'],
      ['a', { art: 'mic', tilt: 10 }, 'singer,'],
      ['a', { art: 'headphones', tilt: -6 }, 'DJ,'],
      ['near you.'],
    ],
    body: 'Or any other creative you can think of.',
  },
  {
    id: 'book',
    light: '#FFF2CC',
    dark: '#1D1808',
    lines: [['Book', { art: 'calendar', tilt: -7 }], ['their day,'], ['or get it', { art: 'rider', tilt: 0 }], ['delivered.']],
    body: 'Chat with them first. Shop their work any time.',
  },
  {
    id: 'pay',
    light: '#FFE7E1',
    dark: '#22110E',
    lines: [['Your', { art: 'wallet', tilt: -6 }], ['money waits'], ['until it', { art: 'parcel', tilt: 7 }], ['reaches you.']],
    body: 'Wami holds it until the job is done or your order arrives.',
    soon: PAYMENTS_ENABLED ? undefined : 'Payments are coming soon',
  },
];

export default function OnboardingDiscoverScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isDark = useColorScheme() === 'dark';
  const [index, setIndex] = useState(0);
  const [still, setStill] = useState(false);
  const scrollRef = useRef<any>(null); // Animated.ScrollView
  const x = useRef(new Animated.Value(0)).current;
  const [pageHeight, setPageHeight] = useState(0);
  const isLast = index === SLIDES.length - 1;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {});
  }, []);

  const at = SLIDES.map((_, i) => i * width);
  const color = x.interpolate({ inputRange: at, outputRange: SLIDES.map((s) => (isDark ? s.dark : s.light)), extrapolate: 'clamp' });
  const ink = isDark ? '#FFFFFF' : NIGHT;
  const sub = isDark ? '#A9B6BC' : '#4A5A62';

  // Sized so the longest word fits across, and the tallest headline fits down.
  const room = height - insets.top - insets.bottom - 250;
  const type = Math.min(width * 0.118, room / 11, 54);

  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { x } } }], {
    useNativeDriver: false, // the page colour follows the finger
    listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const i = Math.round(e.nativeEvent.contentOffset.x / width);
      setIndex(Math.min(Math.max(i, 0), SLIDES.length - 1));
    },
  });
  const next = () =>
    isLast ? router.push('./onboarding-purpose' as any) : scrollRef.current?.scrollTo({ x: (index + 1) * width, animated: true });

  return (
    <Animated.View style={[styles.container, { backgroundColor: color }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.replace((PREVIEW_INTRO ? '/' : './sign-in') as any)} hitSlop={12} accessibilityRole="button">
          <Text style={[styles.skip, { color: ink }]}>Skip</Text>
        </TouchableOpacity>
      </View>

      <Animated.ScrollView ref={scrollRef} onLayout={(e: any) => setPageHeight(e.nativeEvent.layout.height)} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16}>
        {SLIDES.map((s, i) => {
          let stickers = 0;
          return (
            <View key={s.id} style={[styles.page, { width, height: pageHeight || undefined }]}>
              <View accessible accessibilityRole="header" accessibilityLabel={s.lines.flat().filter((p) => typeof p === 'string').join(' ')}>
                {s.lines.map((line, l) => (
                  <View key={l} style={[styles.line, { height: type * 1.5, gap: type * 0.22 }]}>
                    {line.map((part, p) =>
                      typeof part === 'string' ? (
                        <Text key={p} style={[styles.word, { color: ink, fontSize: type, lineHeight: type * 1.2 }]}>
                          {part}
                        </Text>
                      ) : (
                        <Sticker key={p} source={ART[part.art].src} ratio={ART[part.art].ratio} tilt={part.tilt} size={type * 1.45} delay={120 + 130 * stickers++} show={index === i} still={still} />
                      )
                    )}
                  </View>
                ))}
              </View>
              <Text style={[styles.body, { color: sub }]}>{s.body}</Text>
              {s.soon ? (
                <View style={[styles.soon, { backgroundColor: isDark ? '#FF9C8C' : NIGHT }]}>
                  <Text style={[styles.soonText, { color: isDark ? NIGHT : '#FFFFFF' }]}>{s.soon}</Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </Animated.ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <Animated.View
              key={s.id}
              style={[
                styles.dot,
                {
                  backgroundColor: ink,
                  width: x.interpolate({ inputRange: [(i - 1) * width, i * width, (i + 1) * width], outputRange: [8, 28, 8], extrapolate: 'clamp' }),
                  opacity: x.interpolate({ inputRange: [(i - 1) * width, i * width, (i + 1) * width], outputRange: [0.2, 1, 0.2], extrapolate: 'clamp' }),
                },
              ]}
            />
          ))}
        </View>
        <TouchableOpacity onPress={next} activeOpacity={0.88} style={[styles.button, { backgroundColor: isDark ? TEAL : NIGHT }]} accessibilityRole="button">
          <Text style={[styles.buttonText, { color: isDark ? NIGHT : '#FFFFFF' }]}>{isLast ? 'Get started' : 'Next'}</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { alignItems: 'flex-end', paddingHorizontal: 24 },
  skip: { fontSize: 15, fontWeight: '800', paddingVertical: 8 },
  page: { paddingHorizontal: 24, justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center' },
  word: { fontWeight: '900', letterSpacing: -1.2 },
  body: { fontSize: 17, lineHeight: 24, fontWeight: '600', marginTop: 20, maxWidth: 320 },
  soon: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 14 },
  soonText: { fontSize: 12.5, fontWeight: '800' },
  footer: { paddingHorizontal: 24, paddingTop: 8, gap: 20 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { height: 8, borderRadius: 4 },
  button: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '800' },
});
