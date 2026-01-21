import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { db } from '../lib/database';
import { colors, typography, spacing, borderRadius, shadows } from '../lib/theme';

interface BottomTabsProps {
  activeTab: string;
  onTabPress: (tab: string) => void;
}

export default function BottomTabs({ activeTab, onTabPress }: BottomTabsProps) {
  const insets = useSafeAreaInsets();

  const tabs = [
    { id: 'home', icon: 'home-outline', activeIcon: 'home' },
    { id: 'search', icon: 'search-outline', activeIcon: 'search' },
    { id: 'create', icon: 'add', activeIcon: 'add', isCenter: true },
    { id: 'activity', icon: 'heart-outline', activeIcon: 'heart' },
    { id: 'profile', icon: 'person-outline', activeIcon: 'person' },
  ];

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
      {tabs.map((tab) => {
        if (tab.isCenter) {
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => onTabPress(tab.id)}
              style={styles.centerTab}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={activeTab === tab.id ? [colors.primary, colors.secondary] : [colors.textPrimary, colors.textPrimary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  styles.centerTabButton,
                  activeTab === tab.id && styles.centerTabButtonActive
                ]}
              >
                <Ionicons
                  name={activeTab === tab.id ? (tab.activeIcon as any) : (tab.icon as any)}
                  size={28}
                  color={colors.textInverse}
                />
              </LinearGradient>
            </TouchableOpacity>
          );
        }
        return (
          <TouchableOpacity
            key={tab.id}
            onPress={() => onTabPress(tab.id)}
            style={styles.tab}
            activeOpacity={0.7}
          >
            <View style={styles.tabIconContainer}>
              <Ionicons
                name={activeTab === tab.id ? (tab.activeIcon as any) : (tab.icon as any)}
                size={26}
                color={activeTab === tab.id ? colors.primary : colors.textSecondary}
              />
              {tab.badge && tab.badge > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    alignItems: 'center',
    justifyContent: 'space-around',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    ...shadows.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  centerTab: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
  },
  centerTabButton: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.lg,
  },
  centerTabButtonActive: {
    opacity: 0.9,
  },
  tabIconContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: colors.error,
    borderRadius: borderRadius.full,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: colors.surface,
    ...shadows.sm,
  },
  badgeText: {
    color: colors.textInverse,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
  },
});
