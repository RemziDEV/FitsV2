import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { db, UserData } from '../lib/database';
import { colors, typography, spacing, borderRadius } from '../lib/theme';
import PremiumScreen from './PremiumScreen';
import NotificationTestScreen from './NotificationTestScreen';

interface SettingsScreenProps {
  user: UserData;
  onUserUpdate: (user: UserData) => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
  onClose?: () => void;
}

export default function SettingsScreen({
  user,
  onUserUpdate,
  onLogout,
  onDeleteAccount,
  onClose,
}: SettingsScreenProps) {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [privateAccount, setPrivateAccount] = useState(false);
  const [currentUser, setCurrentUser] = useState(user);
  const [showPremium, setShowPremium] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [showNotificationTest, setShowNotificationTest] = useState(false);

  useEffect(() => {
    setCurrentUser(user);
    checkPremiumStatus();
  }, [user]);

  const checkPremiumStatus = async () => {
    try {
      const premium = await db.isPremium();
      setIsPremium(premium);
    } catch (error) {
      console.error('Error checking premium status:', error);
    }
  };

  const handleChangeAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'We need access to your photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const updatedUser = { ...currentUser, avatar: result.assets[0].uri };
      await db.updateUser(updatedUser);
      setCurrentUser(updatedUser);
      onUserUpdate(updatedUser);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: onLogout,
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all your data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Are you absolutely sure?',
              'All your posts, items, and data will be permanently deleted.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete Forever',
                  style: 'destructive',
                  onPress: onDeleteAccount,
                },
              ]
            );
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Settings</Text>
          {onClose && (
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={28} color={colors.textPrimary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Profile Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profile</Text>
          
          <TouchableOpacity
            style={styles.settingItem}
            onPress={handleChangeAvatar}
          >
            <View style={styles.settingLeft}>
              {currentUser.avatar ? (
                <ExpoImage source={{ uri: currentUser.avatar }} style={styles.avatarPreview} />
              ) : (
                <View style={styles.avatarPreviewPlaceholder}>
                  <Ionicons name="person" size={24} color="#8e8e8e" />
                </View>
              )}
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>Profile Picture</Text>
                <Text style={styles.settingSubtext}>Tap to change</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="person-outline" size={20} color={colors.textPrimary} />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>Username</Text>
                <Text style={styles.settingValue}>{currentUser.username}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="mail-outline" size={20} color="#000" />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>Email</Text>
                <Text style={styles.settingValue}>{currentUser.email || 'Not set'}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </View>
        </View>

        {/* Privacy Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="lock-closed-outline" size={20} color={colors.textPrimary} />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>Private Account</Text>
                <Text style={styles.settingSubtext}>
                  Only approved followers can see your posts
                </Text>
              </View>
            </View>
            <Switch
              value={privateAccount}
              onValueChange={setPrivateAccount}
              trackColor={{ false: '#dbdbdb', true: '#000' }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* Notifications Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => {
              // This will be handled by parent component to show NotificationSettingsScreen
              // For now, we'll just show an alert
              Alert.alert('Notification Settings', 'Notification settings screen');
            }}
          >
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>Notification Settings</Text>
                <Text style={styles.settingSubtext}>
                  Manage push notifications and reminders
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => setShowNotificationTest(true)}
          >
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="flask-outline" size={20} color={colors.primary} />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>Test Notifikationer</Text>
                <Text style={styles.settingSubtext}>
                  Test alle notifikationstyper
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* Premium Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Farbora Pro</Text>
          
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => setShowPremium(true)}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, isPremium && styles.premiumIcon]}>
                <Ionicons 
                  name={isPremium ? "sparkles" : "sparkles-outline"} 
                  size={20} 
                  color={isPremium ? colors.primary : colors.textPrimary} 
                />
              </View>
              <View style={styles.settingTextContainer}>
                <View style={styles.premiumHeader}>
                  <Text style={styles.settingLabel}>
                    {isPremium ? 'Farbora Pro Active' : 'Upgrade to Pro'}
                  </Text>
                  {isPremium && (
                    <View style={styles.premiumBadge}>
                      <Text style={styles.premiumBadgeText}>Pro</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.settingSubtext}>
                  {isPremium 
                    ? 'You have access to all premium features'
                    : 'Unlock advanced features and get more from Farbora'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* Legal & Support Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Legal & Support</Text>
          
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => {
              Linking.openURL('https://farbora.com/privacy-policy').catch(err => {
                Alert.alert('Error', 'Could not open Privacy Policy. Please visit farbora.com/privacy-policy');
              });
            }}
          >
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="shield-checkmark-outline" size={20} color="#000" />
              </View>
              <Text style={styles.settingLabel}>Privacy Policy</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => {
              Linking.openURL('https://farbora.com/terms-of-service').catch(err => {
                Alert.alert('Error', 'Could not open Terms of Service. Please visit farbora.com/terms-of-service');
              });
            }}
          >
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="document-text-outline" size={20} color={colors.textPrimary} />
              </View>
              <Text style={styles.settingLabel}>Terms of Service</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => {
              Linking.openURL('mailto:support@farbora.com?subject=Support Request').catch(err => {
                Alert.alert('Error', 'Could not open email. Please contact support@farbora.com');
              });
            }}
          >
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="mail-outline" size={20} color="#000" />
              </View>
              <Text style={styles.settingLabel}>Contact Support</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          
          <TouchableOpacity style={styles.settingItem} onPress={handleLogout}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="log-out-outline" size={20} color="#000" />
              </View>
              <Text style={styles.settingLabel}>Log Out</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingItem, styles.dangerItem]}
            onPress={handleDeleteAccount}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, styles.dangerIcon]}>
                <Ionicons name="trash-outline" size={20} color="#ff3b30" />
              </View>
              <Text style={[styles.settingLabel, styles.dangerText]}>
                Delete Account
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* App Info */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Farbora v1.0.0</Text>
          <Text style={styles.footerText}>© 2024 Farbora</Text>
        </View>
      </ScrollView>

      {/* Premium Screen Modal */}
      {showPremium && (
        <PremiumScreen
          onClose={() => {
            setShowPremium(false);
            checkPremiumStatus(); // Refresh premium status
          }}
        />
      )}

      {/* Notification Test Screen Modal */}
      {showNotificationTest && (
        <NotificationTestScreen
          onClose={() => setShowNotificationTest(false)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textTertiary,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarPreview: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  avatarPreviewPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '400',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  settingValue: {
    fontSize: 14,
    color: colors.textTertiary,
  },
  settingSubtext: {
    fontSize: 13,
    color: colors.textTertiary,
    marginTop: 2,
  },
  dangerItem: {
    marginTop: 8,
  },
  dangerIcon: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
  },
  dangerText: {
    color: '#ff3b30',
  },
  footer: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 20,
    gap: 4,
  },
  footerText: {
    fontSize: 12,
    color: colors.textTertiary,
  },
  premiumHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  premiumBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  premiumBadgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: '#fff',
  },
  premiumIcon: {
    backgroundColor: 'rgba(255, 107, 157, 0.1)',
  },
});

