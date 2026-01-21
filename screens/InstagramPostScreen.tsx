import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  Alert,
  Dimensions,
  Animated,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image as ExpoImage } from 'expo-image';
import { OutfitItem } from '../types/post';
import { getItemLibrary, saveItemToLibrary } from '../lib/itemLibrary';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface InstagramPostScreenProps {
  onClose: () => void;
  onSubmit: (data: { imageUri: string; caption: string; items: OutfitItem[]; destination?: 'feed' | 'stories' }) => void;
  initialDestination?: 'feed' | 'stories';
  isStoryMode?: boolean; // If true, hide items functionality
}

interface TaggedItem extends OutfitItem {
  x: number; // Position on image (0-1)
  y: number; // Position on image (0-1)
}

export default function InstagramPostScreen({ onClose, onSubmit, initialDestination = 'feed', isStoryMode = false }: InstagramPostScreenProps) {
  const [step, setStep] = useState<'camera' | 'edit' | 'share'>('camera');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [taggedItems, setTaggedItems] = useState<TaggedItem[]>([]);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showItemLibrary, setShowItemLibrary] = useState(false);
  const [libraryItems, setLibraryItems] = useState<OutfitItem[]>([]);
  const [addMode, setAddMode] = useState<'library' | 'new' | null>(null);
  const [tagPosition, setTagPosition] = useState<{ x: number; y: number } | null>(null);
  const [selectedTagIndex, setSelectedTagIndex] = useState<number | null>(null);
  
  // New item form state
  const [itemName, setItemName] = useState('');
  const [itemBrand, setItemBrand] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemLink, setItemLink] = useState('');
  const [itemCategory, setItemCategory] = useState<string>('other');
  const [itemImageUri, setItemImageUri] = useState<string | null>(null);
  // Lock destination based on mode - don't allow changes in story mode
  const [destination, setDestination] = useState<'feed' | 'stories'>(initialDestination);
  
  // Prevent destination changes in story mode
  useEffect(() => {
    if (isStoryMode) {
      setDestination('stories');
    } else if (initialDestination === 'feed') {
      setDestination('feed');
    }
  }, [isStoryMode, initialDestination]);
  const [showPostSuccess, setShowPostSuccess] = useState(false);
  
  // Handle back navigation - in story mode, close on first back press
  const handleBack = () => {
    if (step === 'camera') {
      // If on camera step, close the screen
      onClose();
    } else if (step === 'edit') {
      // If on edit step, go back to camera
      setStep('camera');
    } else if (step === 'share') {
      // If on share step, go back to edit
      setStep('edit');
    }
  };
  
  // Camera state
  const [cameraFacing, setCameraFacing] = useState<CameraType>('back');
  const [cameraFlash, setCameraFlash] = useState<'on' | 'off'>('off');
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  
  // Animation refs for success effect
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;
  const rippleScale = useRef(new Animated.Value(0)).current;
  const rippleOpacity = useRef(new Animated.Value(1)).current;
  
  // Animation refs for capture
  const captureScale = useRef(new Animated.Value(1)).current;
  const captureOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadLibrary();
  }, []);

  // Success animation effect
  useEffect(() => {
    if (showPostSuccess) {
      // Reset animations
      successScale.setValue(0);
      successOpacity.setValue(0);
      rippleScale.setValue(0);
      rippleOpacity.setValue(1);

      // Main icon animation - advanced spring with bounce
      Animated.parallel([
        Animated.sequence([
          Animated.spring(successScale, {
            toValue: 1.2,
            tension: 100,
            friction: 3,
            useNativeDriver: true,
          }),
          Animated.spring(successScale, {
            toValue: 1,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(successOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      // Advanced ripple effect - looped
      const rippleAnimation = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(rippleScale, {
              toValue: 3,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(rippleOpacity, {
              toValue: 0,
              duration: 800,
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(rippleScale, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );
      
      rippleOpacity.setValue(0.4);
      rippleAnimation.start();
      
      return () => {
        rippleAnimation.stop();
      };
    } else {
      // Reset when hidden
      successScale.setValue(0);
      successOpacity.setValue(0);
      rippleScale.setValue(0);
      rippleOpacity.setValue(1);
    }
  }, [showPostSuccess]);

  // Automatically open add item modal when entering edit step with no items (backup)
  // Skip this in story mode
  useEffect(() => {
    if (!isStoryMode && step === 'edit' && imageUri && taggedItems.length === 0 && !showAddItemModal && !addMode) {
      const timer = setTimeout(() => {
        // Only open if still in edit step and no items added
        if (step === 'edit' && taggedItems.length === 0) {
          setTagPosition({ x: 0.5, y: 0.5 });
          setShowAddItemModal(true);
        }
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [step, imageUri, isStoryMode]);

  const loadLibrary = async () => {
    const items = await getItemLibrary();
    setLibraryItems(items);
  };

  const takePhotoFromCamera = async () => {
    if (!cameraRef.current || isCapturing) return;
    
    setIsCapturing(true);
    
    // Capture animation
    Animated.parallel([
      Animated.sequence([
        Animated.timing(captureScale, {
          toValue: 0.8,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(captureScale, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(captureOpacity, {
          toValue: 0.3,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(captureOpacity, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
        skipProcessing: false,
      });
      
      if (photo?.uri) {
        setImageUri(photo.uri);
        setStep('edit');
        // Open modal after a short delay (skip in story mode)
        if (!isStoryMode) {
          setTimeout(() => {
            setTagPosition({ x: 0.5, y: 0.5 });
            setShowAddItemModal(true);
          }, 600);
        }
      }
    } catch (error) {
      console.error('Error taking picture:', error);
      Alert.alert('Error', 'Failed to take picture');
    } finally {
      setIsCapturing(false);
    }
  };

  const toggleCameraFacing = () => {
    setCameraFacing((current: CameraType) => (current === 'back' ? 'front' : 'back'));
  };

  const toggleCameraFlash = () => {
    setCameraFlash(current => current === 'off' ? 'on' : 'off');
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'We need access to your photos');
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
      setStep('edit');
      // Open modal after a short delay to ensure step is set (skip in story mode)
      if (!isStoryMode) {
        setTimeout(() => {
          setTagPosition({ x: 0.5, y: 0.5 });
          setShowAddItemModal(true);
        }, 600);
      }
    }
  };

  const pickItemImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'We need access to your photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setItemImageUri(result.assets[0].uri);
    }
  };

  const handleImagePress = (event: any) => {
    // Image tapping disabled - items are added via modal only
    return;
  };

  const handleAddFromLibrary = async (item: OutfitItem) => {
    if (!tagPosition) return;
    
    const taggedItem: TaggedItem = {
      ...item,
      x: tagPosition.x,
      y: tagPosition.y,
    };
    
    setTaggedItems([...taggedItems, taggedItem]);
    await saveItemToLibrary(item); // Save to library if not already there
    await loadLibrary();
    setShowItemLibrary(false);
    setShowAddItemModal(false);
    setTagPosition(null);
  };

  const handleAddNewItem = async () => {
    if (!itemName.trim()) {
      Alert.alert('Error', 'Please enter a product name');
      return;
    }
    
    if (!tagPosition) return;

    const newItem: TaggedItem = {
      id: `item-${Date.now()}`,
      name: itemName.trim(),
      brand: itemBrand.trim() || undefined,
      price: itemPrice ? parseFloat(itemPrice) : undefined,
      affiliateLink: itemLink.trim() || undefined,
      category: itemCategory as any,
      imageUrl: itemImageUri || undefined,
      x: tagPosition.x,
      y: tagPosition.y,
    };

    await saveItemToLibrary(newItem);
    await loadLibrary();
    setTaggedItems([...taggedItems, newItem]);
    
    // Reset form
    setItemName('');
    setItemBrand('');
    setItemPrice('');
    setItemLink('');
    setItemImageUri(null);
    setAddMode(null);
    setShowAddItemModal(false);
    setTagPosition(null);
  };

  const handleTagPress = (index: number) => {
    setSelectedTagIndex(index);
  };

  const handleRemoveTag = (index: number) => {
    setTaggedItems(taggedItems.filter((_, i) => i !== index));
    setSelectedTagIndex(null);
  };


  const handleNext = () => {
    if (step === 'edit') {
      // Require at least one item before proceeding (skip in story mode)
      if (!isStoryMode && taggedItems.length === 0) {
        Alert.alert('Add Items', 'Please add at least one item to your outfit before continuing.');
        return;
      }
      setStep('share');
    }
  };

  const handleShare = async () => {
    if (imageUri) {
      // Convert tagged items to regular items (remove position data)
      const items = taggedItems.map(({ x, y, ...item }) => item);
      
      // Submit post immediately (AI analysis runs in App.tsx)
      onSubmit({ imageUri, caption, items, destination });
      
      // Show success animation
      setShowPostSuccess(true);
      
      // Close after animation
      setTimeout(() => {
        setShowPostSuccess(false);
        // Reset state and close screen
        setImageUri(null);
        setCaption('');
        setTaggedItems([]);
        setDestination('feed');
        setStep('camera');
        // Close the screen
        onClose();
      }, 2000);
    }
  };

  // Step 1: Advanced Camera Interface
  if (step === 'camera') {
    if (!cameraPermission) {
      requestCameraPermission();
      return (
        <View style={styles.cameraContainer}>
          <Text style={styles.loadingText}>Requesting camera permission...</Text>
        </View>
      );
    }

    if (!cameraPermission.granted) {
      return (
        <View style={styles.cameraContainer}>
          <SafeAreaView style={styles.cameraSafeArea} edges={['top']}>
            <View style={styles.cameraHeader}>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={28} color="#fff" />
              </TouchableOpacity>
            </View>
            <View style={styles.permissionContainer}>
              <Ionicons name="camera-outline" size={64} color="#fff" />
              <Text style={styles.permissionTitle}>Camera Access Required</Text>
              <Text style={styles.permissionText}>
                We need access to your camera to take photos
              </Text>
              <TouchableOpacity style={styles.permissionButton} onPress={requestCameraPermission}>
                <Text style={styles.permissionButtonText}>Grant Permission</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </View>
      );
    }

    return (
      <>
        <View style={[styles.cameraContainer, isStoryMode && styles.cameraContainerFullScreen]}>
          <StatusBar barStyle="light-content" hidden={isStoryMode} />
          <CameraView
            ref={cameraRef}
            style={[styles.camera, isStoryMode && styles.cameraFullScreen]}
            facing={cameraFacing}
            flash={cameraFlash}
            mode="picture"
          >
            {/* Top Controls */}
            <SafeAreaView style={styles.cameraTopControls} edges={isStoryMode ? [] : ['top']}>
              <View style={styles.cameraTopBar}>
                <TouchableOpacity onPress={onClose} style={styles.cameraControlButton}>
                  <Ionicons name="close" size={32} color="#fff" />
                </TouchableOpacity>
                
                <View style={styles.cameraTopRightControls}>
                  <TouchableOpacity
                    onPress={toggleCameraFlash}
                    style={styles.cameraControlButton}
                  >
                    <Ionicons
                      name={cameraFlash === 'on' ? 'flash' : 'flash-off'}
                      size={28}
                      color="#fff"
                    />
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    onPress={toggleCameraFacing}
                    style={styles.cameraControlButton}
                  >
                    <Ionicons name="camera-reverse" size={28} color="#fff" />
                  </TouchableOpacity>
                </View>
              </View>
            </SafeAreaView>

            {/* Bottom Controls */}
            <SafeAreaView style={styles.cameraBottomControls} edges={isStoryMode ? [] : ['bottom']}>
              <View style={styles.cameraBottomBar}>
                <TouchableOpacity
                  onPress={pickImage}
                  style={styles.cameraLibraryButton}
                >
                  <View style={styles.cameraLibraryPlaceholder}>
                    <Ionicons name="images-outline" size={24} color="#fff" />
                  </View>
                </TouchableOpacity>

                {/* Capture Button */}
                <TouchableOpacity
                  onPress={takePhotoFromCamera}
                  disabled={isCapturing}
                  activeOpacity={0.8}
                  style={styles.cameraCaptureContainer}
                >
                  <Animated.View
                    style={[
                      styles.cameraCaptureOuter,
                      {
                        transform: [{ scale: captureScale }],
                        opacity: captureOpacity,
                      },
                    ]}
                  >
                    <View style={styles.cameraCaptureInner} />
                  </Animated.View>
                </TouchableOpacity>

                {/* Spacer */}
                <View style={styles.cameraLibraryButton} />
              </View>
            </SafeAreaView>
          </CameraView>
        </View>
        {/* Post Success Animation */}
        <Modal
          visible={showPostSuccess}
          transparent
          animationType="fade"
          onRequestClose={() => {}}
        >
          <View style={styles.successOverlay}>
            <Animated.View
              style={[
                styles.successContainer,
                {
                  opacity: successOpacity,
                  transform: [{ scale: successScale }],
                },
              ]}
            >
              {/* Ripple effect */}
              <Animated.View
                style={[
                  styles.ripple,
                  {
                    transform: [{ scale: rippleScale }],
                    opacity: rippleOpacity,
                  },
                ]}
              />
              
              {/* Success icon */}
              <View style={styles.successIconContainer}>
                <Ionicons name="checkmark-circle" size={72} color="#fff" />
              </View>
              
              {/* Success text */}
              <Text style={styles.successText}>Posted</Text>
            </Animated.View>
          </View>
        </Modal>
      </>
    );
  }

  // Step 2: Edit/Crop with item tagging
  if (step === 'edit') {
    return (
      <>
        <View style={styles.container}>
        <SafeAreaView style={styles.safeAreaTop} edges={['top']}>
          <View style={styles.header}>
            <TouchableOpacity onPress={handleBack}>
              <Ionicons name="arrow-back" size={24} color="#000" />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>{isStoryMode ? 'Story' : 'Items'}</Text>
              {!isStoryMode && taggedItems.length > 0 && (
                <Text style={styles.headerSubtitle}>{taggedItems.length}</Text>
              )}
            </View>
            <TouchableOpacity 
              onPress={handleNext}
              disabled={!isStoryMode && taggedItems.length === 0}
              style={styles.nextButtonContainer}
            >
              <Text style={[
                styles.nextButton,
                !isStoryMode && taggedItems.length === 0 && styles.nextButtonDisabled
              ]}>
                Next
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
        <View style={styles.editContainer}>
          {imageUri && (
            <View style={styles.imageWrapper}>
              <ExpoImage source={{ uri: imageUri }} style={styles.editImage} contentFit="contain" />
              {/* Render tags */}
              {taggedItems.map((item, index) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.tagMarker,
                    {
                      left: `${item.x * 100}%`,
                      top: `${item.y * 100}%`,
                    },
                    selectedTagIndex === index && styles.tagMarkerSelected,
                  ]}
                  onPress={() => handleTagPress(index)}
                >
                  <View style={styles.tagDot} />
                  {selectedTagIndex === index && (
                    <View style={styles.tagInfo}>
                      <Text style={styles.tagName} numberOfLines={1}>{item.name}</Text>
                      {item.brand && (
                        <Text style={styles.tagBrand} numberOfLines={1}>{item.brand}</Text>
                      )}
                      <TouchableOpacity
                        style={styles.tagDeleteButton}
                        onPress={() => handleRemoveTag(index)}
                      >
                        <Ionicons name="close-circle" size={20} color="#ff3040" />
                      </TouchableOpacity>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
        <SafeAreaView style={styles.safeAreaBottom} edges={isStoryMode ? [] : ['bottom']}>
          <View style={styles.editFooter}>
            {!isStoryMode && taggedItems.length > 0 && (
              <View style={styles.itemsFooter}>
                <View style={styles.itemsHeader}>
                  <Text style={styles.itemsCount}>
                    {taggedItems.length} {taggedItems.length === 1 ? 'Item' : 'Items'}
                  </Text>
                  <TouchableOpacity
                    style={styles.addMoreButton}
                    onPress={() => {
                      setTagPosition({ x: 0.5, y: 0.5 });
                      setShowAddItemModal(true);
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="add" size={18} color="#fff" />
                    <Text style={styles.addMoreButtonText}>Add More</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  style={styles.itemsPreview}
                  contentContainerStyle={styles.itemsPreviewContent}
                >
                  {taggedItems.map((item, index) => (
                    <View key={item.id} style={styles.itemPreviewCard}>
                      {item.imageUrl ? (
                        <ExpoImage 
                          source={{ uri: item.imageUrl }} 
                          style={styles.itemPreviewImage}
                          contentFit="cover"
                        />
                      ) : (
                        <View style={styles.itemPreviewPlaceholder}>
                          <Ionicons name="image-outline" size={20} color="rgba(255, 255, 255, 0.5)" />
                        </View>
                      )}
                      <Text style={styles.itemPreviewName} numberOfLines={1}>
                        {item.name}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </SafeAreaView>

        {/* Add Item Modal - Must be inside edit step */}
        <Modal
          visible={showAddItemModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => {
            setShowAddItemModal(false);
            setAddMode(null);
            setTagPosition(null);
          }}
        >
          <TouchableOpacity 
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => {
              setShowAddItemModal(false);
              setAddMode(null);
              setShowItemLibrary(false);
              setTagPosition(null);
            }}
          >
            <TouchableOpacity 
              style={styles.modalContent}
              activeOpacity={1}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add Item</Text>
                <TouchableOpacity
                  onPress={() => {
                    setShowAddItemModal(false);
                    setAddMode(null);
                    setShowItemLibrary(false);
                    setTagPosition(null);
                  }}
                >
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
              </View>

              {!addMode && !showItemLibrary && (
                <ScrollView 
                  style={styles.modalBody}
                  contentContainerStyle={styles.modalBodyContent}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.addModeSelection}>
                    <TouchableOpacity
                      style={styles.addModeButton}
                      onPress={() => setShowItemLibrary(true)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="library" size={32} color="#0095f6" />
                      <Text style={styles.addModeTitle}>From Library</Text>
                      <Text style={styles.addModeDescription}>Choose from saved items</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.addModeButton}
                      onPress={() => setAddMode('new')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="add-circle" size={32} color="#0095f6" />
                      <Text style={styles.addModeTitle}>Add New Item</Text>
                      <Text style={styles.addModeDescription}>Create a new item</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              )}

              {addMode === 'new' && (
                <KeyboardAvoidingView
                  behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                  style={styles.addFormKeyboardView}
                  keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
                >
                  <ScrollView 
                    style={styles.addForm} 
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.addFormContent}
                  >
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Product Name *</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="e.g., White T-Shirt"
                      value={itemName}
                      onChangeText={setItemName}
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Brand</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="e.g., Nike"
                      value={itemBrand}
                      onChangeText={setItemBrand}
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Price ($)</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="0.00"
                      value={itemPrice}
                      onChangeText={setItemPrice}
                      keyboardType="decimal-pad"
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Product Link</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="https://..."
                      value={itemLink}
                      onChangeText={setItemLink}
                      autoCapitalize="none"
                      keyboardType="url"
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Category</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {['top', 'bottom', 'shoes', 'accessories', 'outerwear', 'other'].map((cat) => (
                        <TouchableOpacity
                          key={cat}
                          style={[
                            styles.categoryChip,
                            itemCategory === cat && styles.categoryChipActive,
                          ]}
                          onPress={() => setItemCategory(cat)}
                        >
                          <Text
                            style={[
                              styles.categoryChipText,
                              itemCategory === cat && styles.categoryChipTextActive,
                            ]}
                          >
                            {cat.charAt(0).toUpperCase() + cat.slice(1)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>

                  <TouchableOpacity
                    style={styles.imagePickerButton}
                    onPress={pickItemImage}
                  >
                    {itemImageUri ? (
                      <ExpoImage source={{ uri: itemImageUri }} style={styles.imagePickerPreview} contentFit="cover" />
                    ) : (
                      <>
                        <Ionicons name="image-outline" size={32} color="#8e8e8e" />
                        <Text style={styles.imagePickerText}>Add product image (optional)</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => {
                        setAddMode(null);
                        setItemName('');
                        setItemBrand('');
                        setItemPrice('');
                        setItemLink('');
                        setItemImageUri(null);
                      }}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.submitButton, !itemName.trim() && styles.submitButtonDisabled]}
                      onPress={handleAddNewItem}
                      disabled={!itemName.trim()}
                    >
                      <Text style={styles.submitButtonText}>Add Item</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
                </KeyboardAvoidingView>
              )}

              {showItemLibrary && (
                <View style={styles.libraryView}>
                  <View style={styles.libraryHeader}>
                    <TouchableOpacity onPress={() => setShowItemLibrary(false)}>
                      <Ionicons name="arrow-back" size={24} color="#000" />
                    </TouchableOpacity>
                    <Text style={styles.libraryTitle}>Your Library</Text>
                    <View style={styles.headerSpacer} />
                  </View>
                  <ScrollView style={styles.libraryScroll}>
                    {libraryItems.length > 0 ? (
                      <View style={styles.libraryGrid}>
                        {libraryItems.map((item) => (
                          <TouchableOpacity
                            key={item.id}
                            style={styles.libraryItemCard}
                            onPress={() => handleAddFromLibrary(item)}
                          >
                            {item.imageUrl && (
                              <ExpoImage source={{ uri: item.imageUrl }} style={styles.libraryItemImage} contentFit="cover" />
                            )}
                            <View style={styles.libraryItemInfo}>
                              <Text style={styles.libraryItemName} numberOfLines={2}>{item.name}</Text>
                              {item.brand && (
                                <Text style={styles.libraryItemBrand} numberOfLines={1}>{item.brand}</Text>
                              )}
                            </View>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : (
                      <View style={styles.emptyLibrary}>
                        <Ionicons name="library-outline" size={48} color="#8e8e8e" />
                        <Text style={styles.emptyLibraryText}>No items in library</Text>
                        <Text style={styles.emptyLibrarySubtext}>Add items to build your library</Text>
                      </View>
                    )}
                  </ScrollView>
                </View>
              )}
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </View>
      {/* Post Success Animation */}
      <Modal
        visible={showPostSuccess}
        transparent
        animationType="fade"
        onRequestClose={() => {}}
      >
        <View style={styles.successOverlay}>
          <Animated.View
            style={[
              styles.successContainer,
              {
                opacity: successOpacity,
                transform: [{ scale: successScale }],
              },
            ]}
          >
            {/* Ripple effect */}
            <Animated.View
              style={[
                styles.ripple,
                {
                  transform: [{ scale: rippleScale }],
                  opacity: rippleOpacity,
                },
              ]}
            />
            
            {/* Success icon */}
            <View style={styles.successIconContainer}>
              <Ionicons name="checkmark-circle" size={64} color="#000" />
            </View>
            
            {/* Success text */}
            <Text style={styles.successText}>Posted</Text>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
  }

  // Step 3: Share (Caption screen)
  return (
    <>
      <StatusBar hidden={isStoryMode} />
      <SafeAreaView style={[styles.container, isStoryMode && styles.containerFullScreen]} edges={isStoryMode ? [] : ['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}>
            <Ionicons name="arrow-back" size={28} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Post</Text>
          <TouchableOpacity onPress={handleShare} disabled={!imageUri}>
            <Text style={[styles.shareButton, !imageUri && styles.shareButtonDisabled]}>Share</Text>
          </TouchableOpacity>
        </View>
        <KeyboardAvoidingView
        style={styles.shareContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 20}
      >
        <ScrollView
          style={styles.shareScrollView}
          contentContainerStyle={[
            styles.shareScrollContent,
            isStoryMode && styles.shareScrollContentStory,
            { paddingBottom: 200 }, // Extra padding for keyboard
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.imagePreviewContainer, isStoryMode && styles.imagePreviewContainerFullScreen]}>
            {imageUri && (
              <ExpoImage source={{ uri: imageUri }} style={styles.previewImage} contentFit={isStoryMode ? "cover" : "cover"} />
            )}
          </View>
          {/* Destination Selection - Only show if not in story mode */}
          {!isStoryMode && (
            <View style={styles.destinationWrapper}>
              <View style={styles.destinationHeader}>
                <View style={styles.destinationHeaderLine} />
                <Text style={styles.destinationHeaderText}>Publish</Text>
                <View style={styles.destinationHeaderLine} />
              </View>
              <View style={styles.destinationGrid}>
                <TouchableOpacity
                  style={[
                    styles.destinationCard,
                    destination === 'feed' && styles.destinationCardActive,
                  ]}
                  onPress={() => setDestination('feed')}
                  activeOpacity={0.8}
                >
                  <View style={[
                    styles.destinationCardContent,
                    destination === 'feed' && styles.destinationCardContentActive,
                  ]}>
                    <View style={[
                      styles.destinationIconWrapper,
                      destination === 'feed' && styles.destinationIconWrapperActive,
                    ]}>
                      <View style={[
                        styles.destinationIconGrid,
                        destination === 'feed' && styles.destinationIconGridActive,
                      ]}>
                        <View style={[styles.gridDot, destination === 'feed' && styles.gridDotActive]} />
                        <View style={[styles.gridDot, destination === 'feed' && styles.gridDotActive]} />
                        <View style={[styles.gridDot, destination === 'feed' && styles.gridDotActive]} />
                        <View style={[styles.gridDot, destination === 'feed' && styles.gridDotActive]} />
                      </View>
                    </View>
                    <Text style={[
                      styles.destinationCardLabel,
                      destination === 'feed' && styles.destinationCardLabelActive,
                    ]}>
                      Feed
                    </Text>
                    {destination === 'feed' && (
                      <View style={styles.destinationIndicator}>
                        <View style={styles.destinationIndicatorDot} />
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.destinationCard,
                    destination === 'stories' && styles.destinationCardActive,
                  ]}
                  onPress={() => setDestination('stories')}
                  activeOpacity={0.8}
                >
                  <View style={[
                    styles.destinationCardContent,
                    destination === 'stories' && styles.destinationCardContentActive,
                  ]}>
                    <View style={[
                      styles.destinationIconWrapper,
                      destination === 'stories' && styles.destinationIconWrapperActive,
                    ]}>
                      <View style={[
                        styles.destinationIconCircle,
                        destination === 'stories' && styles.destinationIconCircleActive,
                      ]}>
                        <View style={[styles.circleInner, destination === 'stories' && styles.circleInnerActive]} />
                      </View>
                    </View>
                    <Text style={[
                      styles.destinationCardLabel,
                      destination === 'stories' && styles.destinationCardLabelActive,
                    ]}>
                      Story
                    </Text>
                    {destination === 'stories' && (
                      <View style={styles.destinationIndicator}>
                        <View style={styles.destinationIndicatorDot} />
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={[styles.captionSection, isStoryMode && styles.captionSectionStory]}>
            <View style={styles.userRow}>
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>U</Text>
              </View>
              <TextInput
                style={[styles.captionInput, isStoryMode && styles.captionInputStory]}
                placeholder={isStoryMode ? "Add a caption to your story..." : "Write a caption..."}
                placeholderTextColor={isStoryMode ? "rgba(255, 255, 255, 0.6)" : "#8e8e8e"}
                value={caption}
                onChangeText={setCaption}
                multiline
              />
            </View>
          </View>
          {/* Items Summary - Only show if not in story mode */}
          {!isStoryMode && taggedItems.length > 0 && (
            <View style={styles.itemsSummary}>
              <View style={styles.itemsSummaryHeader}>
                <Text style={styles.itemsSummaryTitle}>
                  Tagged Items ({taggedItems.length})
                </Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.itemsSummaryList}>
                {taggedItems.map((item, index) => (
                  <View key={item.id} style={styles.itemsSummaryCard}>
                    {item.imageUrl ? (
                      <ExpoImage source={{ uri: item.imageUrl }} style={styles.itemsSummaryImage} contentFit="cover" />
                    ) : (
                      <View style={styles.itemsSummaryPlaceholder}>
                        <Ionicons name="image-outline" size={20} color="#8e8e8e" />
                      </View>
                    )}
                    <Text style={styles.itemsSummaryName} numberOfLines={1}>{item.name}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.optionsRow}>
            <TouchableOpacity style={styles.optionButton}>
              <Ionicons name="location-outline" size={20} color="#000" />
              <Text style={styles.optionText}>Add location</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionButton}>
              <Ionicons name="people-outline" size={20} color="#000" />
              <Text style={styles.optionText}>Tag people</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      {/* Post Success Animation */}
      <Modal
        visible={showPostSuccess}
        transparent
        animationType="fade"
        onRequestClose={() => {}}
      >
        <View style={styles.successOverlay}>
          <Animated.View
            style={[
              styles.successContainer,
              {
                opacity: successOpacity,
                transform: [{ scale: successScale }],
              },
            ]}
          >
            {/* Ripple effect */}
            <Animated.View
              style={[
                styles.ripple,
                {
                  transform: [{ scale: rippleScale }],
                  opacity: rippleOpacity,
                },
              ]}
            />
            
            {/* Success icon */}
            <View style={styles.successIconContainer}>
              <Ionicons name="checkmark-circle" size={64} color="#000" />
            </View>
            
            {/* Success text */}
            <Text style={styles.successText}>Posted</Text>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  safeAreaTop: {
    backgroundColor: '#fff',
  },
  safeAreaBottom: {
    backgroundColor: '#000',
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
    flex: 1,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: '#8e8e8e',
  },
  headerSpacer: {
    width: 28,
  },
  nextButtonContainer: {
    minWidth: 50,
    alignItems: 'flex-end',
  },
  nextButton: {
    fontSize: 15,
    fontWeight: '400',
    color: '#000',
    letterSpacing: 0.3,
  },
  nextButtonDisabled: {
    color: '#8e8e8e',
  },
  shareButton: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0095f6',
  },
  shareButtonDisabled: {
    color: '#8e8e8e',
  },
  selectContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 48,
    paddingHorizontal: 32,
  },
  selectButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 32,
    borderWidth: 0.5,
    borderColor: '#dbdbdb',
    borderRadius: 12,
    gap: 16,
  },
  selectText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
  },
  editContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 0,
    maxHeight: '100%',
  },
  editImage: {
    width: '100%',
    height: '100%',
  },
  shareContainer: {
    flex: 1,
  },
  shareScrollView: {
    flex: 1,
  },
  shareScrollContent: {
    paddingBottom: 40,
  },
  shareScrollContentStory: {
    paddingBottom: 100,
  },
  imagePreviewContainer: {
    width: '100%',
    height: 300,
    backgroundColor: '#000',
  },
  imagePreviewContainerFullScreen: {
    height: SCREEN_HEIGHT * 0.6,
    minHeight: 400,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  captionSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: '#fff',
  },
  captionSectionStory: {
    backgroundColor: '#000',
    paddingTop: 24,
    paddingBottom: 24,
  },
  captionContainer: {
    padding: 16,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#dbdbdb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  captionInput: {
    flex: 1,
    fontSize: 16,
    color: '#000',
    minHeight: 100,
    maxHeight: 200,
    textAlignVertical: 'top',
    lineHeight: 22,
  },
  captionInputStory: {
    color: '#fff',
    minHeight: 120,
    fontSize: 17,
    lineHeight: 24,
  },
  optionsRow: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 4,
    borderTopWidth: 0.5,
    borderTopColor: '#f0f0f0',
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  optionText: {
    fontSize: 16,
    color: '#000',
    fontWeight: '400',
  },
  // Edit screen styles
  imageWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  editFooter: {
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
    backgroundColor: '#000',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    width: '100%',
  },
  emptyStateFooter: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 24,
    gap: 20,
  },
  emptyStateContent: {
    alignItems: 'center',
    gap: 8,
  },
  emptyStateTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#fff',
    letterSpacing: -0.2,
  },
  emptyStateDescription: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.65)',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 20,
  },
  addItemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    backgroundColor: '#fff',
    borderRadius: 8,
    marginTop: 4,
  },
  addItemButtonText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000',
    letterSpacing: -0.2,
  },
  itemsFooter: {
    paddingTop: 16,
    paddingBottom: 16,
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  itemsCount: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    letterSpacing: -0.1,
  },
  addMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 6,
  },
  addMoreButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#fff',
    letterSpacing: -0.1,
  },
  itemsPreview: {
    paddingHorizontal: 20,
  },
  itemsPreviewContent: {
    gap: 10,
    paddingRight: 20,
  },
  itemPreviewCard: {
    width: 70,
    alignItems: 'center',
  },
  itemPreviewImage: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 6,
  },
  itemPreviewPlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  itemPreviewName: {
    fontSize: 11,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    width: 70,
  },
  // Tag styles
  tagMarker: {
    position: 'absolute',
    transform: [{ translateX: -10 }, { translateY: -10 }],
  },
  tagMarkerSelected: {
    zIndex: 10,
  },
  tagDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0095f6',
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  tagInfo: {
    position: 'absolute',
    top: 25,
    left: 0,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    minWidth: 120,
    maxWidth: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  tagName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  tagBrand: {
    fontSize: 11,
    color: '#8e8e8e',
  },
  tagDeleteButton: {
    position: 'absolute',
    top: -8,
    right: -8,
  },
  // Items summary
  itemsSummary: {
    marginBottom: 16,
    paddingTop: 16,
    borderTopWidth: 0.5,
    borderTopColor: '#dbdbdb',
  },
  itemsSummaryHeader: {
    marginBottom: 12,
  },
  itemsSummaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  itemsSummaryList: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  itemsSummaryCard: {
    width: 80,
    marginRight: 12,
    alignItems: 'center',
  },
  itemsSummaryImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    marginBottom: 8,
  },
  itemsSummaryPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemsSummaryName: {
    fontSize: 11,
    color: '#000',
    textAlign: 'center',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    minHeight: 250,
    width: '100%',
  },
  modalBody: {
    flex: 1,
  },
  modalBodyContent: {
    paddingBottom: 20,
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
  addModeSelection: {
    padding: 16,
    gap: 12,
  },
  addModeButton: {
    flexDirection: 'column',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fafafa',
    borderRadius: 12,
    gap: 12,
  },
  addModeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  addModeDescription: {
    fontSize: 13,
    color: '#8e8e8e',
  },
  addFormKeyboardView: {
    maxHeight: 500,
  },
  addForm: {
    padding: 16,
  },
  addFormContent: {
    paddingBottom: 200,
  },
  formGroup: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    backgroundColor: '#fafafa',
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fafafa',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#dbdbdb',
  },
  categoryChipActive: {
    backgroundColor: '#0095f6',
    borderColor: '#0095f6',
  },
  categoryChipText: {
    fontSize: 13,
    color: '#000',
  },
  categoryChipTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  imagePickerButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    borderWidth: 1,
    borderColor: '#dbdbdb',
    borderStyle: 'dashed',
    borderRadius: 12,
    backgroundColor: '#fafafa',
    marginBottom: 16,
    minHeight: 120,
  },
  imagePickerPreview: {
    width: '100%',
    height: 120,
    borderRadius: 8,
  },
  imagePickerText: {
    fontSize: 14,
    color: '#8e8e8e',
    marginTop: 8,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dbdbdb',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  submitButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#0095f6',
  },
  submitButtonDisabled: {
    backgroundColor: '#dbdbdb',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  // Library view
  libraryView: {
    minHeight: 300,
    maxHeight: 500,
  },
  libraryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  libraryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  libraryScroll: {
    flex: 1,
  },
  libraryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  libraryItemCard: {
    width: '30%',
    backgroundColor: '#fafafa',
    borderRadius: 12,
    overflow: 'hidden',
  },
  libraryItemImage: {
    width: '100%',
    height: 100,
    backgroundColor: '#dbdbdb',
  },
  libraryItemInfo: {
    padding: 8,
  },
  libraryItemName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  libraryItemBrand: {
    fontSize: 11,
    color: '#8e8e8e',
  },
  emptyLibrary: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
  },
  emptyLibraryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginTop: 16,
  },
  emptyLibrarySubtext: {
    fontSize: 13,
    color: '#8e8e8e',
    marginTop: 8,
  },
  destinationWrapper: {
    marginTop: 0,
    marginBottom: 24,
  },
  destinationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  destinationHeaderLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e8e8e8',
  },
  destinationHeaderText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B6B6B',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  destinationGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  destinationCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e8e8e8',
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  destinationCardActive: {
    borderColor: '#1A1A1A',
    borderWidth: 2,
  },
  destinationCardContent: {
    padding: 20,
    alignItems: 'center',
    position: 'relative',
  },
  destinationCardContentActive: {
    backgroundColor: '#1A1A1A',
  },
  destinationIconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  destinationIconWrapperActive: {
    backgroundColor: '#fff',
  },
  destinationIconGrid: {
    width: 32,
    height: 32,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  destinationIconGridActive: {
    opacity: 1,
  },
  gridDot: {
    width: 12,
    height: 12,
    borderRadius: 2,
    backgroundColor: '#d0d0d0',
  },
  gridDotActive: {
    backgroundColor: '#1A1A1A',
  },
  destinationIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#d0d0d0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  destinationIconCircleActive: {
    borderColor: '#1A1A1A',
  },
  circleInner: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#d0d0d0',
  },
  circleInnerActive: {
    backgroundColor: '#1A1A1A',
  },
  destinationCardLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
    letterSpacing: -0.2,
  },
  destinationCardLabelActive: {
    color: '#fff',
  },
  destinationIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1A1A1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  destinationIndicatorDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#fff',
  },
  // Success animation styles
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ripple: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  successIconContainer: {
    marginBottom: 20,
    zIndex: 1,
  },
  successText: {
    fontSize: 20,
    fontWeight: '500',
    color: '#fff',
    letterSpacing: -0.5,
  },
  // Camera styles
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraContainerFullScreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  cameraSafeArea: {
    flex: 1,
  },
  cameraHeader: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 20,
  },
  camera: {
    flex: 1,
  },
  cameraFullScreen: {
    width: '100%',
    height: '100%',
  },
  containerFullScreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  cameraTopControls: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  cameraTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 20,
  },
  cameraTopRightControls: {
    flexDirection: 'row',
    gap: 20,
  },
  cameraControlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraBottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  cameraBottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingTop: 30,
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
  },
  cameraLibraryButton: {
    width: 50,
    height: 50,
    borderRadius: 8,
    overflow: 'hidden',
  },
  cameraLibraryPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 8,
  },
  cameraCaptureContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraCaptureOuter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  cameraCaptureInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
    marginTop: 24,
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginBottom: 32,
  },
  permissionButton: {
    backgroundColor: '#fff',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 24,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  loadingText: {
    color: '#fff',
    textAlign: 'center',
    marginTop: 50,
  },
});

