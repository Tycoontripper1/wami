import { Text } from '@/components/AppText';
import AvatarFallback from '@/components/AvatarFallback';
import type { ListingData } from '@/components/feed/FeedCards';
import { Ionicons } from '@/components/FlatIcon';
import ZigzagBackdrop from '@/components/ZigzagBackdrop';
import type { CreativeData } from '@/components/SwipeableCardStack';
import Colors from '@/constants/Colors';
import { categoryArt, ICON_ART } from '@/constants/IconArt';
import React from 'react';
import { Image, ImageSourcePropType, ScrollView, StyleSheet, TouchableOpacity, useColorScheme, useWindowDimensions, View } from 'react-native';

/* The pieces Home is stacked from: a heading with "See all", a creative's
   shelf, the two ways to discover, and a rail of things ready to buy. */

const TILE_HEIGHT = 132;

function useTone() {
  const isDark = useColorScheme() === 'dark';
  return {
    text: isDark ? '#FFFFFF' : '#0F1419',
    sub: isDark ? '#9AA5AD' : '#5E6670',
    card: isDark ? '#151515' : '#FFFFFF',
    border: isDark ? '#262626' : '#E6EAED',
    tile: isDark ? '#1F2326' : '#F3F6F7',
    plank: isDark ? '#14555F' : '#0A3A44',
    teal: isDark ? '#0F2F36' : '#D9F7FB',
    amber: isDark ? '#3A2E10' : '#FFF1CC',
    coral: isDark ? '#3B201C' : '#FFE3DE',
  };
}

export function SectionHead({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  const t = useTone();
  return (
    <View style={styles.head}>
      <Text style={[styles.headTitle, { color: t.text }]}>{title}</Text>
      {onSeeAll ? (
        <TouchableOpacity onPress={onSeeAll} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel={`See all: ${title}`}>
          <Text style={styles.link}>See all</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export interface Shelf {
  /** The offering that opens this creative's page. */
  item: CreativeData;
  works: ImageSourcePropType[];
  /** The cheapest thing they offer. */
  from?: number;
}

/** Gathers offerings by who made them: one shelf per creative, up to three pieces on it. */
export function toShelves(offerings: { item: CreativeData; price: number }[], limit = 6): Shelf[] {
  const byCreator = new Map<string, Shelf & { seen: Set<string> }>();
  offerings.forEach(({ item, price }) => {
    const key = item.creatorId ?? item.id;
    let shelf = byCreator.get(key);
    if (!shelf) byCreator.set(key, (shelf = { item, works: [], seen: new Set() }));
    if (price > 0 && (shelf.from === undefined || price < shelf.from)) shelf.from = price;
    const uri = (item.image as { uri?: string } | undefined)?.uri;
    // The same listing can arrive from both the feed and the shop.
    if (!uri || shelf.seen.has(uri) || shelf.works.length >= 3) return;
    shelf.seen.add(uri);
    shelf.works.push(item.image!);
  });
  // Everyone gets a shelf; the ones with more photos come first.
  return [...byCreator.values()]
    .sort((a, b) => b.works.length - a.works.length)
    .slice(0, limit);
}

/* How big the framed pieces are, and how they lean, by how many share the shelf. */
const PRINT = [0, 124, 112, 88];
const LEAN = ['-3deg', '2deg', '-2deg'];

export function ShelfCard({ shelf, width, index, onOpen }: { shelf: Shelf; width: number; index: number; onOpen: () => void }) {
  const t = useTone();
  const { item, works, from } = shelf;
  const name = item.creatorName || item.name;
  const meta = [item.role, item.distance || item.location].filter(Boolean).join(' · ');
  const wall = [t.teal, t.amber, t.coral][index % 3];
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onOpen} style={[styles.shelf, { width, backgroundColor: t.card, borderColor: t.border }]} accessibilityLabel={`See ${name}'s work`}>
      <View style={[styles.wall, { backgroundColor: wall }]}>
        {from !== undefined ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>from ₦{from.toLocaleString()}</Text>
          </View>
        ) : null}
        {works.length === 0 ? (
          // no photos yet: the drawing for their craft stands on the shelf
          <Image source={categoryArt(item.role)} style={styles.stand} />
        ) : null}
        {works.map((work, i) => (
          <View key={i} style={[styles.print, { transform: [{ rotate: LEAN[i] }] }]}>
            <Image source={work} style={{ width: PRINT[works.length], height: PRINT[works.length], borderRadius: 6 }} />
          </View>
        ))}
      </View>
      <View style={[styles.plank, { backgroundColor: t.plank }]} />
      <View style={styles.who}>
        <View style={[styles.faceRing, { backgroundColor: t.card }]}>
          {item.creatorImage ? <Image source={{ uri: item.creatorImage }} style={styles.face} /> : <AvatarFallback seed={name} size={52} />}
        </View>
        <View style={styles.about}>
          <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
            {name}
          </Text>
          <Text style={[styles.meta, { color: t.sub }]} numberOfLines={1}>
            {meta}
          </Text>
        </View>
        <View style={styles.view}>
          <Text style={styles.viewText}>View</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function DiscoverTiles({ onMap, onSwipe }: { onMap: () => void; onSwipe: () => void }) {
  const { width } = useWindowDimensions();
  const tileWidth = (width - 32 - 10) / 2;
  // Solid brand colour with the banner's zigzag, so they read as things to press.
  const tiles = [
    { title: 'Find on the map', sub: 'Who is around you', art: ICON_ART.map, bg: '#00BCD4', band: '#26C6DA', go: onMap },
    { title: 'Swipe to discover', sub: 'One at a time', art: ICON_ART.swipe, bg: '#FF7A66', band: '#FF8D7C', go: onSwipe },
  ];
  return (
    <View style={styles.tiles}>
      {tiles.map((tile) => (
        <TouchableOpacity key={tile.title} activeOpacity={0.85} onPress={tile.go} style={[styles.tile, { backgroundColor: tile.bg }]} accessibilityRole="button">
          <ZigzagBackdrop width={tileWidth} height={TILE_HEIGHT} band={tile.band} />
          {/* a white disc so the drawing stands out from the colour behind it */}
          <View style={styles.tileDisc}>
            <Image source={tile.art} style={styles.tileArt} />
          </View>
          <View style={styles.tileGo}>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </View>
          <Text style={styles.tileTitle}>{tile.title}</Text>
          <Text style={styles.tileSub}>{tile.sub}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function ProductRail({ items, onOpen }: { items: ListingData[]; onOpen: (id: string) => void }) {
  const t = useTone();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.rail}>
      {items.map((p) => (
        <TouchableOpacity key={p.id} style={styles.product} activeOpacity={0.85} onPress={() => onOpen(p.id)}>
          {p.image ? (
            <Image source={{ uri: p.image }} style={[styles.productImage, { backgroundColor: t.tile }]} />
          ) : (
            <View style={[styles.productImage, styles.empty, { backgroundColor: t.tile }]}>
              <Ionicons name="image-outline" size={28} color={t.sub} />
            </View>
          )}
          <Text style={[styles.productName, { color: t.text }]} numberOfLines={1}>
            {p.name}
          </Text>
          <Text style={[styles.price, { color: t.text }]}>₦{p.price.toLocaleString()}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 10 },
  headTitle: { fontSize: 18, fontWeight: '800' },
  link: { fontSize: 14, fontWeight: '700', color: Colors.light.primaryDeep },

  shelf: { borderWidth: 1, borderRadius: 20, overflow: 'hidden' },
  wall: { height: 168, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 10, paddingBottom: 3 },
  print: { padding: 5, borderRadius: 10, backgroundColor: '#FFFFFF', shadowColor: '#0F1419', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  tag: { position: 'absolute', top: 10, right: 10, zIndex: 1, backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 },
  tagText: { fontSize: 12, fontWeight: '800', color: '#0F1419' },
  stand: { width: 112, height: 112, marginBottom: 6 },
  plank: { height: 10 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 12 },
  // the face rests up on the shelf's edge
  faceRing: { marginTop: -20, padding: 3, borderRadius: 30 },
  face: { width: 52, height: 52, borderRadius: 26 },
  about: { flex: 1, paddingTop: 10 },
  name: { fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 13, marginTop: 1 },
  view: { marginTop: 10, backgroundColor: Colors.light.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 9 },
  viewText: { fontSize: 14, fontWeight: '700', color: '#0F1419' },

  tiles: { flexDirection: 'row', gap: 10, marginTop: 12 },
  tile: { flex: 1, height: TILE_HEIGHT, borderRadius: 18, padding: 12, justifyContent: 'flex-end', overflow: 'hidden' },
  tileDisc: { position: 'absolute', top: 10, left: 10, width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }] },
  tileArt: { width: 46, height: 46 },
  tileGo: { position: 'absolute', top: 12, right: 12, width: 30, height: 30, borderRadius: 15, backgroundColor: '#0A3A44', alignItems: 'center', justifyContent: 'center' },
  tileTitle: { fontSize: 15, fontWeight: '800', color: '#0F1419' },
  tileSub: { fontSize: 12, marginTop: 1, color: '#0F1419' },

  bleed: { marginHorizontal: -16 },
  rail: { paddingHorizontal: 16, gap: 12 },
  product: { width: 140 },
  productImage: { width: 140, height: 140, borderRadius: 14 },
  empty: { alignItems: 'center', justifyContent: 'center' },
  productName: { fontSize: 14, marginTop: 6 },
  price: { fontSize: 15, fontWeight: '800', marginTop: 1 },
});
