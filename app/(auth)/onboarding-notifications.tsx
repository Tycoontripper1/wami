import Step, { useStepColors } from '@/components/onboarding/Step';
import { ONBOARDING_ART } from '@/constants/OnboardingArt';
import { setLocation, setNotificationsEnabled } from '@/store/onboardingSlice';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import { Alert } from '@/components/AppAlert';
import { Text } from '@/components/AppText';
import { useDispatch } from 'react-redux';

export default function OnboardingNotificationsScreen() {
  const router = useRouter();
  const c = useStepColors();
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(false);

  const proceedAfterNotifications = async () => {
    // Request location permissions
    const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
    
    if (locationStatus === 'granted') {
      try {
        const location = await Location.getCurrentPositionAsync({});
        dispatch(setLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        }));
      } catch (error) {
        console.log('Error getting location:', error);
      }
    }

    // Navigate to completion screen
    router.push('./onboarding-complete' as any);
  };

  const requestPermissions = async () => {
    setIsLoading(true);
    try {
      const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

      if (isExpoGo && Platform.OS === 'android') {
        Alert.alert(
          'Expo Go Limitation',
          'Push notifications are not supported in Expo Go on Android. Please use a development build to test this feature.',
          [{ text: 'Continue', onPress: () => proceedAfterNotifications() }]
        );
        return;
      }

      // Request notification permissions
      const { status: notificationStatus } = await Notifications.requestPermissionsAsync();
      dispatch(setNotificationsEnabled(notificationStatus === 'granted'));
      
      await proceedAfterNotifications();
    } catch (error) {
      console.error('Error requesting permissions:', error);
      Alert.alert('Error', 'Failed to request permissions. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDontAllow = () => {
    dispatch(setNotificationsEnabled(false));
    router.push('./onboarding-complete' as any);
  };

  const handleAllow = () => {
    requestPermissions();
  };

  return (
    <Step
      step={6}
      headline={[['Stay in', { art: 'bell', tilt: 10 }], ['the loop.']]}
      subtitle={Platform.OS === 'ios' ? "We'll ask to notify you, then for your location to show creatives nearby." : 'Know the moment something needs you.'}
      onSkip={handleDontAllow}
      skipLabel="Not now"
      onNext={handleAllow}
      nextLabel="Turn on notifications"
      loading={isLoading}
    >
      {/* what you will hear about */}
      {EXAMPLES.map((e) => (
        <View key={e.text} style={[styles.row, { backgroundColor: c.tile }]}>
          <Image source={ONBOARDING_ART[e.art].src} style={styles.art} resizeMode="contain" />
          <Text style={[styles.text, { color: c.text }]}>{e.text}</Text>
        </View>
      ))}
    </Step>
  );
}

const EXAMPLES = [
  { art: 'calendar', text: 'A creative accepts your booking' },
  { art: 'rider', text: 'Your order is on the way' },
  { art: 'megaphone', text: 'Someone sends you a message' },
] as const;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 18, padding: 14, marginBottom: 10 },
  art: { width: 46, height: 46 },
  text: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '800' },
});
