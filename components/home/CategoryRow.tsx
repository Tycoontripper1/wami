import { Text } from '@/components/AppText';
import Sticker from '@/components/Sticker';
import type { StickerName } from '@/constants/Stickers';
import { useCategories } from '@/hooks/useCategories';
import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, useColorScheme, View } from 'react-native';

/* A row of the kinds of work on Wami, each with its own small drawing. Tapping one
   filters the feed to it; tapping it again clears it. */

const DRAWING: Array<[RegExp, StickerName]> = [
  [/photo|video/i, 'camera'],
  [/hair|barb|braid/i, 'scissors'],
  [/food|cake|bak|cater/i, 'cake'],
  [/fashion|cloth|tailor|wear/i, 'shirt'],
  [/shoe|sneaker/i, 'shoe'],
  [/makeup|beauty|nail/i, 'lipstick'],
  [/event|plan/i, 'gift'],
  [/art|paint|design|draw/i, 'palette'],
  [/repair|plumb|tool|build/i, 'tools'],
  [/tech|laptop|web|software/i, 'laptop'],
];

const drawingFor = (name: string): StickerName => DRAWING.find(([re]) => re.test(name))?.[1] ?? 'stall';

export default function CategoryRow({ active, onPick }: { active: string | null; onPick: (name: string | null) => void }) {
  const isDark = useColorScheme() === 'dark';
  const categories = useCategories();
  const text = isDark ? '#FFFFFF' : '#0F1419';
  const tile = isDark ? '#22282D' : '#F4F7F8';

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.scroll}>
      {categories.map((c) => {
        const on = active === c.name;
        return (
          <TouchableOpacity
            key={c.id}
            onPress={() => onPick(on ? null : c.name)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={c.name}
            style={styles.item}
          >
            <View style={[styles.tile, { backgroundColor: tile }, on && styles.tileOn]}>
              <Sticker name={drawingFor(c.name)} size={46} />
            </View>
            <Text style={[styles.label, { color: text }, on && { fontWeight: '800' }]} numberOfLines={2}>
              {c.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -16, marginBottom: 12 },
  row: { paddingHorizontal: 16, gap: 14 },
  item: { alignItems: 'center', width: 80 },
  tile: { width: 66, height: 66, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  tileOn: { borderColor: '#00BCD4', backgroundColor: '#00BCD41A' },
  label: { fontSize: 12, lineHeight: 15, fontWeight: '600', marginTop: 6, textAlign: 'center' },
});
