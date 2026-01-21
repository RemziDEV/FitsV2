import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { notificationService, NotificationReminder, defaultReminders } from '../lib/notifications';
import { colors, typography, spacing, borderRadius } from '../lib/theme';

export default function NotificationSettingsScreen({ onClose }: { onClose: () => void }) {
  const [reminders, setReminders] = useState<NotificationReminder[]>(defaultReminders);
  const [pushEnabled, setPushEnabled] = useState(true);

  useEffect(() => {
    loadReminders();
  }, []);

  const loadReminders = async () => {
    // In a real app, load from AsyncStorage
    setReminders(defaultReminders);
  };

  const toggleReminder = async (reminderId: string) => {
    const updated = reminders.map(r => {
      if (r.id === reminderId) {
        const newReminder = { ...r, enabled: !r.enabled };
        if (newReminder.enabled) {
          // Schedule reminder
          notificationService.scheduleReminder(newReminder);
        } else {
          // Cancel reminder (would need to store notification IDs)
          // For now, just cancel all and reschedule enabled ones
        }
        return newReminder;
      }
      return r;
    });
    setReminders(updated);

    // Reschedule all enabled reminders
    await notificationService.cancelAllReminders();
    for (const reminder of updated) {
      if (reminder.enabled) {
        await notificationService.scheduleReminder(reminder);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={styles.closeButton} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Push Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Push Notifications</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>Enable Push Notifications</Text>
                <Text style={styles.settingSubtext}>
                  Receive notifications about likes, comments, and follows
                </Text>
              </View>
            </View>
            <Switch
              value={pushEnabled}
              onValueChange={setPushEnabled}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* Reminders */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reminders</Text>
          
          {reminders.map((reminder) => (
            <View key={reminder.id} style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <View style={styles.settingIcon}>
                  <Ionicons 
                    name={reminder.type === 'daily' ? 'calendar' : 'time-outline'} 
                    size={20} 
                    color={colors.textPrimary} 
                  />
                </View>
                <View style={styles.settingTextContainer}>
                  <Text style={styles.settingLabel}>{reminder.title}</Text>
                  <Text style={styles.settingSubtext}>{reminder.body}</Text>
                  <Text style={styles.settingTime}>
                    {reminder.type === 'daily' 
                      ? `Daily at ${reminder.time.toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })}`
                      : reminder.type === 'weekly'
                      ? `Weekly on ${reminder.time.toLocaleDateString('da-DK', { weekday: 'long' })} at ${reminder.time.toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })}`
                      : reminder.time.toLocaleString('da-DK')
                    }
                  </Text>
                </View>
              </View>
              <Switch
                value={reminder.enabled}
                onValueChange={() => toggleReminder(reminder.id)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#fff"
              />
            </View>
          ))}
        </View>

        {/* Notification Types */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notification Types</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="heart-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={styles.settingLabel}>Likes</Text>
            </View>
            <Switch
              value={true}
              onValueChange={() => {}}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="chatbubble-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={styles.settingLabel}>Comments</Text>
            </View>
            <Switch
              value={true}
              onValueChange={() => {}}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="person-add-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={styles.settingLabel}>New Followers</Text>
            </View>
            <Switch
              value={true}
              onValueChange={() => {}}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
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
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.lg,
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
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingLabel: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.regular,
    color: colors.textPrimary,
    marginBottom: spacing.xs / 2,
  },
  settingSubtext: {
    fontSize: typography.fontSize.sm,
    color: colors.textTertiary,
    marginBottom: spacing.xs / 2,
  },
  settingTime: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
  },
});
