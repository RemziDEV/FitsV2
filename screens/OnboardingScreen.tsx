import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Animated,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { db, UserPreferences } from '../lib/database';
import { colors, typography, spacing, borderRadius, shadows } from '../lib/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface OnboardingScreenProps {
  onComplete: () => void;
}

interface OnboardingStep {
  id: string;
  type: 'welcome' | 'consent' | 'question' | 'completion';
  title: string;
  subtitle?: string;
  questionType?: 'single' | 'multiple' | 'range';
  options?: { label: string; value: any; icon?: string }[];
  min?: number;
  max?: number;
  step?: number;
}

const onboardingSteps: OnboardingStep[] = [
  {
    id: 'welcome',
    type: 'welcome',
    title: 'Welcome to\nFarbora',
    subtitle: 'Where fashion meets creativity',
  },
  {
    id: 'consent',
    type: 'consent',
    title: 'Privacy & Data',
    subtitle: 'We respect your privacy and comply with GDPR regulations',
  },
  {
    id: 'gender',
    type: 'question',
    title: 'What is your gender?',
    questionType: 'single',
    options: [
      { label: 'Male', value: 'male', icon: 'person-outline' },
      { label: 'Female', value: 'female', icon: 'person-outline' },
      { label: 'Non-binary', value: 'non-binary', icon: 'person-outline' },
      { label: 'Prefer not to say', value: 'prefer-not-to-say', icon: 'eye-off-outline' },
    ],
  },
  {
    id: 'styles',
    type: 'question',
    title: 'What styles do you like?',
    subtitle: 'Select all that apply',
    questionType: 'multiple',
    options: [
      { label: 'Casual', value: 'casual', icon: 'shirt-outline' },
      { label: 'Streetwear', value: 'streetwear', icon: 'basketball-outline' },
      { label: 'Minimalist', value: 'minimalist', icon: 'remove-outline' },
      { label: 'Vintage', value: 'vintage', icon: 'time-outline' },
      { label: 'Formal', value: 'formal', icon: 'business-outline' },
      { label: 'Sporty', value: 'sporty', icon: 'fitness-outline' },
      { label: 'Bohemian', value: 'bohemian', icon: 'flower-outline' },
      { label: 'Edgy', value: 'edgy', icon: 'flame-outline' },
    ],
  },
  {
    id: 'occasions',
    type: 'question',
    title: 'What occasions do you dress for?',
    subtitle: 'Select all that apply',
    questionType: 'multiple',
    options: [
      { label: 'Everyday', value: 'everyday', icon: 'calendar-outline' },
      { label: 'Work', value: 'work', icon: 'briefcase-outline' },
      { label: 'Party', value: 'party', icon: 'wine-outline' },
      { label: 'Sport', value: 'sport', icon: 'barbell-outline' },
      { label: 'Date Night', value: 'date', icon: 'heart-outline' },
      { label: 'Travel', value: 'travel', icon: 'airplane-outline' },
      { label: 'Formal Events', value: 'formal', icon: 'ticket-outline' },
    ],
  },
  {
    id: 'budget',
    type: 'question',
    title: 'What is your typical outfit budget?',
    questionType: 'range',
    options: [
      { label: 'Under 500 kr', value: { min: 0, max: 500 }, icon: 'cash-outline' },
      { label: '500 - 1,000 kr', value: { min: 500, max: 1000 }, icon: 'cash-outline' },
      { label: '1,000 - 2,500 kr', value: { min: 1000, max: 2500 }, icon: 'cash-outline' },
      { label: '2,500 - 5,000 kr', value: { min: 2500, max: 5000 }, icon: 'cash-outline' },
      { label: '5,000+ kr', value: { min: 5000, max: 50000 }, icon: 'cash-outline' },
    ],
  },
  {
    id: 'completion',
    type: 'completion',
    title: "You're all set!",
    subtitle: "Let's start exploring fashion",
  },
];

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [consentGiven, setConsentGiven] = useState(false);
  const [privacyRead, setPrivacyRead] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const confettiAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const particles = useRef(
    Array.from({ length: 20 }, () => ({
      x: useRef(new Animated.Value(Math.random() * SCREEN_WIDTH)).current,
      y: useRef(new Animated.Value(-50)).current,
      opacity: useRef(new Animated.Value(0)).current,
      scale: useRef(new Animated.Value(0)).current,
      rotation: useRef(new Animated.Value(0)).current,
    }))
  ).current;

  useEffect(() => {
    // Animate entrance
    Animated.parallel([
      Animated.spring(fadeAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }),
    ]).start();
  }, [currentStep]);

  const handleAnswer = (stepId: string, value: any) => {
    const step = onboardingSteps.find(s => s.id === stepId);
    
    if (step?.questionType === 'multiple') {
      const currentAnswers = answers[stepId] || [];
      const newAnswers = currentAnswers.includes(value)
        ? currentAnswers.filter((v: any) => v !== value)
        : [...currentAnswers, value];
      setAnswers({ ...answers, [stepId]: newAnswers });
    } else {
      setAnswers({ ...answers, [stepId]: value });
    }
  };

  const handleNext = async () => {
    const step = onboardingSteps[currentStep];
    
    // Validate step
    if (step.type === 'consent') {
      if (!consentGiven) {
        return;
      }
    } else if (step.type === 'question') {
      if (step.questionType === 'multiple') {
        const answer = answers[step.id];
        if (!answer || answer.length === 0) {
          return;
        }
      } else if (!answers[step.id]) {
        return;
      }
    }

    if (currentStep < onboardingSteps.length - 1) {
      // Animate transition
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: -20,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setCurrentStep(currentStep + 1);
        slideAnim.setValue(20);
        Animated.parallel([
          Animated.spring(fadeAnim, {
            toValue: 1,
            useNativeDriver: true,
            tension: 50,
            friction: 7,
          }),
          Animated.spring(slideAnim, {
            toValue: 0,
            useNativeDriver: true,
            tension: 50,
            friction: 7,
          }),
        ]).start();
      });
    } else {
      await handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 20,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setCurrentStep(currentStep - 1);
        slideAnim.setValue(-20);
        Animated.parallel([
          Animated.spring(fadeAnim, {
            toValue: 1,
            useNativeDriver: true,
            tension: 50,
            friction: 7,
          }),
          Animated.spring(slideAnim, {
            toValue: 0,
            useNativeDriver: true,
            tension: 50,
            friction: 7,
          }),
        ]).start();
      });
    }
  };

  const handleComplete = async () => {
    // Build preferences object
    const preferences: UserPreferences = {
      gender: answers.gender,
      styles: answers.styles || [],
      occasions: answers.occasions || [],
      budget: answers.budget,
    };

    // Save preferences
    await db.saveUserPreferences(preferences);
    
    // Mark onboarding as complete
    await db.setOnboardingComplete(true);
    
    onComplete();
  };

  const step = onboardingSteps[currentStep];

  useEffect(() => {
    if (step.type === 'completion') {
      // Reset and animate particles
      particles.forEach((particle, index) => {
        // Reset position
        const startX = Math.random() * SCREEN_WIDTH;
        const startY = -50;
        particle.x.setValue(startX);
        particle.y.setValue(startY);
        particle.opacity.setValue(0);
        particle.scale.setValue(0);
        particle.rotation.setValue(0);

        const delay = index * 50;
        const duration = 2000 + Math.random() * 1000;
        const endY = SCREEN_HEIGHT + 100;
        const endX = startX + (Math.random() - 0.5) * 200;
        const rotationValue = Math.random() * 720;

        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(particle.y, {
              toValue: endY,
              duration,
              useNativeDriver: true,
            }),
            Animated.timing(particle.x, {
              toValue: endX,
              duration,
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(particle.opacity, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
              }),
              Animated.timing(particle.opacity, {
                toValue: 0,
                duration: duration - 300,
                useNativeDriver: true,
              }),
            ]),
            Animated.sequence([
              Animated.spring(particle.scale, {
                toValue: 1,
                tension: 50,
                friction: 7,
                useNativeDriver: true,
              }),
              Animated.timing(particle.scale, {
                toValue: 0.5,
                duration: duration - 500,
                useNativeDriver: true,
              }),
            ]),
            Animated.timing(particle.rotation, {
              toValue: rotationValue,
              duration,
              useNativeDriver: true,
            }),
          ]),
        ]).start();
      });

      // Animate completion icon
      Animated.sequence([
        Animated.spring(confettiAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 50,
          friction: 7,
        }),
        Animated.delay(300),
        Animated.spring(buttonOpacity, {
          toValue: 1,
          useNativeDriver: true,
          tension: 50,
          friction: 7,
        }),
      ]).start();
    } else {
      // Reset animations when not on completion
      confettiAnim.setValue(0);
      buttonOpacity.setValue(0);
      particles.forEach(particle => {
        particle.y.setValue(-50);
        particle.opacity.setValue(0);
        particle.scale.setValue(0);
        particle.rotation.setValue(0);
      });
    }
  }, [currentStep]);

  const currentAnswer = answers[step.id];
  const progress = ((currentStep + 1) / onboardingSteps.length) * 100;

  const renderWelcome = () => (
    <View style={styles.welcomeContainer}>
      <Animated.View
        style={[
          styles.welcomeContent,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <View style={styles.welcomeTextBlock}>
          <Text style={styles.welcomeTitle}>{step.title}</Text>
          <Text style={styles.welcomeSubtitle}>{step.subtitle}</Text>
        </View>

        <View style={styles.welcomeDivider} />

        <View style={styles.welcomeFeatures}>
          <View style={styles.welcomeFeatureRow}>
            <View style={styles.welcomeFeatureContent}>
              <Text style={styles.welcomeFeatureLabel}>Discover</Text>
              <Text style={styles.welcomeFeatureDescription}>Explore unique fashion styles from creators worldwide</Text>
            </View>
          </View>
          <View style={styles.welcomeFeatureRow}>
            <View style={styles.welcomeFeatureContent}>
              <Text style={styles.welcomeFeatureLabel}>Share</Text>
              <Text style={styles.welcomeFeatureDescription}>Showcase your personal style and outfit combinations</Text>
            </View>
          </View>
          <View style={styles.welcomeFeatureRow}>
            <View style={styles.welcomeFeatureContent}>
              <Text style={styles.welcomeFeatureLabel}>Connect</Text>
              <Text style={styles.welcomeFeatureDescription}>Build your fashion community and get inspired</Text>
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );

  const renderConsent = () => (
    <View style={styles.consentContainer}>
      <View style={styles.consentHeader}>
        <Text style={styles.consentTitle}>{step.title}</Text>
        <Text style={styles.consentSubtitle}>{step.subtitle}</Text>
      </View>
      
      <View style={styles.consentList}>
        <View key="consent-encryption" style={styles.consentListItem}>
          <View style={styles.consentListItemContent}>
            <Text style={styles.consentListItemTitle}>Encrypted Storage</Text>
            <Text style={styles.consentListItemText}>
              Your data is encrypted and stored securely on your device
            </Text>
          </View>
        </View>
        <View key="consent-privacy" style={styles.consentListItem}>
          <View style={styles.consentListItemContent}>
            <Text style={styles.consentListItemTitle}>No Third-Party Sharing</Text>
            <Text style={styles.consentListItemText}>
              We never share your personal information with third parties
            </Text>
          </View>
        </View>
        <View key="consent-deletion" style={styles.consentListItem}>
          <View style={styles.consentListItemContent}>
            <Text style={styles.consentListItemTitle}>Full Control</Text>
            <Text style={styles.consentListItemText}>
              You can delete your data at any time from settings
            </Text>
          </View>
        </View>
        <View key="consent-gdpr" style={styles.consentListItem}>
          <View style={styles.consentListItemContent}>
            <Text style={styles.consentListItemTitle}>GDPR Compliant</Text>
            <Text style={styles.consentListItemText}>
              All data processing complies with GDPR regulations
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.consentFooter}>
        <TouchableOpacity
          style={styles.privacyLink}
          onPress={() => {
            setPrivacyRead(true);
            Linking.openURL('https://farbora.com/privacy-policy').catch(err => {
              Alert.alert('Privacy Policy', 'Could not open Privacy Policy. Please visit farbora.com/privacy-policy');
            });
          }}
        >
          <Text style={styles.privacyLinkText}>Read Privacy Policy</Text>
          <View style={styles.privacyLinkArrow}>
            <Ionicons name="arrow-forward" size={12} color={colors.primary} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.consentCheckbox,
            consentGiven && styles.consentCheckboxChecked,
          ]}
          onPress={() => setConsentGiven(!consentGiven)}
          activeOpacity={0.7}
        >
          <Animated.View style={[
            styles.checkbox,
            consentGiven && styles.checkboxChecked,
            {
              transform: [
                {
                  scale: consentGiven ? 1 : 0.9,
                },
              ],
            },
          ]}>
            {consentGiven && (
              <Ionicons name="checkmark" size={12} color={colors.textInverse} />
            )}
          </Animated.View>
          <Text style={styles.consentCheckboxText}>
            I agree to the Privacy Policy and Terms of Service
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderQuestion = () => {
    const isMultiple = step.questionType === 'multiple';
    const isSelected = (value: any) => {
      if (isMultiple) {
        return currentAnswer?.includes(value);
      }
      return currentAnswer === value;
    };

    return (
      <View style={styles.questionContainer}>
        <View style={styles.questionHeader}>
          <Text style={styles.questionTitle}>{step.title}</Text>
          {step.subtitle && (
            <Text style={styles.questionSubtitle}>{step.subtitle}</Text>
          )}
        </View>

        <View style={styles.optionsList}>
          {step.options?.map((option, index) => {
            const selected = isSelected(option.value);
            const uniqueKey = typeof option.value === 'object' 
              ? `${step.id}-${index}-${JSON.stringify(option.value)}`
              : `${step.id}-${option.value}`;
            return (
              <TouchableOpacity
                key={uniqueKey}
                style={[
                  styles.optionItem,
                  selected && styles.optionItemSelected,
                ]}
                onPress={() => handleAnswer(step.id, option.value)}
                activeOpacity={0.85}
              >
                <View style={styles.optionItemContent}>
                  {option.icon && (
                    <View style={[
                      styles.optionIconWrapper,
                      selected && styles.optionIconWrapperSelected,
                    ]}>
                      <Ionicons
                        name={option.icon as any}
                        size={18}
                        color={selected ? colors.primary : colors.textTertiary}
                      />
                    </View>
                  )}
                  <Text style={[
                    styles.optionLabel,
                    selected && styles.optionLabelSelected,
                  ]}>
                    {option.label}
                  </Text>
                  {selected && (
                    <View style={styles.optionCheckmark}>
                      <Ionicons name="checkmark" size={14} color={colors.textInverse} />
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const renderCompletion = () => {
    return (
      <View style={styles.completionContainer}>
        <Animated.View
          style={[
            styles.completionContent,
            {
              opacity: confettiAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.completionTextBlock}>
            <Text style={styles.completionTitle}>{step.title}</Text>
            <Text style={styles.completionSubtitle}>{step.subtitle}</Text>
          </View>

          <View style={styles.completionDivider} />

          <View style={styles.completionInfo}>
            <View style={styles.completionInfoItem}>
              <Text style={styles.completionInfoLabel}>Ready to explore</Text>
              <Text style={styles.completionInfoText}>Discover fashion from creators around the world</Text>
            </View>
            <View style={styles.completionInfoItem}>
              <Text style={styles.completionInfoLabel}>Start sharing</Text>
              <Text style={styles.completionInfoText}>Showcase your style and connect with others</Text>
            </View>
          </View>
        </Animated.View>

        {/* Get Started Button */}
        <Animated.View
          style={[
            styles.completionButtonContainer,
            {
              opacity: buttonOpacity,
              transform: [
                {
                  translateY: buttonOpacity.interpolate({
                    inputRange: [0, 1],
                    outputRange: [40, 0],
                  }),
                },
                { scale: buttonScale },
              ],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.completionButton}
            onPress={handleComplete}
            onPressIn={() => {
              Animated.spring(buttonScale, {
                toValue: 0.96,
                useNativeDriver: true,
                tension: 300,
                friction: 10,
              }).start();
            }}
            onPressOut={() => {
              Animated.spring(buttonScale, {
                toValue: 1,
                useNativeDriver: true,
                tension: 300,
                friction: 10,
              }).start();
            }}
            activeOpacity={1}
          >
            <LinearGradient
              colors={[colors.primary, colors.primaryDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.completionButtonGradient}
            >
              <Text style={styles.completionButtonText}>Get Started</Text>
              <View style={styles.completionButtonArrow}>
                <Ionicons name="arrow-forward" size={18} color={colors.textInverse} />
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  };

  const renderStepContent = () => {
    switch (step.type) {
      case 'welcome':
        return renderWelcome();
      case 'consent':
        return renderConsent();
      case 'question':
        return renderQuestion();
      case 'completion':
        return renderCompletion();
      default:
        return null;
    }
  };

  const canProceed = () => {
    if (step.type === 'welcome' || step.type === 'completion') {
      return true;
    }
    if (step.type === 'consent') {
      return consentGiven;
    }
    if (step.type === 'question') {
      if (step.questionType === 'multiple') {
        return currentAnswer && currentAnswer.length > 0;
      }
      return !!currentAnswer;
    }
    return false;
  };

  return (
    <LinearGradient
      colors={[colors.background, colors.surface]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {/* Progress Bar */}
        {step.type !== 'welcome' && step.type !== 'completion' && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: `${progress}%`,
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {currentStep} / {onboardingSteps.length - 2}
            </Text>
          </View>
        )}

        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.contentContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {renderStepContent()}
          </Animated.View>
        </ScrollView>

        {/* Navigation */}
        {step.type !== 'completion' && (
          <View style={styles.navigationContainer}>
            {currentStep > 0 && step.type !== 'welcome' && (
              <TouchableOpacity
                style={styles.backButton}
                onPress={handlePrevious}
                activeOpacity={0.7}
              >
                <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.nextButton,
                (!canProceed() || step.type === 'welcome') && styles.nextButtonFullWidth,
                !canProceed() && step.type !== 'welcome' && styles.nextButtonDisabled,
              ]}
              onPress={handleNext}
              disabled={!canProceed()}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={
                  canProceed()
                    ? [colors.primary, colors.primaryDark]
                    : [colors.divider, colors.divider]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.nextButtonGradient}
              >
                <Text style={styles.nextButtonText}>
                  {step.type === 'welcome'
                    ? 'Get Started'
                    : currentStep === onboardingSteps.length - 2
                    ? 'Get Started'
                    : 'Continue'}
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={20}
                  color={canProceed() ? colors.textInverse : colors.textTertiary}
                />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  progressContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  progressBar: {
    height: 3,
    backgroundColor: colors.divider,
    borderRadius: borderRadius.full,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
  },
  progressText: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    textAlign: 'right',
    fontWeight: typography.fontWeight.medium,
    letterSpacing: 0.3,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing['3xl'],
    paddingBottom: spacing.xl,
  },
  contentContainer: {
    flex: 1,
  },
  // Welcome Screen
  welcomeContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: spacing['5xl'],
  },
  welcomeContent: {
    width: '100%',
  },
  welcomeTextBlock: {
    marginBottom: spacing['4xl'],
  },
  welcomeTitle: {
    fontSize: typography.fontSize['4xl'] * 1.4,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    letterSpacing: -2,
    lineHeight: typography.fontSize['4xl'] * 1.3,
  },
  welcomeSubtitle: {
    fontSize: typography.fontSize.lg,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.regular,
    letterSpacing: -0.3,
    lineHeight: typography.fontSize.lg * 1.5,
  },
  welcomeDivider: {
    width: 60,
    height: 2,
    backgroundColor: colors.primary,
    marginBottom: spacing['4xl'],
    alignSelf: 'flex-start',
  },
  welcomeFeatures: {
    gap: spacing['2xl'],
  },
  welcomeFeatureRow: {
    paddingBottom: spacing['2xl'],
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  welcomeFeatureContent: {
    gap: spacing.xs,
  },
  welcomeFeatureLabel: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: spacing.xs,
  },
  welcomeFeatureDescription: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    lineHeight: typography.fontSize.base * 1.6,
    letterSpacing: -0.2,
  },
  // Consent Screen
  consentContainer: {
    flex: 1,
    paddingVertical: spacing.xl,
  },
  consentHeader: {
    marginBottom: spacing['3xl'],
  },
  consentTitle: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    letterSpacing: -0.8,
    lineHeight: typography.fontSize['3xl'] * 1.2,
  },
  consentSubtitle: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    lineHeight: typography.fontSize.base * typography.lineHeight.relaxed,
  },
  consentList: {
    gap: spacing.lg,
    marginBottom: spacing['2xl'],
  },
  consentListItem: {
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  consentListItemContent: {
    gap: spacing.xs,
  },
  consentListItemTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    letterSpacing: -0.3,
  },
  consentListItemText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    lineHeight: typography.fontSize.sm * typography.lineHeight.relaxed,
    letterSpacing: -0.1,
  },
  consentFooter: {
    gap: spacing.lg,
  },
  privacyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  privacyLinkText: {
    fontSize: typography.fontSize.base,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
    letterSpacing: -0.1,
  },
  privacyLinkArrow: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  consentCheckbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  consentCheckboxChecked: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  consentCheckboxText: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    color: colors.textPrimary,
    lineHeight: typography.fontSize.sm * typography.lineHeight.relaxed,
  },
  // Question Screen
  questionContainer: {
    flex: 1,
  },
  questionHeader: {
    marginBottom: spacing['3xl'],
  },
  questionTitle: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    letterSpacing: -0.8,
    lineHeight: typography.fontSize['3xl'] * 1.2,
  },
  questionSubtitle: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    lineHeight: typography.fontSize.base * typography.lineHeight.relaxed,
  },
  optionsList: {
    gap: spacing.sm,
  },
  optionItem: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.sm,
  },
  optionItemSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primary + '05',
    ...shadows.md,
  },
  optionItemContent: {
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  optionIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    backgroundColor: colors.divider,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionIconWrapperSelected: {
    backgroundColor: colors.primary + '15',
  },
  optionLabel: {
    flex: 1,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.medium,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  optionLabelSelected: {
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary,
  },
  optionCheckmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Completion Screen
  completionContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: spacing['5xl'],
  },
  completionContent: {
    width: '100%',
  },
  completionTextBlock: {
    marginBottom: spacing['4xl'],
  },
  completionTitle: {
    fontSize: typography.fontSize['4xl'] * 1.4,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    letterSpacing: -2,
    lineHeight: typography.fontSize['4xl'] * 1.3,
  },
  completionSubtitle: {
    fontSize: typography.fontSize.lg,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.regular,
    letterSpacing: -0.3,
    lineHeight: typography.fontSize.lg * 1.5,
  },
  completionDivider: {
    width: 60,
    height: 2,
    backgroundColor: colors.primary,
    marginBottom: spacing['4xl'],
    alignSelf: 'flex-start',
  },
  completionInfo: {
    gap: spacing['2xl'],
  },
  completionInfoItem: {
    paddingBottom: spacing['2xl'],
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  completionInfoLabel: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    letterSpacing: -0.4,
  },
  completionInfoText: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    lineHeight: typography.fontSize.base * 1.6,
    letterSpacing: -0.2,
  },
  completionButtonContainer: {
    marginTop: spacing['2xl'],
    width: '100%',
    paddingHorizontal: spacing.lg,
  },
  completionButton: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    ...shadows.lg,
  },
  completionButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing['2xl'],
  },
  completionButtonText: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.textInverse,
    letterSpacing: 0.3,
  },
  completionButtonArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.textInverse + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Navigation
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    backgroundColor: colors.surface,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  backButtonText: {
    fontSize: typography.fontSize.base,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.medium,
  },
  nextButton: {
    flex: 1,
    marginLeft: spacing.md,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.md,
  },
  nextButtonFullWidth: {
    marginLeft: 0,
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  nextButtonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textInverse,
    letterSpacing: 0.3,
  },
});
