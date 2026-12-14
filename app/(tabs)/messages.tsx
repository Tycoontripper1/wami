import PullRefresh from '@/components/PullRefresh';
import RoleBadge from '@/components/RoleBadge';
import AvatarFallback from '@/components/AvatarFallback';
import { roleOf } from '@/utils/accountRole';
import { extractList } from '@/utils/extractList';
import EmptyState from '@/components/EmptyState';
import { SkeletonRow } from '@/components/Skeleton';
import FlatIllustration from '@/components/illustrations/FlatIllustration';
import Colors from '@/constants/Colors';
import { ICON_ART } from '@/constants/IconArt';
import ZigzagBackdrop from '@/components/ZigzagBackdrop';
import { absoluteUrl } from '@/utils/mediaUrl';
import { ApiConversation, getConversations } from '@/services/api/chatService';
import { Ionicons } from '@/components/FlatIcon';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  AppState,
  FlatList,
  Image,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import { Text, TextInput } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GuestPrompt from '@/components/GuestPrompt';
import type { RootState } from '@/store/store';
import { useSelector } from 'react-redux';

// A conversation row carries `other`: the other person's id, name, username,
// full avatar_url and account_type (confirmed live 2026-11-15), plus the
// listing an offer was about. The older guesses stay as fallbacks.
const displayName = (c: ApiConversation) =>
  c.other?.name || c.other?.username || c.name || c.recipient?.name || c.recipient_name || `Conversation #${c.id}`;
const displayAvatar = (c: ApiConversation): string | undefined =>
  c.other?.avatar_url || c.avatar || c.recipient?.avatar || c.image;
const displayLastMessage = (c: ApiConversation) => {
  const lm: any = c.last_message;
  return (typeof lm === 'object' ? lm?.body : lm) || c.body || 'No messages yet';
};
const displayUnread = (c: ApiConversation) => Number(c.unread_count ?? 0);

/** When the last message came: just the clock today, then the day, then the date. */
const displayTime = (c: ApiConversation) => {
  const raw = (c.last_message as any)?.created_at ?? c.last_message_at ?? c.updated_at;
  const at = raw ? new Date(raw) : null;
  if (!at || Number.isNaN(at.getTime())) return '';
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86400000);
  if (days <= 0) return at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (days === 1) return 'Yesterday';
  if (days < 7) return at.toLocaleDateString([], { weekday: 'short' });
  return at.toLocaleDateString([], { day: 'numeric', month: 'short' });
};

/** The listing a chat is about, when the server sends it. */
const displayListing = (c: ApiConversation) => {
  const l: any = c.listing;
  const title = l?.title || l?.name;
  return title ? { title: String(title), image: absoluteUrl(l.thumbnail_url || l.media_url || l.media?.[0]?.thumb_url || l.image) } : null;
};

/* A last message about an offer gets a mark saying where the offer stands. */
const offerMark = (text: string) => {
  if (!/offer|counter/i.test(text)) return null;
  if (/declin|withdr|expire/i.test(text)) return { icon: 'close-circle' as const, colour: '#E5533F' };
  if (/accept/i.test(text)) return { icon: 'checkmark-circle' as const, colour: '#00838F' };
  return { icon: 'pricetag' as const, colour: '#F57C00' };
};

const MORE_HEIGHT = 124;

export default function MessagesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const { width: screenWidth } = useWindowDimensions();
  const isDark = colorScheme === 'dark';
  const [searchQuery, setSearchQuery] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [conversations, setConversations] = useState<ApiConversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const signedIn = useSelector((s: RootState) => s.auth.isAuthenticated);

  const load = useCallback(async (quiet?: unknown) => {
    if (!signedIn) {
      setIsLoading(false);
      return;
    }
    if (quiet !== true) setIsLoading(true);
    setHasError(false);
    try {
      const res = await getConversations({ page: 1 });
      const data: any = res.data;
      setConversations(extractList(data));
    } catch (error) {
      console.error('Failed to load conversations:', error);
      if (quiet !== true) setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [signedIn]);

  // Refresh whenever the tab regains focus, so a conversation just opened
  // (and its unread count/last message) stays current without a manual pull.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // And keep it fresh while the tab is open: a quiet check every 10 seconds, so
  // a new message shows up with its unread badge without leaving the tab.
  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return;
      let live = true;
      const timer = setInterval(async () => {
        if (AppState.currentState !== 'active') return;
        try {
          const res = await getConversations({ page: 1 });
          if (live) setConversations(extractList(res.data as any));
        } catch {
          // try again on the next tick
        }
      }, 10000);
      return () => {
        live = false;
        clearInterval(timer);
      };
    }, [signedIn])
  );

  const themeColors = {
    background: isDark ? '#000' : '#fff',
    text: isDark ? '#fff' : '#0F1419',
    subText: isDark ? '#9AA5AD' : '#5E6670',
    card: isDark ? '#17191B' : '#fff',
    chip: isDark ? '#1A1A1A' : '#F5F7F8',
    unread: isDark ? '#0F2F36' : '#E8FAFC',
  };

  if (!signedIn) {
    return (
      <View style={{ flex: 1, backgroundColor: themeColors.background, paddingTop: insets.top }}>
        <GuestPrompt
          illustration="chat"
          title="Your chats live here"
          message="Sign in to message creatives, ask questions and agree the details before you book."
        />
      </View>
    );
  }

  const unreadCount = conversations.filter((c) => displayUnread(c) > 0).length;
  const filteredConversations = conversations.filter(
    (c) => displayName(c).toLowerCase().includes(searchQuery.toLowerCase()) && (!unreadOnly || displayUnread(c) > 0)
  );

  const renderConversation = ({ item }: { item: ApiConversation }) => {
    const unread = displayUnread(item);
    const avatar = displayAvatar(item);
    const last = displayLastMessage(item);
    const mark = offerMark(last);
    const listing = displayListing(item);
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={[styles.card, { backgroundColor: unread > 0 ? themeColors.unread : themeColors.card }]}
        onPress={() =>
          router.push({
            pathname: '/chat/[id]',
            params: { id: String(item.id), name: displayName(item), avatar: avatar ?? '', role: item.other?.account_type ?? item.recipient?.account_type ?? item.account_type ?? '' },
          } as any)
        }
      >
        {/* a teal ring round the face marks a chat that is waiting for you */}
        <View style={[styles.face, unread > 0 && styles.faceUnread]}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} resizeMode="cover" />
          ) : (
            <AvatarFallback seed={displayName(item) || item.id} size={56} />
          )}
        </View>
        <View style={styles.info}>
          <View style={styles.line}>
            <Text style={[styles.name, { color: themeColors.text }]} numberOfLines={1}>
              {displayName(item)}
            </Text>
            <Text style={[styles.time, { color: unread > 0 ? Colors.light.primaryDeep : themeColors.subText }]}>{displayTime(item)}</Text>
          </View>
          <View style={styles.line}>
            {mark ? <Ionicons name={mark.icon} size={16} color={mark.colour} /> : null}
            <Text style={[styles.lastMessage, { color: unread > 0 ? themeColors.text : themeColors.subText }, unread > 0 && styles.bold]} numberOfLines={1}>
              {last}
            </Text>
            {unread > 0 ? (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>{unread}</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.tags}>
            <RoleBadge role={roleOf(item.other?.account_type ?? item.recipient?.account_type ?? item.account_type)} small />
          </View>
        </View>
        {/* what you are talking about, as a framed print like the shelves on Home */}
        {listing?.image ? (
          <View style={styles.print}>
            <Image source={{ uri: listing.image }} style={styles.printImage} accessibilityLabel={listing.title} />
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  // Under a short list, a way to start the next conversation.
  const findMore = (
    <TouchableOpacity activeOpacity={0.9} style={styles.more} onPress={() => router.push('/swipe' as any)} accessibilityRole="button">
      <ZigzagBackdrop width={screenWidth - 32} height={MORE_HEIGHT} band="#FFC233" />
      <View style={{ flex: 1 }}>
        <Text style={styles.moreTitle}>Need something made?</Text>
        <Text style={styles.moreText}>Find a creative and say hello.</Text>
        <View style={styles.moreButton}>
          <Text style={styles.moreButtonText}>Find creatives</Text>
        </View>
      </View>
      <Image source={ICON_ART.swipe} style={styles.moreArt} />
    </TouchableOpacity>
  );

  const EmptyConversations = () => (
    <View style={styles.emptyContainer}>
      <FlatIllustration name="chat" width={220} soft />
      <Text style={[styles.emptyTitle, { color: themeColors.text }]}>{unreadOnly ? "You're all caught up" : 'No messages yet'}</Text>
      <Text style={[styles.emptySubtitle, { color: themeColors.subText }]}>
        {unreadOnly ? 'Nothing is waiting for you.' : "Start a conversation with creatives you're interested in."}
      </Text>
      <TouchableOpacity style={styles.findCreativeButton} onPress={() => (unreadOnly ? setUnreadOnly(false) : router.push('/(tabs)/discover'))}>
        <Text style={styles.findCreativeButtonText}>{unreadOnly ? 'Show all chats' : 'Find a creative'}</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={[styles.title, { color: themeColors.text }]}>Chats</Text>
        <Text style={[styles.subtitle, { color: themeColors.subText }]}>
          {unreadCount > 0 ? `${unreadCount} waiting for your reply` : 'Ask, agree the details, then book'}
        </Text>

        <View style={[styles.searchContainer, { backgroundColor: themeColors.chip }]}>
          <Ionicons name="search" size={20} color={themeColors.subText} />
          <TextInput
            style={[styles.searchInput, { color: themeColors.text }]}
            placeholder="Search your chats"
            placeholderTextColor={themeColors.subText}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.filters}>
          {[false, true].map((only) => {
            const active = unreadOnly === only;
            return (
              <TouchableOpacity
                key={String(only)}
                style={[styles.filter, { backgroundColor: active ? Colors.light.primary : themeColors.chip }]}
                onPress={() => setUnreadOnly(only)}
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.filterText, { color: active ? '#0F1419' : themeColors.subText }]}>
                  {only ? `Unread${unreadCount > 0 ? ` (${unreadCount})` : ''}` : 'All'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {isLoading ? (
        <View style={{ padding: 16, gap: 14 }}>
          {[...Array(6)].map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </View>
      ) : hasError ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn't load messages"
          message="Something went wrong. Please check your connection and try again."
          onRetry={load}
        />
      ) : (
        <FlatList
          data={filteredConversations}
          renderItem={renderConversation}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[styles.listContainer, { flexGrow: 1, paddingBottom: insets.bottom + 120 }]}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListFooterComponent={filteredConversations.length > 0 ? findMore : undefined}
          ListEmptyComponent={<EmptyConversations />}
          refreshControl={<PullRefresh onRefresh={() => load(true)} />}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.4 },
  subtitle: { fontSize: 14, marginTop: 2, marginBottom: 12 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', height: 44, borderRadius: 22, paddingHorizontal: 14, gap: 8 },
  searchInput: { flex: 1, fontSize: 15, height: '100%' },
  filters: { flexDirection: 'row', gap: 8, marginTop: 12 },
  filter: { height: 36, borderRadius: 18, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  filterText: { fontSize: 14, fontWeight: '700' },

  listContainer: { paddingHorizontal: 16, paddingTop: 2 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20, padding: 12, shadowColor: '#0F1419', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  face: { padding: 2, borderRadius: 32, borderWidth: 2, borderColor: 'transparent' },
  faceUnread: { borderColor: Colors.light.primary },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  info: { flex: 1, gap: 3 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flex: 1, fontSize: 16, fontWeight: '700' },
  time: { fontSize: 12, fontWeight: '600' },
  lastMessage: { flex: 1, fontSize: 14 },
  bold: { fontWeight: '700' },
  unreadBadge: { backgroundColor: Colors.light.primary, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  unreadText: { color: '#0F1419', fontSize: 12, fontWeight: '800' },
  tags: { flexDirection: 'row' },
  print: { padding: 3, borderRadius: 10, backgroundColor: '#FFFFFF', transform: [{ rotate: '3deg' }], shadowColor: '#0F1419', shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  printImage: { width: 46, height: 46, borderRadius: 7 },

  more: { flexDirection: 'row', alignItems: 'center', height: MORE_HEIGHT, marginTop: 18, borderRadius: 18, overflow: 'hidden', backgroundColor: '#FFB300', paddingHorizontal: 16 },
  moreTitle: { fontSize: 18, fontWeight: '900', color: '#0F1419' },
  moreText: { fontSize: 13, fontWeight: '600', color: '#0F1419', marginTop: 2 },
  moreButton: { alignSelf: 'flex-start', marginTop: 10, backgroundColor: '#0A3A44', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 9 },
  moreButtonText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  moreArt: { width: 84, height: 84 },

  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyTitle: { fontSize: 22, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  emptySubtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  findCreativeButton: { marginTop: 24, backgroundColor: Colors.light.primary, paddingHorizontal: 28, paddingVertical: 13, borderRadius: 12 },
  findCreativeButtonText: { color: '#0F1419', fontSize: 15, fontWeight: '700' },
});
