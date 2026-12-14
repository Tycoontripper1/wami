import { STEP_ART } from '@/constants/StepArt';
import Colors from '@/constants/Colors';
import type { StepKind } from '@/components/order/StepIcon';
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

/* The whole trip in one line: every stage as its drawing, the road behind filled
   in, the stage it is at lifted, and what is still to come left faint. */
export default function JourneyTrail({ steps, index, rest, here }: { steps: StepKind[]; index: number; rest: string; here: string }) {
  return (
    <View style={styles.row} accessibilityLabel={`Step ${index + 1} of ${steps.length}`}>
      {steps.map((kind, i) => (
        <React.Fragment key={kind}>
          {i > 0 ? <View style={[styles.road, { backgroundColor: i <= index ? Colors.light.primary : rest }]} /> : null}
          <View style={[styles.stop, i === index && [styles.now, { backgroundColor: here }]]}>
            <Image source={STEP_ART[kind]} style={[i === index ? styles.artNow : styles.art, i > index && styles.ahead]} />
          </View>
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  stop: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  now: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: Colors.light.primary },
  art: { width: 26, height: 26 },
  artNow: { width: 32, height: 32 },
  ahead: { opacity: 0.4 },
  road: { flex: 1, height: 3, borderRadius: 2, marginHorizontal: 2 },
});
