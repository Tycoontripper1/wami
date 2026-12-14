import { Text } from '@/components/AppText';
import { Ionicons } from '@/components/FlatIcon';
import ZigzagBackdrop from '@/components/ZigzagBackdrop';
import Colors from '@/constants/Colors';
import { categoryArt } from '@/constants/IconArt';
import type { CartLine } from '@/services/api/ordersService';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

/* One thing in the cart: the item framed on the zigzag, and beside it what it
   costs. A negotiated price is shown in green, the listed one struck through. */

const WALL = 84;
const naira = (n: number) => `₦${n.toLocaleString()}`;
const DEAL = '#1F9D73';

export default function CartTicket({
  line,
  busy,
  isDark,
  onQuantity,
  onRemove,
}: {
  line: CartLine;
  busy: boolean;
  isDark: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const t = {
    card: isDark ? '#1A1A1A' : '#FFFFFF',
    text: isDark ? '#FFFFFF' : '#0F1419',
    sub: isDark ? '#9AA5AD' : '#5E6670',
    chip: isDark ? '#262628' : '#F5F7F8',
  };

  const agreed = line.listedPrice !== undefined;

  return (
    <View style={[styles.ticket, { backgroundColor: t.card }]}>
      <View style={styles.wall}>
        <ZigzagBackdrop width={WALL} height={140} band="#FFC233" />
        <View style={styles.print}>
          {line.image ? (
            <Image source={{ uri: line.image }} style={styles.photo} />
          ) : (
            <View style={[styles.photo, styles.noPhoto]}>
              <Image source={categoryArt(line.name)} style={styles.drawing} />
            </View>
          )}
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>{line.name}</Text>
          <TouchableOpacity onPress={onRemove} style={styles.remove} accessibilityLabel={`Remove ${line.name}`} hitSlop={10}>
            <Ionicons name="trash" size={18} color="#E5533F" />
          </TouchableOpacity>
        </View>
        <Text style={[styles.each, { color: agreed ? DEAL : t.sub }]} numberOfLines={1}>
          {agreed ? `Your price ${naira(line.price)}` : `${naira(line.price)} each`}
          {agreed ? <Text style={[styles.was, { color: t.sub }]}>  {naira(line.listedPrice!)}</Text> : null}
        </Text>
        <View style={[styles.row, { marginTop: 6 }]}>
          <View style={[styles.stepper, { backgroundColor: t.chip }]}>
            <TouchableOpacity style={[styles.step, line.quantity <= 1 && { opacity: 0.35 }]} onPress={() => onQuantity(line.quantity - 1)} disabled={line.quantity <= 1 || busy} accessibilityLabel="Fewer" hitSlop={6}>
              <Ionicons name="remove" size={16} color={t.text} />
            </TouchableOpacity>
            <Text style={[styles.qty, { color: t.text }]}>{line.quantity}</Text>
            <TouchableOpacity style={[styles.step, styles.more]} onPress={() => onQuantity(line.quantity + 1)} disabled={busy} accessibilityLabel="More" hitSlop={6}>
              <Ionicons name="add" size={16} color="#0F1419" />
            </TouchableOpacity>
          </View>
          <Text style={[styles.total, { color: t.text }, busy && { opacity: 0.4 }]}>{naira(line.price * line.quantity)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: { flexDirection: 'row', borderRadius: 16, shadowColor: '#0F1419', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  wall: { width: WALL, borderTopLeftRadius: 16, borderBottomLeftRadius: 16, overflow: 'hidden', backgroundColor: '#FFB300', alignItems: 'center', justifyContent: 'center' },
  print: { padding: 3, borderRadius: 9, backgroundColor: '#FFFFFF', transform: [{ rotate: '-4deg' }], shadowColor: '#0F1419', shadowOpacity: 0.22, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  photo: { width: 54, height: 54, borderRadius: 6 },
  noPhoto: { backgroundColor: '#E8FAFC', alignItems: 'center', justifyContent: 'center' },
  drawing: { width: 38, height: 38 },
  body: { flex: 1, paddingVertical: 10, paddingRight: 12, paddingLeft: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { flex: 1, fontSize: 15, fontWeight: '800' },
  remove: { width: 26, height: 22, alignItems: 'flex-end', justifyContent: 'center' },
  each: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  was: { textDecorationLine: 'line-through', fontWeight: '500' },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, padding: 2, gap: 4 },
  step: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  more: { backgroundColor: Colors.light.primary },
  qty: { fontSize: 14, fontWeight: '800', minWidth: 18, textAlign: 'center' },
  total: { fontSize: 17, fontWeight: '900' },
});
