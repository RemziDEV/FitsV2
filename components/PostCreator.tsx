import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { PostType } from '../types/post';
import RealPostModal from './modals/RealPostModal';
import DigitalPostModal from './modals/DigitalPostModal';

interface PostCreatorProps {
  onCreatePost?: (type: PostType) => void;
}

export default function PostCreator({ onCreatePost }: PostCreatorProps) {
  const [showOptions, setShowOptions] = useState(false);
  const [showRealModal, setShowRealModal] = useState(false);
  const [showDigitalModal, setShowDigitalModal] = useState(false);

  if (showOptions) {
    return (
      <View style={styles.optionsContainer}>
        <View style={styles.optionsHeader}>
          <Text style={styles.optionsTitle}>Vælg post-type</Text>
          <TouchableOpacity onPress={() => setShowOptions(false)}>
            <Ionicons name="close" size={24} color="#374151" />
          </TouchableOpacity>
        </View>
        <View style={styles.optionsGrid}>
          <TouchableOpacity
            onPress={() => {
              setShowOptions(false);
              setShowRealModal(true);
              onCreatePost?.('real');
            }}
            style={styles.optionButton}
          >
            <Ionicons name="camera" size={32} color="#ec4899" />
            <Text style={styles.optionTitle}>Outfit on me</Text>
            <Text style={styles.optionSubtitle}>Rigtigt billede</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setShowOptions(false);
              setShowDigitalModal(true);
              onCreatePost?.('digital');
            }}
            style={[styles.optionButton, styles.optionButtonPurple]}
          >
            <Ionicons name="link" size={32} color="#9333ea" />
            <Text style={[styles.optionTitle, styles.optionTitlePurple]}>Build outfit</Text>
            <Text style={styles.optionSubtitle}>Links / digitale items</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={() => setShowOptions(true)}
        style={styles.triggerButton}
      >
        <LinearGradient
          colors={['#fdf2f8', '#faf5ff']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        >
          <Text style={styles.triggerText}>Hvad vil du poste i dag?</Text>
        </LinearGradient>
      </TouchableOpacity>
      <RealPostModal
        isOpen={showRealModal}
        onClose={() => setShowRealModal(false)}
        onSubmit={(data) => {
          console.log('Real post submitted:', data);
          // TODO: Upload to API
        }}
      />
      <DigitalPostModal
        isOpen={showDigitalModal}
        onClose={() => setShowDigitalModal(false)}
        onSubmit={(data) => {
          console.log('Digital post submitted:', data);
          // TODO: Generate outfit and upload to API
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  triggerButton: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#fbcfe8',
  },
  gradient: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  triggerText: {
    color: '#6b7280',
    fontSize: 15,
  },
  optionsContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  optionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  optionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  optionsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  optionButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: '#ffffff',
  },
  optionButtonPurple: {
    borderColor: '#d8b4fe',
  },
  optionTitle: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  optionTitlePurple: {
    color: '#9333ea',
  },
  optionSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: '#6b7280',
  },
});
