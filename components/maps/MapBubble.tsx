import { Text } from '@/components/AppText';
import Colors from '@/constants/Colors';
import { ICON_ART } from '@/constants/IconArt';
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

// A fixed-size map marker: a white round bubble with a drawing (or a photo) and a
// two-line label beside it. The size is fixed so `BUBBLE_ANCHOR` pins the
// circle's centre exactly on the coordinate.
export const BUBBLE_W = 200;
export const BUBBLE_H = 48;
export const BUBBLE_ANCHOR = { x: 24 / BUBBLE_W, y: 0.5 };

type Props = {
  title: string;
  subtitle?: string;
  /** A photo for the circle; the drawing shows when there is none. */
  image?: string;
  /** The drawing for a marker without a photo; the map pin by default. */
  art?: number;
  selected?: boolean;
  /** The ring around the selected bubble (a country's flag colour); brand blue by default. */
  tone?: { main: string; accent: string };
};

export default function MapBubble({ title, subtitle, image, art, selected, tone }: Props) {
  const main = tone?.main ?? Colors.light.primary;
  return (
    <View style={styles.wrap}>
      <View style={[styles.circle, selected && { borderWidth: 3, borderColor: main }]}>
        {image ? (
          <Image source={{ uri: image }} style={styles.photo} />
        ) : (
          <Image source={art ?? ICON_ART.pin} style={styles.art} />
        )}
      </View>
      <View style={styles.label}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: BUBBLE_W,
    height: BUBBLE_H,
    flexDirection: 'row',
    alignItems: 'center',
  },
  circle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F1419',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 5,
  },
  photo: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  art: { width: 34, height: 34 },
  label: {
    marginLeft: 6,
    maxWidth: BUBBLE_W - 56,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F1419',
  },
  subtitle: {
    fontSize: 11,
    color: '#5E6670',
  },
});
