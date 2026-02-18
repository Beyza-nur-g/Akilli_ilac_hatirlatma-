import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChatStore } from '../../src/store/chatStore';
import { useActiveMemberStore } from '../../src/store/activeMemberStore';
import { AppCard, Chip, IconButton } from '../../src/components/UI';
import { colors, spacing, typography } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';

export default function ChatScreen() {
  const { messages, sendMessage, isLoading } = useChatStore();
  const { activeMemberId, activeMemberName } = useActiveMemberStore();
  const [inputText, setInputText] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);

  const quickActions = [
    'Bu ilacın yan etkileri nedir?',
    'İlacımı aç mı tok mu almalıyım?',
    'Unutursam ne yapmalıyım?',
  ];

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;

    const text = inputText.trim();
    setInputText('');

    try {
      await sendMessage(text, activeMemberId || undefined);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error: any) {
      console.error('Failed to send message:', error);
    }
  };

  const handleQuickAction = async (text: string) => {
    try {
      await sendMessage(text, activeMemberId || undefined);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error: any) {
      console.error('Failed to send message:', error);
    }
  };

  useEffect(() => {
    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: false }), 100);
  }, [messages]);

  const getRiskColor = (riskLevel?: string) => {
    if (riskLevel === 'high') return colors.error;
    if (riskLevel === 'medium') return colors.warning;
    return colors.success;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Sağlık Asistanı</Text>
          <Text style={styles.subtitle}>Profil: {activeMemberName}</Text>
        </View>
        <Ionicons name="chatbubbles" size={32} color={colors.primary} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
        keyboardVerticalOffset={90}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.messagesContainer}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="chatbubble-ellipses-outline" size={64} color={colors.gray400} />
              <Text style={styles.emptyTitle}>Merhaba!</Text>
              <Text style={styles.emptyText}>
                İlaçlarınız hakkında sorularınızı sorabilirsiniz. Ancak ben tıbbi tavsiye veremem.
              </Text>
              <View style={styles.quickActionsContainer}>
                <Text style={styles.quickActionsTitle}>Hızlı Sorular:</Text>
                {quickActions.map((action, index) => (
                  <Chip
                    key={index}
                    label={action}
                    onPress={() => handleQuickAction(action)}
                    variant="outlined"
                    color={colors.primary}
                  />
                ))}
              </View>
            </View>
          )}

          {messages.map((message, index) => (
            <View
              key={index}
              style={[
                styles.messageBubble,
                message.role === 'user' ? styles.userBubble : styles.assistantBubble,
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  message.role === 'user' ? styles.userText : styles.assistantText,
                ]}
              >
                {message.text}
              </Text>
              {message.role === 'assistant' && message.risk_level && (
                <View style={[styles.riskBadge, { backgroundColor: getRiskColor(message.risk_level) + '20' }]}>
                  <Text style={[styles.riskText, { color: getRiskColor(message.risk_level) }]}>
                    {message.safety_note}
                  </Text>
                </View>
              )}
            </View>
          ))}

          {isLoading && (
            <View style={styles.typingIndicator}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.typingText}>Yanıt yazılıyor...</Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Mesajınızı yazın..."
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
            editable={!isLoading}
          />
          <IconButton
            icon="send"
            onPress={handleSend}
            color={colors.white}
            backgroundColor={inputText.trim() && !isLoading ? colors.primary : colors.gray400}
            size="md"
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray300,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  messagesContainer: {
    padding: spacing.md,
    gap: spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  emptyText: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  quickActionsContainer: {
    marginTop: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
  },
  quickActionsTitle: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: spacing.md,
    borderRadius: spacing.md,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  messageText: {
    ...typography.body1,
  },
  userText: {
    color: colors.white,
  },
  assistantText: {
    color: colors.textPrimary,
  },
  riskBadge: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: spacing.sm,
  },
  riskText: {
    ...typography.caption,
    fontWeight: '600',
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  typingText: {
    ...typography.body2,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.gray300,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: colors.gray100,
    borderRadius: spacing.md,
    padding: spacing.md,
    ...typography.body1,
    maxHeight: 100,
  },
});
