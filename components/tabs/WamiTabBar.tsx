import { Text } from '@/components/AppText';
import AvatarFallback from '@/components/AvatarFallback';
import { genderOf } from '@/constants/Avatars';
import { RootState } from '@/store/store';
import { absoluteUrl } from '@/utils/mediaUrl';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Image, Pressable, StyleSheet, View, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

/* The bottom bar. A soft warm light slides to the tab you are on, and its drawing
   wakes up from quiet grey into full colour. */

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const HEIGHT = 70;
const AMBER = '#FFB300';

const ART = {
  index: { label: 'Home', off: require('@/assets/tabs/home-off.png'), on: require('@/assets/tabs/home-on.png') },
  discover: { label: 'Shop', off: require('@/assets/tabs/shop-off.png'), on: require('@/assets/tabs/shop-on.png') },
  messages: { label: 'Chats', off: require('@/assets/tabs/chats-off.png'), on: require('@/assets/tabs/chats-on.png') },
} as const;

const POST_ART = require('@/assets/tabs/post-on.png');

const ORDER = ['index', 'discover', 'sell', 'messages', 'profile'];

/** 0 when resting, 1 when this tab is the open one, with a springy step between. */
function useOpen(open: boolean, still: boolean) {
  const value = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => {
    if (still) value.setValue(open ? 1 : 0);
    else Animated.spring(value, { toValue: open ? 1 : 0, friction: 5, tension: 120, useNativeDriver: true }).start();
  }, [open, still, value]);
  return value;
}

function Item({ name, focused, still, isDark, onPress }: { name: string; focused: boolean; still: boolean; isDark: boolean; onPress: () => void }) {
  const open = useOpen(focused, still);
  const user = useSelector((state: RootState) => state.auth.user);
  const art = name === 'profile' ? null : ART[name as keyof typeof ART];
  const label = art?.label ?? 'Profile';
  const photo = absoluteUrl(user?.profile_image || user?.avatar);
  const lift = {
    transform: [
      { translateY: open.interpolate({ inputRange: [0, 1], outputRange: [0, -1] }) },
      { scale: open.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) },
    ],
  };

  return (
    <Pressable style={styles.item} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={label}>
      <Animated.View style={[styles.art, lift]}>
        {art ? (
          <>
            <Animated.Image source={art.off} style={[styles.drawing, { opacity: open.interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: 'clamp' }) }]} />
            <Animated.Image source={art.on} style={[styles.drawing, { opacity: open }]} />
          </>
        ) : (
          // your own face is the Profile tab
          <View style={[styles.face, { borderColor: focused ? AMBER : 'transparent' }]}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photo} />
            ) : (
              <AvatarFallback seed={user?.id ?? user?.email ?? 'guest'} size={24} gender={genderOf((user as any)?.gender) ?? 'female'} />
            )}
          </View>
        )}
      </Animated.View>
      <Text style={[styles.label, { color: isDark ? (focused ? '#FFFFFF' : '#8FA6AD') : focused ? '#0A3A44' : '#7E959D', fontWeight: focused ? '800' : '600' }]}>{label}</Text>
    </Pressable>
  );
}

export default function WamiTabBar({ state, emitter, navigateToTab, postOpen }: TabBarProps & { postOpen: boolean }) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const [width, setWidth] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setStill);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => sub.remove();
  }, []);

  const routes = ORDER.map((name) => state.routes.find((r) => r.name === name)).filter((r): r is (typeof state.routes)[number] => !!r);
  const current = state.routes[state.index]?.name;
  const slot = Math.max(0, ORDER.indexOf(current));
  const slotWidth = width / ORDER.length;

  // the light slides along to the open tab
  const x = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  useEffect(() => {
    if (!slotWidth) return;
    const to = slot * slotWidth;
    if (!placed.current || still) {
      x.setValue(to);
      placed.current = true;
    } else {
      Animated.spring(x, { toValue: to, friction: 8, tension: 70, useNativeDriver: true }).start();
    }
  }, [slot, slotWidth, still, x]);

  const turn = useOpen(postOpen, still);

  const press = (key: string, focused: boolean) => {
    const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigateToTab(key);
  };

  return (
    <View style={[styles.bar, { bottom: Math.max(insets.bottom, 14), backgroundColor: isDark ? '#14262C' : '#FFFFFF' }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {slotWidth ? (
        <Animated.View style={[styles.stall, { width: slotWidth, transform: [{ translateX: x }] }]} pointerEvents="none">
          <View style={[styles.light, { backgroundColor: isDark ? 'rgba(255,179,0,0.14)' : '#FFF6DC' }]} />
        </Animated.View>
      ) : null}

      {routes.map((route) => {
        const focused = route.name === current;
        const onPress = () => press(route.key, focused);
        if (route.name === 'sell') {
          return (
            <Pressable key={route.key} style={styles.item} onPress={onPress} accessibilityRole="button" accessibilityLabel="Post">
              <View style={[styles.postRing, { backgroundColor: isDark ? '#14262C' : '#FFFFFF' }]}>
                <LinearGradient colors={['#FFC233', '#FF8A1F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.post}>
                  <View style={[styles.postFace, { backgroundColor: isDark ? '#14262C' : '#FFF6DC' }]}>
                    <Image source={POST_ART} style={styles.postArt} />
                  </View>
                </LinearGradient>
                <Animated.View style={[styles.badge, { transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '135deg'] }) }] }]}>
                  <View style={styles.plusAcross} />
                  <View style={styles.plusDown} />
                </Animated.View>
              </View>
              <Text style={[styles.label, styles.postLabel, { color: isDark ? '#8FA6AD' : '#7E959D' }]}>Post</Text>
            </Pressable>
          );
        }
        return <Item key={route.key} name={route.name} focused={focused} still={still} isDark={isDark} onPress={onPress} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 14,
    right: 14,
    height: HEIGHT,
    borderRadius: 24,
    flexDirection: 'row',
    shadowColor: '#0A3A44',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 10,
  },
  stall: { position: 'absolute', left: 0, top: 0, bottom: 0, alignItems: 'center' },
  light: { position: 'absolute', top: 7, bottom: 6, left: 7, right: 7, borderRadius: 16 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 9 },
  art: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  drawing: { position: 'absolute', width: 34, height: 34 },
  face: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  photo: { width: 24, height: 24, borderRadius: 12 },
  label: { fontSize: 11 },
  postRing: { position: 'absolute', top: -22, width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  post: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  postLabel: { fontWeight: '600' },
  postFace: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  postArt: { width: 34, height: 34 },
  badge: { position: 'absolute', right: 1, top: 1, width: 20, height: 20, borderRadius: 10, backgroundColor: '#0A3A44', alignItems: 'center', justifyContent: 'center' },
  plusAcross: { position: 'absolute', width: 10, height: 2.5, borderRadius: 2, backgroundColor: '#FFFFFF' },
  plusDown: { position: 'absolute', width: 2.5, height: 10, borderRadius: 2, backgroundColor: '#FFFFFF' },
});
