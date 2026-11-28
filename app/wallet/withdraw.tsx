import { formatAmountInput, parseAmount } from '@/utils/money';
import WamiLoader from '@/components/WamiLoader';
import Colors from '@/constants/Colors';
import { Bank, getBanks, resolveAccount } from '@/services/api/banksService';
import { requestPayout } from '@/services/api/sellerService';
import { Ionicons } from '@/components/FlatIcon';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { Alert } from '@/components/AppAlert';
import { Text, TextInput } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function WithdrawScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [amount, setAmount] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bank, setBank] = useState<Bank | null>(null);
  const [banks, setBanks] = useState<Bank[] | null>(null);
  const [banksError, setBanksError] = useState(false);
  const [picking, setPicking] = useState(false);
  const [search, setSearch] = useState('');
  const [accountName, setAccountName] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadBanks = () => {
    setBanksError(false);
    getBanks()
      .then(setBanks)
      .catch(() => setBanksError(true));
  };

  // The bank list, once.
  useEffect(loadBanks, []);

  // With a bank and all ten digits, look up the name on the account.
  useEffect(() => {
    setAccountName('');
    setCheckError('');
    const number = accountNumber.trim();
    if (!bank || number.length !== 10) return;
    let live = true;
    setChecking(true);
    const timer = setTimeout(() => {
      resolveAccount(number, bank.code)
        .then((name) => live && setAccountName(name))
        .catch((e: any) => live && setCheckError(e?.message ?? 'We could not check that account.'))
        .finally(() => live && setChecking(false));
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
      setChecking(false);
    };
  }, [accountNumber, bank]);

  const shownBanks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (banks ?? []).filter((b) => !q || b.name.toLowerCase().includes(q));
  }, [banks, search]);

  const themeColors = {
    background: isDark ? '#000' : '#fff',
    text: isDark ? '#fff' : '#0F1419',
    subText: isDark ? '#999' : '#666',
    border: isDark ? '#333' : '#e0e0e0',
    inputBg: isDark ? '#1a1a1a' : '#f9f9f9',
  };

  const handleWithdraw = async () => {
    const numericAmount = parseAmount(amount);
    if (!numericAmount || numericAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount to withdraw.');
      return;
    }
    if (!bank || accountNumber.trim().length !== 10) {
      Alert.alert('Missing bank details', 'Pick your bank and enter your 10-digit account number.');
      return;
    }
    if (!accountName) {
      Alert.alert('Account not checked yet', checkError || 'Wait for the account name to show, then try again.');
      return;
    }

    setIsSubmitting(true);
    try {
      await requestPayout({
        amount: numericAmount,
        bank_details: {
          account_number: accountNumber.trim(),
          account_name: accountName,
          bank_code: bank.code,
        },
      });
      Alert.alert('Payout Requested', "We've received your withdrawal request. It's now pending review.", [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      console.error('Failed to request payout:', error);
      Alert.alert("Couldn't Request Payout", error?.message ?? 'Something went wrong while submitting your withdrawal. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: themeColors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <WamiLoader visible={!!isSubmitting} message="Sending your request…" variant="light" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={themeColors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: themeColors.text }]}>Withdraw</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.iconContainer}>
          <View style={styles.iconCircle}>
            <Ionicons name="arrow-up" size={48} color={Colors.light.primary} />
          </View>
        </View>
        <Text style={[styles.title, { color: themeColors.text }]}>Withdraw Funds</Text>
        <Text style={[styles.subtitle, { color: themeColors.subText }]}>
          Request a payout to your linked bank account. Requests are reviewed before funds are released.
        </Text>

        <Text style={[styles.inputLabel, { color: themeColors.subText }]}>Amount (₦)</Text>
        <TextInput
          style={[styles.input, { backgroundColor: themeColors.inputBg, color: themeColors.text, borderColor: themeColors.border }]}
          value={amount}
          onChangeText={(t) => setAmount(formatAmountInput(t, { decimals: true }))}
          keyboardType="numeric"
          placeholder="e.g. 20000"
          placeholderTextColor={themeColors.subText}
        />

        <Text style={[styles.inputLabel, { color: themeColors.subText }]}>Bank</Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={bank ? `Bank: ${bank.name}. Change` : 'Choose your bank'}
          style={[styles.input, styles.select, { backgroundColor: themeColors.inputBg, borderColor: themeColors.border }]}
          onPress={() => (banksError ? loadBanks() : setPicking(true))}
          disabled={!banks && !banksError}
        >
          <Text style={{ flex: 1, fontSize: 15, color: bank ? themeColors.text : themeColors.subText }} numberOfLines={1}>
            {bank ? bank.name : banks ? 'Choose your bank' : banksError ? 'Could not load banks. Tap to retry' : 'Loading banks…'}
          </Text>
          <Ionicons name="chevron-down" size={18} color={themeColors.subText} />
        </TouchableOpacity>

        <Text style={[styles.inputLabel, { color: themeColors.subText }]}>Account Number</Text>
        <TextInput
          style={[styles.input, { backgroundColor: themeColors.inputBg, color: themeColors.text, borderColor: themeColors.border }]}
          value={accountNumber}
          onChangeText={(t) => setAccountNumber(t.replace(/[^0-9]/g, '').slice(0, 10))}
          keyboardType="number-pad"
          maxLength={10}
          placeholder="10 digits"
          placeholderTextColor={themeColors.subText}
        />

        <View style={styles.nameRow} accessibilityLiveRegion="polite">
          {checking ? (
            <>
              <ActivityIndicator size="small" color={Colors.light.primary} />
              <Text style={[styles.nameText, { color: themeColors.subText }]}>Checking the account…</Text>
            </>
          ) : accountName ? (
            <>
              <Ionicons name="checkmark-circle" size={18} color="#2E9E5B" />
              <Text style={[styles.nameText, { color: themeColors.text, fontWeight: '700' }]}>{accountName}</Text>
            </>
          ) : checkError ? (
            <Text style={[styles.nameText, { color: '#E5484D' }]}>{checkError}</Text>
          ) : (
            <Text style={[styles.nameText, { color: themeColors.subText }]}>
              The name on the account shows here, so you know the money goes to the right place.
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={[styles.submitButton, isSubmitting && { opacity: 0.7 }]}
          onPress={handleWithdraw}
          disabled={isSubmitting}
        >
          {isSubmitting ? <ActivityIndicator color="#0F1419" /> : <Text style={styles.submitButtonText}>Request Withdrawal</Text>}
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={picking} animationType="slide" onRequestClose={() => setPicking(false)}>
        <View style={[styles.sheet, { backgroundColor: themeColors.background, paddingTop: insets.top + 10 }]}>
          <View style={styles.sheetHead}>
            <Text style={[styles.headerTitle, { color: themeColors.text }]}>Choose your bank</Text>
            <TouchableOpacity onPress={() => setPicking(false)} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={24} color={themeColors.text} />
            </TouchableOpacity>
          </View>
          <View style={{ paddingHorizontal: 20 }}>
            <TextInput
              style={[styles.input, { backgroundColor: themeColors.inputBg, color: themeColors.text, borderColor: themeColors.border }]}
              value={search}
              onChangeText={setSearch}
              placeholder="Search banks"
              placeholderTextColor={themeColors.subText}
              autoFocus
            />
          </View>
          <FlatList
            data={shownBanks}
            keyExtractor={(item) => item.code + item.name}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.bankRow, { borderColor: themeColors.border }]}
                onPress={() => {
                  setBank(item);
                  setPicking(false);
                  setSearch('');
                }}
              >
                <Text style={{ flex: 1, fontSize: 15, color: themeColors.text }}>{item.name}</Text>
                {bank?.code === item.code ? <Ionicons name="checkmark" size={18} color={Colors.light.primary} /> : null}
              </TouchableOpacity>
            )}
            ListEmptyComponent={<Text style={{ padding: 20, color: themeColors.subText }}>{banks ? 'No bank matches that.' : 'Loading banks…'}</Text>}
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  select: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch', marginTop: 8, marginBottom: 24, minHeight: 22 },
  nameText: { fontSize: 13.5, lineHeight: 19, flexShrink: 1 },
  sheet: { flex: 1 },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 14 },
  bankRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backButton: {
    padding: 4,
    marginLeft: -4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 60,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 24,
    marginTop: 12,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(0,188,212,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  inputLabel: {
    alignSelf: 'flex-start',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    width: '100%',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 15,
  },
  submitButton: {
    width: '100%',
    backgroundColor: Colors.light.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 28,
  },
  submitButtonText: {
    color: '#0F1419',
    fontSize: 16,
    fontWeight: '700',
  },
});
