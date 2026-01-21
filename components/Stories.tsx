import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
// @ts-ignore - expo-store-review types may not be available
import * as StoreReview from 'expo-store-review';
import { db } from '../lib/database';
import StoryViewerScreen from '../screens/StoryViewerScreen';
// @ts-ignore - File exists, TypeScript may need refresh
import FarboraRatingStory from './FarboraRatingStory';
import { colors } from '../lib/theme';

interface Story {
  id: string;
  userId: string;
  username: string;
  userAvatar?: string;
  imageUrl: string;
  createdAt: Date;
  views: string[];
}

interface StoryUser {
  userId: string;
  username: string;
  avatar?: string;
  hasNewStory: boolean;
  stories: Story[];
}

interface StoriesProps {
  onAddStory?: () => void;
}

export default function Stories({ onAddStory }: StoriesProps = {}) {
  const [storyUsers, setStoryUsers] = useState<StoryUser[]>([]);
  const [selectedStoryUser, setSelectedStoryUser] = useState<StoryUser | null>(null);
  const [showViewer, setShowViewer] = useState(false);
  const [showFarboraStory, setShowFarboraStory] = useState(true); // Default to true to show story

  useEffect(() => {
    loadStories();
    checkFarboraStory();
  }, []);

  const checkFarboraStory = async () => {
    try {
      const behavior = await db.getUserBehavior();
      // Show Farbora story if user hasn't seen it yet
      // Only hide if hasSeenRatingStory is explicitly true
      const hasSeen = (behavior as any)?.hasSeenRatingStory;
      console.log('Farbora story check - hasSeen:', hasSeen, 'behavior:', behavior);
      
      // TEMPORARY: Always show story for testing
      // TODO: Remove this and uncomment the logic below once confirmed working
      setShowFarboraStory(true);
      
      // Only set to false if hasSeen is explicitly true
      // Otherwise keep it as true (default state)
      // if (hasSeen === true) {
      //   console.log('User has seen rating story, hiding it');
      //   setShowFarboraStory(false);
      // } else {
      //   console.log('User has NOT seen rating story, showing it');
      //   setShowFarboraStory(true);
      // }
    } catch (error) {
      console.error('Error checking Farbora story:', error);
      // Don't change showFarboraStory on error - keep default true
      setShowFarboraStory(true);
    }
  };

  const loadStories = async () => {
    try {
      const currentUser = await db.getUser();
      if (!currentUser) return;

      const allStories = await db.getStories();
      const follows = await db.getFollows();
      // Get all users from users list instead of from posts
      const allUsersList = await db.getAllUsers();
      const allUsers = allUsersList.map(u => ({
        id: u.id,
        username: u.username,
        avatar: u.avatar,
      }));

      // Get stories from people you follow
      const followingStories = allStories
        .filter((s: any) => follows.includes(s.userId))
        .map((s: any) => ({
          ...s,
          createdAt: s.createdAt instanceof Date ? s.createdAt : new Date(s.createdAt),
        }));

      // Group by user
      const followingStoriesByUser: { [key: string]: Story[] } = {};
      followingStories.forEach((story: Story) => {
        if (!followingStoriesByUser[story.userId]) {
          followingStoriesByUser[story.userId] = [];
        }
        followingStoriesByUser[story.userId].push(story);
      });

      // Convert to StoryUser format
      const followingStoryUsers: StoryUser[] = Object.keys(followingStoriesByUser).map(userId => {
        const user = allUsers.find(u => u.id === userId);
        return {
          userId,
          username: user?.username || 'user',
          avatar: user?.avatar,
          hasNewStory: true,
          stories: followingStoriesByUser[userId],
        };
      });

      // If less than 10 following, add random public stories
      if (followingStoryUsers.length < 10) {
        const publicStories = allStories
          .filter((s: any) => !follows.includes(s.userId) && s.privacy !== 'friends')
          .map((s: any) => ({
            ...s,
            createdAt: s.createdAt instanceof Date ? s.createdAt : new Date(s.createdAt),
          }));

        const publicStoriesByUser: { [key: string]: Story[] } = {};
        publicStories.forEach((story: Story) => {
          if (!publicStoriesByUser[story.userId]) {
            publicStoriesByUser[story.userId] = [];
          }
          publicStoriesByUser[story.userId].push(story);
        });

        const publicStoryUsers: StoryUser[] = Object.keys(publicStoriesByUser)
          .slice(0, 10 - followingStoryUsers.length)
          .map(userId => {
            const user = allUsers.find(u => u.id === userId);
            return {
              userId,
              username: user?.username || 'user',
              avatar: user?.avatar,
              hasNewStory: true,
              stories: publicStoriesByUser[userId],
            };
          });

        setStoryUsers([...followingStoryUsers, ...publicStoryUsers]);
      } else {
        setStoryUsers(followingStoryUsers);
      }
    } catch (error) {
      console.error('Error loading stories:', error);
    }
  };

  const handleFarboraStoryPress = () => {
    // Create a real story object for Farbora with minimalist image
    const farboraStory: Story = {
      id: 'farbora-rating-story',
      userId: 'farbora',
      username: 'farbora',
      userAvatar: undefined,
      imageUrl: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800&q=80', // Minimalistisk gradient/abstract billede
      createdAt: new Date(),
      views: [],
    };
    
    const farboraStoryUser: StoryUser = {
      userId: 'farbora',
      username: 'farbora',
      avatar: undefined,
      hasNewStory: true,
      stories: [farboraStory],
    };
    
    console.log('Opening Farbora story:', farboraStoryUser);
    setSelectedStoryUser(farboraStoryUser);
    setShowViewer(true);
  };

  const handleStoryPress = (storyUser: StoryUser) => {
    setSelectedStoryUser(storyUser);
    setShowViewer(true);
  };

  const handleAddStory = () => {
    if (onAddStory) {
      onAddStory();
    }
  };

  return (
    <>
      <View style={styles.container}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Add Story */}
          <TouchableOpacity style={styles.storyItem} onPress={handleAddStory}>
            <View style={styles.addStoryCircle}>
              <Ionicons name="add" size={24} color="#000" />
            </View>
            <Text style={styles.storyUsername} numberOfLines={1}>
              Din story
            </Text>
          </TouchableOpacity>

          {/* Farbora Rating Story - Always first */}
          <TouchableOpacity
            style={styles.storyItem}
            onPress={handleFarboraStoryPress}
          >
            <LinearGradient
              colors={['#f09433', '#e6683c', '#dc2743', '#cc2366', '#bc1888']}
              style={styles.storyGradient}
            >
              <View style={styles.storyAvatarContainer}>
                <View style={styles.farboraAvatar}>
                  <Text style={styles.farboraAvatarText}>F</Text>
                </View>
              </View>
            </LinearGradient>
            <Text style={styles.storyUsername} numberOfLines={1}>
              farbora
            </Text>
          </TouchableOpacity>

          {/* Other Stories */}
          {storyUsers.map((storyUser) => (
            <TouchableOpacity
              key={storyUser.userId}
              style={styles.storyItem}
              onPress={() => handleStoryPress(storyUser)}
            >
              <LinearGradient
                colors={
                  storyUser.hasNewStory
                    ? ['#f09433', '#e6683c', '#dc2743', '#cc2366', '#bc1888']
                    : ['#e5e7eb', '#e5e7eb']
                }
                style={styles.storyGradient}
              >
                <View style={styles.storyAvatarContainer}>
                  {storyUser.avatar ? (
                    <ExpoImage
                      source={{ uri: storyUser.avatar }}
                      style={styles.storyAvatar}
                    />
                  ) : (
                    <View style={styles.storyAvatarPlaceholder}>
                      <Text style={styles.storyAvatarText}>
                        {storyUser.username[0].toUpperCase()}
                      </Text>
                    </View>
                  )}
                </View>
              </LinearGradient>
              <Text style={styles.storyUsername} numberOfLines={1}>
                {storyUser.username}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Story Viewer */}
      {selectedStoryUser && selectedStoryUser.stories.length > 0 && (
        <StoryViewerScreen
          stories={selectedStoryUser.stories}
          initialIndex={0}
          isVisible={showViewer}
          onClose={() => {
            setShowViewer(false);
            setSelectedStoryUser(null);
          }}
          isFarboraStory={selectedStoryUser.userId === 'farbora'}
        />
      )}
      
      {/* Debug: Log when story opens */}
      {selectedStoryUser && console.log('StoryViewerScreen props:', {
        userId: selectedStoryUser.userId,
        isFarboraStory: selectedStoryUser.userId === 'farbora',
        storiesCount: selectedStoryUser.stories.length,
      })}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  scrollContent: {
    paddingHorizontal: 8,
    gap: 12,
  },
  storyItem: {
    alignItems: 'center',
    marginRight: 4,
    width: 70,
  },
  addStoryCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fafafa',
    borderWidth: 2,
    borderColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  storyGradient: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  storyAvatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  storyAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  storyAvatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  storyAvatarText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
  },
  storyUsername: {
    fontSize: 12,
    color: colors.textPrimary,
    marginTop: 2,
    maxWidth: 70,
  },
  farboraAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  farboraAvatarText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.5,
  },
});

