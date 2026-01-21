import React, { useState, useRef, useEffect } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import FeedScreen from './screens/FeedScreen';
import CreatePostScreen from './screens/CreatePostScreen';
import ProfileScreen from './screens/ProfileScreen';
import SearchScreen from './screens/SearchScreen';
import ActivityScreen from './screens/ActivityScreen';
import BottomTabs from './components/BottomTabs';
import OnboardingScreen from './screens/OnboardingScreen';
import LoginScreen from './screens/LoginScreen';
import { Post, RealPost } from './types/post';
import { db } from './lib/database';
import { notificationService } from './lib/notifications';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);
  const [showLogin, setShowLogin] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [feedKey, setFeedKey] = useState(0); // Key to force FeedScreen re-mount
  const [showStoryCreator, setShowStoryCreator] = useState(false);
  const feedScreenRef = useRef<{ addPost: (post: Post) => void; reloadPosts: () => void }>(null);

  useEffect(() => {
    // Initialize notifications
    notificationService.initialize().catch(err => {
      console.error('Error initializing notifications:', err);
    });

    checkAuth();

    // Cleanup on unmount
    return () => {
      notificationService.cleanup();
    };
  }, []);

  const checkAuth = async () => {
    try {
      const user = await db.getUser();
      
      if (!user) {
        // No user - show login
        setShowLogin(true);
        setShowOnboarding(false);
      } else {
        // User exists - check onboarding status
        const onboardingComplete = await db.isOnboardingComplete();
        if (!onboardingComplete) {
          // User exists but onboarding not complete - show onboarding
          setShowLogin(false);
          setShowOnboarding(true);
        } else {
          // User exists and onboarding complete - show app
          // Sync posts in background (don't wait)
          db.syncPostsFromSupabase().catch(err => {
            console.error('Background sync error:', err);
          });
          setShowLogin(false);
          setShowOnboarding(false);
        }
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      // On error, show login screen
      setShowLogin(true);
      setShowOnboarding(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOnboardingComplete = async () => {
    // Onboarding is already marked as complete in OnboardingScreen
    setShowOnboarding(false);
    // Sync posts from Supabase after onboarding
    await db.syncPostsFromSupabase();
    // Reload posts after onboarding
    setTimeout(() => {
      if (feedScreenRef.current) {
        feedScreenRef.current.reloadPosts();
      }
    }, 500);
  };

  const handleLogin = async (isNewUser?: boolean) => {
    try {
      setShowLogin(false);
      
      // If it's a new user, show onboarding
      if (isNewUser) {
        setShowOnboarding(true);
        return;
      }
      
      // Existing user - sync posts in background and go to app
      setShowOnboarding(false);
      
      // Force FeedScreen to re-mount by changing key
      setFeedKey(prev => prev + 1);
      
      // Sync posts in background (don't block UI)
      db.syncPostsFromSupabase()
        .then(() => {
          // Reload posts after sync completes
          setTimeout(() => {
            if (feedScreenRef.current) {
              feedScreenRef.current.reloadPosts();
            }
          }, 300);
        })
        .catch(err => {
          console.error('Error syncing posts after login:', err);
          // Still reload posts even if sync fails
          setTimeout(() => {
            if (feedScreenRef.current) {
              feedScreenRef.current.reloadPosts();
            }
          }, 300);
        });
    } catch (error) {
      console.error('Error in handleLogin:', error);
      // Fallback: show login again on error
      setShowLogin(true);
      setShowOnboarding(false);
    }
  };

  const handleLogout = async () => {
    // Clear all user data
    await db.clearAll();
    // Show login screen
    setShowLogin(true);
    setShowOnboarding(false);
    setActiveTab('home');
  };

  const handlePostSubmit = async (data: any) => {
    console.log('Post created:', data);
    
    // Get current user from database
    const user = await db.getUser();
    if (!user) {
      console.error('No user found');
      return;
    }
    
    // If shared to stories only
    if (data.destination === 'stories') {
      const newStory = {
        id: `story-${Date.now()}`,
        userId: user.id,
        username: user.username,
        userAvatar: user.avatar,
        imageUrl: data.imageUri,
        createdAt: new Date(),
        views: [],
        privacy: data.privacy || 'public',
      };
      await db.addStory(newStory);
      // Update user stats (stories count if needed)
      // Go back to home
      setActiveTab('home');
      return;
    }
    
    // Show AI analysis modal (will be handled by CreatePostScreen)
    // For now, proceed with post creation
    
    // Get user preferences to set post gender
    const userPrefs = await db.getUserPreferences();
    
    // Import AI analysis
    const { analyzePostWithAI, enhancePostWithAI, findOptimalTargetAudience } = require('./lib/aiAnalysis');
    
    // Analyze post with AI (async, don't block)
    let aiAnalysis = null;
    try {
      aiAnalysis = await analyzePostWithAI(data.imageUri, data.items || [], data.caption || '');
      
      // Find optimal target audience (create temp post for analysis)
      const tempPost: Post = {
        id: `temp-${Date.now()}`,
        type: 'real',
        userId: user.id,
        username: user.username,
        userAvatar: user.avatar,
        createdAt: new Date(),
        likes: 0,
        likedBy: [],
        comments: 0,
        saves: 0,
        savedBy: [],
        imageUrl: data.imageUri,
        caption: data.caption || '',
        items: data.items || [],
      } as RealPost;
      
      const targetAudience = await findOptimalTargetAudience(tempPost, aiAnalysis);
      
      console.log('AI Analysis complete:', aiAnalysis);
      console.log('Target audience:', targetAudience.length, 'users');
    } catch (error) {
      console.error('AI analysis error:', error);
      // Continue without AI analysis
    }
    
    // Create real post for feed with AI insights
    const newPost: Post = {
      id: `post-${Date.now()}`,
      type: 'real',
      userId: user.id,
      username: user.username,
      userAvatar: user.avatar,
      createdAt: new Date(),
      likes: 0,
      likedBy: [],
      comments: 0,
      saves: 0,
      savedBy: [],
      imageUrl: data.imageUri,
      caption: data.caption || '',
      items: data.items || [],
      gender: aiAnalysis?.targetGender || (userPrefs?.gender && userPrefs.gender !== 'prefer-not-to-say' 
        ? userPrefs.gender 
        : 'unisex'), // Use AI-detected gender or fallback to user preference
      aiAnalysis: aiAnalysis ? {
        detectedStyle: aiAnalysis.detectedStyle,
        targetAudience: aiAnalysis.targetGender,
        predictedEngagement: aiAnalysis.predictedEngagement,
        qualityScore: aiAnalysis.qualityScore,
      } : undefined,
    } as RealPost;
    
    // Save to database first
    await db.addPost(newPost);
    
    // If also shared to stories
    if (data.destination === 'stories' || data.shareToStories) {
      await db.addStory({
        id: `story-${Date.now()}`,
        userId: user.id,
        username: user.username,
        userAvatar: user.avatar,
        imageUrl: data.imageUri || newPost.imageUrl,
        createdAt: new Date(),
        views: [],
        privacy: data.privacy || 'public',
      });
    }
    
    // Update user post count
    await db.updateUser({ posts: (user.posts || 0) + 1 });
    
    // Then refresh feed
    if (feedScreenRef.current) {
      await feedScreenRef.current.addPost(newPost);
    }
    
    // Go back to home
    setActiveTab('home');
  };

  if (isLoading) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={[styles.container, styles.loadingContainer]}>
          <ActivityIndicator size="large" color="#000" />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  if (showLogin) {
    return (
      <SafeAreaProvider>
        <LoginScreen onLogin={handleLogin} />
      </SafeAreaProvider>
    );
  }

  if (showOnboarding) {
    return (
      <SafeAreaProvider>
        <OnboardingScreen onComplete={handleOnboardingComplete} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.content}>
          {activeTab === 'home' && (
            <FeedScreen 
              key={`feed-${feedKey}`} // Force re-mount when feedKey changes
              ref={feedScreenRef}
              onStoryCreatorChange={setShowStoryCreator}
            />
          )}
          {activeTab === 'search' && <SearchScreen />}
          {activeTab === 'create' && (
            <CreatePostScreen
              onClose={() => {
                setActiveTab('home');
              }}
              onSubmit={handlePostSubmit}
            />
          )}
          {activeTab === 'activity' && <ActivityScreen />}
          {activeTab === 'profile' && (
            <ProfileScreen
              key={activeTab} // Force re-render when tab changes
              onLogout={handleLogout}
            />
          )}
        </View>
        {activeTab !== 'create' && !showStoryCreator && (
          <BottomTabs activeTab={activeTab} onTabPress={setActiveTab} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

import { colors } from './lib/theme';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  placeholder: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
