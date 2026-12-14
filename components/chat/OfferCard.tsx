import { Text, TextInput } from '@/components/AppText';
import { Ionicons } from '@/components/FlatIcon';
import { categoryArt } from '@/constants/IconArt';
import Colors from '@/constants/Colors';
import { apiClient } from '@/services/api/client';
import { ApiOffer, OfferStatus, answerOffer } from '@/services/api/offersService';
import { absoluteUrl } from '@/utils/mediaUrl';
import { formatAmountInput, parseAmount } from '@/utils/money';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Alert } from '@/components/AppAlert';

/* A price offer in the chat. Kept quiet: the item, the offered price with the
   listed price beside it, one line saying where it stands, and the actions the
   server allows this person (accept, counter, decline, or withdraw). An accepted
   offer gives the buyer one button to the item at that price. */

type Theme = { text: string; subText: string; border: string; card: string };

const STATUS: Record<OfferStatus, { label: string; tone: string }> = {
  pending: { label: 'Waiting for an answer', tone: '#C98A12' },
  accepted: { label: 'Accepted', tone: '#1F9D73' },
  declined: { label: 'Declined', tone: '#D9534F' },
  countered: { label: 'Countered', tone: '#8A939B' },
  withdrawn: { label: 'Withdrawn', tone: '#8A939B' },
  expired: { label: 'Expired', tone: '#8A939B' },
};

const naira = (n: number) => `₦${n.toLocaleString()}`;

/* The chat's offer block has no item details, so fetch the listing once per id. */
const listings = new Map<string, Promise<{ title?: string; thumb?: string }>>();
function useListing(id: string, known?: { title?: string; thumb?: string }) {
  const [info, setInfo] = useState(known?.title ? known : undefined);
  useEffect(() => {
    if (info?.title || !id) return;
    let live = true;
    if (!listings.has(id)) {
      listings.set(
        id,
        apiClient
          .get<any>(`/offerings/${id}`, { raw: true, expectUnsupported: true } as any)
          .then((res: any) => {
            const d = res?.data?.offering ?? res?.data?.data ?? res?.data ?? {};
            return { title: d.title ?? d.name, thumb: d.thumbnail_url ?? d.media_url };
          })
          .catch(() => ({}))
      );
    }
    listings.get(id)!.then((v) => live && setInfo(v));
    return () => {
      live = false;
    };
  }, [id, info?.title]);
  return info;
}

export default function OfferCard({
  offer,
  incoming,
  myId,
  theme,
  onChange,
}: {
  offer: ApiOffer;
  /** True when the other person made this offer, so it is mine to answer. */
  incoming: boolean;
  /** The signed-in person, to tell the buyer from the seller. */
  myId?: string;
  theme: Theme;
  /** Called with the updated offer, and again after a counter, so the chat can reload. */
  onChange: (offer: ApiOffer, countered?: boolean) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [countering, setCountering] = useState(false);
  const [counter, setCounter] = useState('');
  const item = useListing(offer.listing_id, { title: offer.listing_title, thumb: offer.listing_thumb });

  const pending = offer.status === 'pending';
  const status = STATUS[offer.status];
  const can = (action: string) =>
    offer.actions ? offer.actions.includes(action) : action === 'withdrawn' ? pending && !incoming : pending && incoming;
  const canAnswer = can('accepted') || can('declined') || can('countered');
  const isBuyer = offer.buyer_id !== undefined && myId !== undefined ? offer.buyer_id === myId : !incoming;
  const label = offer.parent_id ? (incoming ? 'Counter offer' : 'Your counter offer') : incoming ? 'Offer' : 'Your offer';
  const thumb = absoluteUrl(item?.thumb);

  const run = async (next: 'accepted' | 'declined' | 'countered' | 'withdrawn', amount?: number) => {
    setBusy(next);
    try {
      const updated = await answerOffer(offer.id, next, amount);
      onChange(updated, next === 'countered');
      setCountering(false);
      setCounter('');
    } catch (error: any) {
      Alert.alert("That didn't go through", error?.message ?? 'Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const sendCounter = () => {
    const amount = parseAmount(counter);
    if (amount <= 0) {
      Alert.alert('Add an amount', 'Enter the price you would take.');
      return;
    }
    if (offer.listed_price && amount >= offer.listed_price) {
      Alert.alert('That is not a counter', `The listed price is ${naira(offer.listed_price)}. Counter with something lower.`);
      return;
    }
    run('countered', amount);
  };

  const primary = (text: string, onPress: () => void, key: string) => (
    <TouchableOpacity key={key} onPress={onPress} disabled={busy !== null} accessibilityRole="button" style={[styles.primary, busy !== null && busy !== key && { opacity: 0.55 }]}>
      {busy === key ? <ActivityIndicator size="small" color="#0F1419" /> : <Text style={styles.primaryText}>{text}</Text>}
    </TouchableOpacity>
  );
  const quiet = (text: string, onPress: () => void, key: string, color = theme.text) => (
    <TouchableOpacity key={key} onPress={onPress} disabled={busy !== null} accessibilityRole="button" style={styles.quiet} hitSlop={6}>
      {busy === key ? <ActivityIndicator size="small" color={color} /> : <Text style={[styles.quietText, { color }]}>{text}</Text>}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <View style={styles.itemRow}>
        <View style={[styles.thumb, { backgroundColor: theme.border }]}>
          {thumb ? <Image source={{ uri: thumb }} style={styles.thumbImg} /> : <Image source={categoryArt(item?.title ?? '')} style={styles.thumbArt} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.subText }]}>{label}</Text>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
            {item?.title ?? 'Item'}
          </Text>
        </View>
      </View>

      <View style={styles.priceRow}>
        <Text style={[styles.amount, { color: theme.text }]}>{naira(offer.amount)}</Text>
        {offer.listed_price && offer.listed_price !== offer.amount ? (
          <Text style={[styles.listed, { color: theme.subText }]}>{naira(offer.listed_price)}</Text>
        ) : null}
      </View>

      <View style={styles.statusRow}>
        <Ionicons
          name={offer.status === 'accepted' ? 'checkmark-circle' : offer.status === 'declined' || offer.status === 'withdrawn' || offer.status === 'expired' ? 'close-circle' : 'pricetag'}
          size={16}
          color={status.tone}
        />
        <Text style={[styles.status, { color: status.tone }]}>{pending && !incoming ? 'Waiting for a reply' : status.label}</Text>
      </View>

      {canAnswer ? (
        countering ? (
          <View style={{ marginTop: 12 }}>
            <TextInput
              value={counter}
              onChangeText={(t) => setCounter(formatAmountInput(t))}
              placeholder="Your price (₦)"
              placeholderTextColor={theme.subText}
              keyboardType="numeric"
              autoFocus
              style={[styles.input, { color: theme.text, borderColor: theme.border }]}
            />
            <View style={styles.actions}>
              {primary('Send counter', sendCounter, 'countered')}
              {quiet('Cancel', () => setCountering(false), 'cancel', theme.subText)}
            </View>
          </View>
        ) : (
          <View style={styles.actions}>
            {can('accepted') ? primary('Accept', () => run('accepted'), 'accepted') : null}
            {can('countered') ? quiet('Counter', () => setCountering(true), 'counter') : null}
            {can('declined') ? quiet('Decline', () => run('declined'), 'declined', '#D9534F') : null}
          </View>
        )
      ) : null}

      {can('withdrawn') ? <View style={styles.actions}>{quiet('Withdraw', () => run('withdrawn'), 'withdrawn', theme.subText)}</View> : null}

      {offer.status === 'accepted' && isBuyer && offer.listing_id ? (
        <View style={styles.actions}>{primary(`Buy at ${naira(offer.amount)}`, () => router.push(`/product-detail/${offer.listing_id}` as any), 'buy')}</View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  thumbArt: { width: 30, height: 30 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  card: { borderRadius: 18, padding: 14, width: 256 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 36, height: 36, borderRadius: 9, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  thumbImg: { width: '100%', height: '100%' },
  label: { fontSize: 12 },
  title: { fontSize: 14.5, fontWeight: '600' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 10 },
  amount: { fontSize: 24, fontWeight: '700' },
  listed: { fontSize: 14, textDecorationLine: 'line-through' },
  status: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 12 },
  primary: { flex: 1, height: 40, borderRadius: 10, backgroundColor: Colors.light.primary, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#0F1419', fontSize: 14.5, fontWeight: '700' },
  quiet: { height: 40, justifyContent: 'center', paddingHorizontal: 2 },
  quietText: { fontSize: 14.5, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 46, fontSize: 15 },
});
