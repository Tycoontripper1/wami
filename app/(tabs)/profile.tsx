import { categoryArt } from '@/constants/IconArt';
import PullRefresh from '@/components/PullRefresh';
import { absoluteUrl } from '@/utils/mediaUrl';
import { genderOf } from '@/constants/Avatars';
import AvatarFallback from '@/components/AvatarFallback';
import Colors from '@/constants/Colors';
import { INSTAGRAM_IMPORT_ENABLED } from '@/constants/Features';
import { getAllMyBookings } from '@/services/api/bookingsService';
import { profileService } from '@/services/api/profileService';
import { authService } from '@/services/authService';
import { signOut, updateUser } from '@/store/authSlice';
import { RootState } from '@/store/store';
import { extractList } from '@/utils/extractList';
import { Ionicons } from '@/components/FlatIcon';
import FlatIllustration from '@/components/illustrations/FlatIllustration';
import RoleBadge from '@/components/RoleBadge';
import { roleOf } from '@/utils/accountRole';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { Text } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GuestPrompt from '@/components/GuestPrompt';
import { useDispatch, useSelector } from 'react-redux';

/* The profile screen's own drawings, one per row. */
const ICONS = {
  'edit-profile': require('@/assets/icons/edit-profile.png'),
  'wallet': require('@/assets/icons/wallet.png'),
  'products': require('@/assets/icons/products.png'),
  'availability': require('@/assets/icons/availability.png'),
  'instagram': require('@/assets/icons/instagram.png'),
  'orders': require('@/assets/icons/orders.png'),
  'bookings': require('@/assets/icons/bookings.png'),
  'saved': require('@/assets/icons/saved.png'),
  'addresses': require('@/assets/icons/addresses.png'),
  'notifications': require('@/assets/icons/notifications.png'),
  'location': require('@/assets/icons/location.png'),
  'privacy': require('@/assets/icons/privacy.png'),
  'help': require('@/assets/icons/help.png'),
  'about': require('@/assets/icons/about.png'),
  'creative': require('@/assets/icons/creative.png'),
  'logout': require('@/assets/icons/logout.png'),
};

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const dispatch = useDispatch();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const user = useSelector((state: RootState) => state.auth.user);
  // Creatives are accounts set up to promote (or both promote and discover).
  const isCreative = user?.account_type === 'promote' || user?.account_type === 'both';
  const favouritesCount = useSelector((state: RootState) => state.favorites.items.length);
  // Real booking count from the backend's paginator; null until it loads.
  const [bookingsCount, setBookingsCount] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);



  const signedIn = useSelector((state: RootState) => state.auth.isAuthenticated);

  useEffect(() => {
    if (!signedIn) return;
    fetchProfile();
    // Counted on both sides: the server lists only the bookings where you are the creative unless asked for the buyer side too.
    getAllMyBookings()
      .then((list) => setBookingsCount(list.length))
      .catch((error) => console.error('Error fetching booking count:', error));
  }, [signedIn]);

  // Pulling the page down asks again for the profile and the booking count.
  const refreshAll = () =>
    signedIn
      ? Promise.all([
          fetchProfile(),
          getAllMyBookings()
            .then((list) => setBookingsCount(list.length))
            .catch((error) => console.error('Error fetching booking count:', error)),
        ])
      : undefined;

  const fetchProfile = async () => {
    try {
      setIsRefreshing(true);
      const response = await profileService.getProfile();
      if (response.success && response.data) {
        dispatch(updateUser(response.data));
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const themeColors = {
    background: isDark ? '#000' : '#fff',
    text: isDark ? '#fff' : '#0F1419',
    subText: isDark ? '#ccc' : '#666',
    cardBg: isDark ? '#1A1A1A' : '#F5F5F5',
    border: isDark ? '#333' : '#E0E0E0',
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      // Clear the persisted session as well — dispatching signOut() on its own
      // leaves the token in AsyncStorage, and the next cold start would restore
      // the session and sign the user straight back in.
      await authService.signOut();
      dispatch(signOut());
      setShowLogout(false);
      router.replace('/(auth)/sign-in');
    } finally {
      setLoggingOut(false);
    }
  };

  const menuSections: { title: string; items: any[] }[] = [
    {
      title: 'Account',
      items: [
        { art: ICONS['edit-profile'], label: 'Edit Profile', route: '/edit-profile' },
        { art: ICONS['wallet'], label: 'Wallet', route: '/wallet' },
        { art: ICONS['products'], label: 'My Products', route: '/my-products' },
        { art: ICONS['availability'], label: 'Manage Availability', route: '/creative-dashboard' },
        // Hidden in release builds until INSTAGRAM_IMPORT_ENABLED (the backend's
        // redirect address is not fixed yet); always available while developing.
        ...(INSTAGRAM_IMPORT_ENABLED || __DEV__
          ? [{ art: ICONS['instagram'], label: 'Instagram', route: '/connect-instagram?from=profile' }]
          : []),
      ],
    },
    {
      title: 'Activity',
      items: [
        { art: ICONS['orders'], label: 'My Orders', route: '/orders' },
        { art: ICONS['bookings'], label: 'Booking History', route: '/booking-history' },
        { art: ICONS['saved'], label: 'Saved', route: '/favourites' },
        { art: ICONS['addresses'], label: 'Saved Addresses', route: '/addresses' },
      ],
    },
    {
      title: 'Preferences',
      items: [
        { art: ICONS['notifications'], label: 'Notifications', route: '/notification-settings' },
        { art: ICONS['location'], label: 'Location Services', route: '/privacy' },
      ],
    },
    {
      title: 'Support',
      items: [
        { art: ICONS['privacy'], label: 'Privacy & Security', route: '/privacy' },
        { art: ICONS['help'], label: 'Help & Support', route: '/support' },
        { art: ICONS['about'], label: 'About', route: '/about' },
      ],
    },
  ];

  if (!signedIn) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.background, paddingTop: insets.top }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        <GuestPrompt
          illustration="town"
          title="Make Wami yours"
          message="Sign in to save creatives, book and buy, and keep your orders and chats in one place."
        />
        <View style={{ alignItems: 'center', paddingBottom: insets.bottom + 110, gap: 14 }}>
          <TouchableOpacity onPress={() => router.push('/support' as any)}>
            <Text style={{ color: Colors.light.primary, fontWeight: '700', fontSize: 15 }}>Help & Support</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/about' as any)}>
            <Text style={{ color: themeColors.subText, fontWeight: '600', fontSize: 14 }}>About Wami</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 128 }]}
        refreshControl={<PullRefresh onRefresh={refreshAll} progressViewOffset={insets.top} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: themeColors.text }]}>Profile</Text>
          <TouchableOpacity>
            <Ionicons name="settings" size={24} color={themeColors.text} />
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <TouchableOpacity style={[styles.profileCard, { backgroundColor: themeColors.cardBg }]} onPress={() => router.push('/edit-profile')}>
          <View style={styles.avatarContainer}>
            {absoluteUrl(user?.profile_image || user?.avatar) ? (
              <Image source={{ uri: absoluteUrl(user?.profile_image || user?.avatar) }} style={styles.avatar} />
            ) : (
              <AvatarFallback seed={user?.id ?? user?.email ?? user?.full_name} size={70} gender={genderOf((user as any)?.gender) ?? 'female'} />
            )}
            <TouchableOpacity style={styles.editAvatarButton} onPress={() => router.push('/edit-profile')}>
              <Ionicons name="camera" size={16} color="#0F1419" />
            </TouchableOpacity>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.userName, { color: themeColors.text }]}>
              {user?.full_name || (user?.first_name ? `${user.first_name} ${user.last_name}` : 'Guest User')}
            </Text>
            <View style={{ marginTop: 6, marginBottom: 4 }}>
              <RoleBadge role={roleOf(user?.account_type)} />
            </View>
            <Text style={[styles.userEmail, { color: themeColors.subText }]}>
              {user?.email || 'guest@wami.com'}
            </Text>
            <View style={styles.locationContainer}>
              <Ionicons name="location" size={14} color={themeColors.subText} />
              <Text style={[styles.userLocation, { color: themeColors.subText }]}>
                {user?.location?.city ? `${user.location.city}, ${user.location.country}` : 'Nigeria'}
              </Text>
            </View>
            {user?.username && (
              <Text style={[styles.userHandle, { color: Colors.light.primary }]}>
                @{user.username}
              </Text>
            )}
          </View>
          <Ionicons name="chevron-forward" size={24} color={themeColors.subText} />
        </TouchableOpacity>

        {/* Bio Section (New) */}
        {user?.bio && (
          <View style={[styles.bioSection, { backgroundColor: themeColors.cardBg }]}>
            <Text style={[styles.bioText, { color: themeColors.text }]}>{user.bio}</Text>
          </View>
        )}

        {/* Categories Section (New) */}
        {user?.categories && user.categories.length > 0 && (
          <View style={styles.categoriesSection}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
              {user.categories.map((cat: any) => (
                <View key={cat.id} style={[styles.categoryBadge, { backgroundColor: Colors.light.primary + '20' }]}>
                  <Image source={categoryArt(cat.name)} style={styles.categoryIcon} />
                  <Text style={[styles.categoryName, { color: Colors.light.primary }]}>{cat.name}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Become a Creative Banner — only for accounts that aren't creatives yet */}
        {!isCreative && (
          <TouchableOpacity
            style={styles.becomeCreativeCard}
            onPress={() => router.push('/(auth)/creative-categories' as any)}
          >
            <View style={styles.becomeCreativeContent}>
              <View style={styles.becomeCreativeIcon}>
                <Image source={ICONS.creative} style={styles.menuArt} />
              </View>
              <View style={styles.becomeCreativeText}>
                <Text style={styles.becomeCreativeTitle}>Become a Creative</Text>
                <Text style={styles.becomeCreativeSubtitle}>
                  Showcase your work and get discovered
                </Text>
              </View>
            </View>
            <Ionicons name="arrow-forward-circle" size={28} color="#0F1419" />
          </TouchableOpacity>
        )}

        {/* Stats — real counts only */}
        <View style={[styles.statsContainer, { backgroundColor: themeColors.cardBg }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: themeColors.text }]}>{bookingsCount ?? '–'}</Text>
            <Text style={[styles.statLabel, { color: themeColors.subText }]}>Bookings</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: themeColors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: themeColors.text }]}>{favouritesCount}</Text>
            <Text style={[styles.statLabel, { color: themeColors.subText }]}>Favourites</Text>
          </View>
        </View>

        {/* Menu */}
        {menuSections.map((section) => (
          <View key={section.title} style={styles.menuSection}>
            <Text style={[styles.sectionTitle, { color: themeColors.subText }]}>{section.title}</Text>
            <View style={[styles.menuContainer, { backgroundColor: themeColors.cardBg }]}>
              {section.items.map((item, index) => (
                <TouchableOpacity
                  key={item.label}
                  style={[
                    styles.menuItem,
                    index < section.items.length - 1 && { borderBottomColor: themeColors.border, borderBottomWidth: StyleSheet.hairlineWidth },
                  ]}
                  onPress={() => item.route && router.push(item.route as any)}
                  disabled={item.toggle}
                >
                  <View style={styles.menuLeft}>
                    <Image source={item.art} style={styles.menuArt} />
                    <Text style={[styles.menuLabel, { color: themeColors.text }]}>{item.label}</Text>
                  </View>
                  {item.toggle ? (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: themeColors.border, true: Colors.light.primary }}
                      thumbColor="#fff"
                    />
                  ) : (
                    <Ionicons name="chevron-forward" size={20} color={themeColors.subText} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={() => setShowLogout(true)}>
          <Image source={ICONS.logout} style={styles.logoutArt} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        {/* Version */}
        <Text style={[styles.versionText, { color: themeColors.subText }]}>
          Version 1.0.0
        </Text>
      </ScrollView>

      {/* Log out confirmation */}
      <Modal
        visible={showLogout}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!loggingOut) setShowLogout(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: isDark ? '#1A1A1A' : '#fff' }]}>
            <FlatIllustration name="goodbye" width={190} soft animated />
            <Text style={[styles.modalTitle, { color: themeColors.text }]}>Log out of Wami?</Text>
            <Text style={[styles.modalBody, { color: themeColors.subText }]}>
              You'll need to sign in again to see your bookings, orders and messages.
            </Text>
            <TouchableOpacity
              style={styles.stayButton}
              onPress={() => setShowLogout(false)}
              disabled={loggingOut}
            >
              <Text style={styles.stayText}>Stay signed in</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmLogout} onPress={handleLogout} disabled={loggingOut}>
              {loggingOut ? (
                <ActivityIndicator size="small" color="#FF3B30" />
              ) : (
                <Text style={styles.confirmLogoutText}>Log Out</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  menuArt: {
    width: 34,
    height: 34,
  },
  logoutArt: {
    width: 28,
    height: 28,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
  },
  avatarPlaceholder: {
    backgroundColor: '#E0E0E0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 16,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 14,
    marginBottom: 2,
  },
  userHandle: {
    fontSize: 14,
    fontWeight: '500',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  userLocation: {
    fontSize: 13,
  },
  bioSection: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
  },
  bioText: {
    fontSize: 14,
    lineHeight: 20,
  },
  categoriesSection: {
    marginBottom: 20,
  },
  categoriesScroll: {
    gap: 10,
    paddingRight: 16,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  categoryIcon: {
    width: 18,
    height: 18,
    marginRight: 6,
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
  },
  statDivider: {
    width: 1,
    height: 40,
  },
  menuSection: {
    marginBottom: 22,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginLeft: 4,
  },
  menuContainer: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  menuIcon: {
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    marginTop: 0,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 13,
    marginTop: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  modalBody: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  stayButton: {
    alignSelf: 'stretch',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: Colors.light.primary,
  },
  stayText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F1419',
  },
  confirmLogout: {
    alignSelf: 'stretch',
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  confirmLogoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
  becomeCreativeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    backgroundColor: Colors.light.primary,
  },
  becomeCreativeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  becomeCreativeIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  becomeCreativeText: {
    marginLeft: 12,
    flex: 1,
  },
  becomeCreativeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F1419',
    marginBottom: 2,
  },
  becomeCreativeSubtitle: {
    fontSize: 13,
    color: '#0F1419',
  },
});
