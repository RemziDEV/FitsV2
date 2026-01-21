import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Modal,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
// @ts-ignore
import * as StoreReview from 'expo-store-review';
import { db } from '../lib/database';
import { spacing } from '../lib/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface Story {
  id: string;
  userId: string;
  username: string;
  userAvatar?: string;
  imageUrl: string;
  createdAt: Date;
  views: string[];
}

interface StoryViewerScreenProps {
  stories: Story[];
  initialIndex: number;
  isVisible: boolean;
  onClose: () => void;
  isFarboraStory?: boolean;
}

export default function StoryViewerScreen({
  stories,
  initialIndex,
  isVisible,
  onClose,
  isFarboraStory = false,
}: StoryViewerScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [hasAnswered, setHasAnswered] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      // Reset hasAnswered when story opens
      setHasAnswered(false);
      if (!isFarboraStory || hasAnswered) {
        startProgress();
      }
    } else {
      progressAnim.setValue(0);
      setProgress(0);
      setHasAnswered(false);
    }
  }, [isVisible, currentIndex]);
  
  // Separate effect to handle hasAnswered changes
  useEffect(() => {
    if (isVisible && isFarboraStory && hasAnswered) {
      startProgress();
    }
  }, [hasAnswered]);
  
  const handleYes = async () => {
    setHasAnswered(true);
    
    // Mark that user has seen this story
    try {
      const behavior = await db.getUserBehavior();
      await db.updateUserBehavior({ 
        ...behavior,
        hasSeenRatingStory: true 
      } as any);
    } catch (error) {
      console.error('Error updating user behavior:', error);
    }
    
    // Request App Store review
    try {
      const isAvailable = await StoreReview.isAvailableAsync();
      if (isAvailable) {
        await StoreReview.requestReview();
      }
    } catch (error) {
      console.error('Error requesting review:', error);
    }
    
    // Start progress and close after a moment
    startProgress();
    setTimeout(() => {
      onClose();
    }, 2000);
  };
  
  const handleNo = async () => {
    setHasAnswered(true);
    
    // Mark that user has seen this story
    try {
      const behavior = await db.getUserBehavior();
      await db.updateUserBehavior({ 
        ...behavior,
        hasSeenRatingStory: true 
      } as any);
    } catch (error) {
      console.error('Error updating user behavior:', error);
    }
    
    onClose();
  };

  const startProgress = () => {
    // Don't auto-advance Farbora story if user hasn't answered
    if (isFarboraStory && !hasAnswered) {
      return;
    }
    
    progressAnim.setValue(0);
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 5000, // 5 seconds per story
      useNativeDriver: false,
    }).start(() => {
      nextStory();
    });
  };

  const nextStory = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const previousStory = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setProgress(0);
    }
  };

  const currentStory = stories[currentIndex];

  if (!currentStory) return null;

  return (
    <Modal
      visible={isVisible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        {/* Progress Bars */}
        <View style={styles.progressContainer}>
          {stories.map((_, index) => (
            <View key={index} style={styles.progressBarContainer}>
              <View style={styles.progressBarBackground} />
              {index === currentIndex && (
                <Animated.View
                  style={[
                    styles.progressBarFill,
                    {
                      width: progressAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%'],
                      }),
                    },
                  ]}
                />
              )}
              {index < currentIndex && (
                <View style={[styles.progressBarFill, { width: '100%' }]} />
              )}
            </View>
          ))}
        </View>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            {currentStory.userAvatar ? (
              <ExpoImage
                source={{ uri: currentStory.userAvatar }}
                style={styles.headerAvatar}
              />
            ) : (
              <View style={styles.headerAvatarPlaceholder}>
                <Ionicons name="person" size={16} color="#fff" />
              </View>
            )}
            <Text style={styles.headerUsername}>{currentStory.username}</Text>
            <Text style={styles.headerTime}>now</Text>
          </View>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Story Image */}
        <View style={styles.storyContainer}>
          {!(isFarboraStory && !hasAnswered) && (
            <>
              <TouchableOpacity
                style={styles.touchAreaLeft}
                activeOpacity={1}
                onPress={previousStory}
              />
              <TouchableOpacity
                style={styles.touchAreaRight}
                activeOpacity={1}
                onPress={nextStory}
              />
            </>
          )}
          <ExpoImage
            source={{ uri: currentStory.imageUrl }}
            style={styles.storyImage}
            contentFit="cover"
          />
          
          {/* Farbora Rating Overlay - Minimalistisk */}
          {isFarboraStory && !hasAnswered && (
            <View style={styles.ratingOverlay} pointerEvents="box-none">
              <View style={styles.ratingContent} pointerEvents="auto">
                <Text style={styles.ratingQuestion}>
                  Do you enjoy using farbora?
                </Text>
                <View style={styles.ratingButtons}>
                  <TouchableOpacity
                    style={styles.ratingButton}
                    onPress={handleYes}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.ratingButtonText}>Yes</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.ratingButton, styles.ratingButtonNo]}
                    onPress={handleNo}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.ratingButtonText, styles.ratingButtonTextNo]}>No</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
          
          {/* Debug: Show overlay if Farbora story */}
          {isFarboraStory && (
            <View style={{ position: 'absolute', top: 100, left: 20, backgroundColor: 'red', padding: 10, zIndex: 9999 }}>
              <Text style={{ color: '#fff' }}>Farbora Story: {isFarboraStory ? 'YES' : 'NO'}, Answered: {hasAnswered ? 'YES' : 'NO'}</Text>
            </View>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="heart-outline" size={28} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="chatbubble-outline" size={28} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="paper-plane-outline" size={28} color="#fff" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  progressContainer: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingTop: 8,
    gap: 4,
  },
  progressBarContainer: {
    flex: 1,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressBarBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#fff',
  },
  headerAvatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerUsername: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  headerTime: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  storyContainer: {
    flex: 1,
    position: 'relative',
  },
  touchAreaLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SCREEN_WIDTH / 2,
    zIndex: 1,
  },
  touchAreaRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: SCREEN_WIDTH / 2,
    zIndex: 1,
  },
  storyImage: {
    width: '100%',
    height: '100%',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 32,
  },
  actionButton: {
    padding: 8,
  },
  ratingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    zIndex: 10,
  },
  ratingContent: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    zIndex: 11,
  },
  ratingQuestion: {
    fontSize: 16,
    fontWeight: '400',
    color: '#fff',
    textAlign: 'center',
    marginBottom: spacing.md,
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    letterSpacing: -0.2,
    opacity: 0.95,
  },
  ratingButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    maxWidth: 160,
  },
  ratingButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  ratingButtonNo: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  ratingButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#fff',
    letterSpacing: -0.1,
  },
  ratingButtonTextNo: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
});



