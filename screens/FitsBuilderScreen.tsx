import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Modal,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image as ExpoImage } from 'expo-image';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { OutfitItem } from '../types/post';
import { saveItemToLibrary, getItemLibrary } from '../lib/itemLibrary';

interface FitsBuilderScreenProps {
  onClose: () => void;
  onSubmit: (data: { items: CanvasItem[]; caption: string }) => void;
}

interface CanvasItem extends OutfitItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scale: number;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CANVAS_WIDTH = SCREEN_WIDTH;
const CANVAS_HEIGHT = SCREEN_HEIGHT * 0.6;

export default function FitsBuilderScreen({ onClose, onSubmit }: FitsBuilderScreenProps) {
  const [canvasItems, setCanvasItems] = useState<CanvasItem[]>([]);
  const [caption, setCaption] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [libraryItems, setLibraryItems] = useState<OutfitItem[]>([]);
  const [addMode, setAddMode] = useState<'link' | 'image' | null>(null);
  const [link, setLink] = useState('');
  const [isFetching, setIsFetching] = useState(false);
  const [activeTab, setActiveTab] = useState<'closet' | 'backgrounds' | 'stickers'>('closet');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [showCaptionInput, setShowCaptionInput] = useState(false);
  const [shareDestination, setShareDestination] = useState<'feed' | 'stories'>('feed');
  const [sharePrivacy, setSharePrivacy] = useState<'public' | 'friends'>('public');
  const [isSharing, setIsSharing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);

  useEffect(() => {
    loadLibrary();
  }, []);

  const loadLibrary = async () => {
    const items = await getItemLibrary();
    setLibraryItems(items);
  };

  const handleAddLink = async () => {
    if (!link.trim()) return;

    setIsFetching(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const newItem: OutfitItem = {
      id: `item-${Date.now()}`,
      name: 'Product from link',
      brand: 'Brand',
      price: 599,
      affiliateLink: link,
      category: 'other',
      imageUrl: 'https://via.placeholder.com/200',
    };
    
    await saveItemToLibrary(newItem);
    await loadLibrary();
    addItemToCanvas(newItem);
    
    setLink('');
    setIsFetching(false);
    setShowAddModal(false);
    setAddMode(null);
  };

  const handleAddImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'We need access to your photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.9,
    });

    if (!result.canceled && result.assets[0]) {
      const newItem: OutfitItem = {
        id: `item-${Date.now()}`,
        name: 'Uploaded item',
        category: 'other',
        imageUrl: result.assets[0].uri,
      };
      
      await saveItemToLibrary(newItem);
      await loadLibrary();
      addItemToCanvas(newItem);
      
      setShowAddModal(false);
      setAddMode(null);
    }
  };

  const addItemToCanvas = (item: OutfitItem) => {
    const canvasItem: CanvasItem = {
      ...item,
      x: CANVAS_WIDTH / 2 - 100,
      y: CANVAS_HEIGHT / 2 - 100,
      width: 200,
      height: 200,
      rotation: 0,
      scale: 1,
    };
    setCanvasItems([...canvasItems, canvasItem]);
    setSelectedItem(canvasItem.id);
  };

  const handleAddFromLibrary = (item: OutfitItem) => {
    addItemToCanvas(item);
    setShowLibrary(false);
  };

  const handleDeleteItem = (id: string) => {
    setCanvasItems(canvasItems.filter(item => item.id !== id));
    if (selectedItem === id) {
      setSelectedItem(null);
    }
  };

  const handleShare = async () => {
    if (canvasItems.length === 0) {
      Alert.alert('No items', 'Add at least one item to create an outfit');
      return;
    }
    
    setIsSharing(true);
    
    // Simulate sharing process with delay for dopamine effect
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Show success animation
    setShowSuccess(true);
    setShowCaptionInput(false);
    
      // Submit after showing success
      setTimeout(() => {
        onSubmit({ 
          items: canvasItems, 
          caption,
          destination: shareDestination,
          privacy: sharePrivacy,
          canvasWidth: CANVAS_WIDTH,
          canvasHeight: CANVAS_HEIGHT,
        });
      
      // Hide success and reset after animation
      setTimeout(() => {
        setShowSuccess(false);
        setIsSharing(false);
      }, 2000);
    }, 500);
  };


  const filteredLibraryItems = libraryItems.filter(item => {
    if (selectedCategory === 'all') return true;
    return item.category === selectedCategory;
  });

  const categories = [
    { id: 'all', label: 'All' },
    { id: 'top', label: 'Tops' },
    { id: 'bottom', label: 'Pants' },
    { id: 'outerwear', label: 'Outerwear' },
    { id: 'shoes', label: 'Shoes' },
    { id: 'accessories', label: 'Accessories' },
    { id: 'other', label: 'Other' },
  ];

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.container} edges={['top']}>
        {/* Onboarding Modal */}
        {showOnboarding && (
          <Modal
            visible={showOnboarding}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setShowOnboarding(false)}
          >
            <View style={styles.onboardingOverlay}>
              <View style={styles.onboardingContent}>
                <TouchableOpacity
                  style={styles.onboardingClose}
                  onPress={() => setShowOnboarding(false)}
                >
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
                
                <View style={styles.onboardingHeader}>
                  <View style={styles.onboardingIconContainer}>
                    <Ionicons name="sparkles" size={48} color="#007AFF" />
                  </View>
                  <Text style={styles.onboardingTitle}>Build Digital Outfits</Text>
                  <Text style={styles.onboardingSubtitle}>
                    Create shoppable outfit posts without taking photos
                  </Text>
                </View>

                <ScrollView style={styles.onboardingBody} showsVerticalScrollIndicator={false}>
                  <View style={styles.onboardingFeature}>
                    <Ionicons name="cash" size={32} color="#007AFF" />
                    <Text style={styles.onboardingFeatureTitle}>Earn Commissions</Text>
                    <Text style={styles.onboardingFeatureText}>
                      Add product links and earn money when followers shop through your posts
                    </Text>
                  </View>

                  <View style={styles.onboardingFeature}>
                    <Ionicons name="link" size={32} color="#007AFF" />
                    <Text style={styles.onboardingFeatureTitle}>Shoppable Posts</Text>
                    <Text style={styles.onboardingFeatureText}>
                      Make every item in your outfit clickable and purchasable
                    </Text>
                  </View>

                  <View style={styles.onboardingFeature}>
                    <Ionicons name="time" size={32} color="#007AFF" />
                    <Text style={styles.onboardingFeatureTitle}>No Photo Needed</Text>
                    <Text style={styles.onboardingFeatureText}>
                      Create professional outfit posts without taking or editing photos
                    </Text>
                  </View>

                  <View style={styles.onboardingFeature}>
                    <Ionicons name="people" size={32} color="#007AFF" />
                    <Text style={styles.onboardingFeatureTitle}>Share Inspiration</Text>
                    <Text style={styles.onboardingFeatureText}>
                      Help your followers discover new styles and products they'll love
                    </Text>
                  </View>
                </ScrollView>

                <TouchableOpacity
                  style={styles.onboardingButton}
                  onPress={() => setShowOnboarding(false)}
                >
                  <Text style={styles.onboardingButtonText}>Let's Get Started</Text>
                  <Ionicons name="arrow-forward" size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        )}

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Build Outfit</Text>
            <Text style={styles.headerSubtitle}>
              {canvasItems.length > 0 
                ? `${canvasItems.length} item${canvasItems.length > 1 ? 's' : ''} added`
                : 'Create shoppable outfit'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              if (canvasItems.length > 0) {
                setShowCaptionInput(true);
              } else {
                Alert.alert('No items', 'Add at least one item to create an outfit');
              }
            }}
            style={[
              styles.shareButtonHeader,
              canvasItems.length === 0 && styles.shareButtonHeaderDisabled,
            ]}
            activeOpacity={0.7}
          >
            <Ionicons 
              name={canvasItems.length > 0 ? "share-outline" : "arrow-forward-outline"} 
              size={18} 
              color={canvasItems.length > 0 ? "#fff" : "#8e8e8e"} 
              style={{ marginRight: 4 }}
            />
            <Text style={[
              styles.shareButtonHeaderText,
              canvasItems.length === 0 && styles.shareButtonHeaderTextDisabled,
            ]}>
              {canvasItems.length > 0 ? 'Share' : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Canvas */}
        <View style={styles.canvasContainer}>
          <View style={styles.canvas}>
            {canvasItems.map((item) => (
              <DraggableItem
                key={item.id}
                item={item}
                isSelected={selectedItem === item.id}
                onSelect={() => setSelectedItem(item.id === selectedItem ? null : item.id)}
                onUpdate={(updates) => {
                  setCanvasItems(canvasItems.map(ci =>
                    ci.id === item.id ? { ...ci, ...updates } : ci
                  ));
                }}
                onDelete={() => handleDeleteItem(item.id)}
              />
            ))}
            {canvasItems.length === 0 && (
              <View style={styles.emptyCanvas}>
                <View style={styles.emptyCanvasIconContainer}>
                  <Ionicons name="sparkles" size={48} color="#007AFF" />
                </View>
                <Text style={styles.emptyCanvasTitle}>Create Your First Outfit</Text>
                <Text style={styles.emptyCanvasText}>
                  Build shoppable outfit posts by adding products from your closet or product links
                </Text>
                <View style={styles.emptyCanvasSteps}>
                  <View style={styles.stepItem}>
                    <View style={styles.stepNumber}>
                      <Text style={styles.stepNumberText}>1</Text>
                    </View>
                    <Text style={styles.stepText}>Add products from links or photos</Text>
                  </View>
                  <View style={styles.stepItem}>
                    <View style={styles.stepNumber}>
                      <Text style={styles.stepNumberText}>2</Text>
                    </View>
                    <Text style={styles.stepText}>Arrange them on the canvas</Text>
                  </View>
                  <View style={styles.stepItem}>
                    <View style={styles.stepNumber}>
                      <Text style={styles.stepNumberText}>3</Text>
                    </View>
                    <Text style={styles.stepText}>Share and earn commissions</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.getStartedButton}
                  onPress={() => setShowAddModal(true)}
                >
                  <Ionicons name="add-circle" size={20} color="#fff" />
                  <Text style={styles.getStartedButtonText}>Get Started</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'closet' && styles.tabActive]}
              onPress={() => setActiveTab('closet')}
            >
              <Ionicons
                name={activeTab === 'closet' ? 'shirt' : 'shirt-outline'}
                size={24}
                color={activeTab === 'closet' ? '#000' : '#8e8e8e'}
              />
              <Text style={[styles.tabLabel, activeTab === 'closet' && styles.tabLabelActive]}>
                Closet
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'backgrounds' && styles.tabActive]}
              onPress={() => setActiveTab('backgrounds')}
            >
              <Ionicons
                name={activeTab === 'backgrounds' ? 'image' : 'image-outline'}
                size={24}
                color={activeTab === 'backgrounds' ? '#000' : '#8e8e8e'}
              />
              <Text style={[styles.tabLabel, activeTab === 'backgrounds' && styles.tabLabelActive]}>
                Backgrounds
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'stickers' && styles.tabActive]}
              onPress={() => setActiveTab('stickers')}
            >
              <Ionicons
                name={activeTab === 'stickers' ? 'star' : 'star-outline'}
                size={24}
                color={activeTab === 'stickers' ? '#000' : '#8e8e8e'}
              />
              <Text style={[styles.tabLabel, activeTab === 'stickers' && styles.tabLabelActive]}>
                Stickers
              </Text>
            </TouchableOpacity>
          </View>

          {/* Closet Content */}
          {activeTab === 'closet' && (
            <View style={styles.closetContent}>
              <View style={styles.categoryRow}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                  {categories.map((cat) => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.categoryButton,
                        selectedCategory === cat.id && styles.categoryButtonActive,
                      ]}
                      onPress={() => setSelectedCategory(cat.id)}
                    >
                      <Text
                        style={[
                          styles.categoryText,
                          selectedCategory === cat.id && styles.categoryTextActive,
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => {
                    setAddMode('image');
                    setShowAddModal(true);
                  }}
                >
                  <Ionicons name="add" size={24} color="#000" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => setShowLibrary(true)}
                >
                  <Ionicons name="library" size={24} color="#000" />
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.itemsScroll}
                contentContainerStyle={styles.itemsContainer}
              >
                {filteredLibraryItems.length === 0 ? (
                  <View style={styles.emptyLibrary}>
                    <Ionicons name="shirt-outline" size={48} color="#dbdbdb" />
                    <Text style={styles.emptyLibraryText}>No items yet</Text>
                    <TouchableOpacity
                      style={styles.addFirstButton}
                      onPress={() => {
                        setAddMode('image');
                        setShowAddModal(true);
                      }}
                    >
                      <Text style={styles.addFirstButtonText}>Add your first item</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  filteredLibraryItems.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.libraryItemCard}
                      onPress={() => handleAddFromLibrary(item)}
                    >
                      {item.imageUrl ? (
                        <ExpoImage source={{ uri: item.imageUrl }} style={styles.libraryItemImage} />
                      ) : (
                        <View style={styles.libraryItemPlaceholder}>
                          <Ionicons name="image-outline" size={32} color="#8e8e8e" />
                        </View>
                      )}
                      {item.name && (
                        <Text style={styles.libraryItemName} numberOfLines={1}>
                          {item.name}
                        </Text>
                      )}
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>
          )}

          {/* Backgrounds & Stickers (Placeholder) */}
          {(activeTab === 'backgrounds' || activeTab === 'stickers') && (
            <View style={styles.placeholderContent}>
              <Text style={styles.placeholderText}>{activeTab} coming soon</Text>
            </View>
          )}

          {/* Share Button - Always visible at bottom */}
          {canvasItems.length > 0 && (
            <View style={styles.bottomShareContainer}>
              <TouchableOpacity
                style={styles.bottomShareButton}
                onPress={() => setShowCaptionInput(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="share-outline" size={18} color="#000" />
                <Text style={styles.bottomShareButtonText}>Share</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Add Modal */}
        <Modal
          visible={showAddModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => {
            setShowAddModal(false);
            setAddMode(null);
          }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {addMode === 'image' ? 'Upload Image' : 'Add Product Link'}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setShowAddModal(false);
                    setAddMode(null);
                  }}
                >
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
              </View>
              
              {addMode === 'link' ? (
                <View style={styles.modalBody}>
                  <TextInput
                    style={styles.linkInput}
                    placeholder="Paste product URL here..."
                    placeholderTextColor="#8e8e8e"
                    value={link}
                    onChangeText={setLink}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    onPress={handleAddLink}
                    disabled={!link.trim() || isFetching}
                    style={[
                      styles.modalSubmitButton,
                      (!link.trim() || isFetching) && styles.modalSubmitButtonDisabled,
                    ]}
                  >
                    {isFetching ? (
                      <Ionicons name="hourglass-outline" size={20} color="#fff" />
                    ) : (
                      <Text style={styles.modalSubmitText}>Add</Text>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.modalBody}>
                  <TouchableOpacity
                    style={styles.uploadButton}
                    onPress={handleAddImage}
                  >
                    <Ionicons name="image-outline" size={48} color="#8e8e8e" />
                    <Text style={styles.uploadButtonText}>Select from gallery</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.uploadButton, styles.uploadButtonSecondary]}
                    onPress={() => setAddMode('link')}
                  >
                    <Ionicons name="link-outline" size={48} color="#8e8e8e" />
                    <Text style={styles.uploadButtonText}>Add from link</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </Modal>

        {/* Library Modal */}
        <Modal
          visible={showLibrary}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowLibrary(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, styles.libraryModal]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>My Items</Text>
                <TouchableOpacity onPress={() => setShowLibrary(false)}>
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.libraryScroll}>
                {libraryItems.length === 0 ? (
                  <View style={styles.emptyLibrary}>
                    <Ionicons name="library-outline" size={48} color="#8e8e8e" />
                    <Text style={styles.emptyLibraryText}>No items saved yet</Text>
                  </View>
                ) : (
                  <View style={styles.libraryGrid}>
                    {libraryItems.map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        style={styles.libraryItem}
                        onPress={() => handleAddFromLibrary(item)}
                      >
                        {item.imageUrl ? (
                          <ExpoImage source={{ uri: item.imageUrl }} style={styles.libraryItemImage} />
                        ) : (
                          <View style={styles.libraryItemPlaceholder}>
                            <Ionicons name="image-outline" size={32} color="#8e8e8e" />
                          </View>
                        )}
                        {item.name && (
                          <Text style={styles.libraryItemName} numberOfLines={1}>
                            {item.name}
                          </Text>
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Caption & Share Modal */}
        <Modal
          visible={showCaptionInput}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowCaptionInput(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Share Outfit</Text>
                <TouchableOpacity onPress={() => setShowCaptionInput(false)}>
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
              </View>
              
              <ScrollView style={styles.shareModalBody}>
                {/* Preview */}
                <View style={styles.sharePreview}>
                  <Text style={styles.sharePreviewLabel}>Preview</Text>
                  <View style={styles.sharePreviewCanvas}>
                    {canvasItems.map((item) => (
                      <View
                        key={item.id}
                        style={[
                          styles.sharePreviewItem,
                          {
                            left: (item.x / CANVAS_WIDTH) * 200,
                            top: (item.y / CANVAS_HEIGHT) * 200,
                            width: (item.width * item.scale / CANVAS_WIDTH) * 200,
                            height: (item.height * item.scale / CANVAS_HEIGHT) * 200,
                            transform: [{ rotate: `${item.rotation}rad` }],
                          },
                        ]}
                      >
                        {item.imageUrl ? (
                          <ExpoImage source={{ uri: item.imageUrl }} style={styles.sharePreviewImage} />
                        ) : (
                          <View style={styles.sharePreviewPlaceholder}>
                            <Ionicons name="image-outline" size={16} color="#8e8e8e" />
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                </View>

                {/* Share Destination */}
                <View style={styles.shareSection}>
                  <Text style={styles.shareSectionLabel}>Share to</Text>
                  <View style={styles.shareOptionsRow}>
                    <TouchableOpacity
                      style={[
                        styles.shareOption,
                        shareDestination === 'feed' && styles.shareOptionActive,
                      ]}
                      onPress={() => setShareDestination('feed')}
                    >
                      <Ionicons
                        name={shareDestination === 'feed' ? 'grid' : 'grid-outline'}
                        size={24}
                        color={shareDestination === 'feed' ? '#000' : '#8e8e8e'}
                      />
                      <Text style={[
                        styles.shareOptionText,
                        shareDestination === 'feed' && styles.shareOptionTextActive,
                      ]}>
                        Feed
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.shareOption,
                        shareDestination === 'stories' && styles.shareOptionActive,
                      ]}
                      onPress={() => setShareDestination('stories')}
                    >
                      <Ionicons
                        name={shareDestination === 'stories' ? 'layers' : 'layers-outline'}
                        size={24}
                        color={shareDestination === 'stories' ? '#000' : '#8e8e8e'}
                      />
                      <Text style={[
                        styles.shareOptionText,
                        shareDestination === 'stories' && styles.shareOptionTextActive,
                      ]}>
                        Stories
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Privacy Settings */}
                <View style={styles.shareSection}>
                  <Text style={styles.shareSectionLabel}>Who can see this?</Text>
                  <View style={styles.shareOptionsRow}>
                    <TouchableOpacity
                      style={[
                        styles.shareOption,
                        sharePrivacy === 'public' && styles.shareOptionActive,
                      ]}
                      onPress={() => setSharePrivacy('public')}
                    >
                      <Ionicons
                        name={sharePrivacy === 'public' ? 'globe' : 'globe-outline'}
                        size={24}
                        color={sharePrivacy === 'public' ? '#000' : '#8e8e8e'}
                      />
                      <Text style={[
                        styles.shareOptionText,
                        sharePrivacy === 'public' && styles.shareOptionTextActive,
                      ]}>
                        Everyone
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.shareOption,
                        sharePrivacy === 'friends' && styles.shareOptionActive,
                      ]}
                      onPress={() => setSharePrivacy('friends')}
                    >
                      <Ionicons
                        name={sharePrivacy === 'friends' ? 'people' : 'people-outline'}
                        size={24}
                        color={sharePrivacy === 'friends' ? '#000' : '#8e8e8e'}
                      />
                      <Text style={[
                        styles.shareOptionText,
                        sharePrivacy === 'friends' && styles.shareOptionTextActive,
                      ]}>
                        Friends
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Caption Input */}
                <View style={styles.shareCaptionSection}>
                  <Text style={styles.shareCaptionLabel}>Write a caption</Text>
                  <TextInput
                    style={styles.shareCaptionInput}
                    placeholder="Describe your outfit..."
                    placeholderTextColor="#8e8e8e"
                    value={caption}
                    onChangeText={setCaption}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    maxLength={220}
                  />
                  <Text style={styles.shareCaptionHint}>
                    {caption.length}/220
                  </Text>
                </View>

                {/* Share Button */}
                <TouchableOpacity
                  style={[
                    styles.shareButton,
                    isSharing && styles.shareButtonSharing,
                  ]}
                  onPress={handleShare}
                  disabled={isSharing}
                >
                  {isSharing ? (
                    <>
                      <Ionicons name="hourglass-outline" size={20} color="#fff" />
                      <Text style={styles.shareButtonText}>Sharing...</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={20} color="#fff" />
                      <Text style={styles.shareButtonText}>
                        Share to {shareDestination === 'feed' ? 'Feed' : 'Stories'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Success Animation Modal */}
        <Modal
          visible={showSuccess}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setShowSuccess(false)}
        >
          <View style={styles.successOverlay}>
            <View style={styles.successContainer}>
              {/* Confetti Effect */}
              <View style={styles.confettiContainer}>
                {Array.from({ length: 20 }).map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.confetti,
                      {
                        left: `${Math.random() * 100}%`,
                        top: `${Math.random() * 100}%`,
                        backgroundColor: ['#FF6B6B', '#4ECDC4', '#FFE66D', '#95E1D3', '#F38181'][Math.floor(Math.random() * 5)],
                        transform: [{ rotate: `${Math.random() * 360}deg` }],
                        animationDelay: `${Math.random() * 0.5}s`,
                      },
                    ]}
                  />
                ))}
              </View>
              
              {/* Success Icon */}
              <View style={styles.successIconContainer}>
                <View style={styles.successIconCircle}>
                  <Ionicons name="checkmark-circle" size={80} color="#4ECDC4" />
                </View>
              </View>
              
              {/* Success Message */}
              <Text style={styles.successTitle}>Outfit Shared!</Text>
              <Text style={styles.successSubtitle}>
                Your outfit has been posted to {shareDestination === 'feed' ? 'your feed' : 'stories'}
              </Text>
              
              {/* Sparkle Effects */}
              <View style={styles.sparkleContainer}>
                {Array.from({ length: 8 }).map((_, i) => (
                  <Ionicons
                    key={i}
                    name="star"
                    size={16}
                    color="#FFE66D"
                    style={[
                      styles.sparkle,
                      {
                        left: `${20 + (i * 10)}%`,
                        top: `${30 + (i % 2) * 20}%`,
                      },
                    ]}
                  />
                ))}
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

// Draggable Item Component with resize and rotation
function DraggableItem({
  item,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
}: {
  item: CanvasItem;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<CanvasItem>) => void;
  onDelete: () => void;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [resizeMode, setResizeMode] = useState<'none' | 'resize' | 'rotate'>('none');
  const [resizeStart, setResizeStart] = useState({ distance: 0, angle: 0, scale: 1, rotation: 0 });

  const handlePressIn = (event: any) => {
    if (resizeMode !== 'none') return;
    setIsDragging(true);
    const touch = event.nativeEvent;
    setDragStart({
      x: touch.pageX - item.x,
      y: touch.pageY - item.y,
    });
  };

  const handlePressMove = (event: any) => {
    const touch = event.nativeEvent;
    
    if (resizeMode === 'resize') {
      // Calculate distance from center
      const centerX = item.x + (item.width * item.scale) / 2;
      const centerY = item.y + (item.height * item.scale) / 2;
      const distance = Math.sqrt(
        Math.pow(touch.pageX - centerX, 2) + Math.pow(touch.pageY - centerY, 2)
      );
      const newScale = Math.max(0.3, Math.min(3, (distance / resizeStart.distance) * resizeStart.scale));
      onUpdate({ scale: newScale });
    } else if (resizeMode === 'rotate') {
      // Calculate angle from center
      const centerX = item.x + (item.width * item.scale) / 2;
      const centerY = item.y + (item.height * item.scale) / 2;
      const angle = Math.atan2(touch.pageY - centerY, touch.pageX - centerX);
      const newRotation = resizeStart.rotation + (angle - resizeStart.angle);
      onUpdate({ rotation: newRotation });
    } else if (isDragging) {
      const newX = touch.pageX - dragStart.x;
      const newY = touch.pageY - dragStart.y;
      
      // Clamp to canvas bounds
      const clampedX = Math.max(0, Math.min(CANVAS_WIDTH - item.width * item.scale, newX));
      const clampedY = Math.max(0, Math.min(CANVAS_HEIGHT - item.height * item.scale, newY));
      
      onUpdate({ x: clampedX, y: clampedY });
    }
  };

  const handlePressOut = () => {
    setIsDragging(false);
    setResizeMode('none');
  };

  const handleResizeStart = (event: any) => {
    event.stopPropagation();
    setResizeMode('resize');
    const touch = event.nativeEvent;
    const centerX = item.x + (item.width * item.scale) / 2;
    const centerY = item.y + (item.height * item.scale) / 2;
    const distance = Math.sqrt(
      Math.pow(touch.pageX - centerX, 2) + Math.pow(touch.pageY - centerY, 2)
    );
    setResizeStart({
      distance,
      angle: 0,
      scale: item.scale,
      rotation: item.rotation,
    });
  };

  const handleRotateStart = (event: any) => {
    event.stopPropagation();
    setResizeMode('rotate');
    const touch = event.nativeEvent;
    const centerX = item.x + (item.width * item.scale) / 2;
    const centerY = item.y + (item.height * item.scale) / 2;
    const angle = Math.atan2(touch.pageY - centerY, touch.pageX - centerX);
    setResizeStart({
      distance: 0,
      angle,
      scale: item.scale,
      rotation: item.rotation,
    });
  };

  return (
    <View
      style={[
        styles.canvasItem,
        {
          left: item.x,
          top: item.y,
          width: item.width * item.scale,
          height: item.height * item.scale,
          transform: [{ rotate: `${item.rotation}rad` }],
        },
        isDragging && styles.canvasItemDragging,
      ]}
      onStartShouldSetResponder={() => resizeMode === 'none'}
      onMoveShouldSetResponder={() => resizeMode === 'none'}
      onResponderGrant={handlePressIn}
      onResponderMove={handlePressMove}
      onResponderRelease={handlePressOut}
      onResponderTerminate={handlePressOut}
    >
      <View style={styles.canvasItemContent}>
        <TouchableOpacity
          style={styles.canvasItemTouch}
          onPress={onSelect}
          activeOpacity={1}
        >
          {item.imageUrl ? (
            <ExpoImage source={{ uri: item.imageUrl }} style={styles.canvasItemImage} />
          ) : (
            <View style={styles.canvasItemPlaceholder}>
              <Ionicons name="image-outline" size={32} color="#8e8e8e" />
            </View>
          )}
        </TouchableOpacity>
        
        {isSelected && (
          <>
            <View style={styles.selectionBorder} />
            
            {/* Delete Button */}
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={onDelete}
            >
              <Ionicons name="close-circle" size={24} color="#fff" />
            </TouchableOpacity>
            
            {/* Resize Handle (bottom-right) */}
            <View
              style={styles.resizeHandle}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={handleResizeStart}
              onResponderMove={handlePressMove}
              onResponderRelease={handlePressOut}
            >
              <View style={styles.resizeHandleDot} />
            </View>
            
            {/* Rotate Handle (top) */}
            <View
              style={styles.rotateHandle}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={handleRotateStart}
              onResponderMove={handlePressMove}
              onResponderRelease={handlePressOut}
            >
              <Ionicons name="sync" size={20} color="#007AFF" />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  headerCenter: {
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#8e8e8e',
  },
  shareButtonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#000',
    borderRadius: 20,
    minWidth: 90,
    justifyContent: 'center',
  },
  shareButtonHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  shareButtonHeaderDisabled: {
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#dbdbdb',
  },
  shareButtonHeaderTextDisabled: {
    color: '#8e8e8e',
  },
  shareModalBody: {
    padding: 16,
    paddingBottom: 32,
  },
  shareSection: {
    marginBottom: 24,
  },
  shareSectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  shareOptionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  shareOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dbdbdb',
    backgroundColor: '#fafafa',
  },
  shareOptionActive: {
    borderColor: '#000',
    backgroundColor: '#fff',
  },
  shareOptionText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#8e8e8e',
  },
  shareOptionTextActive: {
    color: '#000',
    fontWeight: '600',
  },
  sharePreview: {
    marginBottom: 24,
  },
  sharePreviewLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  sharePreviewCanvas: {
    width: 200,
    height: 200,
    backgroundColor: '#fafafa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dbdbdb',
    position: 'relative',
    alignSelf: 'center',
    overflow: 'hidden',
  },
  sharePreviewItem: {
    position: 'absolute',
  },
  sharePreviewImage: {
    width: '100%',
    height: '100%',
  },
  sharePreviewPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareCaptionSection: {
    marginBottom: 24,
  },
  shareCaptionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  shareCaptionInput: {
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    minHeight: 100,
    backgroundColor: '#fafafa',
    marginBottom: 8,
  },
  shareCaptionHint: {
    fontSize: 12,
    color: '#8e8e8e',
    textAlign: 'right',
  },
  shareButton: {
    backgroundColor: '#000',
    borderRadius: 8,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  shareButtonSharing: {
    opacity: 0.7,
  },
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successContainer: {
    width: 280,
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  confettiContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  confetti: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  successIconContainer: {
    marginBottom: 20,
    zIndex: 2,
  },
  successIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0fdfa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
    zIndex: 2,
  },
  successSubtitle: {
    fontSize: 15,
    color: '#8e8e8e',
    textAlign: 'center',
    lineHeight: 20,
    zIndex: 2,
  },
  sparkleContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  sparkle: {
    position: 'absolute',
  },
  bottomShareContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 0.5,
    borderTopColor: '#dbdbdb',
    backgroundColor: '#fff',
  },
  bottomShareButton: {
    backgroundColor: '#fafafa',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#dbdbdb',
    alignSelf: 'center',
    minWidth: 100,
  },
  bottomShareButtonText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '600',
  },
  canvasContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fafafa',
  },
  canvas: {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    backgroundColor: '#fff',
    position: 'relative',
  },
  emptyCanvas: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  emptyCanvasIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#F0F8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  emptyCanvasTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyCanvasText: {
    fontSize: 15,
    color: '#8e8e8e',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  emptyCanvasSteps: {
    width: '100%',
    gap: 16,
    marginBottom: 24,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    color: '#262626',
    lineHeight: 20,
  },
  getStartedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 25,
    gap: 8,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  getStartedButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  canvasItem: {
    position: 'absolute',
    zIndex: 1,
  },
  canvasItemDragging: {
    opacity: 0.8,
    zIndex: 1000,
    elevation: 10,
  },
  canvasItemContent: {
    width: '100%',
    height: '100%',
  },
  canvasItemTouch: {
    width: '100%',
    height: '100%',
  },
  canvasItemImage: {
    width: '100%',
    height: '100%',
    borderRadius: 4,
  },
  canvasItemPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectionBorder: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderRadius: 4,
  },
  deleteButton: {
    position: 'absolute',
    top: -12,
    right: -12,
    backgroundColor: '#ff3b30',
    borderRadius: 12,
    zIndex: 10,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resizeHandle: {
    position: 'absolute',
    bottom: -12,
    right: -12,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  resizeHandleDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#007AFF',
    borderWidth: 2,
    borderColor: '#fff',
  },
  rotateHandle: {
    position: 'absolute',
    top: -32,
    left: '50%',
    marginLeft: -16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  bottomNav: {
    backgroundColor: '#fff',
    borderTopWidth: 0.5,
    borderTopColor: '#dbdbdb',
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
  },
  tabs: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  tab: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
  },
  tabActive: {
    // Active state
  },
  tabLabel: {
    fontSize: 12,
    color: '#8e8e8e',
  },
  tabLabelActive: {
    color: '#000',
    fontWeight: '600',
  },
  closetContent: {
    maxHeight: 200,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryScroll: {
    flex: 1,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    marginRight: 8,
  },
  categoryButtonActive: {
    backgroundColor: '#000',
  },
  categoryText: {
    fontSize: 14,
    color: '#000',
  },
  categoryTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemsScroll: {
    maxHeight: 120,
  },
  itemsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  libraryItemCard: {
    width: 100,
    alignItems: 'center',
  },
  libraryItemImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  libraryItemPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  libraryItemName: {
    marginTop: 4,
    fontSize: 12,
    color: '#000',
    textAlign: 'center',
  },
  emptyLibrary: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  emptyLibraryText: {
    fontSize: 14,
    color: '#8e8e8e',
  },
  addFirstButton: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#000',
    borderRadius: 8,
  },
  addFirstButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  placeholderContent: {
    padding: 24,
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 14,
    color: '#8e8e8e',
    textTransform: 'capitalize',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  libraryModal: {
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  modalBody: {
    padding: 16,
    gap: 12,
  },
  linkInput: {
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    backgroundColor: '#fafafa',
  },
  modalSubmitButton: {
    backgroundColor: '#000',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalSubmitButtonDisabled: {
    backgroundColor: '#dbdbdb',
  },
  modalSubmitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  uploadButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    borderWidth: 2,
    borderColor: '#dbdbdb',
    borderStyle: 'dashed',
    borderRadius: 8,
    gap: 12,
  },
  uploadButtonSecondary: {
    marginTop: 12,
    borderStyle: 'solid',
    backgroundColor: '#fafafa',
  },
  uploadButtonText: {
    fontSize: 16,
    color: '#8e8e8e',
  },
  libraryScroll: {
    maxHeight: 400,
  },
  libraryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  libraryItem: {
    width: '30%',
    alignItems: 'center',
  },
  // Onboarding Modal Styles
  onboardingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  onboardingContent: {
    backgroundColor: '#fff',
    borderRadius: 24,
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  onboardingClose: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
    padding: 4,
  },
  onboardingHeader: {
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  onboardingIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F0F8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  onboardingTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  onboardingSubtitle: {
    fontSize: 15,
    color: '#8e8e8e',
    textAlign: 'center',
    lineHeight: 22,
  },
  onboardingBody: {
    paddingHorizontal: 24,
    maxHeight: 400,
  },
  onboardingFeature: {
    alignItems: 'center',
    marginBottom: 32,
  },
  onboardingFeatureTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginTop: 12,
    marginBottom: 8,
  },
  onboardingFeatureText: {
    fontSize: 14,
    color: '#8e8e8e',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  onboardingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    marginHorizontal: 24,
    marginBottom: 24,
    borderRadius: 12,
    gap: 8,
  },
  onboardingButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
