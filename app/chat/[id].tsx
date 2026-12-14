import ZigzagBackdrop from '@/components/ZigzagBackdrop';
import AvatarFallback from '@/components/AvatarFallback';
import MessageBubble from '@/components/chat/MessageBubble';
import OfferCard from '@/components/chat/OfferCard';
import RoleBadge from '@/components/RoleBadge';
import { roleOf } from '@/utils/accountRole';
import Colors from '@/constants/Colors';
import {
    ApiMessage,
    getMessages,
    markConversationRead,
    sendMessage as sendMessageApi,
    startConversation,
} from '@/services/api/chatService';
import { RootState } from '@/store/store';
import { Ionicons } from '@/components/FlatIcon';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Image,
  Keyboard,
  Platform,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { Text, TextInput } from '@/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';

// The paper plane from the sent story, so sending looks the same everywhere.
const SEND_ART = require('@/assets/story/plane.png');
const CHAT_ART = require('@/assets/story/chats.png');

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; name?: string; avatar?: string; recipientId?: string; role?: string; listingId?: string }>();
  const isNewConversation = params.id === 'new';
  const [conversationId, setConversationId] = useState<string | undefined>(
    isNewConversation ? undefined : params.id
  );
  const recipientName = params.name || 'Conversation';
  const recipientAvatar = params.avatar || undefined;
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const flatListRef = useRef<FlatList>(null);
  const window = useWindowDimensions();

  const [messages, setMessages] = useState<ApiMessage[]>([]);
  const [isLoading, setIsLoading] = useState(!isNewConversation);
  const [loadError, setLoadError] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const user = useSelector((state: RootState) => state.auth.user);
  const currentUserId = String(user?.id ?? '');

  const themeColors = {
    background: isDark ? '#000' : '#fff',
    text: isDark ? '#fff' : '#0F1419',
    subText: isDark ? '#ccc' : '#666',
    inputBg: isDark ? '#1A1A1A' : '#F5F5F5',
    border: isDark ? '#333' : '#E0E0E0',
    myBubble: Colors.light.primary,
    theirBubble: isDark ? '#1F2A2E' : '#FFFFFF',
    // the wall behind the messages: the banner's zigzag, kept very faint
    wall: isDark ? '#061317' : '#EAF9FB',
    band: isDark ? '#0A1C22' : '#DCF4F8',
  };

  const load = useCallback(async () => {
    if (!conversationId) return;
    setIsLoading(true);
    setLoadError(false);
    try {
      const res = await getMessages(conversationId);
      setMessages(Array.isArray(res.data) ? res.data : []);
      markConversationRead(conversationId).catch((error) =>
        console.error('Failed to mark conversation read:', error)
      );
    } catch (error) {
      console.error('Failed to load messages:', error);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    load();
  }, [load]);

  /* The server has no push channel to an open chat, so the screen asks again
     every few seconds while it is in front and the app is awake. It runs quietly
     (no spinner), only touches the list when something changed, and marks new
     incoming messages as read. A message still being sent is left alone. */
  const lastSeen = useRef<string>('');
  useFocusEffect(
    useCallback(() => {
      if (!conversationId) return;
      let live = true;
      const poll = async () => {
        if (AppState.currentState !== 'active') return;
        try {
          const res = await getMessages(conversationId);
          if (!live || !Array.isArray(res.data)) return;
          const fresh = res.data;
          const key = `${fresh.length}:${fresh[fresh.length - 1]?.id ?? ''}:${fresh.map((m) => m.offer?.status ?? '').join('')}`;
          if (key === lastSeen.current) return;
          const hadSome = lastSeen.current !== '';
          lastSeen.current = key;
          setMessages((prev) => {
            const pending = prev.filter((m) => String(m.id).startsWith('optimistic-'));
            return [...fresh, ...pending];
          });
          if (hadSome) {
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 50);
            markConversationRead(conversationId).catch(() => {});
          }
        } catch {
          // a missed poll is fine; the next one tries again
        }
      };
      const timer = setInterval(poll, 4000);
      return () => {
        live = false;
        clearInterval(timer);
      };
    }, [conversationId])
  );

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvt, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    });
    const hideSub = Keyboard.addListener(hideEvt, () => setKeyboardHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || isSending) return;
    if (!conversationId && !params.recipientId) return;

    setInputText('');
    setIsSending(true);
    // Optimistic bubble so the UI feels instant; replaced by the server copy
    // (or removed) once the real request settles.
    const optimisticId = `optimistic-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: optimisticId, sender_id: currentUserId, body: text, created_at: new Date().toISOString() },
    ]);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 50);

    try {
      if (!conversationId) {
        // First message of a brand new conversation — the collection has no
        // separate "create empty conversation" call, starting one and
        // sending the first message are the same request.
        const res = await startConversation(params.recipientId!, text, params.listingId || undefined);
        const newId = String((res.data as any)?.id ?? '');
        if (newId) setConversationId(newId);
        setMessages((prev) => prev.map((m) => (m.id === optimisticId ? (res.data as any) ?? m : m)));
      } else {
        const res = await sendMessageApi(conversationId, text);
        setMessages((prev) => prev.map((m) => (m.id === optimisticId ? res.data ?? m : m)));
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setInputText(text);
    } finally {
      setIsSending(false);
    }
  };

  // Messages from the same person within a few minutes form a run: tight together,
  // with the tail and the time only on the last one.
  const isCard = (m?: ApiMessage) => !!m && m.type === 'offer' && !!m.offer && String(m.sender_id ?? '') === m.offer.from_user_id;
  const sameRun = (a?: ApiMessage, b?: ApiMessage) => {
    if (!a || !b || isCard(a) || isCard(b)) return false;
    if (String(a.sender_id ?? '') !== String(b.sender_id ?? '')) return false;
    const gap = Math.abs(new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime());
    return Number.isFinite(gap) && gap < 5 * 60 * 1000;
  };

  const renderMessage = ({ item, index }: { item: ApiMessage; index: number }) => {
    const isMyMessage = String(item.sender_id ?? '') === currentUserId;
    // A price offer is a card with its own buttons, not a bubble of text. The server
    // also posts the answer ("Accepted ₦45,000…") with the same offer attached: that
    // one is shown as an ordinary message, so the offer does not appear twice.
    const offerMaker = item.offer?.from_user_id;
    const isAnswer = !!item.offer && offerMaker !== undefined && String(item.sender_id ?? '') !== offerMaker;
    if (item.type === 'offer' && item.offer && !isAnswer) {
      return (
        <View style={[styles.messageRow, isMyMessage && styles.myMessageRow]}>
          {!isMyMessage && recipientAvatar && <Image source={{ uri: recipientAvatar }} style={styles.messageAvatar} />}
          <OfferCard
            offer={item.offer}
            incoming={item.offer.to_user_id !== undefined ? item.offer.to_user_id === currentUserId : !isMyMessage}
            myId={currentUserId}
            theme={{ text: themeColors.text, subText: themeColors.subText, border: themeColors.border, card: themeColors.theirBubble }}
            onChange={(next, countered) => {
              setMessages((prev) => prev.map((m) => (m.id === item.id ? { ...m, offer: next } : m)));
              load();
            }}
          />
        </View>
      );
    }
    const first = !sameRun(messages[index - 1], item);
    const last = !sameRun(item, messages[index + 1]);
    return (
      <View style={[styles.messageRow, isMyMessage && styles.myMessageRow, { marginBottom: last ? 10 : 2 }]}>
        {!isMyMessage && recipientAvatar ? (
          last ? <Image source={{ uri: recipientAvatar }} style={styles.messageAvatar} /> : <View style={styles.messageAvatar} />
        ) : null}
        <MessageBubble
          text={String(item.body ?? '')}
          time={item.created_at ? new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined}
          mine={isMyMessage}
          first={first}
          last={last}
          color={isMyMessage ? themeColors.myBubble : themeColors.theirBubble}
          textColor={isMyMessage ? '#0F1419' : themeColors.text}
          timeColor={themeColors.subText}
        />
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.header, styles.headerShadow, { paddingTop: insets.top, backgroundColor: themeColors.background }]}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.backButton, { backgroundColor: themeColors.inputBg }]} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        {recipientAvatar ? (
          <Image source={{ uri: recipientAvatar }} style={styles.headerAvatar} />
        ) : (
          <AvatarFallback seed={recipientName || params.id} size={40} />
        )}
        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: themeColors.text }]} numberOfLines={1}>{recipientName}</Text>
          <RoleBadge role={roleOf(params.role)} small />
        </View>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={Colors.light.primary} />
        </View>
      ) : loadError ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={{ color: themeColors.subText, textAlign: 'center', marginBottom: 16 }}>
            Couldn't load this conversation.
          </Text>
          <TouchableOpacity onPress={load} style={styles.retryBtn}>
            <Text style={{ color: '#0F1419', fontWeight: '700' }}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ flex: 1, backgroundColor: themeColors.wall, overflow: 'hidden' }}>
        <ZigzagBackdrop width={window.width} height={window.height} band={themeColors.band} />
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <Image source={CHAT_ART} style={{ width: 120, height: 120 }} />
              <Text style={{ color: themeColors.text, marginTop: 12, fontSize: 18, fontWeight: '800' }}>Say hello</Text>
              <Text style={{ color: themeColors.subText, marginTop: 4, textAlign: 'center' }}>Ask about the work, then agree the details.</Text>
            </View>
          }
        />
        </View>
      )}

      {/* Input Area */}
      <View
        style={[
          styles.inputContainer,
          styles.inputShadow,
          {
            paddingBottom: Platform.OS === 'ios' ? (keyboardHeight > 0 ? 10 : insets.bottom + 10) : insets.bottom + 10,
            marginBottom: Platform.OS === 'ios' ? keyboardHeight : 0,
            backgroundColor: themeColors.background,
          },
        ]}
      >
        <View style={[styles.inputWrapper, { backgroundColor: themeColors.inputBg }]}>
          <TextInput
            style={[styles.input, { color: themeColors.text }]}
            placeholder="Type a message..."
            placeholderTextColor={themeColors.subText}
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
        </View>
        <TouchableOpacity
          style={[styles.sendButton, (!inputText.trim() || isSending) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!inputText.trim() || isSending}
        >
          {isSending ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Image source={SEND_ART} style={styles.sendArt} resizeMode="contain" />}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  // Soft shadows lift the two white bars off the wall. zIndex keeps the wall,
  // drawn after the header, from covering its shadow.
  headerShadow: { zIndex: 2, shadowColor: '#0F1419', shadowOpacity: 0.09, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  inputShadow: { zIndex: 2, shadowColor: '#0F1419', shadowOpacity: 0.09, shadowRadius: 10, shadowOffset: { width: 0, height: -4 }, elevation: 12 },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  sendArt: { width: 28, height: 28 },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  messagesList: {
    padding: 16,
    paddingBottom: 20,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  myMessageRow: {
    justifyContent: 'flex-end',
  },
  messageAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  messageBubble: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 18,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 11,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 10,
  },
  inputWrapper: {
    flex: 1,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
    maxHeight: 120,
  },
  input: {
    fontSize: 15,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0A3A44',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  retryBtn: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 28,
    paddingVertical: 9,
    borderRadius: 10,
  },
});
