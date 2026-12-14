import { Text } from '@/components/AppText';
import ZigzagBackdrop from '@/components/ZigzagBackdrop';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';


/* The guest's welcome card: one bright colour with wide zigzag bands in a lighter tone
   of it (the W of the logo, repeated like the print on a market bag), and a drawing
   standing on a teal disc that runs off the edge. */

const NIGHT = '#0A3A44';
const AMBER = '#FFB300';
const BAND = '#FFC233';
const TEAL = '#00BCD4';

const HEIGHT = 184;

export default function HomeHero({ onExplore, width }: { onExplore: () => void; width: number }) {
  return (
    <View style={[styles.card, { width }]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <ZigzagBackdrop width={width} height={HEIGHT} band={BAND} />
        <View style={styles.disc} />
        <Image source={require('@/assets/icons/orders.png')} style={[{ width: 140, height: 140 }, styles.drawing]} />
      </View>

      <View style={styles.words}>
        <Text style={styles.title}>Made{'\n'}near you.</Text>
        <Text style={styles.line}>Hair, food, fashion{'\n'}and more.</Text>
        <TouchableOpacity onPress={onExplore} activeOpacity={0.88} style={styles.cta} accessibilityRole="button">
          <Text style={styles.ctaText}>Explore the map</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: HEIGHT, borderRadius: 24, overflow: 'hidden', backgroundColor: AMBER, marginBottom: 18 },
  disc: { position: 'absolute', right: -54, top: (HEIGHT - 180) / 2, width: 180, height: 180, borderRadius: 90, backgroundColor: TEAL },
  drawing: { position: 'absolute', right: 6, top: (HEIGHT - 140) / 2 },
  words: { position: 'absolute', left: 18, top: 0, bottom: 0, justifyContent: 'center' },
  title: { color: NIGHT, fontSize: 30, lineHeight: 32, fontWeight: '900', letterSpacing: -0.8 },
  line: { color: NIGHT, fontSize: 14, lineHeight: 19, fontWeight: '600', marginTop: 8 },
  cta: { alignSelf: 'flex-start', height: 38, paddingHorizontal: 16, borderRadius: 19, backgroundColor: NIGHT, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  ctaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
