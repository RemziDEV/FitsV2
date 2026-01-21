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
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { OutfitItem } from '../../types/post';

interface DigitalPostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { items: OutfitItem[]; caption: string }) => void;
}

export default function DigitalPostModal({ isOpen, onClose, onSubmit }: DigitalPostModalProps) {
  const [items, setItems] = useState<OutfitItem[]>([]);
  const [caption, setCaption] = useState('');
  const [showItemForm, setShowItemForm] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleAddItem = (item: Omit<OutfitItem, 'id'>) => {
    const newItem: OutfitItem = {
      ...item,
      id: `item-${Date.now()}`,
    };
    setItems([...items, newItem]);
    setShowItemForm(false);
  };

  const handleSubmit = async () => {
    if (items.length < 2) return;

    setIsGenerating(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsGenerating(false);

    onSubmit({ items, caption });
    setItems([]);
    setCaption('');
    onClose();
  };

  return (
    <>
      <Modal
        visible={isOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.header}>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={28} color="#000" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Build Outfit</Text>
              <View style={styles.headerSpacer} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
              {/* Info */}
              <View style={styles.infoBox}>
                <Ionicons name="sparkles" size={20} color="#9333ea" />
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>Byg dit outfit fra links</Text>
                  <Text style={styles.infoText}>
                    Tilføj items med links, og vi genererer automatisk et outfit-billede. Du kan
                    remix andre outfits senere!
                  </Text>
                </View>
              </View>

              {/* Items */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.label}>Items (minimum 2)</Text>
                  <TouchableOpacity
                    onPress={() => setShowItemForm(true)}
                    style={styles.addButton}
                  >
                    <Ionicons name="add" size={20} color="#9333ea" />
                    <Text style={[styles.addButtonText, styles.addButtonTextPurple]}>
                      Tilføj item
                    </Text>
                  </TouchableOpacity>
                </View>
                {items.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="link-outline" size={48} color="#9ca3af" />
                    <Text style={styles.emptyStateTitle}>Ingen items endnu</Text>
                    <Text style={styles.emptyStateText}>
                      Tilføj mindst 2 items for at bygge outfit
                    </Text>
                  </View>
                ) : (
                  <View style={styles.itemsList}>
                    {items.map(item => (
                      <View key={item.id} style={styles.itemRow}>
                        <View style={styles.itemInfo}>
                          {item.imageUrl && (
                            <View style={styles.itemImagePlaceholder}>
                              <Ionicons name="image-outline" size={20} color="#9ca3af" />
                            </View>
                          )}
                          <View style={styles.itemDetails}>
                            <Text style={styles.itemName}>{item.name}</Text>
                            {item.brand && <Text style={styles.itemDetail}> • {item.brand}</Text>}
                            {item.price && (
                              <Text style={styles.itemPricePurple}> • {item.price} kr</Text>
                            )}
                          </View>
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
                  placeholder="Beskriv dit digitale outfit..."
                  multiline
                  numberOfLines={3}
                  style={styles.captionInput}
                  textAlignVertical="top"
                />
              </View>

              {/* Submit */}
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={items.length < 2 || isGenerating}
                style={[styles.submitButton, (items.length < 2 || isGenerating) && styles.submitButtonDisabled]}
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
                      <Text style={styles.submitText}>Genererer outfit...</Text>
                    </View>
                  ) : (
                    <View style={styles.submitContent}>
                      <Ionicons name="sparkles" size={20} color="#ffffff" />
                      <Text style={styles.submitText}>Generer Digital Outfit</Text>
                    </View>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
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
  const [link, setLink] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<OutfitItem['category']>('other');
  const [isFetching, setIsFetching] = useState(false);

  const categories: { label: string; value: OutfitItem['category'] }[] = [
    { label: 'Top', value: 'top' },
    { label: 'Bottom', value: 'bottom' },
    { label: 'Sko', value: 'shoes' },
    { label: 'Accessories', value: 'accessories' },
    { label: 'Outerwear', value: 'outerwear' },
    { label: 'Andet', value: 'other' },
  ];

  const handleFetchFromLink = async () => {
    if (!link) return;
    setIsFetching(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsFetching(false);
  };

  const handleSubmit = () => {
    onAdd({
      name: name || 'Item',
      brand: brand || undefined,
      price: price ? parseFloat(price) : undefined,
      affiliateLink: link || undefined,
      category,
    });
    setLink('');
    setName('');
    setBrand('');
    setPrice('');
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
              <Text style={styles.itemModalTitle}>Tilføj Item fra Link</Text>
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
              <Text style={styles.formLabel}>Produkt Link *</Text>
              <View style={styles.linkInputRow}>
                <TextInput
                  value={link}
                  onChangeText={setLink}
                  keyboardType="url"
                  style={[styles.formInput, styles.linkInput]}
                  placeholder="https://zara.com/..."
                />
                <TouchableOpacity
                  onPress={handleFetchFromLink}
                  disabled={!link || isFetching}
                  style={[styles.fetchButton, (!link || isFetching) && styles.fetchButtonDisabled]}
                >
                  {isFetching ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.fetchButtonText}>Hent</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Navn</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                style={styles.formInput}
                placeholder="F.eks. T-shirt"
              />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Brand</Text>
              <TextInput
                value={brand}
                onChangeText={setBrand}
                style={styles.formInput}
                placeholder="F.eks. COS"
              />
            </View>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Pris (kr)</Text>
              <TextInput
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
                style={styles.formInput}
                placeholder="299"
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
                      category === cat.value && styles.categoryButtonActivePurple,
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
            <TouchableOpacity onPress={handleSubmit} style={styles.formSubmitPurple}>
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
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#faf5ff',
    borderWidth: 1,
    borderColor: '#e9d5ff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b21a8',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#7c3aed',
    lineHeight: 18,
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
  addButtonTextPurple: {
    color: '#9333ea',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: '#f9fafb',
  },
  emptyStateTitle: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: '500',
    color: '#6b7280',
  },
  emptyStateText: {
    marginTop: 4,
    fontSize: 12,
    color: '#9ca3af',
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
    alignItems: 'center',
    gap: 12,
  },
  itemImagePlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemDetails: {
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
  itemPricePurple: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9333ea',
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
  linkInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  linkInput: {
    flex: 1,
  },
  fetchButton: {
    backgroundColor: '#9333ea',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
  },
  fetchButtonDisabled: {
    opacity: 0.5,
  },
  fetchButtonText: {
    color: '#ffffff',
    fontWeight: '600',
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
  categoryButtonActivePurple: {
    backgroundColor: '#9333ea',
    borderColor: '#9333ea',
  },
  categoryButtonText: {
    fontSize: 14,
    color: '#374151',
  },
  categoryButtonTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  formSubmitPurple: {
    backgroundColor: '#9333ea',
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
