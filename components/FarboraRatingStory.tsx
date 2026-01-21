import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Animated, Dimensions, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as StoreReview from 'expo-store-review';
import { colors, typography, spacing, borderRadius } from '../lib/theme';
import { db } from '../lib/database';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface FarboraRatingStoryProps {
  isVisible: boolean;
  onClose: () => void;
}

export default function FarboraRatingStory({ isVisible, onClose }: FarboraRatingStoryProps) {
  const [showQuestion, setShowQuestion] = useState(true);
  const [hasRated, setHasRated] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (isVisible) {
      setShowQuestion(true);
      setHasRated(false);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.9);
    }
  }, [isVisible]);

  const handleYes = async () => {
    setShowQuestion(false);
    setHasRated(true);
    
    // Mark that user has seen this story first
    try {
      const behavior = await db.getUserBehavior();
      await db.updateUserBehavior({ 
        ...behavior,
        hasSeenRatingStory: true 
      } as any);
    } catch (error) {
      console.error('Error updating user behavior:', error);
    }
    
    // Check if StoreReview is available
    try {
      const isAvailable = await StoreReview.isAvailableAsync();
      
      if (isAvailable) {
        // Request App Store review
        await StoreReview.requestReview();
      }
    } catch (error) {
      console.error('Error requesting review:', error);
    }
    
    // Close after showing thank you message
    setTimeout(() => {
      onClose();
    }, 2500);
  };

  const handleNo = async () => {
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

  if (!isVisible) return null;

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Animated.View
          style={[
            styles.container,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <LinearGradient
            colors={['#667eea', '#764ba2', '#f093fb']}
            style={styles.gradient}
          >
            <View style={styles.content}>
              {showQuestion ? (
                <>
                  <View style={styles.logoContainer}>
                    <View style={styles.logo}>
                      <Text style={styles.logoText}>F</Text>
                    </View>
                  </View>
                  
                  <Text style={styles.title}>farbora</Text>
                  
                  <Text style={styles.question}>
                    Do you enjoy using farbora?
                  </Text>
                  
                  <View style={styles.buttonContainer}>
                    <TouchableOpacity
                      style={[styles.button, styles.yesButton]}
                      onPress={handleYes}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.buttonText}>Yes</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[styles.button, styles.noButton]}
                      onPress={handleNo}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.buttonText, styles.noButtonText]}>No</Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <View style={styles.thankYouContainer}>
                  <Ionicons name="heart" size={64} color="#fff" />
                  <Text style={styles.thankYouText}>Thank you!</Text>
                  <Text style={styles.thankYouSubtext}>
                    Your feedback helps us improve
                  </Text>
                </View>
              )}
            </View>
          </LinearGradient>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: SCREEN_WIDTH * 0.9,
    maxWidth: 400,
    aspectRatio: 9 / 16,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing['2xl'],
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  logoContainer: {
    marginBottom: spacing.xl,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  logoText: {
    fontSize: 40,
    fontWeight: '700',
    color: '#667eea',
    letterSpacing: -1,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    marginBottom: spacing['3xl'],
    letterSpacing: -1,
  },
  question: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.semibold,
    color: '#fff',
    textAlign: 'center',
    marginBottom: spacing['3xl'],
    paddingHorizontal: spacing.lg,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.xl,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
    paddingHorizontal: spacing.lg,
  },
  button: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  yesButton: {
    backgroundColor: '#fff',
  },
  noButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 2,
    borderColor: '#fff',
  },
  buttonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: '#667eea',
  },
  noButtonText: {
    color: '#fff',
  },
  thankYouContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  thankYouText: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: '#fff',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  thankYouSubtext: {
    fontSize: typography.fontSize.base,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
});
