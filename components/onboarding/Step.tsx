import { Text } from '@/components/AppText';
import Sticker from '@/components/onboarding/Sticker';
import { ONBOARDING_ART, OnboardingArtName } from '@/constants/OnboardingArt';
import React from 'react';
import { ActivityIndicator, Image, StatusBar, StyleSheet, TouchableOpacity, useColorScheme, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/* One sign-up question, in the same language as the opening slides: a big
   headline with a drawing standing in it, the answers below, and the way on at
   the bottom. No borders or panels. Light and dark. */

const NIGHT = '#0A3A44';
const TEAL = '#00BCD4';

export function useStepColors() {
  const isDark = useColorScheme() === 'dark';
  return {
    isDark,
    bg: isDark ? '#0B1417' : '#FFFFFF',
    tile: isDark ? '#152228' : '#F1F8F9',
    text: isDark ? '#FFFFFF' : NIGHT,
    sub: isDark ? '#A9B6BC' : '#5E6670',
    track: isDark ? '#22343B' : '#E1ECEE',
    button: isDark ? TEAL : NIGHT,
    buttonText: isDark ? NIGHT : '#FFFFFF',
  };
}

/** Words and drawing names, in reading order; lines break to suit the screen. */
export type HeadlinePart = string | { art: OnboardingArtName; tilt?: number };

type Props = {
  step: number;
  total?: number;
  headline: HeadlinePart[][];
  subtitle: string;
  children: React.ReactNode;
  onNext: () => void;
  nextLabel?: string;
  disabled?: boolean;
  loading?: boolean;
  onSkip: () => void;
  skipLabel?: string;
};

export default function Step({ step, total = 7, headline, subtitle, children, onNext, nextLabel = 'Next', disabled, loading, onSkip, skipLabel = 'Skip' }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const c = useStepColors();
  const type = Math.min(width * 0.092, height * 0.043, 40);
  let drawings = 0;
  const words: HeadlinePart[] = [];
  for (const part of headline.flat()) {
    if (typeof part === 'string') words.push(...part.split(' '));
    else words.push(part);
  }

  return (
    <View style={[styles.screen, { backgroundColor: c.bg, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }]}>
      <StatusBar barStyle={c.isDark ? 'light-content' : 'dark-content'} />

      <View style={styles.top}>
        <View style={styles.progress} accessibilityLabel={`Step ${step} of ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} style={[styles.segment, { backgroundColor: i < step ? c.text : c.track }]} />
          ))}
        </View>
        <TouchableOpacity onPress={onSkip} hitSlop={12} accessibilityRole="button">
          <Text style={[styles.skip, { color: c.sub }]}>{skipLabel}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.head}>
        {/* word by word, so the headline breaks where this screen needs it to */}
        <View style={[styles.line, { columnGap: type * 0.24 }]}>
          {words.map((part, p) =>
            typeof part === 'string' ? (
              <Text key={p} style={[styles.word, { color: c.text, fontSize: type, lineHeight: type * 1.35 }]}>
                {part}
              </Text>
            ) : (
              <Sticker
                key={p}
                source={ONBOARDING_ART[part.art].src}
                ratio={ONBOARDING_ART[part.art].ratio}
                size={type * 1.35}
                tilt={part.tilt}
                delay={150 + 130 * drawings++}
              />
            )
          )}
        </View>
        <Text style={[styles.subtitle, { color: c.sub }]}>{subtitle}</Text>
      </View>

      <View style={styles.body}>{children}</View>

      <TouchableOpacity
        onPress={onNext}
        disabled={disabled || loading}
        activeOpacity={0.88}
        accessibilityRole="button"
        style={[styles.button, { backgroundColor: c.button, opacity: disabled ? 0.35 : 1 }]}
      >
        {loading ? <ActivityIndicator color={c.buttonText} /> : <Text style={[styles.buttonText, { color: c.buttonText }]}>{nextLabel}</Text>}
      </TouchableOpacity>
    </View>
  );
}

/** One answer: a wide tile with its words on the left and its drawing on the right. Chosen, it turns teal. */
export function OptionTile({ art, title, subtitle, selected, onPress }: { art: OnboardingArtName; title: string; subtitle: string; selected: boolean; onPress: () => void }) {
  const c = useStepColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.option, { backgroundColor: selected ? TEAL : c.tile }]}
    >
      <View style={styles.optionWords}>
        <Text style={[styles.optionTitle, { color: selected ? NIGHT : c.text }]}>{title}</Text>
        <Text style={[styles.optionSub, { color: selected ? NIGHT : c.sub }]}>{subtitle}</Text>
      </View>
      <View style={[styles.optionArtBack, selected && styles.optionArtOn]}>
        <Image source={ONBOARDING_ART[art].src} style={styles.optionArt} resizeMode="contain" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, height: 36 },
  progress: { flex: 1, flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 5, borderRadius: 3 },
  skip: { fontSize: 15, fontWeight: '800' },
  head: { marginTop: 24, marginBottom: 20 },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  word: { fontWeight: '900', letterSpacing: -1 },
  subtitle: { fontSize: 15, lineHeight: 21, fontWeight: '600', marginTop: 8 },
  body: { flex: 1, marginBottom: 12 },
  button: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '800' },
  option: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, paddingLeft: 18, paddingRight: 12, paddingVertical: 12, marginBottom: 12, minHeight: 96 },
  optionWords: { flex: 1, paddingRight: 10 },
  optionTitle: { fontSize: 18, fontWeight: '900' },
  optionSub: { fontSize: 13.5, lineHeight: 18, fontWeight: '600', marginTop: 3 },
  optionArtBack: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  optionArtOn: { backgroundColor: '#FFFFFF' },
  optionArt: { width: 58, height: 58 },
});
