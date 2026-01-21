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
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { OutfitItem } from '../../types/post';

interface RealPostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { imageUri: string; items: OutfitItem[]; caption: string }) => void;
}

export default function RealPostModal({ isOpen, onClose, onSubmit }: RealPostModalProps) {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [items, setItems] = useState<OutfitItem[]>([]);
  const [showItemForm, setShowItemForm] = useState(false);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Tilladelse nødvendig', 'Vi har brug for adgang til dine billeder');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleAddItem = (item: Omit<OutfitItem, 'id'>) => {
    const newItem: OutfitItem = {
      ...item,
      id: `item-${Date.now()}`,
    };
    setItems([...items, newItem]);
    setShowItemForm(false);
  };

  const handleSubmit = () => {
    if (imageUri) {
      onSubmit({ imageUri, items, caption });
      setImageUri(null);
      setCaption('');
      setItems([]);
      onClose();
    }
  };

  return (
    <>
      <Modal
        visible={isOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <View style={styles.overlay}>
            <View style={styles.modal}>
              <View style={styles.header}>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Ionicons name="close" size={28} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>New Post</Text>
                <View style={styles.headerSpacer} />
              </View>

            <ScrollView 
              style={styles.content} 
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.contentContainer}
            >
              {/* Image Upload */}
              <View style={styles.section}>
                <Text style={styles.label}>Upload billede</Text>
                {imageUri ? (
                  <View style={styles.imagePreview}>
                    <Image source={{ uri: imageUri }} style={styles.previewImage} />
                    <TouchableOpacity
                      onPress={() => setImageUri(null)}
                      style={styles.removeImageButton}
                    >
                      <Ionicons name="close-circle" size={32} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity onPress={pickImage} style={styles.uploadButton}>
                    <Ionicons name="cloud-upload-outline" size={48} color="#9ca3af" />
                    <Text style={styles.uploadText}>Klik for at uploade</Text>
                    <Text style={styles.uploadSubtext}>eller vælg fra galleri</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Items */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.label}>Items i outfit</Text>
                  <TouchableOpacity
                    onPress={() => setShowItemForm(true)}
                    style={styles.addButton}
                  >
                    <Ionicons name="add" size={20} color="#ec4899" />
                    <Text style={styles.addButtonText}>Tilføj item</Text>
                  </TouchableOpacity>
                </View>
                {items.length > 0 && (
                  <View style={styles.itemsList}>
                    {items.map(item => (
                      <View key={item.id} style={styles.itemRow}>
                        <View style={styles.itemInfo}>
                          <Text style={styles.itemName}>{item.name}</Text>
                          {item.brand && <Text style={styles.itemDetail}> • {item.brand}</Text>}
                          {item.price && (
                            <Text style={styles.itemPrice}> • {item.price} kr</Text>
                          )}
                        </View>
                        <TouchableOpacity
                          onPress={() => setItems(items.filter(i => i.id !== item.id))}
                        >
                          <Ionicons name="close" size={20} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Caption */}
              <View style={styles.section}>
                <Text style={styles.label}>Caption</Text>
                <TextInput
                  value={caption}
                  onChangeText={setCaption}
                  placeholder="Beskriv dit outfit..."
                  multiline
                  numberOfLines={3}
                  style={styles.captionInput}
                  textAlignVertical="top"
                />
              </View>

              {/* Submit */}
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={!imageUri}
                style={[styles.submitButton, !imageUri && styles.submitButtonDisabled]}
              >
                <LinearGradient
                  colors={['#ec4899', '#9333ea']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.submitGradient}
                >
                  <Text style={styles.submitText}>Post Outfit</Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {showItemForm && (
        <ItemFormModal
          onAdd={handleAddItem}
          onClose={() => setShowItemForm(false)}
        />
      )}
    </>
  );
}

function ItemFormModal({
  onAdd,
  onClose,
}: {
  onAdd: (item: Omit<OutfitItem, 'id'>) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState('');
  const [link, setLink] = useState('');
  const [category, setCategory] = useState<OutfitItem['category']>('other');

  const categories: { label: string; value: OutfitItem['category'] }[] = [
    { label: 'Top', value: 'top' },
    { label: 'Bottom', value: 'bottom' },
    { label: 'Sko', value: 'shoes' },
    { label: 'Accessories', value: 'accessories' },
    { label: 'Outerwear', value: 'outerwear' },
    { label: 'Andet', value: 'other' },
  ];

  const handleSubmit = () => {
    onAdd({
      name,
      brand: brand || undefined,
      price: price ? parseFloat(price) : undefined,
      affiliateLink: link || undefined,
      category,
    });
    setName('');
    setBrand('');
    setPrice('');
    setLink('');
    setCategory('other');
  };

  return (
    <Modal visible={true} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity 
          style={styles.overlayTouchable}
          activeOpacity={1}
          onPress={onClose}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
          <View style={styles.itemModal}>
            <View style={styles.itemModalHeader}>
              <Text style={styles.itemModalTitle}>Tilføj Item</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            <ScrollView 
              style={styles.itemModalContent}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.itemModalContentContainer}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled={true}
            >
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Navn *</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                style={styles.formInput}
                placeholder="F.eks. Blazer"
              />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Brand</Text>
              <TextInput
                value={brand}
                onChangeText={setBrand}
                style={styles.formInput}
                placeholder="F.eks. Zara"
              />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Pris (kr)</Text>
              <TextInput
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
                style={styles.formInput}
                placeholder="599"
              />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Link</Text>
              <TextInput
                value={link}
                onChangeText={setLink}
                keyboardType="url"
                style={styles.formInput}
                placeholder="https://..."
              />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Kategori</Text>
              <View style={styles.categoryContainer}>
                {categories.map(cat => (
                  <TouchableOpacity
                    key={cat.value}
                    onPress={() => setCategory(cat.value)}
                    style={[
                      styles.categoryButton,
                      category === cat.value && styles.categoryButtonActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryButtonText,
                        category === cat.value && styles.categoryButtonTextActive,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <TouchableOpacity onPress={handleSubmit} style={styles.formSubmit}>
              <Text style={styles.formSubmitText}>Tilføj</Text>
            </TouchableOpacity>
          </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  overlayTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  keyboardView: {
    width: '100%',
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
    padding: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  headerSpacer: {
    width: 28,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  contentContainer: {
    paddingBottom: 100,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  uploadButton: {
    height: 300,
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderStyle: 'dashed',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fafafa',
  },
  uploadText: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '500',
    color: '#6b7280',
  },
  uploadSubtext: {
    marginTop: 4,
    fontSize: 12,
    color: '#9ca3af',
  },
  imagePreview: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 300,
    borderRadius: 12,
  },
  removeImageButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 16,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ec4899',
  },
  itemsList: {
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
  },
  itemInfo: {
    flexDirection: 'row',
    flex: 1,
    flexWrap: 'wrap',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  itemDetail: {
    fontSize: 14,
    color: '#6b7280',
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ec4899',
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
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 16,
  },
  submitButtonDisabled: {
    opacity: 0.3,
  },
  submitGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  itemModal: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: '100%',
    maxHeight: SCREEN_HEIGHT * 0.8,
  },
  itemModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  itemModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  itemModalContent: {
    flexGrow: 1,
  },
  itemModalContentContainer: {
    padding: 20,
    paddingBottom: 300,
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    backgroundColor: '#ffffff',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
  },
  categoryButtonActive: {
    backgroundColor: '#ec4899',
    borderColor: '#ec4899',
  },
  categoryButtonText: {
    fontSize: 14,
    color: '#374151',
  },
  categoryButtonTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  formSubmit: {
    backgroundColor: '#ec4899',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  formSubmitText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
