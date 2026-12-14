import { Alert } from '@/components/AppAlert';
import { Text } from '@/components/AppText';
import { AddressSheet, Destination, PhoneSheet } from '@/components/checkout/CheckoutSheets';
import { Ionicons } from '@/components/FlatIcon';
import ZigzagBackdrop from '@/components/ZigzagBackdrop';
import { categoryArt, ICON_ART } from '@/constants/IconArt';
import { STEP_ART } from '@/constants/StepArt';
import EmptyState from '@/components/EmptyState';
import Colors from '@/constants/Colors';
import {
  CartLine,
  CartQuote,
  describePaymentStatus,
  getCartLines,
  getCartQuote,
  getOrderById,
  placeOrder,
  toAmount,
} from '@/services/api/ordersService';
import { initializePayment, settlePayment, verifyPayment } from '@/services/api/paymentsService';
import type { RootState } from '@/store/store';
import { SavedAddress, loadAddresses } from '@/utils/addressBook';
import { absoluteUrl } from '@/utils/mediaUrl';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

type Phase = 'form' | 'awaiting';

const HERO = 184;
const naira = (n: number) => `₦${n.toLocaleString()}`;

const PAID = ['paid', 'success', 'successful'];

/* Checkout runs off the cart. Pay places the order (once), asks the server to
   start the payment, and opens the gateway's own page. The money side is the
   server's: when the person comes back we ask it whether the payment landed,
   and only a paid order reaches the success screen. */
export default function CheckoutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDark = useColorScheme() === 'dark';
  const params = useLocalSearchParams<{ orderId?: string }>();
  const user = useSelector((s: RootState) => s.auth.user) as any;

  const [lines, setLines] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  // The phone on the account is used by default and can be changed per order.
  const accountPhone: string = user?.phone ?? '';
  const [phone, setPhone] = useState(accountPhone);

  // Saved addresses live on this phone. `destination` is where this order goes.
  const [saved, setSaved] = useState<SavedAddress[]>([]);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [showAddress, setShowAddress] = useState(false);
  const [showPhone, setShowPhone] = useState(false);

  // An order that exists but is not paid yet. Coming from "Pay now" on an
  // order sets it straight away; otherwise it is created on the first Pay.
  const [orderId, setOrderId] = useState<string | null>(params.orderId ? String(params.orderId) : null);
  const [orderTotal, setOrderTotal] = useState<number | null>(null);
  const reference = useRef<string | null>(null);

  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [phase, setPhase] = useState<Phase>('form');
  const [busy, setBusy] = useState(false);
  const checking = useRef(false);

  // White screen, with soft grey blocks to group things. No lines.
  const t = {
    bg: isDark ? '#000000' : '#FFFFFF',
    card: isDark ? '#1A1A1A' : '#F5F7F8',
    text: isDark ? '#FFFFFF' : '#0F1419',
    sub: isDark ? '#9AA5AD' : '#5E6670',
  };

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      if (params.orderId) {
        const order = await getOrderById(params.orderId);
        setOrderTotal(toAmount(order.total));
        setLines(
          (order.items ?? []).map((i) => ({
            id: String(i.id),
            productId: String(i.product_id),
            name: i.product?.title ?? 'Item',
            price: toAmount(i.unit_price),
            quantity: i.quantity,
            image: absoluteUrl(i.product?.thumbnail_url || i.product?.media_url),
          }))
        );
      } else {
        setLines(await getCartLines());
      }
    } catch (error) {
      console.error('Failed to load checkout:', error);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [params.orderId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadAddresses(user?.id).then((list) => {
      setSaved(list);
      const first = list.find((a) => a.isDefault) ?? list[0];
      if (first) {
        setDestination({ id: first.id, label: first.label, line1: first.line1, city: first.city });
        if (first.phone) setPhone(first.phone);
      }
    });
  }, [user?.id]);

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  // The server's own sum with delivery, asked once the cart is read and only
  // before an order exists (after that the order itself has the real total).
  useEffect(() => {
    if (orderId || lines.length === 0) return;
    let live = true;
    getCartQuote().then((q) => live && setQuote(q));
    return () => {
      live = false;
    };
  }, [orderId, lines.length]);

  const total = orderTotal ?? quote?.total ?? subtotal;
  const needsAddress = !orderId && !destination;
  const needsPhone = !orderId && phone.trim().length === 0;

  /** Ask the server whether this order is paid. Returns true and moves on if it is. */
  const checkPayment = useCallback(
    async (quiet = false): Promise<boolean> => {
      if (!orderId || checking.current) return false;
      checking.current = true;
      setBusy(true);
      try {
        // The gateway's webhook is the source of truth; verify is the fallback
        // for when it has not arrived. A refusal here only means "not yet".
        if (reference.current) {
          const ref = reference.current;
          // A quiet check asks once; "I have paid" asks a few times while the bank answers.
          await settlePayment(() => verifyPayment({ order_id: orderId, reference: ref }), quiet ? { tries: 1 } : { tries: 4, every: 3000 });
        }
        const order = await getOrderById(orderId);
        if (PAID.includes(String(order.payment_status ?? '').toLowerCase())) {
          router.replace(`/checkout/success?orderId=${orderId}&trackingNumber=${encodeURIComponent(`WM-${String(orderId).padStart(6, '0')}`)}` as any);
          return true;
        }
        if (!quiet) {
          const status = describePaymentStatus(String(order.payment_status ?? 'pending')).label;
          Alert.alert('Not paid yet', `We have not received your payment (${status}). If you have just paid, give it a moment and check again.`);
        }
        return false;
      } catch (error: any) {
        if (!quiet) Alert.alert("Couldn't check your payment", error?.message ?? 'Please try again.');
        return false;
      } finally {
        checking.current = false;
        setBusy(false);
      }
    },
    [orderId, router]
  );

  // Coming back from the payment page: look at the order straight away.
  useEffect(() => {
    if (phase !== 'awaiting') return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checkPayment(true);
    });
    return () => sub.remove();
  }, [phase, checkPayment]);

  const pay = async () => {
    if (busy) return;
    Keyboard.dismiss();
    if (!orderId && lines.length === 0) {
      Alert.alert('Your cart is empty', 'Add something before you check out.');
      return;
    }
    if (needsAddress) {
      setShowAddress(true);
      return;
    }
    if (needsPhone) {
      setShowPhone(true);
      return;
    }

    setBusy(true);
    try {
      // The order is created once; paying again after a cancelled attempt reuses it.
      let id = orderId;
      if (!id) {
        // A saved address is sent by id (the order keeps a copy of it as it is today);
        // the typed address goes along too, for a server that wants it or a one-off.
        const savedMatch = destination!.id ? saved.find((a) => a.id === destination!.id && a.synced) : undefined;
        const res = await placeOrder({
          shipping_address: { line1: destination!.line1, city: destination!.city, country: 'Nigeria', phone: phone.trim() },
          ...(savedMatch ? { address_id: savedMatch.id } : {}),
        });
        id = String((res.data as any)?.id ?? (res.data as any)?.order?.id ?? '');
        if (!id) throw new Error('The order was created but we did not get its number back.');
        setOrderId(id);
        setOrderTotal(toAmount((res.data as any)?.total ?? (res.data as any)?.order?.total) || null);
      }

      const init = await initializePayment({ order_id: id });
      const body: any = init.data ?? {};
      const url: string | undefined = body.authorization_url ?? body.data?.authorization_url;
      reference.current = body.reference ?? body.data?.reference ?? null;
      if (!url) throw new Error('The payment page did not open. Please try again.');

      setPhase('awaiting');
      setBusy(false);
      await WebBrowser.openBrowserAsync(url);
      // iOS resolves when the page is closed; Android may resolve at once, and
      // the app coming back to the foreground covers that case.
      void checkPayment(true);
    } catch (error: any) {
      console.error('Checkout failed:', error);
      setBusy(false);
      Alert.alert("Couldn't start your payment", error?.message ?? 'Please try again.');
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: t.bg }]}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
      </View>
    );
  }

  if (loadFailed) {
    return (
      <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
        <EmptyState icon="cloud-offline-outline" title="We couldn't open checkout" message="Check your connection and try again." onRetry={load} />
      </View>
    );
  }

  // What the receipt adds up: the server's quote where there is one.
  const charges = !orderTotal && quote
    ? [
        { label: 'Items', value: naira(quote.subtotal) },
        { label: 'Delivery', value: quote.shipping > 0 ? naira(quote.shipping) : 'Free' },
        ...(quote.tax > 0 ? [{ label: 'Fees', value: naira(quote.tax) }] : []),
      ]
    : [];
  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: t.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={24} color={t.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: t.text }]}>Checkout</Text>
        <View style={styles.back} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* What you are paying for: your things as framed prints on the zigzag */}
        <View style={styles.hero}>
          <ZigzagBackdrop width={width - 32} height={HERO} band="#FFC233" />
          <View style={styles.heroBody}>
            <View style={styles.prints}>
              {lines.slice(0, 3).map((l, i) => (
                <View key={l.id} style={[styles.print, { transform: [{ rotate: `${lines.length === 1 ? -5 : (i - (Math.min(lines.length, 4) - 1) / 2) * 7}deg` }], marginLeft: i ? -14 : 0 }]}>
                  {l.image ? (
                    <Image source={{ uri: l.image }} style={styles.photo} />
                  ) : (
                    <View style={[styles.photo, styles.noPhoto]}>
                      <Image source={categoryArt(l.name)} style={styles.drawing} />
                    </View>
                  )}
                  {l.quantity > 1 ? (
                    <View style={styles.count}>
                      <Text style={styles.countText}>×{l.quantity}</Text>
                    </View>
                  ) : null}
                </View>
              ))}
              {lines.length > 3 ? (
                <View style={[styles.print, { transform: [{ rotate: '10deg' }], marginLeft: -14 }]}>
                  <View style={[styles.photo, styles.more]}>
                    <Text style={styles.moreText}>+{lines.length - 3}</Text>
                  </View>
                </View>
              ) : null}
            </View>
            <Text style={styles.heroTotal}>{naira(total)}</Text>
            <Text style={styles.heroSub}>{orderTotal || quote ? 'to pay' : 'before delivery and fees'}</Text>
          </View>
        </View>

        <View style={styles.items}>
          {lines.length === 0 ? <Text style={{ color: t.sub }}>Nothing here yet.</Text> : null}
          {lines.map((l) => (
            <View key={l.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemName, { color: t.text }]} numberOfLines={1}>{l.name}</Text>
                <Text style={[styles.itemSub, { color: l.listedPrice ? '#1F9D73' : t.sub }]} numberOfLines={1}>
                  {l.quantity} × {naira(l.price)}
                  {l.listedPrice ? <Text style={[styles.was, { color: t.sub }]}>  {naira(l.listedPrice)}</Text> : null}
                </Text>
              </View>
              <Text style={[styles.itemPrice, { color: t.text }]}>{naira(l.price * l.quantity)}</Text>
            </View>
          ))}
          {charges.filter((c) => c.label !== 'Items').map((c) => (
            <View key={c.label} style={styles.row}>
              <Text style={[styles.itemName, { color: t.text }]}>{c.label}</Text>
              <Text style={[styles.itemPrice, { color: c.value === 'Free' ? '#1F9D73' : t.text }]}>{c.value}</Text>
            </View>
          ))}
        </View>

        {/* Where it goes and who to call: only before the order exists */}
        {!orderId ? (
          <View style={[styles.card, { backgroundColor: t.card }]}>
            <TouchableOpacity style={styles.summaryRow} onPress={() => setShowAddress(true)} activeOpacity={0.7}>
              <Image source={ICON_ART.pin} style={styles.icon} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowLabel, { color: t.sub }]}>Deliver to</Text>
                {destination ? (
                  <Text style={[styles.rowValue, { color: t.text }]} numberOfLines={2}>
                    {destination.label ? `${destination.label} · ` : ''}{destination.line1}, {destination.city}
                  </Text>
                ) : (
                  <Text style={[styles.rowValue, styles.missing]}>Add a delivery address</Text>
                )}
              </View>
              <Ionicons name="chevron-forward" size={18} color={t.sub} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.summaryRow} onPress={() => setShowPhone(true)} activeOpacity={0.7}>
              <Image source={ICON_ART.phone} style={styles.icon} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowLabel, { color: t.sub }]}>Call me on</Text>
                <Text style={[styles.rowValue, phone ? { color: t.text } : styles.missing]}>{phone || 'Add a phone number'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={t.sub} />
            </TouchableOpacity>
          </View>
        ) : null}

        {phase === 'awaiting' ? (
          <View style={[styles.card, styles.waiting, { backgroundColor: t.card }]}>
            <View style={styles.summaryRow}>
              <Image source={STEP_ART.clock} style={styles.icon} />
              <Text style={[styles.waitingText, { color: t.text }]}>Finished paying? We will check for you.</Text>
            </View>
            <TouchableOpacity style={styles.secondary} onPress={() => checkPayment(false)} disabled={busy}>
              {busy ? <ActivityIndicator color="#00838F" /> : <Text style={styles.secondaryText}>I have paid, check now</Text>}
            </TouchableOpacity>
          </View>
        ) : null}

        <Text style={[styles.heading, { color: t.text }]}>Your money is safe</Text>
        <View style={styles.journey}>
          {[
            { art: STEP_ART.coins, text: 'You pay' },
            { art: ICON_ART.shield, text: 'Wami holds it' },
            { art: STEP_ART.house, text: 'It arrives, they get paid' },
          ].map((step) => (
            <View key={step.text} style={styles.step}>
              <View style={[styles.stepTile, { backgroundColor: t.card }]}>
                <Image source={step.art} style={styles.stepArt} />
              </View>
              <Text style={[styles.stepText, { color: t.sub }]}>{step.text}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity style={[styles.primary, busy && { opacity: 0.6 }]} onPress={pay} disabled={busy}>
          {busy && phase === 'form' ? (
            <ActivityIndicator color="#0F1419" />
          ) : (
            <Text style={styles.primaryText}>{phase === 'awaiting' ? 'Open payment page' : `Pay ${naira(total)}`}</Text>
          )}
        </TouchableOpacity>
      </View>

      <AddressSheet
        visible={showAddress}
        onClose={() => setShowAddress(false)}
        userId={user?.id}
        saved={saved}
        selectedId={destination?.id}
        accountPhone={accountPhone}
        onSaved={setSaved}
        onSelect={(d, savedPhone) => {
          setDestination(d);
          if (savedPhone) setPhone(savedPhone);
        }}
      />
      <PhoneSheet visible={showPhone} onClose={() => setShowPhone(false)} phone={phone} accountPhone={accountPhone} onSave={setPhone} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 8 },
  back: { width: 40, height: 40, justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  card: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4 },
  heading: { fontSize: 16, fontWeight: '800', marginTop: 8 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  icon: { width: 36, height: 36 },
  rowLabel: { fontSize: 12, fontWeight: '600' },
  rowValue: { fontSize: 15, fontWeight: '700', marginTop: 1 },
  missing: { color: '#00838F' },
  items: { gap: 12, paddingHorizontal: 4, paddingVertical: 4 },
  hero: { height: HERO, borderRadius: 24, overflow: 'hidden', backgroundColor: '#FFB300' },
  heroBody: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  prints: { flexDirection: 'row', marginBottom: 10 },
  print: { padding: 4, borderRadius: 12, backgroundColor: '#FFFFFF', shadowColor: '#0F1419', shadowOpacity: 0.22, shadowRadius: 8, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  photo: { width: 70, height: 70, borderRadius: 9 },
  noPhoto: { backgroundColor: '#E8FAFC', alignItems: 'center', justifyContent: 'center' },
  drawing: { width: 52, height: 52 },
  more: { backgroundColor: '#0A3A44', alignItems: 'center', justifyContent: 'center' },
  moreText: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  count: { position: 'absolute', top: -8, left: -6, backgroundColor: '#0A3A44', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  countText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  heroTotal: { fontSize: 32, fontWeight: '900', color: '#0F1419' },
  heroSub: { fontSize: 13, fontWeight: '700', color: '#5C3D00' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  itemName: { fontSize: 14, fontWeight: '700' },
  itemSub: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  was: { textDecorationLine: 'line-through', fontWeight: '500' },
  itemPrice: { fontSize: 14, fontWeight: '800' },
  journey: { flexDirection: 'row', gap: 10 },
  step: { flex: 1, alignItems: 'center', gap: 6 },
  stepTile: { alignSelf: 'stretch', height: 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepArt: { width: 42, height: 42 },
  stepText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  waiting: { paddingBottom: 14 },
  waitingText: { flex: 1, fontSize: 14, fontWeight: '600' },
  secondary: { height: 40, borderRadius: 10, backgroundColor: '#E3F7FA', alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 14, fontWeight: '700', color: '#00838F' },
  footer: { paddingHorizontal: 16, paddingTop: 8 },
  primary: { height: 48, borderRadius: 12, backgroundColor: Colors.light.primary, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 16, fontWeight: '800', color: '#0F1419' },
});
