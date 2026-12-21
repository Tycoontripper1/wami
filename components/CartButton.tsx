import LiveArt from '@/components/LiveArt';
import { Text } from '@/components/AppText';
import { ICON_ART } from '@/constants/IconArt';
import { useCartCount } from '@/hooks/useCartCount';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

/** The drawn cart with a count badge, opening the cart. */
export default function CartButton({ size = 24 }: { size?: number }) {
  const router = useRouter();
  const count = useCartCount();
  return (
    <TouchableOpacity onPress={() => router.push('/cart' as any)} style={styles.btn} accessibilityLabel={count > 0 ? `Cart, ${count} items` : 'Cart'}>
      {/* a drawing reads smaller than a flat glyph, so it gets a little more room */}
      <LiveArt source={ICON_ART.cart} style={{ width: size + 8, height: size + 8 }} move="roll" on={count > 0} delay={900} />
      {count > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#E5533F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
});
