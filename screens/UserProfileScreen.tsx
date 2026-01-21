import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { Post, DigitalPost } from '../types/post';
import { db, UserData } from '../lib/database';
import PostDetailScreen from './PostDetailScreen';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface UserProfileScreenProps {
  userId: string;
  onClose?: () => void;
}

export default function UserProfileScreen({ userId, onClose }: UserProfileScreenProps) {
  const [user, setUser] = useState<UserData | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);

  useEffect(() => {
    loadProfile();
  }, [userId]);

  const loadProfile = async () => {
    try {
      const currentUserData = await db.getUser();
      setCurrentUser(currentUserData);

      const userData = await db.getUserById(userId);
      if (!userData) {
        // User not found
        return;
      }

      setUser(userData);
      const following = await db.isFollowing(userId);
      setIsFollowing(following);

      // Load user's posts
      const allPosts = await db.getPosts();
      const userPosts = allPosts.filter(p => p.userId === userId);
      setPosts(userPosts);
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!currentUser || !user) return;

    const newFollowing = !isFollowing;
    setIsFollowing(newFollowing);

    if (newFollowing) {
      await db.addFollow(userId);
      // Update current user's following count
      const currentUserUpdated = {
        ...currentUser,
        following: (currentUser.following || 0) + 1,
      };
      await db.saveUser(currentUserUpdated);
      
      // Update followed user's follower count
      const updatedUser = { ...user, followers: (user.followers || 0) + 1 };
      await db.saveUserToUsersList(updatedUser);
      setUser(updatedUser);

      // Create notification
      await db.addNotification({
        id: `notif-${Date.now()}`,
        type: 'follow',
        userId: currentUser.id,
        username: currentUser.username,
        userAvatar: currentUser.avatar,
        targetUserId: userId,
        read: false,
        createdAt: new Date(),
      });
    } else {
      await db.removeFollow(userId);
      // Update current user's following count
      const currentUserUpdated = {
        ...currentUser,
        following: Math.max(0, (currentUser.following || 0) - 1),
      };
      await db.saveUser(currentUserUpdated);
      
      // Update followed user's follower count
      const updatedUser = { ...user, followers: Math.max(0, (user.followers || 0) - 1) };
      await db.saveUserToUsersList(updatedUser);
      setUser(updatedUser);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          {onClose && (
            <TouchableOpacity onPress={onClose} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#000" />
            </TouchableOpacity>
          )}
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={styles.headerButton} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>User not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isOwnProfile = currentUser?.id === userId;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          {onClose && (
            <TouchableOpacity onPress={onClose} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#000" />
            </TouchableOpacity>
          )}
          <Text style={styles.headerTitle}>{user.username}</Text>
          <View style={styles.headerButton} />
        </View>

        {/* Profile Info */}
        <View style={styles.profileSection}>
          {/* Avatar */}
          <View style={styles.avatarContainer}>
            {user.avatar ? (
              <ExpoImage source={{ uri: user.avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={48} color="#8e8e8e" />
              </View>
            )}
          </View>

          {/* Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{posts.length}</Text>
              <Text style={styles.statLabel}>posts</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{user.followers}</Text>
              <Text style={styles.statLabel}>followers</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{user.following}</Text>
              <Text style={styles.statLabel}>following</Text>
            </View>
          </View>

          {/* Bio */}
          <View style={styles.bioContainer}>
            <Text style={styles.bioName}>{user.username}</Text>
            {user.bio && <Text style={styles.bioText}>{user.bio}</Text>}
          </View>

          {/* Action Buttons */}
          {!isOwnProfile && (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.followButton, isFollowing && styles.followingButton]}
                onPress={handleFollow}
              >
                <Text style={[styles.followButtonText, isFollowing && styles.followingButtonText]}>
                  {isFollowing ? 'Following' : 'Follow'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.messageButton}>
                <Text style={styles.messageButtonText}>Message</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Posts Grid */}
        <View style={styles.postsGrid}>
          {posts.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="camera-outline" size={64} color="#dbdbdb" />
              <Text style={styles.emptyStateText}>No posts yet</Text>
            </View>
          ) : (
            posts.map((post, index) => (
              <TouchableOpacity
                key={post.id}
                style={styles.postThumbnail}
                onPress={() => setSelectedPost(post)}
              >
                {post.type === 'real' ? (
                  <ExpoImage
                    source={{ uri: post.imageUrl }}
                    style={styles.thumbnailImage}
                    contentFit="cover"
                  />
                ) : (
                  <ExpoImage
                    source={{ uri: (post as DigitalPost).canvasLayout && (post as DigitalPost).canvasLayout.length > 0
                      ? (post as DigitalPost).canvasLayout[0].imageUrl
                      : (post as DigitalPost).outfitImageUrl
                    }}
                    style={styles.thumbnailImage}
                    contentFit="cover"
                  />
                )}
                {post.type === 'digital' && (
                  <View style={styles.digitalBadge}>
                    <Ionicons name="grid" size={12} color="#fff" />
                  </View>
                )}
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Post Detail Modal */}
      {selectedPost && (
        <PostDetailScreen
          post={selectedPost}
          isVisible={!!selectedPost}
          onClose={() => setSelectedPost(null)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    flex: 1,
    textAlign: 'center',
  },
  headerButton: {
    width: 32,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#8e8e8e',
  },
  profileSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
    alignItems: 'center',
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#fff',
    marginBottom: 24,
    position: 'relative',
    alignSelf: 'center',
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#dbdbdb',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#8e8e8e',
    textTransform: 'lowercase',
  },
  bioContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  bioName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  bioText: {
    fontSize: 14,
    color: '#262626',
    textAlign: 'center',
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
    width: '100%',
    maxWidth: 300,
  },
  followButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    height: 36,
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  followingButton: {
    backgroundColor: '#fff',
  },
  followButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  followingButtonText: {
    color: '#000',
  },
  messageButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    height: 36,
    justifyContent: 'center',
  },
  messageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingTop: 2,
    width: '100%',
  },
  postThumbnail: {
    width: SCREEN_WIDTH / 3,
    height: SCREEN_WIDTH / 3,
    borderWidth: 0.5,
    borderColor: '#fff',
    position: 'relative',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  digitalBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
    width: '100%',
  },
  emptyStateText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    marginTop: 16,
    marginBottom: 8,
  },
});



