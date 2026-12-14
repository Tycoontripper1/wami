import { Text } from '@/components/AppText';
import { AVATARS, AVATAR_BACKGROUNDS, AvatarGender, avatarIndexes } from '@/constants/Avatars';
import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Image as SvgImage, Rect } from 'react-native-svg';

const NIGHT = '#0A3A44';
const TEAL = '#00BCD4';

/* Pick a Wami avatar, then (if you like) a background colour behind it. The
   finished square picture goes up through the same profile-image call a photo
   uses; the app shows it in a circle, so the character is framed to fit one. */
export default function AvatarPicker({
  visible,
  onClose,
  onPick,
  isDark,
}: {
  visible: boolean;
  onClose: () => void;
  /** The finished avatar as a local png file uri. */
  onPick: (uri: string) => void;
  isDark: boolean;
}) {
  const insets = useSafeAreaInsets();
  const [gender, setGender] = useState<AvatarGender>('female');
  const pool = avatarIndexes(gender);
  const [index, setIndex] = useState(avatarIndexes('female')[0]);
  const [bg, setBg] = useState<string>(AVATAR_BACKGROUNDS[0]);
  const [saving, setSaving] = useState(false);
  const [href, setHref] = useState<string | null>(null);
  const svgRef = useRef<Svg>(null);

  const sheetBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const text = isDark ? '#FFFFFF' : NIGHT;

  const save = async () => {
    const svg = svgRef.current as any;
    if (!svg?.toDataURL) {
      Alert.alert('Not available here', 'Picking an avatar works in the phone app.');
      return;
    }
    setSaving(true);
    try {
      const asset = Asset.fromModule(AVATARS[index]);
      await asset.downloadAsync();
      setHref(asset.localUri ?? asset.uri);
      // let the drawing pick up the image before it is turned into a picture
      await new Promise((r) => setTimeout(r, 250));
      const base64: string = await new Promise((resolve) => svg.toDataURL(resolve, { width: 512, height: 512 }));
      const file = new File(Paths.cache, `avatar-${Date.now()}.png`);
      file.create({ overwrite: true });
      file.write(base64, { encoding: 'base64' });
      onClose();
      onPick(file.uri);
    } catch {
      Alert.alert('Error', "We couldn't save your avatar. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: sheetBg, paddingBottom: insets.bottom + 12 }]}>
        <View style={[styles.grab, { backgroundColor: isDark ? '#3A3A3C' : '#D9D9D9' }]} />
        <Text style={[styles.title, { color: text }]}>Pick an avatar</Text>
        <View style={[styles.switch, { backgroundColor: isDark ? '#2C2C2E' : '#F2F5F7' }]}>
          {(['female', 'male'] as const).map((g) => (
            <TouchableOpacity
              key={g}
              onPress={() => {
                setGender(g);
                setIndex(avatarIndexes(g)[0]);
              }}
              style={[styles.switchItem, gender === g && { backgroundColor: NIGHT }]}
              accessibilityRole="button"
            >
              <Text style={[styles.switchText, { color: gender === g ? '#FFFFFF' : text }]}>{g === 'female' ? 'Women' : 'Men'}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {pool.map((i) => (
            <TouchableOpacity
              key={i}
              onPress={() => setIndex(i)}
              accessibilityRole="button"
              accessibilityLabel={`Avatar ${i + 1}`}
              style={[styles.cell, { backgroundColor: bg }, i === index && styles.cellOn]}
            >
              <Image source={AVATARS[i]} style={styles.img} />
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.colours}>
          {AVATAR_BACKGROUNDS.map((c) => (
            <TouchableOpacity key={c} onPress={() => setBg(c)} accessibilityRole="button" accessibilityLabel="Background colour" style={[styles.ring, bg === c && { borderColor: TEAL }]}>
              <View style={[styles.dot, { backgroundColor: c }]} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={[styles.save, saving && { opacity: 0.7 }]} onPress={() => void save()} disabled={saving} activeOpacity={0.88} accessibilityRole="button">
          {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveText}>Use this avatar</Text>}
        </TouchableOpacity>

        {/* drawn off-screen: the chosen avatar on its colour, which becomes the picture that is saved */}
        <View style={styles.offscreen} pointerEvents="none">
          <Svg ref={svgRef} width={512} height={512} viewBox="0 0 512 512">
            <Rect x={0} y={0} width={512} height={512} fill={bg} />
            {href ? <SvgImage x={0} y={0} width={512} height={512} href={{ uri: href }} /> : null}
          </Svg>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10, maxHeight: '86%' },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 14 },
  title: { fontSize: 18, fontWeight: '800', marginBottom: 12 },
  switch: { flexDirection: 'row', borderRadius: 999, padding: 3, marginBottom: 14 },
  switchItem: { flex: 1, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  switchText: { fontSize: 14, fontWeight: '700' },
  scroll: { flexGrow: 0, maxHeight: 330 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  cell: { width: '22.5%', aspectRatio: 1, borderRadius: 999, overflow: 'hidden', borderWidth: 3, borderColor: 'transparent' },
  cellOn: { borderColor: NIGHT },
  img: { width: '100%', height: '100%' },
  colours: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, marginBottom: 12 },
  ring: { padding: 3, borderRadius: 999, borderWidth: 2, borderColor: 'transparent' },
  dot: { width: 28, height: 28, borderRadius: 14 },
  save: { height: 48, borderRadius: 12, backgroundColor: NIGHT, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  offscreen: { position: 'absolute', left: -2000, top: 0, width: 512, height: 512 },
});
