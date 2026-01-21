import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { notificationService } from '../lib/notifications';
import { db } from '../lib/database';
import { colors, typography, spacing, borderRadius } from '../lib/theme';

export default function NotificationTestScreen({ onClose }: { onClose: () => void }) {
  const [isSending, setIsSending] = useState(false);

  const testImmediateNotification = async () => {
    setIsSending(true);
    try {
      await notificationService.sendLocalNotification(
        'Test Notifikation',
        'Dette er en test notifikation fra Farbora!',
        { type: 'test' }
      );
      Alert.alert('Success', 'Notifikation sendt! Tjek din notifikationscenter.');
    } catch (error) {
      Alert.alert('Fejl', 'Kunne ikke sende notifikation: ' + error);
    } finally {
      setIsSending(false);
    }
  };

  const testLikeNotification = async () => {
    setIsSending(true);
    try {
      const user = await db.getUser();
      if (!user) {
        Alert.alert('Fejl', 'Ingen bruger fundet');
        return;
      }

      // Create a test notification
      await db.addNotification({
        id: `test-like-${Date.now()}`,
        type: 'like',
        userId: 'test-user-123',
        username: 'Test Bruger',
        userAvatar: undefined,
        targetUserId: user.id,
        postId: 'test-post-123',
        read: false,
        createdAt: new Date(),
      });

      Alert.alert('Success', 'Like notifikation oprettet! Tjek Activity skærmen.');
    } catch (error) {
      Alert.alert('Fejl', 'Kunne ikke oprette notifikation: ' + error);
    } finally {
      setIsSending(false);
    }
  };

  const testCommentNotification = async () => {
    setIsSending(true);
    try {
      const user = await db.getUser();
      if (!user) {
        Alert.alert('Fejl', 'Ingen bruger fundet');
        return;
      }

      await db.addNotification({
        id: `test-comment-${Date.now()}`,
        type: 'comment',
        userId: 'test-user-123',
        username: 'Test Bruger',
        userAvatar: undefined,
        targetUserId: user.id,
        postId: 'test-post-123',
        read: false,
        createdAt: new Date(),
      });

      Alert.alert('Success', 'Comment notifikation oprettet!');
    } catch (error) {
      Alert.alert('Fejl', 'Kunne ikke oprette notifikation: ' + error);
    } finally {
      setIsSending(false);
    }
  };

  const testFollowNotification = async () => {
    setIsSending(true);
    try {
      const user = await db.getUser();
      if (!user) {
        Alert.alert('Fejl', 'Ingen bruger fundet');
        return;
      }

      await db.addNotification({
        id: `test-follow-${Date.now()}`,
        type: 'follow',
        userId: 'test-user-123',
        username: 'Test Bruger',
        userAvatar: undefined,
        targetUserId: user.id,
        read: false,
        createdAt: new Date(),
      });

      Alert.alert('Success', 'Follow notifikation oprettet!');
    } catch (error) {
      Alert.alert('Fejl', 'Kunne ikke oprette notifikation: ' + error);
    } finally {
      setIsSending(false);
    }
  };

  const testReminder = async () => {
    setIsSending(true);
    try {
      await notificationService.scheduleReminder({
        id: 'test-reminder',
        type: 'custom',
        title: 'Test Reminder',
        body: 'Dette er en test reminder!',
        time: new Date(Date.now() + 5000), // 5 sekunder fra nu
        enabled: true,
      });
      Alert.alert('Success', 'Reminder planlagt! Den kommer om 5 sekunder.');
    } catch (error) {
      Alert.alert('Fejl', 'Kunne ikke planlægge reminder: ' + error);
    } finally {
      setIsSending(false);
    }
  };

  const testDailyReminder = async () => {
    setIsSending(true);
    try {
      await notificationService.scheduleReminder({
        id: 'test-daily',
        type: 'daily',
        title: 'Daily Test',
        body: 'Dette er en daglig reminder',
        time: new Date(),
        enabled: true,
      });
      Alert.alert('Success', 'Daglig reminder planlagt!');
    } catch (error) {
      Alert.alert('Fejl', 'Kunne ikke planlægge reminder: ' + error);
    } finally {
      setIsSending(false);
    }
  };

  const updateBadge = async () => {
    try {
      await notificationService.updateBadgeCount();
      Alert.alert('Success', 'Badge count opdateret!');
    } catch (error) {
      Alert.alert('Fejl', 'Kunne ikke opdatere badge: ' + error);
    }
  };

  const clearAll = async () => {
    try {
      await notificationService.clearAllNotifications();
      Alert.alert('Success', 'Alle notifikationer ryddet!');
    } catch (error) {
      Alert.alert('Fejl', 'Kunne ikke rydde notifikationer: ' + error);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Test Notifikationer</Text>
        <View style={styles.closeButton} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lokale Notifikationer</Text>
          
          <TouchableOpacity
            style={styles.testButton}
            onPress={testImmediateNotification}
            disabled={isSending}
          >
            <Ionicons name="notifications" size={20} color={colors.textPrimary} />
            <Text style={styles.testButtonText}>Send Test Notifikation</Text>
          </TouchableOpacity>

          <Text style={styles.description}>
            Dette sender en notifikation med det samme. Tjek dit notifikationscenter.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Notifikationer</Text>
          
          <TouchableOpacity
            style={styles.testButton}
            onPress={testLikeNotification}
            disabled={isSending}
          >
            <Ionicons name="heart" size={20} color={colors.primary} />
            <Text style={styles.testButtonText}>Test Like Notifikation</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.testButton}
            onPress={testCommentNotification}
            disabled={isSending}
          >
            <Ionicons name="chatbubble" size={20} color={colors.primary} />
            <Text style={styles.testButtonText}>Test Comment Notifikation</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.testButton}
            onPress={testFollowNotification}
            disabled={isSending}
          >
            <Ionicons name="person-add" size={20} color={colors.primary} />
            <Text style={styles.testButtonText}>Test Follow Notifikation</Text>
          </TouchableOpacity>

          <Text style={styles.description}>
            Disse opretter notifikationer i appen. Tjek Activity skærmen efter at have sendt dem.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reminders</Text>
          
          <TouchableOpacity
            style={styles.testButton}
            onPress={testReminder}
            disabled={isSending}
          >
            <Ionicons name="time" size={20} color={colors.primary} />
            <Text style={styles.testButtonText}>Test Reminder (5 sek)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.testButton}
            onPress={testDailyReminder}
            disabled={isSending}
          >
            <Ionicons name="calendar" size={20} color={colors.primary} />
            <Text style={styles.testButtonText}>Test Daglig Reminder</Text>
          </TouchableOpacity>

          <Text style={styles.description}>
            Reminders planlægges til fremtidige tidspunkter. Den første kommer om 5 sekunder.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Badge & Rydning</Text>
          
          <TouchableOpacity
            style={styles.testButton}
            onPress={updateBadge}
            disabled={isSending}
          >
            <Ionicons name="ellipse" size={20} color={colors.primary} />
            <Text style={styles.testButtonText}>Opdater Badge Count</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.testButton, styles.dangerButton]}
            onPress={clearAll}
            disabled={isSending}
          >
            <Ionicons name="trash" size={20} color="#fff" />
            <Text style={[styles.testButtonText, styles.dangerButtonText]}>
              Ryd Alle Notifikationer
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.infoTitle}>💡 Tips til Testing</Text>
          <Text style={styles.infoText}>
            • Test "Send Test Notifikation" først for at se om notifikationer virker
          </Text>
          <Text style={styles.infoText}>
            • Test app notifikationer og tjek derefter Activity skærmen
          </Text>
          <Text style={styles.infoText}>
            • For reminders: Vent 5 sekunder efter at have planlagt en
          </Text>
          <Text style={styles.infoText}>
            • I Expo Go virker kun lokale notifikationer (ikke push)
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing['4xl'],
  },
  section: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textTertiary,
    marginBottom: spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  testButtonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
  },
  dangerButton: {
    backgroundColor: colors.error,
    borderColor: colors.error,
  },
  dangerButtonText: {
    color: '#fff',
  },
  description: {
    fontSize: typography.fontSize.sm,
    color: colors.textTertiary,
    marginTop: spacing.sm,
    lineHeight: typography.lineHeight.normal * typography.fontSize.sm,
  },
  infoSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: borderRadius.md,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  infoTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  infoText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    lineHeight: typography.lineHeight.normal * typography.fontSize.sm,
  },
});
