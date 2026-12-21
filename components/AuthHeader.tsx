import { Ionicons } from '@/components/FlatIcon';
import React from 'react';
import { StyleSheet, TouchableOpacity, View, useColorScheme } from 'react-native';
import { Text } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  /** The headline; it wraps only when the screen is too narrow for it. */
  title: string;
  /** The rest of the headline, on the same line when it fits. */
  highlight?: string;
  subtitle?: React.ReactNode;
  onBack?: () => void;
  onClose?: () => void;
  /** Kept so existing screens still compile; the header is plain now. */
  compact?: boolean;
  /** For screens that are always white, whatever the device theme. */
  forceLight?: boolean;
  /** Kept so existing screens still compile; the header is plain now. */
  scene?: boolean;
};

// The auth screens pad their content by 24px at the sides and by the safe-area
// inset + 20px at the top; the header cancels the top padding so it sits right under the status bar.
const SIDE = 24;
const TOP_GAP = 20;
const BUTTON_ZONE = 52; // room for the back button below the status bar

/**
 * Top of the sign-in / sign-up / password screens: a back or close button,
 * a bold headline and a plain subtitle. Nothing else.
 */
export default function AuthHeader({ title, highlight, subtitle, onBack, onClose, forceLight }: Props) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark' && !forceLight;

  const text = isDark ? '#FFFFFF' : '#0A3A44';
  const sub = isDark ? '#B8C0C8' : '#5A646E';

  return (
    <View style={{ marginHorizontal: -SIDE, marginTop: -(insets.top + TOP_GAP), marginBottom: 12 }}>
      <View style={{ height: insets.top + BUTTON_ZONE }} />

      {onBack || onClose ? (
        <View style={[styles.buttons, { top: insets.top + 8 }]} pointerEvents="box-none">
          {onBack ? (
            <TouchableOpacity onPress={onBack} style={[styles.iconButton, { alignItems: 'flex-start' }]} accessibilityLabel="Back">
              {/* the glyph sits a few px inside its box; pull it onto the text's left edge */}
              <Ionicons name="arrow-back" size={26} color={text} style={{ marginLeft: -1 }} />
            </TouchableOpacity>
          ) : (
            <View />
          )}
          {onClose ? (
            <TouchableOpacity onPress={onClose} style={[styles.iconButton, { alignItems: 'flex-end' }]} accessibilityLabel="Close">
              <Ionicons name="close" size={22} color={text} style={{ marginRight: -1 }} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <View style={{ paddingHorizontal: SIDE }}>
        <Text style={[styles.title, { color: text }]}>{highlight ? `${title} ${highlight}` : title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: sub }]}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: {
    position: 'absolute',
    left: SIDE,
    right: SIDE,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 38,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    marginTop: 12,
  },
});
