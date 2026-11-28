import { Text } from '@/components/AppText';
import { AVATARS } from '@/constants/Avatars';
import { Asset } from 'expo-asset';
import React from 'react';
import { Image, Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/* A bottom sheet of Wami's own avatars. Picking one hands back a file the
   profile-image upload can send, the same as a photo from the library. */
export default function AvatarPicker({
  visible,
  onClose,
  onPick,
  isDark,
}: {
  visible: boolean;
  onClose: () => void;
  /** The chosen avatar as a local file uri. */
  onPick: (uri: string) => void;
  isDark: boolean;
}) {
  const insets = useSafeAreaInsets();
  const choose = async (index: number) => {
    const asset = Asset.fromModule(AVATARS[index]);
    await asset.downloadAsync();
    const uri = asset.localUri ?? asset.uri;
    onClose();
    onPick(uri);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: isDark ? '#1C1C1E' : '#fff', paddingBottom: insets.bottom + 16 }]}>
        <View style={[styles.grab, { backgroundColor: isDark ? '#3A3A3C' : '#D9D9D9' }]} />
        <Text style={[styles.title, { color: isDark ? '#fff' : '#0F1419' }]}>Pick an avatar</Text>
        <View style={styles.grid}>
          {AVATARS.map((src, i) => (
            <TouchableOpacity key={i} onPress={() => void choose(i)} accessibilityRole="button" accessibilityLabel={`Avatar ${i + 1}`} style={styles.cell}>
              <Image source={src} style={styles.img} />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10 },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 14 },
  title: { fontSize: 18, fontWeight: '800', marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  cell: { width: '22.5%', aspectRatio: 1, borderRadius: 999, overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
});
