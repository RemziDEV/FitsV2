import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Animated,
  Dimensions,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AIAnalysis } from '../../lib/aiAnalysis';
import { colors, typography, spacing } from '../../lib/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface AIAnalysisModalProps {
  isVisible: boolean;
  analysis: AIAnalysis | null;
  isAnalyzing: boolean;
  onClose: () => void;
}

export default function AIAnalysisModal({
  isVisible,
  analysis,
  isAnalyzing,
  onClose,
}: AIAnalysisModalProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const [progressPercent, setProgressPercent] = useState(0);

  useEffect(() => {
    console.log('AIAnalysisModal useEffect - isVisible:', isVisible, 'isAnalyzing:', isAnalyzing);
    if (isVisible) {
      console.log('AIAnalysisModal: Starting animations...');
      // Start with visible container immediately - no delay
      fadeAnim.setValue(1);
      scaleAnim.setValue(1);
      slideAnim.setValue(0);
      progressAnim.setValue(0);
      setProgressPercent(0);

      // Progress animation
      if (isAnalyzing) {
        // Progress animation - match actual analysis time (2000ms)
        const progressAnimation = Animated.timing(progressAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: false,
        });
        
        // Update progress percentage
        const progressListener = progressAnim.addListener(({ value }) => {
          setProgressPercent(Math.round(value * 100));
        });
        
        progressAnimation.start();

        return () => {
          progressAnim.removeListener(progressListener);
        };
      } else {
        // If not analyzing but visible, show completed state
        progressAnim.setValue(1);
        setProgressPercent(100);
      }
    }
  }, [isVisible, isAnalyzing]);


  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  console.log('AIAnalysisModal render - isVisible:', isVisible, 'isAnalyzing:', isAnalyzing);

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="fade"
      onRequestClose={() => {}} // Prevent closing during analysis
      statusBarTranslucent
      presentationStyle="overFullScreen"
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.container,
            {
              opacity: fadeAnim,
              transform: [
                { scale: scaleAnim },
                { translateY: slideAnim },
              ],
            },
          ]}
        >
          <View style={styles.containerInner}>
            <SafeAreaView style={styles.safeArea}>
              {isAnalyzing ? (
                <View style={styles.analyzingContainer}>
                  <View style={styles.analyzingContent}>
                    {/* Advanced minimalist loading effect */}
                    <View style={styles.loadingContainer}>
                      {/* Animated dots */}
                      <View style={styles.dotsContainer}>
                        {[0, 1, 2].map((i) => (
                          <Animated.View
                            key={i}
                            style={[
                              styles.loadingDot,
                              {
                                opacity: progressAnim.interpolate({
                                  inputRange: [0, 0.33, 0.66, 1],
                                  outputRange: i === 0 ? [1, 0.3, 0.3, 1] : i === 1 ? [0.3, 1, 0.3, 0.3] : [0.3, 0.3, 1, 0.3],
                                }),
                                transform: [
                                  {
                                    scale: progressAnim.interpolate({
                                      inputRange: [0, 0.33, 0.66, 1],
                                      outputRange: i === 0 ? [1, 0.8, 0.8, 1] : i === 1 ? [0.8, 1, 0.8, 0.8] : [0.8, 0.8, 1, 0.8],
                                    }),
                                  },
                                ],
                              },
                            ]}
                          />
                        ))}
                      </View>
                      
                      {/* Minimal progress line */}
                      <View style={styles.progressContainer}>
                        <Animated.View
                          style={[
                            styles.progressFill,
                            { width: progressWidth },
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                </View>
              ) : analysis ? (
                <ScrollView
                  style={styles.resultsContainer}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.resultsContent}>
                    {/* Simple completion message */}
                    <View style={styles.completionContainer}>
                      <Text style={styles.completionText}>Complete</Text>
                    </View>

                    {/* Minimalist info display - no labels */}
                    <View style={styles.infoSection}>
                      <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                          <Text style={styles.statValue}>{analysis.predictedEngagement.likes}</Text>
                        </View>
                        <View style={styles.statItem}>
                          <Text style={styles.statValue}>{analysis.predictedEngagement.saves}</Text>
                        </View>
                        <View style={styles.statItem}>
                          <Text style={styles.statValue}>{analysis.predictedEngagement.reach}</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </ScrollView>
              ) : null}
            </SafeAreaView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: SCREEN_WIDTH * 0.85,
    minHeight: 200,
    maxHeight: SCREEN_HEIGHT * 0.6,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 0,
    backgroundColor: '#fff',
  },
  containerInner: {
    flex: 1,
    backgroundColor: '#fff',
  },
  safeArea: {
    flex: 1,
  },
  analyzingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing['2xl'],
  },
  analyzingContent: {
    alignItems: 'center',
    width: '100%',
  },
  loadingContainer: {
    width: '100%',
    alignItems: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2xl'],
    gap: 12,
  },
  loadingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#000',
  },
  progressContainer: {
    width: 120,
    height: 1,
    backgroundColor: '#E5E5E5',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#000',
  },
  resultsContainer: {
    flex: 1,
  },
  resultsContent: {
    padding: spacing['2xl'],
  },
  completionContainer: {
    alignItems: 'center',
    marginBottom: spacing['2xl'],
    paddingBottom: spacing['2xl'],
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  completionText: {
    fontSize: 18,
    fontWeight: '500',
    color: '#000',
    letterSpacing: -0.3,
  },
  infoSection: {
    marginBottom: spacing.xl,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.lg,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
    marginBottom: spacing.xs,
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '400',
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
