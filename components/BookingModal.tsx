import Colors from '@/constants/Colors';
import StoryScene from '@/components/StoryScene';
import ZigzagBackdrop from '@/components/ZigzagBackdrop';
import { categoryArt } from '@/constants/IconArt';
import { STEP_ART } from '@/constants/StepArt';
import { createBooking } from '@/services/api/bookingsService';
import { addBooking, Booking } from '@/store/bookingsSlice';
import { Ionicons } from '@/components/FlatIcon';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { Alert } from '@/components/AppAlert';
import { Text, TextInput } from '@/components/AppText';
import { useDispatch } from 'react-redux';

interface BookingModalProps {
  visible: boolean;
  onClose: () => void;
  // The listing being booked (POST /bookings' listing_id). The creative and
  // the price come from the listing on the server.
  listingId: string;
  /** What the listing costs, for the summary. The server decides the real amount. */
  price?: number;
  creative: {
    id: string;
    name: string;
    role: string;
    image?: string;
  };
  onViewBooking?: (bookingId: string) => void;
  onMessage?: () => void;
}

const PROJECT_TYPES = ['Photoshoot', 'Event', 'Branding', 'Custom Project'];

const TIME_SLOTS = [
  '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM',
];

const generateDates = () => {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    dates.push({
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      date: date.getDate(),
      month: date.toLocaleDateString('en-US', { month: 'short' }),
      full: date.toISOString().split('T')[0],
    });
  }
  return dates;
};

// Where a request is now (the first) and what comes after.
const NEXT_STEPS = [
  { art: STEP_ART.bubble, text: 'Sent' },
  { art: STEP_ART.calendar, text: 'Accepted' },
  { art: STEP_ART.coins, text: 'You pay' },
  { art: STEP_ART.medal, text: 'Done' },
];

const STEP_LABELS = ['Project', 'Schedule', 'Summary', 'Done'];

// "02:00 PM" on 2026-11-05 as a moment in time, the way the API wants it.
const toScheduledAt = (date: string, time: string) => {
  const [hm, ap] = time.split(' ');
  let [h, m] = hm.split(':').map(Number);
  if (ap === 'PM' && h < 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;
  const [y, mo, d] = date.split('-').map(Number);
  return new Date(y, mo - 1, d, h, m).toISOString();
};

export default function BookingModal({ visible, onClose, listingId, price, creative, onViewBooking, onMessage }: BookingModalProps) {
  const dispatch = useDispatch();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [step, setStep] = useState(1);

  // Step 1
  const [projectType, setProjectType] = useState<string | null>(null);
  const [description, setDescription] = useState('');

  // Step 2
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  // Result
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dates = generateDates();

  const themeColors = {
    background: isDark ? '#1a1a1a' : '#fff',
    text: isDark ? '#fff' : '#0F1419',
    subText: isDark ? '#999' : '#666',
    cardBg: isDark ? '#2a2a2a' : '#f5f5f5',
    border: isDark ? '#333' : '#e0e0e0',
  };

  const resetAndClose = () => {
    setStep(1);
    setProjectType(null);
    setDescription('');
    setSelectedDate(null);
    setSelectedTime(null);
    setBookingRef(null);
    onClose();
  };

  const goNext = () => setStep((s) => Math.min(s + 1, 4));
  const goBack = () => (step === 1 || step === 4 ? resetAndClose() : setStep((s) => s - 1));

  const handleConfirmBooking = async () => {
    setIsSubmitting(true);
    try {
      const apiBooking = await createBooking({
        listing_id: listingId,
        scheduled_at: toScheduledAt(selectedDate!, selectedTime!),
        project_title: `${projectType} with ${creative.name}`,
        notes: description.trim() || undefined,
      });

      const ref = String(apiBooking.data?.id ?? `WB-${Date.now().toString().slice(-8)}`);
      const booking: Booking = {
        id: ref,
        creativeId: creative.id,
        creativeName: creative.name,
        creativeRole: creative.role,
        creativeImage: creative.image,
        date: selectedDate!,
        time: selectedTime!,
        notes: description.trim() || undefined,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      dispatch(addBooking(booking));
      setBookingRef(ref);
      goNext();
    } catch (error: any) {
      console.error('Failed to create booking:', error);
      Alert.alert("Couldn't send your request", error?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const step1Valid = projectType && description.trim().length > 0;
  const step2Valid = selectedDate && selectedTime;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: themeColors.background }]}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={goBack} style={styles.closeButton}>
              <Ionicons name={step === 1 || step === 4 ? 'close' : 'arrow-back'} size={24} color={themeColors.text} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: themeColors.text }]}>
              {step < 4 ? `Step ${step} of 3` : ''}
            </Text>
            <TouchableOpacity onPress={resetAndClose} style={styles.closeButton}>
              {step < 4 && <Ionicons name="close" size={24} color={themeColors.text} />}
            </TouchableOpacity>
          </View>

          {/* Step indicator */}
          {step < 4 && (
            <View style={styles.stepIndicatorRow}>
              {STEP_LABELS.slice(0, 3).map((label, i) => (
                <View key={label} style={styles.stepIndicatorItem}>
                  <View
                    style={[
                      styles.stepDot,
                      {
                        backgroundColor: i + 1 <= step ? Colors.light.primary : themeColors.cardBg,
                        borderColor: i + 1 <= step ? Colors.light.primary : themeColors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: i + 1 <= step ? '#0F1419' : themeColors.subText, fontSize: 12, fontWeight: '700' }}>
                      {i + 1}
                    </Text>
                  </View>
                  <Text style={[styles.stepIndicatorLabel, { color: i + 1 === step ? Colors.light.primary : themeColors.subText }]}>
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* STEP 1 — Project details */}
            {step === 1 && (
              <>
                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Project Type</Text>
                <View style={styles.chipsRow}>
                  {PROJECT_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: projectType === type ? Colors.light.primary : themeColors.cardBg,
                          borderColor: projectType === type ? Colors.light.primary : themeColors.border,
                        },
                      ]}
                      onPress={() => setProjectType(type)}
                    >
                      <Text style={{ color: projectType === type ? '#0F1419' : themeColors.text, fontSize: 13, fontWeight: '500' }}>
                        {type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Project Description</Text>
                <TextInput
                  style={[styles.notesInput, { backgroundColor: themeColors.cardBg, color: themeColors.text, borderColor: themeColors.border }]}
                  placeholder="Describe what you need..."
                  placeholderTextColor={themeColors.subText}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                />

              </>
            )}

            {/* STEP 2 — Date & time */}
            {step === 2 && (
              <>
                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Select Date</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.datesContainer}>
                  {dates.map((d) => (
                    <TouchableOpacity
                      key={d.full}
                      style={[
                        styles.dateCard,
                        { backgroundColor: selectedDate === d.full ? Colors.light.primary : themeColors.cardBg },
                      ]}
                      onPress={() => setSelectedDate(d.full)}
                    >
                      <Text style={[styles.dateDay, { color: selectedDate === d.full ? '#0F1419' : themeColors.subText }]}>{d.day}</Text>
                      <Text style={[styles.dateNum, { color: selectedDate === d.full ? '#0F1419' : themeColors.text }]}>{d.date}</Text>
                      <Text style={[styles.dateMonth, { color: selectedDate === d.full ? '#0F1419' : themeColors.subText }]}>{d.month}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Select Time</Text>
                <View style={styles.timesContainer}>
                  {TIME_SLOTS.map((time) => (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.timeCard,
                        {
                          backgroundColor: selectedTime === time ? Colors.light.primary : themeColors.cardBg,
                          borderColor: selectedTime === time ? Colors.light.primary : themeColors.border,
                        },
                      ]}
                      onPress={() => setSelectedTime(time)}
                    >
                      <Text style={{ color: selectedTime === time ? '#0F1419' : themeColors.text, fontSize: 14, fontWeight: '500' }}>
                        {time}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* STEP 3 — Summary */}
            {step === 3 && (
              <>
                <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Order Summary</Text>
                <View style={[styles.summaryCard, { backgroundColor: themeColors.cardBg }]}>
                  <View style={styles.summaryRow}>
                    <Text style={{ color: themeColors.subText, fontSize: 14 }}>Project</Text>
                    <Text style={{ color: themeColors.text, fontSize: 14, fontWeight: '600' }}>{projectType}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={{ color: themeColors.subText, fontSize: 14 }}>Date & Time</Text>
                    <Text style={{ color: themeColors.text, fontSize: 14, fontWeight: '600' }}>{selectedDate} · {selectedTime}</Text>
                  </View>
                  <View style={[styles.divider, { backgroundColor: themeColors.border }]} />
                  {price ? (
                    <>
                      <View style={styles.summaryRow}>
                        <Text style={{ color: themeColors.text, fontSize: 16, fontWeight: '700' }}>Price</Text>
                        <Text style={{ color: Colors.light.primary, fontSize: 18, fontWeight: '800' }}>₦{price.toLocaleString()}</Text>
                      </View>
                    </>
                  ) : null}
                </View>

                <Text style={{ color: themeColors.subText, fontSize: 14, lineHeight: 21 }}>
                  {creative.name} gets your request first. You pay once they accept, and Wami holds the money until the work is done.
                </Text>
              </>
            )}

            {/* STEP 4 — Success */}
            {step === 4 && (
              <View style={styles.successContainer}>
                <View style={styles.successIconWrap}>
                  <StoryScene art="booking" size={100} />
                </View>
                <Text style={[styles.successTitle, { color: themeColors.text }]}>Request sent</Text>
                <Text style={[styles.successSub, { color: themeColors.subText }]}>
                  {creative.name} replies first. You pay only after they accept.
                </Text>

                {/* What was asked for, as the same ticket the cart and checkout use */}
                <View style={[styles.ticket, { backgroundColor: themeColors.cardBg }]}>
                  <View style={styles.wall}>
                    <ZigzagBackdrop width={88} height={100} band="#FFC233" />
                    <View style={styles.print}>
                      <Image source={categoryArt(`${creative.role} ${projectType}`)} style={styles.drawing} />
                    </View>
                  </View>
                  <View style={styles.ticketBody}>
                    <Text style={[styles.ticketName, { color: themeColors.text }]} numberOfLines={1}>
                      {projectType} with {creative.name}
                    </Text>
                    <Text style={[styles.ticketMeta, { color: themeColors.subText }]}>
                      {new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} at {selectedTime}
                    </Text>
                    <Text style={[styles.ticketMeta, { color: themeColors.subText }]}>Booking {bookingRef}</Text>
                  </View>
                </View>

                <View style={styles.nextRow}>
                  {NEXT_STEPS.map((next, i) => (
                    <View key={next.text} style={styles.next}>
                      <View style={[styles.nextTile, { backgroundColor: i === 0 ? (isDark ? '#12343A' : '#E3F7FA') : themeColors.cardBg }]}>
                        <Image source={next.art} style={[styles.nextArt, i > 0 && styles.later]} />
                      </View>
                      <Text style={[styles.nextText, { color: i === 0 ? themeColors.text : themeColors.subText }]}>{next.text}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Footer buttons */}
          {step === 1 && (
            <TouchableOpacity style={[styles.bookButton, !step1Valid && styles.bookButtonDisabled]} onPress={goNext} disabled={!step1Valid}>
              <Text style={styles.bookButtonText}>Continue</Text>
            </TouchableOpacity>
          )}
          {step === 2 && (
            <TouchableOpacity style={[styles.bookButton, !step2Valid && styles.bookButtonDisabled]} onPress={goNext} disabled={!step2Valid}>
              <Text style={styles.bookButtonText}>Continue</Text>
            </TouchableOpacity>
          )}
          {step === 3 && (
            <TouchableOpacity
              style={[styles.bookButton, isSubmitting && styles.bookButtonDisabled]}
              onPress={handleConfirmBooking}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#0F1419" />
              ) : (
                <Text style={styles.bookButtonText}>Send request</Text>
              )}
            </TouchableOpacity>
          )}
          {step === 4 && (
            <View style={styles.successButtonsRow}>
              <TouchableOpacity
                style={[styles.secondaryButton, { backgroundColor: themeColors.cardBg }]}
                onPress={() => {
                  resetAndClose();
                  onMessage?.();
                }}
              >
                <Text style={{ color: themeColors.text, fontSize: 15, fontWeight: '600' }}>Message</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bookButton, { flex: 1, marginTop: 0 }]}
                onPress={() => {
                  resetAndClose();
                  onViewBooking?.(bookingRef!);
                }}
              >
                <Text style={styles.bookButtonText}>View Booking</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '92%', padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '700' },
  closeButton: { padding: 4, width: 32 },
  stepIndicatorRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  stepIndicatorItem: { alignItems: 'center', flex: 1, gap: 4 },
  stepDot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  stepIndicatorLabel: { fontSize: 11, fontWeight: '600' },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12, marginTop: 4 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  chip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1 },
  datesContainer: { marginBottom: 24 },
  dateCard: { alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16, marginRight: 10, minWidth: 70 },
  dateDay: { fontSize: 12, fontWeight: '500', marginBottom: 4 },
  dateNum: { fontSize: 20, fontWeight: '700', marginBottom: 2 },
  dateMonth: { fontSize: 12 },
  timesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  timeCard: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1 },
  notesInput: { borderRadius: 10, borderWidth: 1, padding: 14, fontSize: 15, minHeight: 80, textAlignVertical: 'top', marginBottom: 20 },
  summaryCard: { borderRadius: 16, padding: 16, gap: 10, marginBottom: 24 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  divider: { height: 1 },
  successContainer: { alignItems: 'center', paddingVertical: 20 },
  successIconWrap: { marginBottom: 16 },
  successTitle: { fontSize: 26, fontWeight: '900', marginBottom: 6 },
  successSub: { fontSize: 15, lineHeight: 21, textAlign: 'center', marginBottom: 20 },
  ticket: { alignSelf: 'stretch', flexDirection: 'row', borderRadius: 18, overflow: 'hidden', minHeight: 100 },
  wall: { width: 88, overflow: 'hidden', backgroundColor: '#FFB300', alignItems: 'center', justifyContent: 'center' },
  print: { position: 'absolute', padding: 8, borderRadius: 10, backgroundColor: '#FFFFFF', transform: [{ rotate: '-5deg' }] },
  drawing: { width: 44, height: 44 },
  ticketBody: { flex: 1, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 12 },
  ticketName: { fontSize: 15, fontWeight: '800', marginBottom: 2 },
  ticketMeta: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  nextRow: { alignSelf: 'stretch', flexDirection: 'row', gap: 8, marginTop: 18 },
  next: { flex: 1, alignItems: 'center', gap: 6 },
  nextTile: { alignSelf: 'stretch', height: 60, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  nextArt: { width: 40, height: 40 },
  later: { opacity: 0.4 },
  nextText: { fontSize: 12, fontWeight: '700' },
  bookButton: { backgroundColor: Colors.light.primary, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  bookButtonDisabled: { opacity: 0.5 },
  bookButtonText: { color: '#0F1419', fontSize: 16, fontWeight: '600' },
  successButtonsRow: { flexDirection: 'row', gap: 12, marginTop: 10 },
  secondaryButton: { flex: 1, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
