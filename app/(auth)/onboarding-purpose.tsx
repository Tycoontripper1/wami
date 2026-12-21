import Step, { OptionTile } from '@/components/onboarding/Step';
import { setPurpose } from '@/store/onboardingSlice';
import { RootState } from '@/store/store';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

export default function OnboardingPurposeScreen() {
  const router = useRouter();
  const dispatch = useDispatch();

  const savedPurpose = useSelector((state: RootState) => state.onboarding.purpose);
  const [selectedPurpose, setSelectedPurpose] = useState<'discover' | 'promote' | 'both' | null>(savedPurpose);

  const handleSkip = () => {
    router.replace('./sign-in' as any);
  };

  const handleNext = () => {
    if (selectedPurpose) {
      dispatch(setPurpose(selectedPurpose));
    }
    // Route to creative onboarding if user wants to promote
    if (selectedPurpose === 'promote' || selectedPurpose === 'both') {
      router.push('./creative-categories' as any);
    } else {
      router.push('./onboarding-interests' as any);
    }
  };

  return (
    <Step
      step={2}
      headline={[['What brings', { art: 'search', tilt: -8 }], ['you to Wami?']]}
      subtitle="So we show you the right things first."
      onSkip={handleSkip}
      onNext={handleNext}
      disabled={!selectedPurpose}
    >
      <OptionTile art="search" title="Find creatives" subtitle="Book them or buy their work" selected={selectedPurpose === 'discover'} onPress={() => setSelectedPurpose('discover')} />
      <OptionTile art="megaphone" title="Get booked" subtitle="Show your services and products" selected={selectedPurpose === 'promote'} onPress={() => setSelectedPurpose('promote')} />
      <OptionTile art="bagstar" title="Both" subtitle="I hire and I get hired" selected={selectedPurpose === 'both'} onPress={() => setSelectedPurpose('both')} />
    </Step>
  );
}
