import StoryScene from '@/components/StoryScene';
import Colors from '@/constants/Colors';
import { authService } from '@/services/authService';
import { setDontShowSuccessAgain } from '@/store/authSlice';
import { useAppDispatch } from '@/store/hooks';
import { Ionicons } from '@/components/FlatIcon';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { Text } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function LoginSuccessScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const themeColors = {
    background: isDark ? '#000' : '#fff',
    text: isDark ? '#fff' : '#0F1419',
    subText: isDark ? '#999' : '#666',
  };

  useEffect(() => {
    // The words arrive as the studio opens.
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, delay: 900, useNativeDriver: true }).start();

    // Auto-navigate after 4 seconds
    const timer = setTimeout(() => {
      handleContinue();
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  const handleContinue = async () => {
    dispatch(setDontShowSuccessAgain(true));
    await authService.setDontShowSuccess(true);
    router.replace('/(tabs)');
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={[styles.content, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.successIconContainer}>
          <StoryScene size={140} />
        </View>

        {/* Title & Subtitle */}
        <Animated.View style={[styles.textContainer, { opacity: fadeAnim }]}>
          <Text style={[styles.title, { color: themeColors.text }]}>Welcome Back!</Text>
          <Text style={[styles.subtitle, { color: themeColors.subText }]}>
            You have been signed in successfully
          </Text>
        </Animated.View>

        {/* User greeting */}
        <Animated.View
          style={[
            styles.greetingCard,
            {
              opacity: fadeAnim,
              backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5',
            },
          ]}
        >
          <Ionicons name="person-circle" size={40} color={Colors.light.primary} />
          <Text style={[styles.greetingText, { color: themeColors.text }]}>
            Ready to explore creatives near you
          </Text>
        </Animated.View>

        {/* Spacer */}
        <View style={{ flex: 1 }} />

        {/* Continue Button */}
        <Animated.View style={[styles.buttonContainer, { opacity: fadeAnim }]}>
          <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
            <View style={styles.buttonGradient}>
              <Text style={styles.continueButtonText}>Let's Go</Text>
              <Ionicons name="arrow-forward" size={20} color="#0F1419" />
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  successIconContainer: {
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  greetingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
    gap: 12,
    width: '100%',
  },
  greetingText: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  buttonContainer: {
    width: '100%',
  },
  continueButton: {
    width: '100%',
    borderRadius: 30,
    overflow: 'hidden',
  },
  buttonGradient: {
    backgroundColor: Colors.light.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  continueButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F1419',
  },
});
