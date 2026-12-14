import PullRefresh from '@/components/PullRefresh';
import { Alert } from '@/components/AppAlert';
import CartTicket from '@/components/cart/CartTicket';
import { Text } from '@/components/AppText';
import EmptyState from '@/components/EmptyState';
import { Ionicons } from '@/components/FlatIcon';
import GuestPrompt from '@/components/GuestPrompt';
import Colors from '@/constants/Colors';
import { CartLine, CartQuote, getCartLines, getCartQuote, removeCartItem, updateCartItem } from '@/services/api/ordersService';
import type { RootState } from '@/store/store';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StatusBar, StyleSheet, TouchableOpacity, View, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

// The same trolley as the cart button on Shop, with nothing in it yet.
const EMPTY_CART = require('@/assets/illustrations/cart-empty.png');

export default function CartScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const signedIn = useSelector((s: RootState) => s.auth.isAuthenticated);

  const [lines, setLines] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [quote, setQuote] = useState<CartQuote | null>(null);

  const t = {
    bg: isDark ? '#000' : '#EFF2F4',
    card: isDark ? '#1A1A1A' : '#F5F7F8',
    text: isDark ? '#fff' : '#0F1419',
    sub: isDark ? '#9AA5AD' : '#5E6670',
    border: isDark ? '#2C2C2E' : '#E3E7EA',
  };

  const load = useCallback(async () => {
    if (!signedIn) {
      setLoading(false);
      return;
    }
    setFailed(false);
    try {
      setLines(await getCartLines());
    } catch (error) {
      console.error('Failed to load cart:', error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [signedIn]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const change = async (line: CartLine, quantity: number) => {
    if (quantity < 1 || busyId) return;
    setBusyId(line.id);
    try {
      await updateCartItem(line.id, quantity);
      setLines((prev) => prev.map((l) => (l.id === line.id ? { ...l, quantity } : l)));
    } catch (error: any) {
      Alert.alert("Couldn't update your cart", error?.message ?? 'Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = (line: CartLine) =>
    Alert.alert('Remove this item?', line.name, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setBusyId(line.id);
          try {
            await removeCartItem(line.id);
            setLines((prev) => prev.filter((l) => l.id !== line.id));
          } catch (error: any) {
            Alert.alert("Couldn't remove it", error?.message ?? 'Please try again.');
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  // What the server says it will cost, with delivery. Asked again whenever the
  // cart changes; until it answers (or if it cannot) the item prices show alone.
  const cartKey = lines.map((l) => `${l.id}:${l.quantity}`).join(',');
  useEffect(() => {
    if (!signedIn || lines.length === 0) {
      setQuote(null);
      return;
    }
    let live = true;
    getCartQuote().then((q) => live && setQuote(q));
    return () => {
      live = false;
    };
  }, [signedIn, cartKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // what the negotiated prices take off the listed ones
  const saved = lines.reduce((sum, l) => sum + (l.listedPrice ? (l.listedPrice - l.price) * l.quantity : 0), 0);

  const checkout = () => router.push('/checkout' as any);

  return (
    <View style={[styles.container, { backgroundColor: t.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={24} color={t.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: t.text }]}>Your cart</Text>
        <View style={styles.iconBtn} />
      </View>

      {!signedIn ? (
        <GuestPrompt illustration="bag" title="Sign in to use your cart" message="Your cart is saved to your account, so you can pick it up on any phone." />
      ) : loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.light.primary} size="large" />
        </View>
      ) : failed ? (
        <EmptyState icon="cloud-offline-outline" title="We couldn't open your cart" message="Check your connection and try again." onRetry={load} />
      ) : lines.length === 0 ? (
        <EmptyState art={EMPTY_CART} title="Your cart is empty" message="Things you add from the shop show up here." onRetry={() => router.push('/(tabs)/discover' as any)} retryLabel="Browse the shop" />
      ) : (
        <>
          <FlatList
            data={lines}
            keyExtractor={(l) => l.id}
            contentContainerStyle={{ padding: 16, gap: 10 }}
            refreshControl={<PullRefresh onRefresh={load} />}
            renderItem={({ item }) => (
              <CartTicket
                line={item}
                busy={busyId === item.id}
                isDark={isDark}
                onQuantity={(quantity) => change(item, quantity)}
                onRemove={() => remove(item)}
              />
            )}
          />
          <View style={[styles.footer, { paddingBottom: insets.bottom + 16, backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF' }]}>
            <View style={styles.totalRow}>
              <Text style={{ color: t.sub, fontSize: 15 }}>Subtotal</Text>
              <Text style={[styles.total, { color: t.text, fontSize: quote ? 16 : 20 }]}>₦{(quote?.subtotal || subtotal).toLocaleString()}</Text>
            </View>
            {quote ? (
              <>
                <View style={styles.totalRow}>
                  <Text style={{ color: t.sub, fontSize: 15 }}>Delivery</Text>
                  <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>{quote.shipping > 0 ? `₦${quote.shipping.toLocaleString()}` : 'Free'}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>Total</Text>
                  <Text style={[styles.total, { color: t.text }]}>₦{quote.total.toLocaleString()}</Text>
                </View>
              </>
            ) : null}
            {saved > 0 ? (
              <Text style={styles.saved}>Your agreed price saves you ₦{saved.toLocaleString()}</Text>
            ) : null}
            <TouchableOpacity style={styles.checkout} onPress={checkout}>
              <Text style={styles.checkoutText}>Checkout</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 6 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 14, borderTopLeftRadius: 22, borderTopRightRadius: 22, shadowColor: '#0F1419', shadowOpacity: 0.09, shadowRadius: 14, shadowOffset: { width: 0, height: -4 }, elevation: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  total: { fontSize: 20, fontWeight: '800' },
  saved: { fontSize: 13, fontWeight: '700', color: '#1F9D73', textAlign: 'center', marginBottom: 10 },
  checkout: { height: 48, borderRadius: 12, backgroundColor: Colors.light.primary, alignItems: 'center', justifyContent: 'center' },
  checkoutText: { fontSize: 16, fontWeight: '700', color: '#0F1419' },
});
