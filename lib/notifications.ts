import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { db, AppNotification } from './database';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface NotificationReminder {
  id: string;
  type: 'daily' | 'weekly' | 'custom';
  title: string;
  body: string;
  time: Date;
  enabled: boolean;
  repeat?: boolean;
}

class NotificationService {
  private expoPushToken: string | null = null;
  private notificationListener: any = null;
  private responseListener: any = null;

  // Initialize notifications
  async initialize(): Promise<void> {
    try {
      // Request permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        console.warn('Notification permissions not granted');
        return;
      }

      // Get push token (only works in development builds, not Expo Go)
      // In Expo Go, push notifications are limited, but local notifications work fine
      try {
        const tokenData = await Notifications.getExpoPushTokenAsync();
        // Handle both old and new API formats
        if (typeof tokenData === 'string') {
          this.expoPushToken = tokenData;
        } else if (tokenData?.data) {
          this.expoPushToken = tokenData.data;
        } else {
          this.expoPushToken = null;
        }
        if (this.expoPushToken) {
          console.log('Push token:', this.expoPushToken);
        }
      } catch (error: any) {
        // Silently handle - push notifications not available in Expo Go
        // This is expected when running in Expo Go without projectId
        // Local notifications will still work perfectly
        if (error?.message?.includes('projectId')) {
          // Expected in Expo Go - local notifications still work
          // No need to log this as it's expected behavior
        } else {
          console.warn('Could not get push token:', error);
        }
        this.expoPushToken = null;
      }

      // Configure notification channel for Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF6B9D',
        });
      }

      // Set up notification listeners
      this.setupListeners();
    } catch (error) {
      console.error('Error initializing notifications:', error);
    }
  }

  // Set up notification listeners
  private setupListeners(): void {
    // Listener for notifications received while app is foregrounded
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
      // Update badge count
      this.updateBadgeCount();
    });

    // Listener for when user taps on notification
    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification tapped:', response);
      const data = response.notification.request.content.data;
      
      // Handle navigation based on notification type
      if (data?.type === 'like' || data?.type === 'comment') {
        // Navigate to post
        // This will be handled by the app's navigation system
      } else if (data?.type === 'follow') {
        // Navigate to user profile
      }
    });
  }

  // Send local notification
  async sendLocalNotification(
    title: string,
    body: string,
    data?: any,
    trigger?: Notifications.NotificationTriggerInput
  ): Promise<string> {
    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: data || {},
          sound: true,
          badge: 1,
        },
        trigger: trigger || null, // null = show immediately
      });
      return notificationId;
    } catch (error) {
      console.error('Error sending local notification:', error);
      throw error;
    }
  }

  // Send push notification (for server-side sending)
  async sendPushNotification(
    to: string,
    title: string,
    body: string,
    data?: any
  ): Promise<void> {
    // In a real app, this would call your backend API
    // which then sends the push notification via Expo's push service
    console.log('Would send push notification to:', to, title, body);
  }

  // Create notification from AppNotification
  async createNotificationFromAppNotification(notification: AppNotification): Promise<void> {
    const user = await db.getUser();
    if (!user) return;

    // Don't send notification if user is viewing their own activity
    if (notification.targetUserId === notification.userId) return;

    let title = '';
    let body = '';

    switch (notification.type) {
      case 'like':
        title = 'New Like';
        body = `${notification.username} liked your post`;
        break;
      case 'comment':
        title = 'New Comment';
        body = `${notification.username} commented on your post`;
        break;
      case 'follow':
        title = 'New Follower';
        body = `${notification.username} started following you`;
        break;
    }

    await this.sendLocalNotification(title, body, {
      type: notification.type,
      userId: notification.userId,
      postId: notification.postId,
      notificationId: notification.id,
    });

    // Update badge
    await this.updateBadgeCount();
  }

  // Schedule reminder
  async scheduleReminder(reminder: NotificationReminder): Promise<string> {
    if (!reminder.enabled) {
      return '';
    }

    let trigger: Notifications.NotificationTriggerInput | null = null;

    if (reminder.type === 'daily') {
      // Schedule for same time every day
      const hour = reminder.time.getHours();
      const minute = reminder.time.getMinutes();
      trigger = {
        hour,
        minute,
        repeats: true,
      };
    } else if (reminder.type === 'weekly') {
      // Schedule for same time every week
      const hour = reminder.time.getHours();
      const minute = reminder.time.getMinutes();
      const weekday = reminder.time.getDay();
      trigger = {
        weekday,
        hour,
        minute,
        repeats: true,
      };
    } else if (reminder.type === 'custom') {
      // Schedule for specific date/time
      trigger = reminder.time;
    }

    return await this.sendLocalNotification(
      reminder.title,
      reminder.body,
      { type: 'reminder', reminderId: reminder.id },
      trigger
    );
  }

  // Cancel reminder
  async cancelReminder(notificationId: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }

  // Cancel all reminders
  async cancelAllReminders(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  // Update badge count
  async updateBadgeCount(): Promise<void> {
    try {
      const user = await db.getUser();
      if (!user) return;

      const unreadCount = await db.getUnreadCount(user.id);
      await Notifications.setBadgeCountAsync(unreadCount);
    } catch (error) {
      console.error('Error updating badge count:', error);
    }
  }

  // Get all scheduled notifications
  async getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    return await Notifications.getAllScheduledNotificationsAsync();
  }

  // Clear all notifications
  async clearAllNotifications(): Promise<void> {
    await Notifications.dismissAllNotificationsAsync();
    await Notifications.setBadgeCountAsync(0);
  }

  // Get push token
  getPushToken(): string | null {
    return this.expoPushToken;
  }

  // Cleanup listeners
  cleanup(): void {
    if (this.notificationListener) {
      Notifications.removeNotificationSubscription(this.notificationListener);
    }
    if (this.responseListener) {
      Notifications.removeNotificationSubscription(this.responseListener);
    }
  }
}

// Default reminders
export const defaultReminders: NotificationReminder[] = [
  {
    id: 'daily-digest',
    type: 'daily',
    title: 'Daily Digest',
    body: 'Check out what\'s new on Farbora',
    time: new Date(new Date().setHours(18, 0, 0, 0)), // 6 PM
    enabled: true,
    repeat: true,
  },
  {
    id: 'weekly-summary',
    type: 'weekly',
    title: 'Weekly Summary',
    body: 'See your week in review',
    time: new Date(new Date().setHours(10, 0, 0, 0)), // 10 AM on Sunday
    enabled: false,
    repeat: true,
  },
];

export const notificationService = new NotificationService();
