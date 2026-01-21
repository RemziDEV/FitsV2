import React, { useState, useEffect, useImperativeHandle, forwardRef, useRef } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, Animated, Dimensions, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Post, DigitalPost } from '../types/post';
import Header from '../components/Header';
import Stories from '../components/Stories';
import PostCard from '../components/PostCard';
import RemixModal from '../components/modals/RemixModal';
import FeedSelector, { FeedTab } from '../components/FeedSelector';
import { db } from '../lib/database';
import UserProfileScreen from './UserProfileScreen';
import { getPersonalizedFeed } from '../lib/personalization';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../lib/theme';
import InstagramPostScreen from './InstagramPostScreen';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface FeedScreenRef {
  addPost: (post: Post) => void;
  reloadPosts: () => void;
}

interface FeedScreenProps {
  key?: string; // Allow key prop for re-mounting
  onStoryCreatorChange?: (isOpen: boolean) => void;
}

const FeedScreen = forwardRef<FeedScreenRef, FeedScreenProps>((props, ref) => {
  const { onStoryCreatorChange } = props;
  const [posts, setPosts] = useState<Post[]>([]);
  const [personalizedPosts, setPersonalizedPosts] = useState<Post[]>([]);
  const [followingPosts, setFollowingPosts] = useState<Post[]>([]);
  const [likedByFriendsPosts, setLikedByFriendsPosts] = useState<Array<{ post: Post; likedBy: string[]; friendNames: string[] }>>([]);
  
  // Ensure posts and personalizedPosts are always arrays
  const safePosts = Array.isArray(posts) ? posts : [];
  const safePersonalizedPosts = Array.isArray(personalizedPosts) ? personalizedPosts : [];
  const [activeTab, setActiveTab] = useState<FeedTab>('forYou');
  const [currentPostIndex, setCurrentPostIndex] = useState(0);
  const [remixPost, setRemixPost] = useState<DigitalPost | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showStoryCreator, setShowStoryCreator] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const hasLoadedRef = useRef(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const tabAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Always load posts when component mounts
    loadPosts();
  }, []); // Run on mount

  // Expose reload function via ref
  useImperativeHandle(ref, () => ({
    addPost,
    reloadPosts: loadPosts,
  }));

  const loadPosts = async () => {
    try {
      setIsLoading(true);
      
      // Minimum loading time to prevent flickering (300ms)
      const startTime = Date.now();
      
      const savedPosts = await db.getPosts();
      const blockedUsers = await db.getBlockedUsers();
      const currentUser = await db.getUser();
      const follows = await db.getFollows();
      
      // Filter out posts from blocked users
      const filteredPosts = savedPosts.filter(p => !blockedUsers.includes(p.userId));
      
      setPosts(filteredPosts);
      
      // Load different feed types in parallel
      const [personalized, following, likedByFriends] = await Promise.all([
        // 1. Personalized feed (For dig)
        filteredPosts.length > 0 ? getPersonalizedFeed(filteredPosts) : Promise.resolve([]),
        
        // 2. Following feed (Følgere) - posts from users you follow
        loadFollowingPosts(filteredPosts, follows),
        
        // 3. Liked by friends feed
        loadLikedByFriendsPosts(filteredPosts, follows, currentUser?.id || ''),
      ]);
      
      setPersonalizedPosts(personalized);
      setFollowingPosts(following);
      setLikedByFriendsPosts(likedByFriends);
      
      // Ensure minimum loading time
      const elapsedTime = Date.now() - startTime;
      const minLoadingTime = 300;
      if (elapsedTime < minLoadingTime) {
        await new Promise(resolve => setTimeout(resolve, minLoadingTime - elapsedTime));
      }
    } catch (error) {
      console.error('Error loading posts:', error);
      setPosts([]);
      setPersonalizedPosts([]);
      setFollowingPosts([]);
      setLikedByFriendsPosts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadFollowingPosts = async (allPosts: Post[], follows: string[]): Promise<Post[]> => {
    if (!follows || follows.length === 0) return [];
    
    // Get posts from users you follow, sorted by date (newest first)
    const followingPosts = allPosts
      .filter(post => follows.includes(post.userId))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    return followingPosts;
  };

  const loadLikedByFriendsPosts = async (
    allPosts: Post[], 
    follows: string[], 
    currentUserId: string
  ): Promise<Array<{ post: Post; likedBy: string[]; friendNames: string[] }>> => {
    if (!follows || follows.length === 0) return [];
    
    // Get all users for name lookup
    const allUsers = await db.getAllUsers();
    const userMap = new Map(allUsers.map(u => [u.id, u]));
    
    // Find posts that have been liked by friends (excluding current user's likes)
    const likedByFriends: Array<{ post: Post; likedBy: string[]; friendNames: string[] }> = [];
    
    for (const post of allPosts) {
      // Get friend IDs who liked this post
      const friendLikes = (post.likedBy || []).filter(
        userId => follows.includes(userId) && userId !== currentUserId
      );
      
      if (friendLikes.length > 0) {
        // Get friend names
        const friendNames = friendLikes
          .map(userId => userMap.get(userId)?.username || 'Unknown')
          .filter(name => name !== 'Unknown');
        
        likedByFriends.push({
          post,
          likedBy: friendLikes,
          friendNames,
        });
      }
    }
    
    // Sort by number of friend likes (most liked by friends first), then by date
    likedByFriends.sort((a, b) => {
      if (b.likedBy.length !== a.likedBy.length) {
        return b.likedBy.length - a.likedBy.length;
      }
      return b.post.createdAt.getTime() - a.post.createdAt.getTime();
    });
    
    return likedByFriends;
  };



  // Function to add new post (can be called from App.tsx)
  const addPost = async (newPost: Post) => {
    try {
      // Add to current posts immediately for instant feedback
      setPosts(prevPosts => [newPost, ...prevPosts]);
      
      // Then refresh from DB to ensure consistency
      setTimeout(async () => {
        const allPosts = await db.getPosts();
        setPosts(allPosts);
      }, 100);
    } catch (error) {
      console.error('Error adding post:', error);
    }
  };

  // Expose addPost and reloadPosts via ref
  useImperativeHandle(ref, () => ({
    addPost,
    reloadPosts: loadPosts,
  }));

  const handleLike = async (postId: string) => {
    // Get current user
    const user = await db.getUser();
    const userId = user?.id || 'current-user';
    
    const post = posts.find(p => p.id === postId);
    
    setPosts(prevPosts =>
      prevPosts.map(post => {
        if (post.id === postId) {
          const isLiked = post.likedBy.includes(userId);
          const updatedPost = {
            ...post,
            likes: isLiked ? post.likes - 1 : post.likes + 1,
            likedBy: isLiked
              ? post.likedBy.filter(id => id !== userId)
              : [...post.likedBy, userId],
          };
          // Update in database
          db.updatePost(postId, updatedPost);
          
          // Track behavior for personalization
          if (!isLiked && post) {
            db.trackLike(postId, post);
          } else if (isLiked) {
            // Remove from liked posts when unliking
            db.getUserBehavior().then(behavior => {
              const updatedLikedPosts = behavior.likedPosts.filter(id => id !== postId);
              db.updateUserBehavior({ likedPosts: updatedLikedPosts });
            });
          }
          
          // Create notification if liked (and not own post)
          if (!isLiked && user && post.userId !== user.id) {
            db.addNotification({
              id: `notif-${Date.now()}`,
              type: 'like',
              userId: user.id,
              username: user.username,
              userAvatar: user.avatar,
              targetUserId: post.userId,
              postId: post.id,
              read: false,
              createdAt: new Date(),
            });
          }
          
          return updatedPost;
        }
        return post;
      })
    );
    
      // Re-personalize after like
      const updatedPosts = await db.getPosts();
      const personalized = await getPersonalizedFeed(updatedPosts);
      setPersonalizedPosts(personalized);
    };
  
  // Get display posts based on active tab
  const getDisplayPosts = () => {
    switch (activeTab) {
      case 'forYou':
        return safePersonalizedPosts.length > 0 ? safePersonalizedPosts : safePosts;
      case 'following':
        return followingPosts;
      case 'likedByFriends':
        return likedByFriendsPosts.map(item => item.post);
      default:
        return safePosts;
    }
  };

  const displayPosts = getDisplayPosts();
  
  // Fade in animation when posts load or tab changes
  useEffect(() => {
    if (!isLoading && displayPosts && displayPosts.length > 0) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(tabAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      tabAnim.setValue(0);
    }
  }, [isLoading, activeTab, displayPosts?.length]);

  const handleSkip = async (postId: string) => {
    await db.trackSkip(postId);
    // Move to next post
    if (safePersonalizedPosts && currentPostIndex < safePersonalizedPosts.length - 1) {
      setCurrentPostIndex(currentPostIndex + 1);
    }
  };

  const handleSave = async (postId: string) => {
    await db.trackSave(postId);
    const wasSaved = await db.isPostSaved(postId);
    
    if (wasSaved) {
      await db.unsavePost(postId);
    } else {
      await db.savePost(postId);
    }
    
    // Update posts state
    const updatedPosts = await db.getPosts();
    setPosts(updatedPosts);
    
    // Re-personalize
    const personalized = await getPersonalizedFeed(updatedPosts);
    setPersonalizedPosts(personalized);
  };

  const handleRemix = (postId: string) => {
    const post = posts.find(p => p.id === postId && p.type === 'digital') as DigitalPost | undefined;
    if (post) {
      setRemixPost(post);
    }
  };

  const handlePostDelete = async (postId: string) => {
    await db.deletePost(postId);
    setPosts(prevPosts => prevPosts.filter(p => p.id !== postId));
  };

  const handleUserBlock = async (userId: string) => {
    await db.blockUser(userId);
    // Remove posts from blocked user
    setPosts(prevPosts => prevPosts.filter(p => p.userId !== userId));
  };

  const handleRemixSubmit = (items: any[], caption: string) => {
    console.log('Remix submitted:', { items, caption });
    if (remixPost) {
      setPosts(prevPosts =>
        prevPosts.map(post => {
          if (post.id === remixPost.id && post.type === 'digital') {
            return {
              ...post,
              remixCount: (post as DigitalPost).remixCount + 1,
            };
          }
          return post;
        })
      );
    }
  };

  const currentPost = displayPosts && displayPosts.length > 0 ? displayPosts[currentPostIndex] : null;

  const renderLikedByFriendsSection = (item: { post: Post; likedBy: string[]; friendNames: string[] }, index: number) => {
    const isFirstInGroup = index === 0 || 
      likedByFriendsPosts[index - 1].likedBy[0] !== item.likedBy[0];
    
    if (!isFirstInGroup) {
      return (
        <View key={item.post.id} style={styles.postWrapper}>
          <PostCard
            post={item.post}
            onLike={handleLike}
            onRemix={handleRemix}
            onDelete={handlePostDelete}
            onBlock={handleUserBlock}
            onUserPress={setSelectedUserId}
            onSkip={handleSkip}
            onSave={handleSave}
            isFullScreen={false}
          />
        </View>
      );
    }

    // Show section header
    const primaryFriend = item.friendNames[0] || 'En ven';
    const otherFriendsCount = item.friendNames.length - 1;
    const sectionTitle = otherFriendsCount > 0
      ? `${primaryFriend} og ${otherFriendsCount} ${otherFriendsCount === 1 ? 'anden' : 'andre'} har liket dette`
      : `${primaryFriend} har liket dette`;

    return (
      <View key={`section-${item.post.id}`}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderContent}>
            <Ionicons name="heart" size={16} color={colors.primary} />
            <Text style={styles.sectionHeaderText}>{sectionTitle}</Text>
          </View>
        </View>
        <View style={styles.postWrapper}>
          <PostCard
            post={item.post}
            onLike={handleLike}
            onRemix={handleRemix}
            onDelete={handlePostDelete}
            onBlock={handleUserBlock}
            onUserPress={setSelectedUserId}
            onSkip={handleSkip}
            onSave={handleSave}
            isFullScreen={false}
          />
        </View>
      </View>
    );
  };

  const renderEmptyState = () => {
    let icon: any = 'camera-outline';
    let title = 'Ingen posts endnu';
    let subtitle = 'Start med at følge folk eller opret dit første post';

    if (activeTab === 'following') {
      icon = 'people-outline';
      title = 'Ingen posts fra følgere';
      subtitle = 'Start med at følge folk for at se deres posts her';
    } else if (activeTab === 'likedByFriends') {
      icon = 'heart-outline';
      title = 'Ingen posts liket af venner';
      subtitle = 'Når venner liker posts, vises de her';
    }

    return (
      <View style={styles.emptyState}>
        <Ionicons name={icon} size={64} color={colors.textTertiary} />
        <Text style={styles.emptyStateText}>{title}</Text>
        <Text style={styles.emptyStateSubtext}>{subtitle}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Header />

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading posts...</Text>
          <Text style={styles.loadingSubtext}>Syncing with server</Text>
        </View>
      ) : (
        <ScrollView 
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={true}
        >
          <Stories onAddStory={() => {
            setShowStoryCreator(true);
            onStoryCreatorChange?.(true);
          }} />
          <View style={styles.selectorContainer}>
            <FeedSelector activeTab={activeTab} onTabChange={setActiveTab} />
          </View>
          {displayPosts.length === 0 ? (
            renderEmptyState()
          ) : (
            <Animated.View 
              style={[
                styles.feedContainer,
                {
                  opacity: fadeAnim,
                },
              ]}
            >
              {activeTab === 'likedByFriends' ? (
                // Render with section headers
                likedByFriendsPosts.map((item, index) => renderLikedByFriendsSection(item, index))
              ) : (
                // Regular posts
                displayPosts.map((post) => (
                  <View key={post.id} style={styles.postWrapper}>
                    <PostCard
                      post={post}
                      onLike={handleLike}
                      onRemix={handleRemix}
                      onDelete={handlePostDelete}
                      onBlock={handleUserBlock}
                      onUserPress={setSelectedUserId}
                      onSkip={handleSkip}
                      onSave={handleSave}
                      isFullScreen={false}
                    />
                  </View>
                ))
              )}
            </Animated.View>
          )}
        </ScrollView>
      )}
      {remixPost && (
        <RemixModal
          isOpen={!!remixPost}
          onClose={() => setRemixPost(null)}
          originalPost={remixPost}
          onRemix={handleRemixSubmit}
        />
      )}
      {selectedUserId && (
        <UserProfileScreen
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
        />
      )}
      {showStoryCreator && (
        <InstagramPostScreen
          onClose={() => {
            setShowStoryCreator(false);
            onStoryCreatorChange?.(false);
          }}
          initialDestination="stories"
          isStoryMode={true}
          onSubmit={async (data) => {
            // Handle story submission
            const user = await db.getUser();
            if (!user) return;
            
            const newStory = {
              id: `story-${Date.now()}`,
              userId: user.id,
              username: user.username,
              userAvatar: user.avatar,
              imageUrl: data.imageUri,
              createdAt: new Date(),
              views: [],
              privacy: 'public',
            };
            
            await db.addStory(newStory);
            setShowStoryCreator(false);
            onStoryCreatorChange?.(false);
            
            // Reload stories by reloading posts (which triggers story reload)
            loadPosts();
          }}
        />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  selectorContainer: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 80,
    paddingTop: spacing.sm,
  },
  feedContainer: {
    paddingHorizontal: 0,
  },
  postWrapper: {
    marginBottom: 0,
    backgroundColor: colors.background,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing['5xl'],
    paddingHorizontal: spacing['3xl'],
    minHeight: 400,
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing['5xl'],
    minHeight: 400,
  },
  loadingText: {
    marginTop: spacing.lg,
    fontSize: typography.fontSize.lg,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
    letterSpacing: -0.3,
  },
  loadingSubtext: {
    marginTop: spacing.sm,
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.regular,
  },
  sectionHeader: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionHeaderText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
});

export default FeedScreen;
