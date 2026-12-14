import { Text } from '@/components/AppText';
import Scene, { BOOK, FIND, PAY } from '@/components/onboarding/Scene';
import { PAYMENTS_ENABLED } from '@/constants/Payments';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/* The opening slides: a clear drawn scene filling the top of the screen (a soft
   city behind, Wami's own drawings standing in it), then one heading and a line
   below on a clean page. Skip, the dots and Next sit together at the bottom; the
   last slide has one button. Only things that work today are promised. */

const NIGHT = '#0A3A44';
const TEAL = '#00BCD4';

const SLIDES = [
  {
    id: 'find',
    scene: FIND,
    title: 'Find creatives near you',
    body: 'Photographers, stylists, bakers and makers in your city. Browse their work, open the map and save your favourites.',
    accent: '#00BCD4',
    soon: undefined as string | undefined,
  },
  {
    id: 'book',
    scene: BOOK,
    title: 'Book a date or buy their work',
    body: 'Pick a slot, or put their products in your cart. Chat to agree the details before you pay.',
    accent: '#FFB300',
    soon: undefined as string | undefined,
  },
  {
    id: 'pay',
    scene: PAY,
    title: 'Pay safely, every time',
    body: 'Wami holds your payment until the work is done or your order arrives. Only then does it go to the creative.',
    accent: '#FF7A66',
    soon: (PAYMENTS_ENABLED ? undefined : 'Payments are coming soon') as string | undefined,
  },
];

export default function OnboardingDiscoverScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // The opening is always light: a bright scene on a clean white page, whatever the phone's setting.
  const isDark = false;
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<(typeof SLIDES)[number]>>(null);
  const rise = useRef(new Animated.Value(0)).current;
  const isLast = index === SLIDES.length - 1;

  const page = isDark ? '#0F1419' : '#FFFFFF';
  const text = isDark ? '#FFFFFF' : NIGHT;
  const sub = isDark ? '#B8C0C8' : '#4A5A62';
  const faint = isDark ? '#3A4550' : '#D5DBE0';

  // The drawings settle into place each time a slide arrives.
  useEffect(() => {
    rise.setValue(0);
    Animated.timing(rise, { toValue: 1, duration: 560, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [index, rise]);

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) setIndex(next);
  };
  const goTo = (next: number) => {
    listRef.current?.scrollToOffset({ offset: next * width, animated: true });
    setIndex(next);
  };
  const next = () => (isLast ? router.push('./onboarding-purpose' as any) : goTo(index + 1));

  const sceneH = Math.round(height * 0.6);

  return (
    <View style={[styles.container, { backgroundColor: page }]}>
      <StatusBar barStyle="dark-content" />

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={{ width, height, backgroundColor: page, overflow: 'hidden' }}>
            <Scene config={item.scene} width={width} height={sceneH} rise={rise} />
            <View style={styles.words}>
              {item.soon ? (
                <View style={[styles.soon, { backgroundColor: item.accent }]}>
                  <Text style={styles.soonText}>{item.soon}</Text>
                </View>
              ) : null}
              <Text style={[styles.title, { color: text }]}>{item.title}</Text>
              <Text style={[styles.body, { color: sub }]}>{item.body}</Text>
            </View>
          </View>
        )}
      />

      {/* the way on, together at the bottom */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]}>
        {isLast ? (
          <TouchableOpacity onPress={next} activeOpacity={0.9} style={[styles.start, { backgroundColor: SLIDES[index].accent }]} accessibilityRole="button">
            <Text style={styles.startText}>Get started</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.row}>
            <TouchableOpacity onPress={() => router.replace('./sign-in' as any)} hitSlop={12} accessibilityRole="button" style={styles.side}>
              <Text style={[styles.skip, { color: sub }]}>Skip</Text>
            </TouchableOpacity>

            <View style={styles.dots}>
              {SLIDES.map((s, i) => (
                <TouchableOpacity key={s.id} onPress={() => goTo(i)} hitSlop={10} accessibilityLabel={`Slide ${i + 1} of ${SLIDES.length}`}>
                  <View style={[styles.dot, { backgroundColor: i === index ? SLIDES[index].accent : faint }, i === index && styles.dotOn]} />
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity onPress={next} hitSlop={12} accessibilityRole="button" style={[styles.side, { alignItems: 'flex-end' }]}>
              <Text style={[styles.next, { color: isDark ? TEAL : NIGHT }]}>Next</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  words: { paddingHorizontal: 28, paddingTop: 26, alignItems: 'center' },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' },
  body: { fontSize: 16, lineHeight: 23, marginTop: 12, textAlign: 'center', maxWidth: 330 },
  soon: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, marginBottom: 12 },
  soonText: { color: NIGHT, fontSize: 12.5, fontWeight: '800' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 28 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52 },
  side: { width: 72 },
  skip: { fontSize: 16, fontWeight: '600' },
  next: { fontSize: 17, fontWeight: '800' },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotOn: { width: 24 },
  start: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  startText: { color: NIGHT, fontSize: 17, fontWeight: '800' },
});
