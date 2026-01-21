import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Animated, Dimensions, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../lib/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export type FeedTab = 'forYou' | 'following' | 'likedByFriends';

interface FeedSelectorProps {
  activeTab: FeedTab;
  onTabChange: (tab: FeedTab) => void;
}

const feedOptions: { key: FeedTab; label: string; icon: string; description: string }[] = [
  { 
    key: 'forYou', 
    label: 'For you', 
    icon: 'sparkles',
    description: 'Personaliseret feed baseret på dine interesser'
  },
  { 
    key: 'following', 
    label: 'Following', 
    icon: 'people',
    description: 'Posts fra folk du følger'
  },
  { 
    key: 'likedByFriends', 
    label: 'Liked by friends', 
    icon: 'heart',
    description: 'Posts som venner har liket'
  },
];

export default function FeedSelector({ activeTab, onTabChange }: FeedSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const activeOption = feedOptions.find(opt => opt.key === activeTab) || feedOptions[0];

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 200,
          friction: 20,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 200,
          friction: 20,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isOpen]);

  const handleSelect = (tab: FeedTab) => {
    onTabChange(tab);
    setIsOpen(false);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.selectorButton}
        onPress={() => setIsOpen(true)}
        activeOpacity={0.7}
      >
        <Text style={styles.selectorText}>{activeOption.label}</Text>
        <Ionicons 
          name="chevron-down" 
          size={16} 
          color={colors.textPrimary}
          style={styles.chevron}
        />
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent
        animationType="none"
        onRequestClose={() => setIsOpen(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setIsOpen(false)}
        >
          <Animated.View
            style={[
              styles.menuContainer,
              {
                opacity: opacityAnim,
                transform: [
                  { scale: scaleAnim },
                  {
                    translateY: scaleAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-20, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {feedOptions.map((option) => {
              const isActive = activeTab === option.key;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.menuItem,
                    isActive && styles.menuItemActive,
                  ]}
                  onPress={() => handleSelect(option.key)}
                  activeOpacity={0.7}
                >
                  <View style={styles.menuItemContent}>
                    <Ionicons
                      name={isActive ? option.icon : `${option.icon}-outline`}
                      size={20}
                      color={isActive ? colors.primary : colors.textSecondary}
                    />
                    <View style={styles.menuItemText}>
                      <Text
                        style={[
                          styles.menuItemLabel,
                          isActive && styles.menuItemLabelActive,
                        ]}
                      >
                        {option.label}
                      </Text>
                      <Text style={styles.menuItemDescription}>
                        {option.description}
                      </Text>
                    </View>
                    {isActive && (
                      <Ionicons
                        name="checkmark"
                        size={20}
                        color={colors.primary}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  selectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  selectorText: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  chevron: {
    marginLeft: spacing.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    width: SCREEN_WIDTH * 0.85,
    maxWidth: 400,
    paddingVertical: spacing.xs,
    ...shadows.large,
  },
  menuItem: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  menuItemActive: {
    backgroundColor: colors.background,
  },
  menuItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  menuItemText: {
    flex: 1,
  },
  menuItemLabel: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs / 2,
    letterSpacing: -0.2,
  },
  menuItemLabelActive: {
    color: colors.primary,
  },
  menuItemDescription: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.sm,
  },
});
