import EmptyState from '@/components/EmptyState';
import { Ionicons } from '@/components/FlatIcon';
import FlatIllustration from '@/components/illustrations/FlatIllustration';
import JourneyTrail from '@/components/order/JourneyTrail';
import { SkeletonRow } from '@/components/Skeleton';
import Colors from '@/constants/Colors';
import { categoryArt } from '@/constants/IconArt';
import {
  ApiOrderRecord,
  getOrderById,
  getOrders,
  orderRole,
  toAmount,
} from '@/services/api/ordersService';
import { formatCurrency } from '@/types/payment';
import { JourneyState, needsFirst, ORDER_TRAIL, orderState } from '@/utils/journeyState';
import type { RootState } from '@/store/store';
import { useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import { Text } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// The list endpoint has no items, so the first page of orders is enriched from
// the detail endpoint in parallel (product name and picture).
const DETAIL_LIMIT = 12;

type OrderSummary = { title: string; image?: string; itemCount: number };

/** What is happening, in one plain sentence, from the side of the person reading. */
const storyLine = (state: JourneyState, mine: 'buyer' | 'seller', city?: string) => {
  if (state.ended) return 'This order was cancelled.';
  const buyer = mine === 'buyer';
  const to = city ? ` to ${city}` : '';
  switch (state.kind) {
    case 'receipt':
      return buyer ? 'Pay to confirm your order.' : 'Waiting for the buyer to pay.';
    case 'coins':
      return buyer ? 'Paid. The seller will pack it soon.' : 'The buyer has paid. Time to pack it.';
    case 'box':
      return buyer ? 'The seller is packing it.' : 'Pack it, then send it out.';
    case 'van':
      return buyer ? `On its way to you${city ? ` in ${city}` : ''}.` : `On its way${to || ' to the buyer'}.`;
    case 'house':
      return buyer ? 'Delivered. Check it, then finish the order.' : 'Delivered. Waiting for the buyer to confirm.';
    default:
      return 'All done. Delivered and complete.';
  }
};

export default function OrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const myId = useSelector((st: RootState) => (st.auth.user as any)?.id);
  const [side, setSide] = useState<'buyer' | 'seller'>('buyer');

  const [orders, setOrders] = useState<ApiOrderRecord[]>([]);
  const [summaries, setSummaries] = useState<Record<number, OrderSummary>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);

  const tc = {
    bg: isDark ? '#0A0A0A' : '#F8F9FA',
    card: isDark ? '#1C1C1E' : '#FFFFFF',
    text: isDark ? '#FFFFFF' : '#0A0A0A',
    sub: isDark ? '#8E8E93' : '#6B7280',
    border: isDark ? '#2C2C2E' : '#E5E7EB',
    here: isDark ? '#0F2F36' : '#E8FAFC',
  };

  const load = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') setIsLoading(true);
    else setIsRefreshing(true);
    setHasError(false);
    try {
      const list = await getOrders(1);
      setOrders(list);

      const details = await Promise.allSettled(list.slice(0, DETAIL_LIMIT).map((o) => getOrderById(o.id)));
      const next: Record<number, OrderSummary> = {};
      details.forEach((result, i) => {
        if (result.status !== 'fulfilled') return;
        const items = result.value.items ?? [];
        const first = items[0]?.product;
        next[list[i].id] = {
          title: first?.title ? first.title : `Order #${list[i].id}`,
          image: first?.thumbnail_url || first?.media_url || undefined,
          itemCount: items.length,
        };
      });
      setSummaries(next);
    } catch (error) {
      console.error('Failed to load orders:', error);
      setHasError(true);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const buying = orders.filter((o) => orderRole(o, myId) === 'buyer');
  const selling = orders.filter((o) => orderRole(o, myId) === 'seller');

  // Open on the side that has something: a seller with nothing bought should not
  // land on an empty "Buying" tab. Only once, so a person's own choice is kept.
  const choseSide = useRef(false);
  useEffect(() => {
    if (choseSide.current || isLoading) return;
    if (buying.length === 0 && selling.length > 0) setSide('seller');
    choseSide.current = true;
  }, [isLoading, buying.length, selling.length]);
  // What is waiting on this person comes first.
  const shown = needsFirst(side === 'seller' ? selling : buying, (o) => orderState(o, myId));
  // The tabs only matter once someone has sold something.
  const showTabs = selling.length > 0;

  const renderOrder = ({ item }: { item: ApiOrderRecord }) => {
    const summary = summaries[item.id];
    const title = summary
      ? summary.itemCount > 1
        ? `${summary.title} + ${summary.itemCount - 1} more`
        : summary.title
      : `Order #${item.id}`;
    const date = new Date(item.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
    const state = orderState(item, myId);
    const mine = orderRole(item, myId) === 'seller' ? 'seller' : 'buyer';

    return (
      <TouchableOpacity
        style={[styles.orderCard, { backgroundColor: tc.card }]}
        onPress={() => router.push(`/order-tracking/${item.id}` as any)}
        activeOpacity={0.85}
      >
        {/* what it is */}
        <View style={styles.orderTop}>
          {summary?.image ? (
            <Image source={{ uri: summary.image }} style={styles.thumb} />
          ) : (
            <View style={[styles.thumb, styles.thumbPlaceholder, { backgroundColor: tc.here }]}>
              <Image source={categoryArt(title)} style={styles.thumbArt} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.orderName, { color: tc.text }]} numberOfLines={1}>{title}</Text>
            <Text style={[styles.orderDate, { color: tc.sub }]}>Order #{item.id} · {date}</Text>
          </View>
          <Text style={[styles.total, { color: tc.text }]}>{formatCurrency(toAmount(item.total), item.currency)}</Text>
        </View>

        {/* where it has got to */}
        {state.ended ? null : <JourneyTrail steps={ORDER_TRAIL} index={state.index} rest={tc.border} here={tc.here} />}

        {/* what that means, and your move if it is yours */}
        <View style={styles.story}>
          <Text style={[styles.storyText, { color: state.ended ? tc.sub : tc.text }]}>{storyLine(state, mine, item.shipping_address?.city)}</Text>
          {state.needs ? (
            <View style={styles.needs}>
              <Text style={styles.needsText}>{state.needs}</Text>
            </View>
          ) : (
            <Ionicons name="chevron-forward" size={16} color={tc.sub} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <View style={styles.list}>
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </View>
    );
  } else if (hasError) {
    body = (
      <EmptyState
        icon="cloud-offline-outline"
        title="Couldn't load your orders"
        message="Check your connection and try again."
        onRetry={() => void load()}
      />
    );
  } else if (shown.length === 0) {
    body = (
      <View style={styles.emptyState}>
        <View style={{ marginBottom: 12 }}>
          <FlatIllustration name="bag" width={220} soft animated />
        </View>
        <Text style={[styles.emptyTitle, { color: tc.text }]}>No Orders Yet</Text>
        <Text style={[styles.emptySubtitle, { color: tc.sub }]}>
          Your orders will appear here once you make a purchase
        </Text>
        <TouchableOpacity style={styles.shopBtn} onPress={() => router.push('/products-listing' as any)}>
          <Text style={styles.shopBtnText}>Browse Shop</Text>
        </TouchableOpacity>
      </View>
    );
  } else {
    body = (
      <FlatList
        data={shown}
        renderItem={renderOrder}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshing={isRefreshing}
        onRefresh={() => void load('refresh')}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: tc.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: tc.card }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={tc.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: tc.text }]}>My Orders</Text>
        <View style={{ width: 40 }} />
      </View>

      {showTabs ? (
        <View style={styles.tabs}>
          {([['buyer', `Buying ${buying.length}`], ['seller', `Selling ${selling.length}`]] as const).map(([key, label]) => {
            const active = side === key;
            return (
              <TouchableOpacity key={key} style={[styles.tab, { backgroundColor: active ? Colors.light.primary : tc.card }]} onPress={() => setSide(key)}>
                <Text style={{ color: active ? '#0F1419' : tc.text, fontSize: 14, fontWeight: '700' }}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    zIndex: 2,
    shadowColor: '#0F1419',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  list: { padding: 16, gap: 10 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  tab: { paddingHorizontal: 16, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  orderCard: { borderRadius: 18, padding: 12, gap: 8, shadowColor: '#0F1419', shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  orderTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 46, height: 46, borderRadius: 12 },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  thumbArt: { width: 32, height: 32 },
  orderName: { fontSize: 15, fontWeight: '700' },
  orderDate: { fontSize: 12, marginTop: 1 },
  total: { fontSize: 16, fontWeight: '800' },
  story: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
  storyText: { flex: 1, fontSize: 14, fontWeight: '600', lineHeight: 19 },
  needs: { backgroundColor: '#FFB300', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  needsText: { color: '#0F1419', fontSize: 12, fontWeight: '800' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyTitle: { fontSize: 22, fontWeight: '700', marginBottom: 8 },
  emptySubtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  shopBtn: { backgroundColor: Colors.light.primary, paddingHorizontal: 32, paddingVertical: 13, borderRadius: 12 },
  shopBtnText: { color: '#0F1419', fontSize: 16, fontWeight: '700' },
});
