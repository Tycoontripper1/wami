import Sticker from '@/components/Sticker';
import type { StickerName } from '@/constants/Stickers';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import WamiTabBar from '@/components/tabs/WamiTabBar';
import { Ionicons } from '@/components/FlatIcon';
import { useAuthGate } from '@/hooks/useAuthGate';
import { Tabs, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const POST_OPTIONS: { key: string; label: string; sticker: StickerName; route: string }[] = [
  { key: 'service', label: 'Add a Service', sticker: 'scissors', route: '/add-service' },
  { key: 'product', label: 'List a Product', sticker: 'bag', route: '/(tabs)/sell' },
];

function PostOptionsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const handleSelect = (route: string) => {
    onClose();
    router.push(route as any);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={modalStyles.overlay} activeOpacity={1} onPress={onClose}>
        <View
          style={[
            modalStyles.sheet,
            { backgroundColor: isDark ? '#1C1C1E' : '#fff', paddingBottom: insets.bottom + 20 },
          ]}
        >
          <View style={modalStyles.handle} />
          <Text style={[modalStyles.title, { color: isDark ? '#fff' : '#0F1419' }]}>What would you like to post?</Text>
          {POST_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[modalStyles.option, { borderColor: isDark ? '#2C2C2E' : '#E5E7EB' }]}
              onPress={() => handleSelect(opt.route)}
            >
              <Sticker name={opt.sticker} size={46} />
              <Text style={[modalStyles.optionLabel, { color: isDark ? '#fff' : '#0F1419' }]}>{opt.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={isDark ? '#8E8E93' : '#6B7280'} />
            </TouchableOpacity>
          ))}
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#8E8E93', alignSelf: 'center', marginBottom: 16 },
  title: { fontSize: 17, fontWeight: '700', marginBottom: 16, textAlign: 'center' },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 14, borderBottomWidth: 1,
  },
  optionLabel: { flex: 1, fontSize: 16, fontWeight: '600' },
});

export default function TabLayout() {
  const [showPostModal, setShowPostModal] = useState(false);
  const { gate } = useAuthGate();

  return (
    <>
      <Tabs tabBar={(props) => <WamiTabBar {...props} postOpen={showPostModal} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="discover" />
        <Tabs.Screen
          name="sell"
          listeners={() => ({
            tabPress: (e) => {
              e.preventDefault();
              gate('Create an account to list what you make.', () => setShowPostModal(true));
            },
          })}
        />
        <Tabs.Screen name="messages" />
        <Tabs.Screen name="profile" />
        <Tabs.Screen name="two" options={{ href: null }} />
      </Tabs>
      <PostOptionsModal visible={showPostModal} onClose={() => setShowPostModal(false)} />
    </>
  );
}
