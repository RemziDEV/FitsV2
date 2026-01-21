import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { DigitalPost, OutfitItem } from '../../types/post';

interface RemixModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalPost: DigitalPost;
  onRemix: (items: OutfitItem[], caption: string) => void;
}

export default function RemixModal({ isOpen, onClose, originalPost, onRemix }: RemixModalProps) {
  const [selectedItems, setSelectedItems] = useState<OutfitItem[]>(originalPost.items);
  const [caption, setCaption] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const toggleItem = (item: OutfitItem) => {
    if (selectedItems.some(i => i.id === item.id)) {
      setSelectedItems(selectedItems.filter(i => i.id !== item.id));
    } else {
      setSelectedItems([...selectedItems, item]);
    }
  };

  const handleRemix = async () => {
    if (selectedItems.length < 2) return;

    setIsGenerating(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsGenerating(false);

    onRemix(selectedItems, caption);
    onClose();
  };

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="refresh" size={24} color="#9333ea" />
              <Text style={styles.headerTitle}>Remix Outfit</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#374151" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Original Post Preview */}
            <View style={styles.originalPreview}>
              <Text style={styles.originalLabel}>ORIGINAL OUTFIT</Text>
              <View style={styles.originalContent}>
                <Image
                  source={{ uri: originalPost.outfitImageUrl }}
                  style={styles.originalImage}
                />
                <View style={styles.originalInfo}>
                  <Text style={styles.originalUsername}>@{originalPost.username}</Text>
                  {originalPost.caption && (
                    <Text style={styles.originalCaption}>{originalPost.caption}</Text>
                  )}
                </View>
              </View>
            </View>

            {/* Items Selection */}
            <View style={styles.section}>
              <Text style={styles.label}>Vælg items til remix (minimum 2)</Text>
              <View style={styles.itemsList}>
                {originalPost.items.map(item => {
                  const isSelected = selectedItems.some(i => i.id === item.id);
                  return (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => toggleItem(item)}
                      style={[
                        styles.itemButton,
                        isSelected ? styles.itemButtonSelected : styles.itemButtonUnselected,
                      ]}
                    >
                      <View style={styles.itemButtonContent}>
                        {item.imageUrl && (
                          <View style={styles.itemImagePlaceholder}>
                            <Ionicons name="image-outline" size={20} color="#9ca3af" />
                          </View>
                        )}
                        <View style={styles.itemButtonInfo}>
                          <Text style={styles.itemButtonName}>{item.name}</Text>
                          {item.brand && (
                            <Text style={styles.itemButtonBrand}>{item.brand}</Text>
                          )}
                        </View>
                      </View>
                      {isSelected && (
                        <View style={styles.checkmark}>
                          <Ionicons name="checkmark" size={16} color="#ffffff" />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Caption */}
            <View style={styles.section}>
              <Text style={styles.label}>Caption for remix</Text>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder="Hvad gør din remix unik?"
                multiline
                numberOfLines={3}
                style={styles.captionInput}
                textAlignVertical="top"
              />
            </View>

            {/* Submit */}
            <TouchableOpacity
              onPress={handleRemix}
              disabled={selectedItems.length < 2 || isGenerating}
              style={[
                styles.submitButton,
                (selectedItems.length < 2 || isGenerating) && styles.submitButtonDisabled,
              ]}
            >
              <LinearGradient
                colors={['#9333ea', '#ec4899']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitGradient}
              >
                {isGenerating ? (
                  <View style={styles.submitLoading}>
                    <ActivityIndicator size="small" color="#ffffff" />
                    <Text style={styles.submitText}>Genererer remix...</Text>
                  </View>
                ) : (
                  <View style={styles.submitContent}>
                    <Ionicons name="sparkles" size={20} color="#ffffff" />
                    <Text style={styles.submitText}>
                      Generer Remix ({selectedItems.length} items)
                    </Text>
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    maxWidth: 600,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  originalPreview: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  originalLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  originalContent: {
    flexDirection: 'row',
    gap: 12,
  },
  originalImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  originalInfo: {
    flex: 1,
  },
  originalUsername: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
  },
  originalCaption: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  itemsList: {
    gap: 8,
  },
  itemButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
  },
  itemButtonSelected: {
    borderColor: '#9333ea',
    backgroundColor: '#faf5ff',
  },
  itemButtonUnselected: {
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  itemButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  itemImagePlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemButtonInfo: {
    flex: 1,
  },
  itemButtonName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#374151',
  },
  itemButtonBrand: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  checkmark: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#9333ea',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captionInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    minHeight: 80,
    backgroundColor: '#ffffff',
  },
  submitButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
