import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Linking, Animated, Share, Alert, ScrollView, Dimensions, PanResponder, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
// Haptics import - optional
let Haptics: any = null;
try {
  Haptics = require('expo-haptics');
} catch (e) {
  // Haptics not available
}
import { Post, RealPost, DigitalPost } from '../types/post';
import { formatDistanceToNow } from 'date-fns';
import { da } from 'date-fns/locale/da';
import { db } from '../lib/database';
import DigitalPostPreview from './DigitalPostPreview';
import PostOptionsModal from './modals/PostOptionsModal';
import CommentsModal from './modals/CommentsModal';
import SaveToCollectionModal from './modals/SaveToCollectionModal';
import { colors, typography, spacing, borderRadius, shadows } from '../lib/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface PostCardProps {
  post: Post;
  onLike: (postId: string) => void;
  onRemix: (postId: string) => void;
  onDelete?: (postId: string) => void;
  onBlock?: (userId: string) => void;
  onUserPress?: (userId: string) => void;
  onSkip?: (postId: string) => void;
  onSave?: (postId: string) => void;
  isFullScreen?: boolean;
}

export default function PostCard({ post, onLike, onRemix, onDelete, onBlock, onUserPress, onSkip, onSave, isFullScreen = false }: PostCardProps) {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likes);
  const [commentsCount, setCommentsCount] = useState(post.comments);
  const [showOptions, setShowOptions] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [isOwnPost, setIsOwnPost] = useState(false);
  const [swipeIndex, setSwipeIndex] = useState(0); // 0 = post, 1 = items
  const [swipeProgress, setSwipeProgress] = useState(0); // 0-1 progress for visual feedback
  const likeScale = useRef(new Animated.Value(1)).current;
  const saveScale = useRef(new Animated.Value(1)).current;
  const heartAnimation = useRef(new Animated.Value(0)).current;
  
  // Animated values for smooth swipe - NO SCALE (removed zoom)
  const swipeTranslateX = useRef(new Animated.Value(0)).current;
  const postOpacity = useRef(new Animated.Value(1)).current;
  const itemsOpacity = useRef(new Animated.Value(0)).current;
  const progressBarWidth = useRef(new Animated.Value(0)).current;
  const hintOpacity = useRef(new Animated.Value(0)).current;
  
  // Reset swipe position when post changes
  useEffect(() => {
    swipeTranslateX.setValue(0);
    postOpacity.setValue(1);
    itemsOpacity.setValue(0);
    progressBarWidth.setValue(0);
    hintOpacity.setValue(0);
    setSwipeIndex(0);
    setSwipeProgress(0);
  }, [post.id]);
  
  // Show hint animation on mount if items exist
  useEffect(() => {
    if (post.items && post.items.length > 0) {
      const timer = setTimeout(() => {
        Animated.sequence([
          Animated.timing(hintOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.delay(2000),
          Animated.timing(hintOpacity, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]).start();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [post.id]);

  const isRealPost = post.type === 'real';
  const imageUrl = isRealPost ? (post as RealPost).imageUrl : (post as DigitalPost).outfitImageUrl;

  useEffect(() => {
    checkLikedStatus();
    checkSavedStatus();
    checkOwnership();
  }, [post.likedBy, post.savedBy]);

  const checkOwnership = async () => {
    const user = await db.getUser();
    setIsOwnPost(user?.id === post.userId);
  };

  const checkLikedStatus = async () => {
    const user = await db.getUser();
    const userId = user?.id || 'current-user';
    setIsLiked(post.likedBy.includes(userId));
  };

  const checkSavedStatus = async () => {
    const saved = await db.isPostSaved(post.id);
    setIsSaved(saved);
  };

  const handleItemPress = (link?: string) => {
    if (link) {
      Linking.openURL(link);
    }
  };

  // Advanced swipe gesture with strict direction locking
  const swipeWidth = SCREEN_WIDTH;
  const threshold = swipeWidth * 0.05; // Very low threshold - extremely easy to complete swipe
  const velocityThreshold = 0.25; // Lower velocity threshold - very responsive
  const maxOverscroll = swipeWidth * 0.08; // Minimal overscroll
  const minSwipeDistance = swipeIndex === 1 ? 12 : 15; // Even lower when on items side
  const directionLockThreshold = 8; // Distance before direction is locked
  
  // Track initial swipe direction to lock it
  const initialSwipeDirection = useRef<number | null>(null);
  const isSwipeActive = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => {
        // On items side, be more eager to capture swipe back gesture
        if (swipeIndex === 1) {
          return false; // Still wait for movement, but be ready
        }
        return false; // Don't capture immediately
      },
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        // Adaptive horizontal detection - stricter on post, more lenient on items
        const absDx = Math.abs(gestureState.dx);
        const absDy = Math.abs(gestureState.dy);
        
        // Adaptive minimum distance - lower when on items side for easier swipe back
        const requiredDistance = swipeIndex === 1 ? 12 : 15;
        if (absDx < requiredDistance) return false;
        
        // More lenient ratio when on items side (easier to swipe back)
        // When on items, make it much easier to activate swipe back
        const horizontalRatio = swipeIndex === 0 ? 3.5 : 2.0; // Much easier to swipe back from items
        const isHorizontal = absDx > absDy * horizontalRatio;
        if (!isHorizontal) return false;
        
        // Check if swipe is in allowed direction - STRICT ENFORCEMENT
        const swipeDirection = gestureState.dx > 0 ? 1 : -1; // 1 = right, -1 = left
        
        // Direction locking: 
        // - If on post (index 0), can ONLY swipe left (negative dx)
        // - If on items (index 1), can ONLY swipe right (positive dx)
        if (swipeIndex === 0) {
          // On post - can only swipe left
          if (swipeDirection === -1 && post.items && post.items.length > 0) {
            return true;
          }
          // Trying to swipe right from post - BLOCK IT
          return false;
        } else {
          // On items - can only swipe right (to go back to post)
          // Make it very easy to activate
          if (swipeDirection === 1) {
            return true; // Allow right swipe to go back - very permissive
          }
          // Trying to swipe left from items - BLOCK IT (can't go further left)
          return false;
        }
      },
      onPanResponderTerminationRequest: () => false, // Don't allow ScrollView to take over
      onShouldBlockNativeResponder: () => true, // Block native responder
      onPanResponderGrant: (evt, gestureState) => {
        // Lock initial direction - at grant time, dx is usually 0, so we'll set it in move
        // But try to detect from the initial touch if possible
        const initialDx = gestureState.dx || 0;
        // If dx is 0, we'll detect direction in onPanResponderMove
        initialSwipeDirection.current = initialDx > 0 ? 1 : (initialDx < 0 ? -1 : null);
        isSwipeActive.current = true;
        
        // Hide hint when user starts swiping
        hintOpacity.setValue(0);
        
        const currentValue = swipeIndex === 0 ? 0 : -swipeWidth;
        swipeTranslateX.setOffset(currentValue);
        swipeTranslateX.setValue(0);
        
        // Reset values - NO SCALE ANIMATIONS
        postOpacity.setOffset(swipeIndex === 0 ? 1 : 0.85);
        postOpacity.setValue(0);
        itemsOpacity.setOffset(swipeIndex === 0 ? 0 : 1);
        itemsOpacity.setValue(0);
        progressBarWidth.setOffset(swipeIndex === 0 ? 0 : 1);
        progressBarWidth.setValue(0);
        
        // Light haptic feedback
        if (Platform.OS === 'ios' && Haptics) {
          try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          } catch (e) {
            // Haptics not available
          }
        }
      },
      onPanResponderMove: (evt, gestureState) => {
        if (!isSwipeActive.current) return;
        
        const currentOffset = swipeIndex === 0 ? 0 : -swipeWidth;
        let dx = gestureState.dx;
        
        // Detect direction if not already set
        if (initialSwipeDirection.current === null && Math.abs(dx) > 5) {
          initialSwipeDirection.current = dx > 0 ? 1 : -1;
        }
        
        // STRICT DIRECTION LOCKING - prevent opposite direction swipes
        const currentDirection = dx > 0 ? 1 : -1;
        
        // Enforce direction lock immediately - ABSOLUTE LOCKING
        if (swipeIndex === 0) {
          // On post - can ONLY swipe left (negative dx)
          // If trying to swipe right, completely block it
          if (currentDirection > 0) {
            dx = 0; // Completely block rightward movement
          }
        } else {
          // On items - can ONLY swipe right (positive dx)
          // If trying to swipe left, completely block it
          if (currentDirection < 0) {
            dx = 0; // Completely block leftward movement
          }
        }
        
        // Additional check: if direction changed from initial, heavily resist
        // BUT: On items side, be more lenient with direction detection
        if (initialSwipeDirection.current !== null && Math.abs(dx) > directionLockThreshold) {
          if (initialSwipeDirection.current !== currentDirection) {
            // Direction changed - apply resistance
            // But on items side, if we're trying to swipe right, be more lenient
            if (swipeIndex === 1 && currentDirection > 0) {
              // On items, trying to swipe right - allow it even if initial was different
              // This handles cases where initial direction wasn't detected correctly
              initialSwipeDirection.current = 1; // Update to right
            } else {
              // Apply heavy resistance
              const resistanceFactor = 0.05; // Very heavy resistance
              dx = initialSwipeDirection.current === -1 
                ? Math.min(dx, dx * resistanceFactor)
                : Math.max(dx, dx * resistanceFactor);
            }
          }
        }
        
        // Smooth edge resistance with better physics
        if (swipeIndex === 0 && dx < 0) {
          // Swiping left from post
          const overscroll = Math.abs(dx) - swipeWidth;
          if (overscroll > 0) {
            // Rubber band effect - stronger resistance
            const resistance = 0.15 + (overscroll / maxOverscroll) * 0.1;
            dx = -swipeWidth - overscroll * resistance;
          }
        } else if (swipeIndex === 1 && dx > 0) {
          // Swiping right from items (back to post)
          // currentOffset = -swipeWidth, so newValue = -swipeWidth + dx
          // When dx = swipeWidth, newValue = 0 (back to post)
          // If dx > swipeWidth, we're overscrolling past 0
          if (dx > swipeWidth) {
            // Overscrolling past 0 - add resistance
            const overscroll = dx - swipeWidth;
            const resistance = 0.15 + (overscroll / maxOverscroll) * 0.1;
            dx = swipeWidth + overscroll * resistance;
          }
        }
        
        // Clamp value with STRICT boundaries - enforce direction lock
        let minValue, maxValue;
        if (swipeIndex === 0) {
          // On post - can only go left (negative)
          minValue = -swipeWidth - maxOverscroll;
          maxValue = 0; // Cannot go right (positive)
        } else {
          // On items - can only go right (positive from -swipeWidth towards 0)
          minValue = -swipeWidth; // Cannot go further left
          maxValue = 0; // Can go all the way back to post (0)
        }
        
        const newValue = Math.max(minValue, Math.min(maxValue, currentOffset + dx));
        swipeTranslateX.setValue(newValue);
        
        // Calculate progress (0 to 1) based on current position
        let progress = 0;
        if (swipeIndex === 0) {
          // Swiping from post to items: progress increases as we go more negative
          progress = Math.min(Math.max(0, Math.abs(newValue) / swipeWidth), 1);
        } else {
          // Swiping from items back to post:
          // newValue goes from -swipeWidth (items) to 0 (post)
          // Calculate how far we've come back: (newValue - (-swipeWidth)) / swipeWidth
          // When newValue = -swipeWidth: progress = 0 (still on items)
          // When newValue = 0: progress = 1 (back to post)
          const distanceFromItems = newValue - (-swipeWidth);
          progress = Math.min(Math.max(0, distanceFromItems / swipeWidth), 1);
        }
        setSwipeProgress(progress);
        
        // Smooth opacity transitions - NO SCALE
        if (swipeIndex === 0) {
          // Swiping from post to items
          const normalizedProgress = Math.min(progress, 1);
          postOpacity.setValue(1 - normalizedProgress * 0.12); // Subtle fade
          itemsOpacity.setValue(normalizedProgress);
          progressBarWidth.setValue(normalizedProgress);
        } else {
          // Swiping from items back to post
          // progress goes from 0 (on items) to 1 (back to post)
          postOpacity.setValue(0.88 + progress * 0.12); // Post fades in
          itemsOpacity.setValue(1 - progress); // Items fade out as we go back
          progressBarWidth.setValue(1 - progress); // Progress bar decreases
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        // Cleanup
        isSwipeActive.current = false;
        const savedDirection = initialSwipeDirection.current;
        initialSwipeDirection.current = null;
        
        swipeTranslateX.flattenOffset();
        postOpacity.flattenOffset();
        itemsOpacity.flattenOffset();
        progressBarWidth.flattenOffset();
        
        const currentOffset = swipeIndex === 0 ? 0 : -swipeWidth;
        let finalValue = currentOffset + gestureState.dx;
        const velocity = gestureState.vx;
        
        // STRICT direction enforcement in final value
        // CRITICAL: When swiping to items (swipeIndex === 0), ensure we don't accidentally trigger swipe back
        if (swipeIndex === 0) {
          // On post - can ONLY go left (negative or zero)
          if (finalValue > 0) {
            finalValue = 0; // Force to 0 if trying to go right
          }
          // Ensure finalValue can go all the way to -swipeWidth when swiping to items
          // DON'T clamp it too early - let it go to -swipeWidth
          if (finalValue < -swipeWidth - maxOverscroll) {
            finalValue = -swipeWidth - maxOverscroll; // Only clamp extreme overscroll
          }
        } else {
          // On items - can ONLY go right (from -swipeWidth towards 0)
          if (finalValue < -swipeWidth) {
            finalValue = -swipeWidth; // Force to -swipeWidth if trying to go too far left
          }
          // Ensure finalValue can go all the way to 0 when swiping back
          // DON'T clamp it too early - let it go to 0
          if (finalValue > 0) {
            finalValue = Math.min(finalValue, maxOverscroll); // Allow overscroll past 0
          }
        }
        
        // Additional check: if swipe was in wrong direction, snap back immediately
        // BUT: NEVER interfere if we're swiping left from post (to items)
        if (savedDirection !== null) {
          if (swipeIndex === 0 && savedDirection > 0) {
            // Was trying to swipe right from post - invalid, snap back
            finalValue = 0;
          } else if (swipeIndex === 1 && savedDirection < 0) {
            // Was trying to swipe left from items - invalid, snap back
            finalValue = -swipeWidth;
          }
          // CRITICAL: If swiping left from post (savedDirection === -1), NEVER modify finalValue
          // This ensures swipe to items always works
        }
        
        // Calculate progress correctly
        let progress = 0;
        if (swipeIndex === 0) {
          // Swiping from post to items: progress increases as we go more negative
          progress = Math.min(Math.max(0, Math.abs(finalValue) / swipeWidth), 1);
        } else {
          // Swiping from items back to post: 
          // finalValue goes from -swipeWidth (items) to 0 (post)
          // Calculate how far we've come back: (finalValue - (-swipeWidth)) / swipeWidth
          // When finalValue = -swipeWidth: progress = 0 (still on items)
          // When finalValue = 0: progress = 1 (back to post)
          const distanceFromItems = finalValue - (-swipeWidth); // Distance from items position
          progress = Math.min(Math.max(0, distanceFromItems / swipeWidth), 1);
        }
        
        // SIMPLIFIED decision logic - prioritize swipe to items when on post
        // CRITICAL: When on post (swipeIndex === 0) and swiping left, ALWAYS prioritize items
        let shouldSwipeToItems = false;
        let shouldSwipeToPost = false;
        
        if (swipeIndex === 0) {
          // We're on post - check if we should swipe to items
          // Make it EXTREMELY easy - any leftward swipe should work
          // Don't require savedDirection to be -1 if finalValue clearly indicates left swipe
          const isSwipingLeft = finalValue < 0 || (savedDirection === -1) || velocity < -0.1;
          
          if (isSwipingLeft && finalValue < 0) {
            // Swiping left from post - check if we've moved enough
            const movedDistance = Math.abs(finalValue);
            const movedPercent = movedDistance / swipeWidth;
            
            // EXTREMELY permissive: swipe to items if:
            // - Moved more than 3px (almost any movement at all)
            // - OR moved more than threshold (5% of screen)
            // - OR progress > 3%
            // - OR any leftward velocity
            // - OR savedDirection is -1
            shouldSwipeToItems = movedDistance > 3 || 
                                 movedDistance > threshold || 
                                 movedPercent > 0.03 || 
                                 progress > 0.03 ||
                                 (movedDistance > 0 && velocity < -0.05) || // Any movement with leftward velocity
                                 savedDirection === -1; // If direction was clearly left
          }
        } else if (swipeIndex === 1) {
          // We're on items - check if we should swipe back to post
          // Make it EXTREMELY easy - any rightward movement should work
          // Calculate moved distance from items position
          const movedDistance = finalValue - (-swipeWidth);
          
          // Check if we're swiping right (any positive movement from -swipeWidth)
          const isSwipingRight = movedDistance > 0 || 
                                (savedDirection === 1) || 
                                velocity > 0.05 ||
                                gestureState.dx > 0; // Direct check of gesture dx
          
          if (isSwipingRight) {
            const movedPercent = movedDistance / swipeWidth;
            
            // EXTREMELY permissive: swipe back to post if:
            // - Moved ANY distance to the right (movedDistance > 0)
            // - OR moved more than 2px
            // - OR moved more than threshold (5% of screen)
            // - OR progress > 2%
            // - OR any rightward velocity
            // - OR savedDirection is 1
            // - OR gesture dx is positive
            shouldSwipeToPost = movedDistance > 0 || 
                               movedDistance > 2 || 
                               movedDistance > threshold || 
                               movedPercent > 0.02 || 
                               progress > 0.02 ||
                               (movedDistance > 0 && velocity > 0.05) || 
                               savedDirection === 1 || 
                               gestureState.dx > 0;
          }
        }
        
        if (shouldSwipeToItems) {
          // Haptic feedback
          if (Platform.OS === 'ios' && Haptics) {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            } catch (e) {
              // Haptics not available
            }
          }
          
          // Smooth spring animation to items - NO SCALE
          Animated.parallel([
            Animated.spring(swipeTranslateX, {
              toValue: -swipeWidth,
              useNativeDriver: true,
              tension: 110,
              friction: 16,
              velocity: velocity * 0.25 || 0,
            }),
            Animated.timing(postOpacity, {
              toValue: 0.88,
              duration: 180,
              useNativeDriver: true,
            }),
            Animated.timing(itemsOpacity, {
              toValue: 1,
              duration: 180,
              useNativeDriver: true,
            }),
            Animated.spring(progressBarWidth, {
              toValue: 1,
              useNativeDriver: false,
              tension: 130,
              friction: 12,
            }),
          ]).start(() => {
            setSwipeIndex(1);
            setSwipeProgress(1);
          });
        } else if (shouldSwipeToPost) {
          // Haptic feedback
          if (Platform.OS === 'ios' && Haptics) {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            } catch (e) {
              // Haptics not available
            }
          }
          
          // Smooth spring animation back to post - NO SCALE
          Animated.parallel([
            Animated.spring(swipeTranslateX, {
              toValue: 0,
              useNativeDriver: true,
              tension: 110,
              friction: 16,
              velocity: velocity * 0.25 || 0,
            }),
            Animated.timing(postOpacity, {
              toValue: 1,
              duration: 180,
              useNativeDriver: true,
            }),
            Animated.timing(itemsOpacity, {
              toValue: 0,
              duration: 180,
              useNativeDriver: true,
            }),
            Animated.spring(progressBarWidth, {
              toValue: 0,
              useNativeDriver: false,
              tension: 130,
              friction: 12,
            }),
          ]).start(() => {
            setSwipeIndex(0);
            setSwipeProgress(0);
          });
        } else {
          // Snap back with smooth spring - enforce position
          // CRITICAL: Only snap back if we didn't complete a swipe
          const snapToValue = swipeIndex === 0 ? 0 : -swipeWidth;
          
          Animated.parallel([
            Animated.spring(swipeTranslateX, {
              toValue: snapToValue,
              useNativeDriver: true,
              tension: 130,
              friction: 18,
              velocity: velocity * 0.2 || 0,
            }),
            Animated.timing(postOpacity, {
              toValue: swipeIndex === 0 ? 1 : 0.88,
              duration: 180,
              useNativeDriver: true,
            }),
            Animated.timing(itemsOpacity, {
              toValue: swipeIndex === 0 ? 0 : 1,
              duration: 180,
              useNativeDriver: true,
            }),
            Animated.spring(progressBarWidth, {
              toValue: swipeIndex === 0 ? 0 : 1,
              useNativeDriver: false,
              tension: 130,
              friction: 12,
            }),
          ]).start(() => {
            setSwipeProgress(swipeIndex);
          });
        }
      },
      onPanResponderTerminate: () => {
        // Handle gesture termination (e.g., by ScrollView)
        isSwipeActive.current = false;
        initialSwipeDirection.current = null;
        
        swipeTranslateX.flattenOffset();
        postOpacity.flattenOffset();
        itemsOpacity.flattenOffset();
        progressBarWidth.flattenOffset();
        
        // Snap back to current position
        const snapToValue = swipeIndex === 0 ? 0 : -swipeWidth;
        Animated.spring(swipeTranslateX, {
          toValue: snapToValue,
          useNativeDriver: true,
          tension: 130,
          friction: 18,
        }).start();
      },
    })
  ).current;

  const handleLike = async () => {
    const user = await db.getUser();
    const userId = user?.id || 'current-user';
    const newLiked = !isLiked;

    // Animation
    Animated.sequence([
      Animated.spring(likeScale, {
        toValue: 1.3,
        useNativeDriver: true,
        tension: 300,
        friction: 3,
      }),
      Animated.spring(likeScale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 300,
        friction: 3,
      }),
    ]).start();

    if (newLiked) {
      // Heart animation
      Animated.sequence([
        Animated.timing(heartAnimation, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(heartAnimation, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

    }

    setIsLiked(newLiked);
    setLikesCount(newLiked ? likesCount + 1 : likesCount - 1);

    // Update in database
    await db.updatePost(post.id, {
      likes: newLiked ? post.likes + 1 : post.likes - 1,
      likedBy: newLiked
        ? [...post.likedBy, userId]
        : post.likedBy.filter(id => id !== userId),
    });

    onLike(post.id);
  };

  const [showSaveModal, setShowSaveModal] = useState(false);

  const handleSave = async () => {
    const newSaved = !isSaved;

    // Animation
    Animated.sequence([
      Animated.spring(saveScale, {
        toValue: 1.2,
        useNativeDriver: true,
        tension: 300,
        friction: 3,
      }),
      Animated.spring(saveScale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 300,
        friction: 3,
      }),
    ]).start();

    setIsSaved(newSaved);

    if (newSaved) {
      // Show collection modal instead of just saving
      setShowSaveModal(true);
    } else {
      await db.unsavePost(post.id);
    }
  };


  const handleShare = async () => {
    try {
      const result = await Share.share({
        message: `Check out this outfit by ${post.username} on Farbora!`,
        url: post.type === 'real' ? (post as RealPost).imageUrl : (post as DigitalPost).outfitImageUrl,
      });

      if (result.action === Share.sharedAction) {
        // Success feedback
        Alert.alert('Shared!', 'Your post has been shared successfully.');
      }
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  if (isFullScreen) {
    return (
      <View style={styles.fullScreenContainer}>
        {/* Full Screen Image */}
        <View style={styles.fullScreenImageContainer}>
          {post.type === 'digital' ? (
            <DigitalPostPreview post={post as DigitalPost} />
          ) : (
            <ExpoImage source={{ uri: imageUrl }} style={styles.fullScreenImage} contentFit="cover" />
          )}
          
          {/* Gradient Overlay Bottom */}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.8)']}
            locations={[0, 0.5, 1]}
            style={styles.gradientOverlay}
          />
          
          {/* Top Header */}
          <View style={styles.fullScreenHeader}>
            <LinearGradient
              colors={['rgba(0,0,0,0.6)', 'rgba(0,0,0,0.3)', 'transparent']}
              locations={[0, 0.5, 1]}
              style={styles.headerGradient}
            />
            <TouchableOpacity
              style={styles.fullScreenUserInfo}
              onPress={() => onUserPress && onUserPress(post.userId)}
              activeOpacity={0.8}
            >
              <View style={styles.fullScreenAvatarContainer}>
                <View style={styles.fullScreenAvatarBorder}>
                  <ExpoImage
                    source={{ uri: post.userAvatar || `https://i.pravatar.cc/150?img=${post.userId}` }}
                    style={styles.fullScreenAvatar}
                    contentFit="cover"
                    transition={200}
                  />
                </View>
              </View>
              <View style={styles.fullScreenUserDetails}>
                <Text style={styles.fullScreenUsername}>{post.username}</Text>
                <Text style={styles.fullScreenTime}>
                  {formatDistanceToNow(post.createdAt, { addSuffix: true, locale: da })}
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => setShowOptions(true)} 
              style={styles.fullScreenOptionsButton}
              activeOpacity={0.7}
            >
              <View style={styles.optionsButtonBackground}>
                <Ionicons name="ellipsis-horizontal" size={22} color="#fff" />
              </View>
            </TouchableOpacity>
          </View>

          {/* Right Side Actions (TikTok Style) */}
          <View style={styles.rightActions}>
            <TouchableOpacity
              onPress={handleLike}
              style={styles.rightActionButton}
              activeOpacity={0.6}
            >
              <View style={styles.actionIconContainer}>
                <Animated.View style={{ transform: [{ scale: likeScale }] }}>
                  <Ionicons
                    name={isLiked ? 'heart' : 'heart-outline'}
                    size={28}
                    color={isLiked ? '#ed4956' : '#fff'}
                  />
                </Animated.View>
                {isLiked && (
                  <Animated.View
                    style={[
                      styles.fullScreenHeartAnimation,
                      {
                        opacity: heartAnimation,
                        transform: [
                          {
                            scale: heartAnimation.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.5, 1.8],
                            }),
                          },
                          {
                            rotate: heartAnimation.interpolate({
                              inputRange: [0, 1],
                              outputRange: ['0deg', '15deg'],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    <Ionicons name="heart" size={56} color="#ed4956" />
                  </Animated.View>
                )}
              </View>
              <Text style={styles.rightActionText}>{likesCount.toLocaleString()}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.rightActionButton} activeOpacity={0.6}>
              <View style={styles.actionIconContainer}>
                <Ionicons name="chatbubble-outline" size={28} color="#fff" />
              </View>
              <Text style={styles.rightActionText}>{post.comments || 0}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleShare}
              style={styles.rightActionButton}
              activeOpacity={0.6}
            >
              <View style={styles.actionIconContainer}>
                <Ionicons name="paper-plane-outline" size={28} color="#fff" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              style={styles.rightActionButton}
              activeOpacity={0.6}
            >
              <View style={styles.actionIconContainer}>
                <Animated.View style={{ transform: [{ scale: saveScale }] }}>
                  <Ionicons
                    name={isSaved ? 'bookmark' : 'bookmark-outline'}
                    size={28}
                    color="#fff"
                  />
                </Animated.View>
              </View>
            </TouchableOpacity>

            {post.type === 'digital' && (
              <TouchableOpacity
                onPress={() => onRemix(post.id)}
                style={styles.rightActionButton}
                activeOpacity={0.6}
              >
                <View style={styles.actionIconContainer}>
                  <Ionicons name="refresh" size={28} color="#fff" />
                </View>
                <Text style={styles.rightActionText}>{(post as DigitalPost).remixCount || 0}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Bottom Info */}
          <View style={styles.bottomInfo}>
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.85)']}
              locations={[0, 0.3, 1]}
              style={styles.bottomGradient}
            />
            <View style={styles.bottomInfoContent}>
              <TouchableOpacity
                style={styles.bottomUserInfo}
                onPress={() => onUserPress && onUserPress(post.userId)}
                activeOpacity={0.8}
              >
                <View style={styles.bottomUserRow}>
                  <Text style={styles.bottomUsername}>@{post.username}</Text>
                  {post.type === 'digital' && (
                    <View style={styles.digitalBadgeSmall}>
                      <Text style={styles.digitalBadgeSmallText}>DIGITAL</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
              
              {post.caption && (
                <Text style={styles.bottomCaption} numberOfLines={3}>
                  {post.caption}
                </Text>
              )}

              {/* Items Preview - Refined Design */}
              {post.items && post.items.length > 0 && (
                <View style={styles.bottomItems}>
                  <View style={styles.bottomItemsHeader}>
                    <Text style={styles.bottomItemsLabel}>Items</Text>
                    <View style={styles.bottomItemsDivider} />
                    <Text style={styles.bottomItemsCount}>{post.items.length}</Text>
                  </View>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.bottomItemsScroll}
                  >
                    {(post.items || []).slice(0, 6).map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        onPress={() => handleItemPress(item.affiliateLink)}
                        style={styles.bottomItemCard}
                        activeOpacity={0.7}
                      >
                        <View style={styles.bottomItemImageWrapper}>
                          {item.imageUrl ? (
                            <ExpoImage
                              source={{ uri: item.imageUrl }}
                              style={styles.bottomItemImage}
                              contentFit="cover"
                              transition={200}
                            />
                          ) : (
                            <View style={styles.bottomItemPlaceholder}>
                              <Ionicons name="image-outline" size={20} color="rgba(255, 255, 255, 0.5)" />
                            </View>
                          )}
                          {item.affiliateLink && (
                            <View style={styles.bottomItemBuyBadge}>
                              <Ionicons name="cart" size={10} color="#fff" />
                            </View>
                          )}
                        </View>
                        {item.price && (
                          <View style={styles.bottomItemInfo}>
                            <Text style={styles.bottomItemPriceText}>
                              {item.price.toLocaleString('da-DK')} kr
                            </Text>
                            {item.affiliateLink && (
                              <View style={styles.bottomItemBuyButton}>
                                <Text style={styles.bottomItemBuyButtonText}>Buy</Text>
                              </View>
                            )}
                          </View>
                        )}
                      </TouchableOpacity>
                    ))}
                    {post.items.length > 6 && (
                      <View style={styles.bottomItemMore}>
                        <Text style={styles.bottomItemMoreText}>+{post.items.length - 6}</Text>
                      </View>
                    )}
                  </ScrollView>
                </View>
              )}
            </View>
          </View>

        </View>

        {/* Post Options Modal */}
        <PostOptionsModal
          isVisible={showOptions}
          post={post}
          isOwnPost={isOwnPost}
          onClose={() => setShowOptions(false)}
          onDelete={(postId) => {
            if (onDelete) {
              onDelete(postId);
            }
            setShowOptions(false);
          }}
          onReport={(postId) => {}}
          onBlock={(userId) => {
            if (onBlock) {
              onBlock(userId);
            }
          }}
        />
      </View>
    );
  }

  // Original Instagram-style layout for non-fullscreen
  const hasItems = post.items && post.items.length > 0;
  
  return (
    <View 
      style={styles.container} 
      {...(hasItems ? panResponder.panHandlers : {})}
      collapsable={false}
    >
      {/* Swipe Progress Bar */}
      {hasItems && (
        <View style={styles.progressBarContainer}>
          <Animated.View
            style={[
              styles.progressBar,
              {
                width: progressBarWidth.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>
      )}
      
      {/* Swipe Hint */}
      {hasItems && swipeIndex === 0 && (
        <Animated.View
          style={[
            styles.swipeHint,
            {
              opacity: hintOpacity,
            },
          ]}
        >
          <Ionicons name="chevron-back" size={20} color="rgba(255, 255, 255, 0.9)" />
          <Text style={styles.swipeHintText}>Swipe to see items</Text>
        </Animated.View>
      )}
      
      <Animated.View
        style={[
          styles.swipeContainer,
          {
            transform: [{ translateX: swipeTranslateX }],
          },
        ]}
      >
          {/* Instagram-style Post Card */}
          <Animated.View
            style={[
              styles.postCard,
              {
                opacity: postOpacity,
              },
            ]}
          >
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity
                style={styles.userInfo}
                onPress={() => onUserPress && onUserPress(post.userId)}
                activeOpacity={0.7}
              >
                <View style={styles.avatarContainer}>
                  <Image
                    source={{ uri: post.userAvatar || `https://i.pravatar.cc/150?img=${post.userId}` }}
                    style={styles.avatar}
                  />
                </View>
                <View style={styles.userDetails}>
                  <Text style={styles.username}>{post.username}</Text>
                  <Text style={styles.time}>
                    {formatDistanceToNow(post.createdAt, { addSuffix: true, locale: da })}
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowOptions(true)} style={styles.optionsButton}>
                <Ionicons name="ellipsis-horizontal" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Image */}
            <View style={styles.imageContainer}>
              {post.type === 'digital' ? (
                <DigitalPostPreview post={post as DigitalPost} />
              ) : (
                <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
              )}
              {post.type === 'digital' && (
                <View style={styles.digitalBadge}>
                  <Text style={styles.digitalBadgeText}>Digital</Text>
                </View>
              )}
              
              {/* Advanced Swipe Indicator */}
              {hasItems && (
                <View style={styles.swipeIndicator}>
                  <Animated.View
                    style={[
                      styles.swipeDot,
                      swipeIndex === 0 && styles.swipeDotActive,
                      {
                        transform: [{
                          scale: swipeIndex === 0 ? 1 : 0.7
                        }],
                        opacity: swipeIndex === 0 ? 1 : 0.5,
                      },
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.swipeDot,
                      swipeIndex === 1 && styles.swipeDotActive,
                      {
                        transform: [{
                          scale: swipeIndex === 1 ? 1 : 0.7
                        }],
                        opacity: swipeIndex === 1 ? 1 : 0.5,
                      },
                    ]}
                  />
                </View>
              )}
            </View>

            {/* Actions */}
            <View style={styles.actions}>
              <View style={styles.actionRow}>
          <TouchableOpacity
            onPress={handleLike}
            style={styles.actionButton}
            activeOpacity={0.7}
          >
            <Animated.View
              style={[
                styles.likeContainer,
                { transform: [{ scale: likeScale }] },
              ]}
            >
              <Ionicons
                name={isLiked ? 'heart' : 'heart-outline'}
                size={26}
                color={isLiked ? colors.like : colors.textPrimary}
              />
              {isLiked && (
                <Animated.View
                  style={[
                    styles.heartAnimation,
                    {
                      opacity: heartAnimation,
                      transform: [
                        {
                          scale: heartAnimation.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.8, 1.2],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <Ionicons name="heart" size={40} color={colors.like} />
                </Animated.View>
              )}
            </Animated.View>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => setShowComments(true)}
                style={styles.actionButton} 
                activeOpacity={0.7}
              >
                <Ionicons name="chatbubble-outline" size={26} color={colors.textPrimary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleShare}
                style={styles.actionButton}
                activeOpacity={0.7}
              >
                <Ionicons name="paper-plane-outline" size={26} color={colors.textPrimary} />
              </TouchableOpacity>
              {post.type === 'digital' && (
                <TouchableOpacity
                  onPress={() => onRemix(post.id)}
                  style={styles.actionButton}
                  activeOpacity={0.7}
                >
                  <Ionicons name="refresh" size={26} color={colors.textPrimary} />
                </TouchableOpacity>
              )}
              </View>
              <TouchableOpacity
                onPress={handleSave}
                style={styles.actionButton}
                activeOpacity={0.7}
              >
                <Animated.View style={{ transform: [{ scale: saveScale }] }}>
                  <Ionicons
                    name={isSaved ? 'bookmark' : 'bookmark-outline'}
                    size={26}
                    color={isSaved ? colors.save : colors.textPrimary}
                  />
                </Animated.View>
              </TouchableOpacity>
            </View>

            {/* Likes */}
            <View style={styles.likesSection}>
              <Text style={styles.likesText}>
                <Text style={styles.likesBold}>{likesCount.toLocaleString()}</Text> likes
              </Text>
            </View>

            {/* Caption */}
            {post.caption && (
              <View style={styles.caption}>
                <Text style={styles.captionText}>
                  <Text style={styles.captionUsername}>{post.username}</Text>{' '}
                  {post.caption}
                </Text>
              </View>
            )}

            {/* Comments */}
            {(post.comments > 0 || commentsCount > 0) && (
              <TouchableOpacity 
                style={styles.commentsSection}
                onPress={() => setShowComments(true)}
              >
                <Text style={styles.commentsText}>
                  View all {commentsCount || post.comments} comments
                </Text>
              </TouchableOpacity>
            )}
        </Animated.View>

        {/* Items Side - Advanced Editorial Layout */}
        {hasItems && (
          <Animated.View
            style={[
              styles.itemsSideContainer,
              {
                opacity: itemsOpacity,
              },
            ]}
          >
              <View style={styles.itemsSideHeader}>
                <View style={styles.itemsSideHeaderLeft}>
                  <Ionicons name="pricetag" size={20} color={colors.textPrimary} />
                  <Text style={styles.itemsSideTitle}>Shop the Look</Text>
                </View>
                <Text style={styles.itemsSideCount}>{post.items?.length || 0}</Text>
              </View>
              
              <ScrollView
                style={styles.itemsSideScroll}
                contentContainerStyle={styles.itemsSideScrollContent}
                showsVerticalScrollIndicator={false}
                bounces={true}
                scrollEnabled={true}
                nestedScrollEnabled={true}
                directionalLockEnabled={false}
              >
                {(post.items || []).map((item, index) => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => handleItemPress(item.affiliateLink)}
                    style={styles.itemsSideCard}
                    activeOpacity={0.6}
                  >
                    <View style={styles.itemsSideCardImageContainer}>
                      {item.imageUrl ? (
                        <ExpoImage
                          source={{ uri: item.imageUrl }}
                          style={styles.itemsSideCardImage}
                          contentFit="cover"
                          transition={200}
                        />
                      ) : (
                        <View style={styles.itemsSideCardPlaceholder}>
                          <Ionicons name="image-outline" size={28} color={colors.textTertiary} />
                        </View>
                      )}
                      {item.affiliateLink && (
                        <View style={styles.itemsSideShopBadge}>
                          <Ionicons name="arrow-forward" size={18} color="#fff" />
                        </View>
                      )}
                    </View>
                    
                    <View style={styles.itemsSideCardContent}>
                      {item.brand && (
                        <Text style={styles.itemsSideCardBrand} numberOfLines={1}>
                          {item.brand}
                        </Text>
                      )}
                      <Text style={styles.itemsSideCardName} numberOfLines={2}>
                        {item.name}
                      </Text>
                      {item.category && (
                        <View style={styles.itemsSideCardCategory}>
                          <Text style={styles.itemsSideCardCategoryText}>
                            {item.category.charAt(0).toUpperCase() + item.category.slice(1)}
                          </Text>
                        </View>
                      )}
                      {item.price && (
                        <Text style={styles.itemsSideCardPrice}>
                          {item.price.toLocaleString('da-DK')} kr
                        </Text>
                      )}
                      {item.affiliateLink && (
                        <TouchableOpacity
                          style={styles.itemsSideCardButton}
                          onPress={() => handleItemPress(item.affiliateLink)}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.itemsSideCardButtonText}>Shop</Text>
                          <Ionicons name="arrow-forward" size={14} color="#fff" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              
              {/* Back to Post Hint */}
              {swipeIndex === 1 && (
                <View style={styles.backHint}>
                  <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                  <Text style={styles.backHintText}>Swipe right to return</Text>
                </View>
              )}
          </Animated.View>
        )}
      </Animated.View>

      {/* Modals */}
      <SaveToCollectionModal
        isVisible={showSaveModal}
        post={post}
        onClose={() => {
          setShowSaveModal(false);
          checkSavedStatus();
        }}
        onSaved={async () => {
          await checkSavedStatus();
          if (onSave) {
            onSave(post.id);
          }
        }}
      />
      <CommentsModal
        isVisible={showComments}
        post={post}
        onClose={() => setShowComments(false)}
        onCommentAdded={async () => {
          const updatedPost = (await db.getPosts()).find(p => p.id === post.id);
          if (updatedPost) {
            setCommentsCount(updatedPost.comments);
          }
        }}
      />
      <PostOptionsModal
        isVisible={showOptions}
        post={post}
        isOwnPost={isOwnPost}
        onClose={() => setShowOptions(false)}
        onDelete={(postId) => {
          if (onDelete) {
            onDelete(postId);
          }
          setShowOptions(false);
        }}
        onReport={(postId) => {}}
        onBlock={(userId) => {
          if (onBlock) {
            onBlock(userId);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Full Screen Styles
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  fullScreenImageContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    position: 'relative',
    overflow: 'hidden',
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 400,
  },
  headerGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  fullScreenHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 20,
    zIndex: 10,
  },
  fullScreenUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  fullScreenAvatarContainer: {
    marginRight: 12,
  },
  fullScreenAvatarBorder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#fff',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  fullScreenAvatar: {
    width: 39,
    height: 39,
    borderRadius: 19.5,
  },
  fullScreenUserDetails: {
    flex: 1,
  },
  fullScreenUsername: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 3,
    letterSpacing: -0.3,
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  fullScreenTime: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  fullScreenOptionsButton: {
    padding: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  optionsButtonBackground: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rightActions: {
    position: 'absolute',
    right: 20,
    bottom: 180,
    alignItems: 'center',
    gap: 28,
    zIndex: 10,
  },
  rightActionButton: {
    alignItems: 'center',
    gap: 8,
    minWidth: 50,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  rightActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
    letterSpacing: -0.2,
  },
  bottomInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 110,
    paddingHorizontal: 20,
    zIndex: 10,
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 350,
  },
  bottomInfoContent: {
    gap: 12,
  },
  bottomUserInfo: {
    marginBottom: 2,
  },
  bottomUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bottomUsername: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.3,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
  digitalBadgeSmall: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  digitalBadgeSmallText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  bottomCaption: {
    fontSize: 15,
    color: '#fff',
    lineHeight: 22,
    fontWeight: '400',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
    letterSpacing: -0.2,
  },
  bottomItems: {
    marginTop: 20,
  },
  bottomItemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  bottomItemsLabel: {
    fontSize: 11,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.7)',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  bottomItemsDivider: {
    flex: 1,
    height: 0.5,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  bottomItemsCount: {
    fontSize: 11,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.7)',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    letterSpacing: 0.5,
  },
  bottomItemsScroll: {
    gap: 16,
  },
  bottomItemCard: {
    width: 80,
  },
  bottomItemImageWrapper: {
    width: 80,
    height: 80,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    position: 'relative',
  },
  bottomItemImage: {
    width: '100%',
    height: '100%',
  },
  bottomItemPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomItemBuyBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  bottomItemInfo: {
    alignItems: 'center',
    gap: 4,
  },
  bottomItemPriceText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    letterSpacing: -0.1,
  },
  bottomItemBuyButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  bottomItemBuyButtonText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.3,
  },
  bottomItemMore: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  bottomItemMoreText: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  fullScreenHeartAnimation: {
    position: 'absolute',
    top: -14,
    left: -14,
    zIndex: 20,
  },
  fullScreenSparkleContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 400,
    height: 400,
    marginLeft: -200,
    marginTop: -200,
    pointerEvents: 'none',
  },
  fullScreenSparkle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
  },
  // Original Styles
  container: {
    backgroundColor: 'transparent',
    marginBottom: 0,
    overflow: 'hidden',
    width: SCREEN_WIDTH,
    position: 'relative',
  },
  swipeContainer: {
    flexDirection: 'row',
    width: SCREEN_WIDTH * 2,
  },
  postCard: {
    width: SCREEN_WIDTH,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
    overflow: 'hidden',
    backgroundColor: colors.divider,
  },
  avatar: {
    width: 32,
    height: 32,
  },
  userDetails: {
    flex: 1,
  },
  username: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 1,
    letterSpacing: -0.3,
  },
  time: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '400',
    letterSpacing: -0.1,
  },
  optionsButton: {
    padding: 8,
    marginRight: -8,
  },
  imageContainer: {
    width: SCREEN_WIDTH,
    aspectRatio: 0.75,
    backgroundColor: '#000',
    position: 'relative',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  digitalBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
  },
  digitalBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  actionButton: {
    padding: 4,
    position: 'relative',
  },
  likeContainer: {
    position: 'relative',
  },
  heartAnimation: {
    position: 'absolute',
    top: -7,
    left: -7,
    zIndex: 10,
  },
  likesSection: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  likesText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  likesBold: {
    fontWeight: '600',
  },
  caption: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
  },
  captionText: {
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  captionUsername: {
    fontWeight: '600',
  },
  commentsSection: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 16,
  },
  commentsText: {
    fontSize: 14,
    color: colors.textSecondary,
    letterSpacing: -0.1,
  },
  itemsContainer: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  itemsHeaderTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.regular,
    color: colors.textSecondary,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  itemsHeaderDivider: {
    flex: 1,
    height: 0.5,
    backgroundColor: colors.border,
  },
  itemsHeaderCount: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.regular,
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
  itemsScrollView: {
    marginHorizontal: 0,
  },
  itemsScrollContent: {
    paddingHorizontal: spacing.lg,
    paddingRight: spacing.xl,
    gap: spacing.xl,
  },
  itemCard: {
    width: 120,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  itemCardImageWrapper: {
    width: '100%',
    height: 120,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: colors.divider,
    marginBottom: spacing.sm,
    position: 'relative',
  },
  itemCardImage: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.divider,
  },
  itemCardPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.divider,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemBuyBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  itemCardInfo: {
    gap: 4,
  },
  itemBrand: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    letterSpacing: -0.1,
  },
  itemName: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.regular,
    color: colors.textSecondary,
    letterSpacing: -0.1,
  },
  itemPriceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  itemPrice: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    letterSpacing: -0.1,
  },
  itemBuyButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  itemBuyButtonText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textInverse,
  },
  // Items Toggle Button
  // Progress Bar
  progressBarContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    zIndex: 100,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 0,
  },
  // Swipe Hint
  swipeHint: {
    position: 'absolute',
    top: 60,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    zIndex: 50,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  swipeHintText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
    letterSpacing: -0.2,
  },
  // Swipe Indicator
  swipeIndicator: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    zIndex: 10,
  },
  swipeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  swipeDotActive: {
    backgroundColor: '#fff',
    width: 20,
    height: 6,
    borderRadius: 3,
  },
  // Items Side - Advanced Editorial Layout
  itemsSideContainer: {
    width: SCREEN_WIDTH,
    backgroundColor: colors.surface,
    minHeight: SCREEN_HEIGHT * 0.7,
    borderLeftWidth: 0.5,
    borderLeftColor: colors.border,
  },
  itemsSideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  itemsSideHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemsSideTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  itemsSideCount: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
    letterSpacing: -0.2,
  },
  itemsSideScroll: {
    flex: 1,
  },
  itemsSideScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  itemsSideCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: 28,
    paddingTop: 4,
    marginBottom: 0,
  },
  itemsSideCardImageContainer: {
    width: 130,
    height: 130,
    backgroundColor: colors.divider,
    position: 'relative',
    marginRight: 20,
    flexShrink: 0,
    borderRadius: 12,
    overflow: 'hidden',
    ...shadows.sm,
  },
  itemsSideCardImage: {
    width: '100%',
    height: '100%',
  },
  itemsSideCardPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.divider,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemsSideShopBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
    borderWidth: 2,
    borderColor: '#fff',
  },
  itemsSideCardContent: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 2,
  },
  itemsSideCardBrand: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  itemsSideCardName: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.textPrimary,
    letterSpacing: -0.4,
    lineHeight: 24,
    marginBottom: 12,
  },
  itemsSideCardCategory: {
    alignSelf: 'flex-start',
    backgroundColor: colors.divider,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginBottom: 14,
  },
  itemsSideCardCategoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 0.4,
  },
  itemsSideCardPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 14,
  },
  itemsSideCardButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 26,
    gap: 8,
    alignSelf: 'flex-start',
    marginTop: 4,
    borderRadius: 8,
    ...shadows.sm,
  },
  itemsSideCardButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textInverse,
    letterSpacing: 0.2,
  },
  // Back Hint
  backHint: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backHintText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
    letterSpacing: -0.1,
  },
});
