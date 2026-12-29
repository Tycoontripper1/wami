import { Ionicons } from '@/components/FlatIcon';
import InstagramConnectCard from '@/components/InstagramConnectCard';
import ZigzagBackdrop from '@/components/ZigzagBackdrop';
import { Illo } from '@/constants/Illustration';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Image, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View, useColorScheme, useWindowDimensions } from 'react-native';
import { Text } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const CAKE = require('@/assets/illustrations/cake.png');
const CAMERA = require('@/assets/icons/instagram.png');
const STEP_ICONS = {
  connect: require('@/assets/icons/instagram.png'),
  import: require('@/assets/illustrations/parcel.png'),
  price: require('@/assets/illustrations/coins.png'),
};

const STEPS = [
  { icon: STEP_ICONS.connect, title: 'Connect your account', body: 'A business or creator account, through Instagram’s own sign-in.' },
  { icon: STEP_ICONS.import, title: 'We bring your posts in', body: 'Each post becomes a draft listing, with its photos and caption.' },
  { icon: STEP_ICONS.price, title: 'You set the price', body: 'Edit, remove what you don’t want to sell, and publish.' },
];

/**
 * After sign-up, for people who say they are creatives: connect Instagram with
 * the backend's real OAuth flow, or skip and go straight in.
 */
export default function ConnectInstagramScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromProfile = from === 'profile';
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const { width } = useWindowDimensions();
  const [heroHeight, setHeroHeight] = React.useState(0);

  const theme = {
    background: isDark ? '#000' : '#FFFFFF',
    text: isDark ? '#FFFFFF' : '#0F1419',
    sub: isDark ? '#B8C0C8' : '#4A545E',
    tile: isDark ? '#14181D' : '#EAF9FB',
  };

  // From the profile menu: just go back. From sign-up: carry on into the app.
  const goHome = () => (fromProfile ? router.back() : router.replace('/(tabs)'));

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle="light-content" />

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        {/* A post becomes a listing */}
        <View
          style={[styles.hero, { paddingTop: insets.top + 28 }]}
          onLayout={(e) => setHeroHeight(e.nativeEvent.layout.height)}
        >
          {heroHeight > 0 ? <ZigzagBackdrop width={width} height={heroHeight} band="#0F4A57" /> : null}
          <View style={styles.pair}>
            <View style={[styles.card, styles.postCard]}>
              <View style={[styles.photo, { backgroundColor: Illo.cloud }]}>
                <Image source={CAKE} style={styles.photoArt} resizeMode="contain" />
              </View>
              <View style={styles.postRow}>
                <Ionicons name="heart" size={16} color={Illo.coral} />
                <View style={styles.bar} />
              </View>
              <View style={[styles.bar, { width: '80%', marginTop: 6 }]} />
              <Image source={CAMERA} style={styles.badge} resizeMode="contain" />
            </View>

            <View style={styles.arrow}>
              <Ionicons name="arrow-forward" size={20} color={Illo.ink} />
            </View>

            <View style={[styles.card, styles.listCard]}>
              <View style={[styles.photo, { backgroundColor: '#BDF1F7' }]}>
                <Image source={CAKE} style={styles.photoArt} resizeMode="contain" />
              </View>
              <Text style={styles.listName}>Celebration cake</Text>
              <View style={styles.listFoot}>
                <Text style={styles.listPrice}>₦25,000</Text>
                <View style={styles.bookPill}>
                  <Text style={styles.bookText}>Book</Text>
                </View>
              </View>
            </View>
          </View>

          <Text style={styles.title}>Turn your posts into listings</Text>
          <Text style={styles.subtitle}>
            Connect Instagram and the work you already share becomes a shop people can book and buy from.
          </Text>
        </View>

        <View style={styles.body}>
          <View style={styles.steps}>
            {STEPS.map((step) => (
              <View key={step.title} style={styles.step}>
                <View style={[styles.stepIcon, { backgroundColor: theme.tile }]}>
                  <Image source={step.icon} style={styles.stepArt} resizeMode="contain" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepTitle, { color: theme.text }]}>{step.title}</Text>
                  <Text style={[styles.stepBody, { color: theme.sub }]}>{step.body}</Text>
                </View>
              </View>
            ))}
          </View>

          <InstagramConnectCard onBecomeCreative={() => router.push('/(auth)/creative-categories' as any)} />
          <Text style={[styles.note, { color: theme.sub }]}>
            You approve access on Instagram’s own page, and you can disconnect any time.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16, backgroundColor: theme.background }]}>
        <TouchableOpacity style={[styles.continue, isDark && { backgroundColor: '#FFFFFF' }]} onPress={goHome} activeOpacity={0.85}>
          <Text style={[styles.continueText, isDark && { color: Illo.ink }]}>{fromProfile ? 'Done' : 'Continue'}</Text>
        </TouchableOpacity>
        {fromProfile ? null : (
          <TouchableOpacity onPress={goHome} style={styles.skip}>
            <Text style={[styles.skipText, { color: theme.sub }]}>Skip for now</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.22,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 8 },
  elevation: 8,
} as const;

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    backgroundColor: Illo.tealNight,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
    paddingHorizontal: 24,
    paddingBottom: 30,
  },
  pair: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  card: { width: 138, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 8, ...shadow },
  postCard: { transform: [{ rotate: '-5deg' }], marginRight: -8 },
  listCard: { transform: [{ rotate: '4deg' }], marginLeft: -8 },
  photo: { height: 104, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  photoArt: { width: 84, height: 84 },
  postRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  bar: { height: 6, borderRadius: 3, backgroundColor: '#E3E8EC', flex: 1 },
  badge: { position: 'absolute', width: 40, height: 40, top: -16, left: -14 },
  arrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Illo.amber,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    ...shadow,
  },
  listName: { fontSize: 13, fontWeight: '700', color: Illo.ink, marginTop: 8 },
  listFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  listPrice: { fontSize: 14, fontWeight: '800', color: Illo.tealDeep },
  bookPill: { backgroundColor: Illo.teal, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  bookText: { fontSize: 12, fontWeight: '800', color: Illo.ink },
  title: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', lineHeight: 34 },
  subtitle: { fontSize: 15, lineHeight: 22, color: '#BFE3E9', marginTop: 8 },
  body: { paddingHorizontal: 24, paddingTop: 24, gap: 20 },
  steps: { gap: 16 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepArt: { width: 40, height: 40 },
  stepTitle: { fontSize: 16, fontWeight: '700' },
  stepBody: { fontSize: 14, lineHeight: 20, marginTop: 2 },
  note: { fontSize: 13, lineHeight: 19, textAlign: 'center' },
  footer: { paddingHorizontal: 24, paddingTop: 8, gap: 2 },
  continue: { backgroundColor: Illo.ink, borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  continueText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  skip: { alignItems: 'center', paddingVertical: 10 },
  skipText: { fontSize: 15, fontWeight: '600' },
});
