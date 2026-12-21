import Step, { OptionTile } from '@/components/onboarding/Step';
import { setLocationType } from '@/store/onboardingSlice';
import { RootState } from '@/store/store';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

export default function OnboardingLocationScreen() {
  const router = useRouter();
  const dispatch = useDispatch();

  const savedLocationType = useSelector((state: RootState) => state.onboarding.locationType);
  const [selectedLocation, setSelectedLocation] = useState<'near_me' | 'specific_city' | 'anywhere' | null>(
    savedLocationType
  );

  const handleSkip = () => {
    router.replace('./sign-in' as any);
  };

  const handleNext = () => {
    if (selectedLocation) {
      dispatch(setLocationType(selectedLocation));
    }

    // If specific city selected, go to city search
    if (selectedLocation === 'specific_city') {
      router.push('./onboarding-city-search' as any);
    } else {
      // Otherwise go to notifications
      router.push('./onboarding-notifications' as any);
    }
  };

  return (
    <Step
      step={4}
      headline={[['Where should', { art: 'nearby', tilt: 6 }], ['we look?']]}
      subtitle="You can change this any time."
      onSkip={handleSkip}
      onNext={handleNext}
      disabled={!selectedLocation}
    >
      <OptionTile art="nearby" title="Near me" subtitle="Creatives around where I am" selected={selectedLocation === 'near_me'} onPress={() => setSelectedLocation('near_me')} />
      <OptionTile art="city" title="A city" subtitle="I'll pick which one" selected={selectedLocation === 'specific_city'} onPress={() => setSelectedLocation('specific_city')} />
      <OptionTile art="globe" title="Anywhere" subtitle="Show me everyone" selected={selectedLocation === 'anywhere'} onPress={() => setSelectedLocation('anywhere')} />
    </Step>
  );
}
