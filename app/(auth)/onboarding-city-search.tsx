import Step, { useStepColors } from '@/components/onboarding/Step';
import { setSelectedCity } from '@/store/onboardingSlice';
import { RootState } from '@/store/store';
import { POPULAR_CITIES } from '@/types/onboarding';
import { Ionicons } from '@/components/FlatIcon';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text, TextInput } from '@/components/AppText';
import { useDispatch, useSelector } from 'react-redux';

export default function OnboardingCitySearchScreen() {
  const router = useRouter();
  const c = useStepColors();
  const dispatch = useDispatch();

  const savedCity = useSelector((state: RootState) => state.onboarding.selectedCity);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCityState] = useState<string | undefined>(savedCity);

  const filteredCities = searchQuery
    ? POPULAR_CITIES.filter((city) => city.toLowerCase().includes(searchQuery.toLowerCase()))
    : POPULAR_CITIES;

  const handleCitySelect = (city: string) => {
    setSelectedCityState(city);
    dispatch(setSelectedCity(city));
  };

  const handleSkip = () => {
    router.push('./onboarding-notifications' as any);
  };

  const handleNext = () => {
    router.push('./onboarding-notifications' as any);
  };

  return (
    <Step
      step={5}
      headline={[['Which', { art: 'city', tilt: -5 }, 'city?']]}
      subtitle="We'll show you creatives there."
      onSkip={handleSkip}
      onNext={handleNext}
      disabled={!selectedCity}
    >
      <View style={[styles.search, { backgroundColor: c.tile }]}>
        <Ionicons name="search" size={18} color={c.sub} />
        <TextInput
          style={[styles.input, { color: c.text }]}
          placeholder="Search for a city"
          placeholderTextColor={c.sub}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {filteredCities.map((city) => {
          const on = selectedCity === city;
          return (
            <TouchableOpacity key={city} onPress={() => handleCitySelect(city)} activeOpacity={0.85} style={[styles.city, { backgroundColor: on ? '#00BCD4' : c.tile }]}>
              <Text style={[styles.cityName, { color: on ? '#0A3A44' : c.text }]}>{city}</Text>
              {on ? <Ionicons name="checkmark-circle" size={20} color="#0A3A44" /> : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </Step>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, borderRadius: 10, paddingHorizontal: 14, marginBottom: 12 },
  input: { flex: 1, fontSize: 15, height: 46 },
  city: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48, borderRadius: 12, paddingHorizontal: 16, marginBottom: 8 },
  cityName: { fontSize: 15, fontWeight: '800' },
});
