import { Text } from '@/components/AppText';
import { Ionicons } from '@/components/FlatIcon';
import Colors from '@/constants/Colors';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, View } from 'react-native';
import { STEP_ART } from '@/constants/StepArt';
import type { StepKind } from '@/constants/StepArt';

/* A path of stages drawn as a route down the side, shared by orders and bookings.
   Each stage has its own drawing:
     done   on a soft teal tile, with a small tick on the corner
     now    lifted in a teal ring that keeps pulsing, with one plain sentence about
            what happens next and who has to do it
     later  faint, still to come
   The road between them is teal where it has been. The screens decide the stages
   and the sentences (they change with who is looking, because buyer and seller
   wait on different things). */

export type JourneyStep = {
  key: string;
  kind: StepKind;
  label: string;
  /** True once the stage has been reached. The last one reached is "now". */
  reached: boolean;
  /** What happens next, shown while this is the current stage. */
  now: string;
};

export type JourneyTheme = { text: string; sub: string; border: string };

const TEAL = Colors.light.primary;
const AMBER = '#FFB300';

/** A ring that swells and fades around the current step, so the eye lands on it. */
function Pulse() {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(t, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' })
    );
    loop.start();
    return () => loop.stop();
  }, [t]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.pulse,
        { opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }), transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }] },
      ]}
    />
  );
}

export default function Journey({ steps, theme, isDark = true }: { steps: JourneyStep[]; theme: JourneyTheme; isDark?: boolean }) {
  // Where it is now: the last stage reached (the first, if none is).
  let current = 0;
  steps.forEach((s, i) => {
    if (s.reached) current = i;
  });
  const finished = current === steps.length - 1 && steps[current].reached;

  const tile = isDark ? '#0F2F36' : '#E8FAFC';

  return (
    <View accessibilityRole="progressbar" accessibilityLabel={`${steps[current].label}. ${steps[current].now}`}>
      {steps.map((step, i) => {
        const done = step.reached && (i < current || finished);
        const isNow = i === current && !finished;
        const last = i === steps.length - 1;


        return (
          <View key={step.key} style={[styles.row, !last && { minHeight: isNow ? 62 : 44 }]}>
            <View style={styles.rail}>
              <View style={styles.tileWrap}>
                {isNow ? <Pulse /> : null}
                <View style={[styles.tile, (done || isNow) && { backgroundColor: tile }, isNow && { borderColor: TEAL }]}>
                  <Image source={STEP_ART[step.kind]} style={[styles.art, !done && !isNow && { opacity: 0.4 }]} />
                </View>
                {done ? (
                  <View style={styles.tick}>
                    <Ionicons name="checkmark" size={11} color="#0F1419" />
                  </View>
                ) : null}
              </View>
              {!last ? (
                <View style={[styles.road, { backgroundColor: done ? TEAL : theme.border }]} />
              ) : null}
            </View>
            <View style={[styles.text, !last && { paddingBottom: 8 }]}>
              <Text style={{ color: done || isNow ? theme.text : theme.sub, fontSize: 15, fontWeight: isNow ? '800' : done ? '600' : '500' }}>{step.label}</Text>
              {isNow ? (
                <View style={styles.noteRow}>
                  <View style={[styles.noteDot, { backgroundColor: AMBER }]} />
                  <Text style={{ color: theme.sub, fontSize: 13.5, lineHeight: 19, flex: 1 }}>{step.now}</Text>
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  rail: { width: 40, alignItems: 'center' },
  tileWrap: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  tile: { width: 36, height: 36, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  art: { width: 28, height: 28 },
  pulse: { position: 'absolute', width: 38, height: 38, borderRadius: 13, borderWidth: 2, borderColor: AMBER },
  tick: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 15,
    height: 15,
    borderRadius: 9,
    backgroundColor: TEAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  road: { width: 3, flex: 1, marginVertical: 2, borderRadius: 2 },
  text: { flex: 1, paddingLeft: 10, paddingTop: 8 },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 2 },
  noteDot: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
});
