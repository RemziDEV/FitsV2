import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  Modal,
  TextInput,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Post } from '../types/post';
import { db, UserData } from '../lib/database';
import SettingsScreen from './SettingsScreen';
import PostDetailScreen from './PostDetailScreen';
import CollectionsScreen from './CollectionsScreen';
import { colors, typography, spacing, borderRadius, shadows } from '../lib/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ProfileScreenProps {
  onLogout?: () => void;
}

export default function ProfileScreen({ onLogout }: ProfileScreenProps) {
  const [user, setUser] = useState<UserData | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [activeTab, setActiveTab] = useState<string>('posts');
  const [isLoading, setIsLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showEditBio, setShowEditBio] = useState(false);
  const [editBio, setEditBio] = useState('');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadProfile();
    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);


  const loadProfile = async () => {
    try {
      const userData = await db.getUser();
      const allPosts = await db.getPosts();
      
      if (userData) {
        setUser(userData);
        setEditBio(userData.bio || '');
        // Filter posts by current user
        const userPosts = allPosts.filter(p => p.userId === userData.id);
        setPosts(userPosts);
        
        // Update user stats in users list (but don't overwrite current user if different)
        const updatedUser = {
          ...userData,
          posts: userPosts.length,
        };
        // Always update in users list to keep it in sync
        await db.saveUserToUsersList(updatedUser);
        // Only update current user if it's the same user
        const currentUser = await db.getUser();
        if (currentUser && currentUser.id === updatedUser.id) {
          await db.saveUser(updatedUser);
        }
        setUser(updatedUser);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setIsLoading(false);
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

    if (!result.canceled && result.assets[0] && user) {
      const updatedUser = { ...user, avatar: result.assets[0].uri };
      await db.updateUser(updatedUser);
      setUser(updatedUser);
    }
  };

  const handleSaveBio = async () => {
    if (user) {
      const updatedUser = { ...user, bio: editBio };
      await db.updateUser(updatedUser);
      setUser(updatedUser);
      setShowEditBio(false);
    }
  };

  const handleLogout = async () => {
    if (onLogout) {
      onLogout();
    }
  };

  const handleDeleteAccount = async () => {
    if (!user?.id) return;
    
    // Delete user account and all associated data
    await db.deleteUserAccount(user.id);
    
    // This will trigger app to show login screen via clearAll
  };

  const handleUserUpdate = (updatedUser: UserData) => {
    setUser(updatedUser);
  };

  const handleLike = (postId: string) => {
    setPosts(prevPosts =>
      prevPosts.map(post => {
        if (post.id === postId) {
          const isLiked = post.likedBy.includes(user?.id || '');
          const updatedPost = {
            ...post,
            likes: isLiked ? post.likes - 1 : post.likes + 1,
            likedBy: isLiked
              ? post.likedBy.filter(id => id !== user?.id)
              : [...post.likedBy, user?.id || ''],
          };
          // Update in database
          db.updatePost(postId, updatedPost);
          return updatedPost;
        }
        return post;
      })
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>No user found</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show Collections screen when saved tab is active
  if (activeTab === 'saved') {
    return (
      <>
        <CollectionsScreen />
        {/* Settings Modal */}
        {user && (
          <Modal
            visible={showSettings}
            animationType="slide"
            onRequestClose={() => setShowSettings(false)}
          >
            <SettingsScreen
              user={user}
              onUserUpdate={handleUserUpdate}
              onLogout={handleLogout}
              onDeleteAccount={handleDeleteAccount}
              onClose={() => setShowSettings(false)}
            />
          </Modal>
        )}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerButton} />
          <Text style={styles.headerTitle}>{user.username}</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity 
              style={styles.headerButton} 
              activeOpacity={0.7}
              onPress={() => setShowSettings(true)}
            >
              <Ionicons name="menu" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Profile Info */}
        <Animated.View style={[styles.profileSection, { opacity: fadeAnim }]}>
          {/* Avatar */}
          <View style={styles.avatarContainer}>
            {user.avatar ? (
              <ExpoImage source={{ uri: user.avatar }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={40} color={colors.textTertiary} />
              </View>
            )}
            <TouchableOpacity
              style={styles.editAvatarButton}
              onPress={handleChangeAvatar}
              activeOpacity={0.7}
            >
              <Ionicons name="camera-outline" size={14} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Stats */}
          <View style={styles.statsContainer}>
            <TouchableOpacity style={styles.statItem} activeOpacity={0.7}>
              <Text style={styles.statNumber}>{posts.length}</Text>
              <Text style={styles.statLabel}>posts</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.statItem} activeOpacity={0.7}>
              <Text style={styles.statNumber}>{user.followers}</Text>
              <Text style={styles.statLabel}>followers</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.statItem} activeOpacity={0.7}>
              <Text style={styles.statNumber}>{user.following}</Text>
              <Text style={styles.statLabel}>following</Text>
            </TouchableOpacity>
          </View>

          {/* Bio */}
          <View style={styles.bioContainer}>
            <Text style={styles.bioName}>{user.username}</Text>
            {user.bio ? (
              <TouchableOpacity onPress={() => setShowEditBio(true)} activeOpacity={0.7}>
                <Text style={styles.bioText}>{user.bio}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => setShowEditBio(true)} activeOpacity={0.7}>
                <Text style={styles.addBioText}>Add a bio</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Action Button */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => setShowSettings(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.editButtonText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <View style={styles.tabsWrapper}>
            <TouchableOpacity
              style={styles.tab}
              onPress={() => setActiveTab('posts')}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.tabText,
                activeTab === 'posts' && styles.tabTextActive
              ]}>
                Posts
              </Text>
              {activeTab === 'posts' && <View style={styles.tabIndicator} />}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.tab}
              onPress={() => setActiveTab('saved')}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.tabText,
                activeTab === 'saved' && styles.tabTextActive
              ]}>
                Saved
              </Text>
              {activeTab === 'saved' && <View style={styles.tabIndicator} />}
            </TouchableOpacity>
          </View>
        </View>

        {/* Posts Grid */}
        {activeTab === 'posts' && (
          <View style={styles.postsGrid}>
            {posts.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyStateIcon}>
                  <Ionicons name="camera-outline" size={64} color={colors.textTertiary} />
                </View>
                <Text style={styles.emptyStateText}>No posts yet</Text>
                <Text style={styles.emptyStateSubtext}>
                  Share your first outfit to get started
                </Text>
              </View>
            ) : (
              posts.map((post, index) => (
                <TouchableOpacity
                  key={post.id}
                  style={styles.postThumbnail}
                  onPress={() => setSelectedPost(post)}
                  activeOpacity={0.9}
                >
                  {post.type === 'real' ? (
                    <ExpoImage
                      source={{ uri: post.imageUrl }}
                      style={styles.thumbnailImage}
                      contentFit="cover"
                    />
                  ) : (
                    <ExpoImage
                      source={{ uri: post.outfitImageUrl }}
                      style={styles.thumbnailImage}
                      contentFit="cover"
                    />
                  )}
                  {post.type === 'digital' && (
                    <View style={styles.digitalBadge}>
                      <Ionicons name="grid" size={10} color={colors.textSecondary} />
                    </View>
                  )}
                </TouchableOpacity>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Settings Modal */}
      {user && (
        <Modal
          visible={showSettings}
          animationType="slide"
          onRequestClose={() => setShowSettings(false)}
        >
          <SettingsScreen
            user={user}
            onUserUpdate={handleUserUpdate}
            onLogout={handleLogout}
            onDeleteAccount={handleDeleteAccount}
            onClose={() => setShowSettings(false)}
          />
        </Modal>
      )}

      {/* Post Detail Modal */}
      {selectedPost && (
        <PostDetailScreen
          post={selectedPost}
          isVisible={!!selectedPost}
          onClose={() => setSelectedPost(null)}
          onLike={async (postId) => {
            // Reload profile to update likes
            await loadProfile();
          }}
        />
      )}

      {/* Edit Bio Modal */}
      <Modal
        visible={showEditBio}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditBio(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.bioModalKeyboardView}
        >
          <View style={styles.bioModalOverlay}>
            <View style={styles.bioModalContent}>
              <View style={styles.bioModalHeader}>
                <TouchableOpacity onPress={() => setShowEditBio(false)}>
                  <Text style={styles.bioModalCancel}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.bioModalTitle}>Edit Bio</Text>
                <TouchableOpacity onPress={handleSaveBio}>
                  <Text style={styles.bioModalSave}>Save</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.bioModalInput}
                placeholder="Write a bio..."
                placeholderTextColor="#8e8e8e"
                value={editBio}
                onChangeText={setEditBio}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                maxLength={150}
                autoFocus
              />
              <Text style={styles.bioModalHint}>{editBio.length}/150</Text>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    width: '100%',
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.regular,
    color: colors.textPrimary,
    textAlign: 'center',
    flex: 1,
    letterSpacing: -0.2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
    width: 32,
    height: 32,
  },
  profileSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing['2xl'],
    alignItems: 'center',
  },
  avatarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2xl'],
    position: 'relative',
    width: '100%',
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: borderRadius.full,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  avatarPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: borderRadius.full,
    backgroundColor: colors.divider,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: '50%',
    marginRight: -14,
    width: 28,
    height: 28,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginBottom: spacing['2xl'],
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNumber: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.regular,
    color: colors.textPrimary,
    marginBottom: 2,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  statLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    textTransform: 'lowercase',
    fontWeight: typography.fontWeight.regular,
    letterSpacing: 0.2,
  },
  bioContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: spacing['2xl'],
    paddingHorizontal: spacing.xl,
  },
  bioName: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.regular,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    textAlign: 'center',
    letterSpacing: -0.1,
  },
  bioText: {
    fontSize: typography.fontSize.base,
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.base,
    width: '100%',
  },
  addBioText: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    gap: spacing.md,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
    zIndex: 1,
  },
  editButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    borderWidth: 0.5,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
  },
  editButtonText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.regular,
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  tabsContainer: {
    width: '100%',
    marginTop: spacing.xl,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
  },
  tabsWrapper: {
    flexDirection: 'row',
    width: '100%',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    position: 'relative',
  },
  tabText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.regular,
    color: colors.textSecondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  tabTextActive: {
    color: colors.textPrimary,
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: '50%',
    marginLeft: -20,
    width: 40,
    height: 1,
    backgroundColor: colors.textPrimary,
  },
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingTop: 1,
    width: '100%',
  },
  postThumbnail: {
    width: SCREEN_WIDTH / 3,
    height: SCREEN_WIDTH / 3,
    borderWidth: 0.5,
    borderColor: colors.surface,
    position: 'relative',
    backgroundColor: colors.divider,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  digitalBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing['5xl'],
    paddingHorizontal: spacing['3xl'],
  },
  emptyStateIcon: {
    width: 100,
    height: 100,
    borderRadius: borderRadius.full,
    backgroundColor: colors.divider,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  emptyStateText: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    letterSpacing: -0.3,
  },
  emptyStateSubtext: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.base,
  },
  settingsModalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  settingsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  settingsModalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
  },
  bioModalKeyboardView: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  bioModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  bioModalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    padding: spacing.lg,
    ...shadows.xl,
  },
  bioModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  bioModalCancel: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  bioModalTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  bioModalSave: {
    fontSize: typography.fontSize.base,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  bioModalInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    fontSize: typography.fontSize.base,
    minHeight: 100,
    backgroundColor: colors.background,
    marginBottom: spacing.sm,
    color: colors.textPrimary,
  },
  bioModalHint: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'right',
  },
});

