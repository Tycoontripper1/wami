import { Text } from '@/components/AppText';
import StoryScene from '@/components/StoryScene';
import ZigzagBackdrop from '@/components/ZigzagBackdrop';
import Colors from '@/constants/Colors';
import { categoryArt } from '@/constants/IconArt';
import { STEP_ART } from '@/constants/StepArt';
import { getOrderById, toAmount } from '@/services/api/ordersService';
import { absoluteUrl } from '@/utils/mediaUrl';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TICKET = 92;

// Where the order is now (the first) and what comes after.
const STEPS = [
  { art: STEP_ART.coins, text: 'Paid' },
  { art: STEP_ART.box, text: 'Packing' },
  { art: STEP_ART.van, text: 'On the way' },
  { art: STEP_ART.house, text: 'With you' },
];

export default function CheckoutSuccessScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const isDark = useColorScheme() === 'dark';
  const params = useLocalSearchParams<{ orderId?: string; trackingNumber?: string }>();
  const orderId = String(params.orderId ?? '');

  // What was paid for. The screen stands without it if the order cannot be read.
  const [order, setOrder] = useState<{ total: number; name: string; more: number; image?: string } | null>(null);
  useEffect(() => {
    let live = true;
    if (!orderId) return;
    getOrderById(orderId)
      .then((o) => {
        const first = o.items?.[0];
        if (!live) return;
        setOrder({
          total: toAmount(o.total),
          name: first?.product?.title ?? 'Your order',
          more: Math.max((o.items?.length ?? 1) - 1, 0),
          image: absoluteUrl(first?.product?.thumbnail_url || first?.product?.media_url),
        });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [orderId]);

  const t = {
    bg: isDark ? '#000000' : '#FFFFFF',
    card: isDark ? '#1A1A1A' : '#F5F7F8',
    text: isDark ? '#FFFFFF' : '#0F1419',
    sub: isDark ? '#9AA5AD' : '#5E6670',
  };

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <StoryScene art="order" size={130} />

        <Text style={[styles.title, { color: t.text }]}>Payment received</Text>
        <Text style={[styles.subtitle, { color: t.sub }]}>Wami holds your money until your order arrives.</Text>

        {/* The same ticket as in the cart: what you bought, on the zigzag */}
        <View style={[styles.ticket, { backgroundColor: t.card }]}>
          <View style={styles.wall}>
            <ZigzagBackdrop width={TICKET} height={TICKET + 8} band="#FFC233" />
            <View style={styles.print}>
              {order?.image ? (
                <Image source={{ uri: order.image }} style={styles.photo} />
              ) : (
                <View style={[styles.photo, styles.noPhoto]}>
                  <Image source={order ? categoryArt(order.name) : STEP_ART.receipt} style={styles.drawing} />
                </View>
              )}
            </View>
          </View>
          <View style={styles.ticketBody}>
            <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
              {order ? `${order.name}${order.more ? ` +${order.more} more` : ''}` : 'Your order'}
            </Text>
            <Text style={[styles.number, { color: t.sub }]}>Order {params.trackingNumber}</Text>
            {order && order.total > 0 ? (
              <Text style={[styles.total, { color: t.text }]}>₦{order.total.toLocaleString()}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.steps}>
          {STEPS.map((step, i) => (
            <View key={step.text} style={styles.step}>
              <View style={[styles.stepTile, { backgroundColor: i === 0 ? (isDark ? '#12343A' : '#E3F7FA') : t.card }]}>
                <Image source={step.art} style={[styles.stepArt, i > 0 && styles.later]} />
              </View>
              <Text style={[styles.stepText, { color: i === 0 ? t.text : t.sub }]}>{step.text}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 8 }]}>
        <TouchableOpacity style={styles.primary} onPress={() => router.replace(`/order-tracking/${orderId}`)}>
          <Text style={styles.primaryText}>Track my order</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.link} onPress={() => router.replace('/(tabs)')}>
          <Text style={[styles.linkText, { color: t.sub }]}>Continue shopping</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 24 },
  title: { fontSize: 26, fontWeight: '900', marginTop: 8, textAlign: 'center' },
  subtitle: { fontSize: 15, textAlign: 'center', lineHeight: 21, marginTop: 6, marginBottom: 24 },
  ticket: { alignSelf: 'stretch', flexDirection: 'row', borderRadius: 18, overflow: 'hidden', minHeight: TICKET + 8 },
  wall: { width: TICKET, overflow: 'hidden', backgroundColor: '#FFB300', alignItems: 'center', justifyContent: 'center' },
  print: { position: 'absolute', padding: 3, borderRadius: 10, backgroundColor: '#FFFFFF', transform: [{ rotate: '-5deg' }], shadowColor: '#0F1419', shadowOpacity: 0.22, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  photo: { width: 58, height: 58, borderRadius: 7 },
  noPhoto: { backgroundColor: '#E8FAFC', alignItems: 'center', justifyContent: 'center' },
  drawing: { width: 42, height: 42 },
  ticketBody: { flex: 1, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 12 },
  name: { fontSize: 15, fontWeight: '800' },
  number: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  total: { fontSize: 20, fontWeight: '900', marginTop: 4 },
  steps: { alignSelf: 'stretch', flexDirection: 'row', gap: 8, marginTop: 20 },
  step: { flex: 1, alignItems: 'center', gap: 6 },
  stepTile: { alignSelf: 'stretch', height: 60, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepArt: { width: 40, height: 40 },
  later: { opacity: 0.4 },
  stepText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 8 },
  primary: { height: 48, borderRadius: 12, backgroundColor: Colors.light.primary, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 16, fontWeight: '800', color: '#0F1419' },
  link: { alignItems: 'center', paddingVertical: 12 },
  linkText: { fontSize: 15, fontWeight: '700' },
});
