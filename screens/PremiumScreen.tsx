import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { db, PremiumSubscription } from '../lib/database';
import { colors, typography, spacing, borderRadius } from '../lib/theme';
import { Alert } from 'react-native';

interface PremiumScreenProps {
  onClose: () => void;
}

const premiumFeatures = [
  {
    icon: 'infinite',
    title: 'Unlimited Collections',
    description: 'Create as many collections as you want',
  },
  {
    icon: 'analytics',
    title: 'Advanced Analytics',
    description: 'Detailed insights about your posts and engagement',
  },
  {
    icon: 'sparkles',
    title: 'Advanced AI Features',
    description: 'Enhanced AI analysis and style recommendations',
  },
  {
    icon: 'color-palette',
    title: 'Custom Themes',
    description: 'Personalize your app appearance',
  },
  {
    icon: 'rocket',
    title: 'Early Access',
    description: 'Try new features before everyone else',
  },
  {
    icon: 'download',
    title: 'Export Your Data',
    description: 'Download all your posts and collections',
  },
  {
    icon: 'headset',
    title: 'Priority Support',
    description: 'Faster response times and dedicated help',
  },
];

export default function PremiumScreen({ onClose }: PremiumScreenProps) {
  const [premium, setPremium] = useState<PremiumSubscription | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadPremiumStatus();
    
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, []);

  const loadPremiumStatus = async () => {
    try {
      const subscription = await db.getPremiumSubscription();
      setPremium(subscription);
    } catch (error) {
      console.error('Error loading premium status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpgrade = async (tier: 'pro' | 'premium') => {
    const newSubscription: PremiumSubscription = {
      isActive: true,
      tier,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      features: {
        unlimitedCollections: true,
        advancedAnalytics: true,
        prioritySupport: true,
        advancedAIFeatures: tier === 'premium',
        customThemes: true,
        earlyAccess: true,
        exportData: true,
      },
    };
    
    await db.savePremiumSubscription(newSubscription);
    setPremium(newSubscription);
    
    Alert.alert(
      'Subscription Active',
      `You now have access to ${tier === 'premium' ? 'Premium' : 'Pro'} features.`,
      [{ text: 'OK', onPress: onClose }]
    );
  };

  const isPremium = premium?.isActive === true;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pro</Text>
        <View style={styles.closeButton} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          {/* Status Section */}
          {isPremium ? (
            <View style={styles.statusContainer}>
              <View style={styles.statusBadge}>
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                <Text style={styles.statusText}>
                  {premium.tier === 'premium' ? 'Premium' : 'Pro'} Active
                </Text>
              </View>
              {premium.expiresAt && (
                <Text style={styles.statusSubtext}>
                  Renews {new Date(premium.expiresAt).toLocaleDateString('da-DK', { 
                    day: 'numeric', 
                    month: 'long' 
                  })}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.introSection}>
              <Text style={styles.introTitle}>Unlock more from Farbora</Text>
              <Text style={styles.introSubtitle}>
                Get access to advanced features and tools
              </Text>
            </View>
          )}

          {/* Features Grid */}
          <View style={styles.featuresSection}>
            {premiumFeatures.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <Ionicons 
                    name={feature.icon as any} 
                    size={20} 
                    color={isPremium ? colors.primary : colors.textSecondary} 
                  />
                </View>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDescription}>{feature.description}</Text>
              </View>
            ))}
          </View>

          {/* Pricing */}
          {!isPremium && (
            <View style={styles.pricingSection}>
              {/* Pro Plan */}
              <TouchableOpacity
                style={styles.pricingCard}
                onPress={() => handleUpgrade('pro')}
                activeOpacity={0.7}
              >
                <View style={styles.pricingHeader}>
                  <Text style={styles.pricingTitle}>Pro</Text>
                  <View style={styles.pricingAmount}>
                    <Text style={styles.pricingPrice}>49</Text>
                    <Text style={styles.pricingCurrency}>kr</Text>
                  </View>
                </View>
                <Text style={styles.pricingPeriod}>per month</Text>
                <View style={styles.pricingDivider} />
                <View style={styles.pricingFeatures}>
                  {premiumFeatures.slice(0, 6).map((feature, index) => (
                    <View key={index} style={styles.pricingFeature}>
                      <Ionicons name="checkmark" size={14} color={colors.textSecondary} />
                      <Text style={styles.pricingFeatureText}>{feature.title}</Text>
                    </View>
                  ))}
                </View>
                <View style={styles.pricingButton}>
                  <Text style={styles.pricingButtonText}>Continue</Text>
                </View>
              </TouchableOpacity>

              {/* Premium Plan */}
              <TouchableOpacity
                style={[styles.pricingCard, styles.pricingCardPremium]}
                onPress={() => handleUpgrade('premium')}
                activeOpacity={0.7}
              >
                <View style={styles.pricingHeader}>
                  <Text style={styles.pricingTitle}>Premium</Text>
                  <View style={styles.pricingAmount}>
                    <Text style={styles.pricingPrice}>79</Text>
                    <Text style={styles.pricingCurrency}>kr</Text>
                  </View>
                </View>
                <Text style={styles.pricingPeriod}>per month</Text>
                <View style={styles.pricingDivider} />
                <View style={styles.pricingFeatures}>
                  {premiumFeatures.map((feature, index) => (
                    <View key={index} style={styles.pricingFeature}>
                      <Ionicons name="checkmark" size={14} color={colors.textSecondary} />
                      <Text style={styles.pricingFeatureText}>{feature.title}</Text>
                    </View>
                  ))}
                </View>
                <View style={[styles.pricingButton, styles.pricingButtonPremium]}>
                  <Text style={styles.pricingButtonTextPremium}>Continue</Text>
                </View>
              </TouchableOpacity>

              <Text style={styles.pricingNote}>
                7-day free trial. Cancel anytime.
              </Text>
            </View>
          )}

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity 
              onPress={() => {
                // Open support email
                Alert.alert('Support', 'Contact us at support@farbora.com');
              }}
            >
              <Text style={styles.footerLink}>Need help? Contact support</Text>
            </TouchableOpacity>
            <Text style={styles.footerText}>
              Subscriptions auto-renew unless cancelled at least 24 hours before renewal.
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing['4xl'],
  },
  statusContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  statusText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
  },
  statusSubtext: {
    fontSize: typography.fontSize.sm,
    color: colors.textTertiary,
  },
  introSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing['2xl'],
    paddingBottom: spacing.xl,
    alignItems: 'center',
  },
  introTitle: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    letterSpacing: -0.5,
  },
  introSubtitle: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  featuresSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing['3xl'],
    gap: spacing.md,
  },
  featureItem: {
    width: '47%',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
  },
  featureIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  featureTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs / 2,
  },
  featureDescription: {
    fontSize: typography.fontSize.xs,
    color: colors.textTertiary,
    lineHeight: typography.lineHeight.normal * typography.fontSize.xs,
  },
  pricingSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing['3xl'],
  },
  pricingCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    marginBottom: spacing.md,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  pricingCardPremium: {
    borderColor: colors.primary,
    borderWidth: 1,
  },
  pricingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  pricingTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  pricingAmount: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  pricingPrice: {
    fontSize: 28,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  pricingCurrency: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
    marginLeft: spacing.xs / 2,
  },
  pricingPeriod: {
    fontSize: typography.fontSize.sm,
    color: colors.textTertiary,
    marginBottom: spacing.md,
  },
  pricingDivider: {
    height: 0.5,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  pricingFeatures: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  pricingFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pricingFeatureText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  pricingButton: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  pricingButtonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
  },
  pricingButtonPremium: {
    backgroundColor: colors.primary,
  },
  pricingButtonTextPremium: {
    color: '#fff',
  },
  pricingNote: {
    fontSize: typography.fontSize.xs,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  footerLink: {
    fontSize: typography.fontSize.sm,
    color: colors.primary,
    fontWeight: typography.fontWeight.medium,
  },
  footerText: {
    fontSize: typography.fontSize.xs,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: typography.lineHeight.normal * typography.fontSize.xs,
  },
});
