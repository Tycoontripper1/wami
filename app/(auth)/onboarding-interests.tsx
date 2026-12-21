import Step, { useStepColors } from '@/components/onboarding/Step';
import { categoryDrawing } from '@/constants/OnboardingArt';
import { toggleInterest } from '@/store/onboardingSlice';
import { RootState } from '@/store/store';
import { useCategories } from '@/hooks/useCategories';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '@/components/AppText';
import { useDispatch, useSelector } from 'react-redux';

export default function OnboardingInterestsScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  const categories = useCategories();
  const c = useStepColors();

  const selectedInterests = useSelector((state: RootState) => state.onboarding.interests);

  const handleToggleInterest = (interest: string) => {
    dispatch(toggleInterest(interest));
  };

  const handleSkip = () => {
    router.replace('./sign-in' as any);
  };

  const handleNext = () => {
    router.push('./onboarding-location' as any);
  };

  return (
    <Step
      step={3}
      headline={[['What do you', { art: 'balloons', tilt: 8 }], ['love?']]}
      subtitle="Pick as many as you like."
      onSkip={handleSkip}
      onNext={handleNext}
      disabled={selectedInterests.length === 0}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {categories.map(({ name: interest }) => {
            const on = selectedInterests.includes(interest);
            const drawing = categoryDrawing(interest);
            return (
              <View key={interest} style={styles.cell}>
                <TouchableOpacity
                  onPress={() => handleToggleInterest(interest)}
                  activeOpacity={0.85}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={[styles.tile, { backgroundColor: on ? '#00BCD4' : c.tile }]}
                >
                  <View style={[styles.artBack, on && styles.artOn]}>
                    <Image source={drawing.src} style={styles.art} resizeMode="contain" />
                  </View>
                  <Text style={[styles.label, { color: on ? '#0A3A44' : c.text }]} numberOfLines={2}>
                    {interest}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </Step>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  cell: { width: '33.333%', padding: 5 },
  tile: { borderRadius: 18, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6, minHeight: 112 },
  artBack: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  artOn: { backgroundColor: '#FFFFFF' },
  art: { width: 50, height: 50 },
  label: { fontSize: 12.5, lineHeight: 16, fontWeight: '800', textAlign: 'center', marginTop: 6 },
});
