import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { db, Collection } from '../../lib/database';
import { Post } from '../../types/post';
import { colors, typography, spacing, borderRadius, shadows } from '../../lib/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SaveToCollectionModalProps {
  isVisible: boolean;
  post: Post;
  onClose: () => void;
  onSaved?: () => void;
}

export default function SaveToCollectionModal({
  isVisible,
  post,
  onClose,
  onSaved,
}: SaveToCollectionModalProps) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDescription, setNewCollectionDescription] = useState('');
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);

  useEffect(() => {
    if (isVisible) {
      loadCollections();
      loadSelectedCollections();
    }
  }, [isVisible, post.id]);

  const loadCollections = async () => {
    const userCollections = await db.getCollections();
    setCollections(userCollections);
  };

  const loadSelectedCollections = async () => {
    const postCollections = await db.getCollectionsForPost(post.id);
    setSelectedCollections(postCollections.map(c => c.id));
  };

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) {
      Alert.alert('Error', 'Please enter a collection name');
      return;
    }

    try {
      const imageUrl = post.type === 'real' 
        ? (post as any).imageUrl 
        : (post as any).outfitImageUrl;
      
      const newCollection = await db.createCollection(
        newCollectionName,
        newCollectionDescription,
        imageUrl
      );
      
      // Add post to new collection
      await db.addPostToCollection(newCollection.id, post.id);
      await db.savePost(post.id); // Also save to general saved posts
      
      setNewCollectionName('');
      setNewCollectionDescription('');
      setShowCreateForm(false);
      await loadCollections();
      await loadSelectedCollections();
      
      if (onSaved) {
        onSaved();
      }
    } catch (error) {
      console.error('Error creating collection:', error);
      Alert.alert('Error', 'Failed to create collection');
    }
  };

  const handleToggleCollection = async (collectionId: string) => {
    const isSelected = selectedCollections.includes(collectionId);
    
    if (isSelected) {
      await db.removePostFromCollection(collectionId, post.id);
      setSelectedCollections(selectedCollections.filter(id => id !== collectionId));
    } else {
      await db.addPostToCollection(collectionId, post.id);
      await db.savePost(post.id); // Also save to general saved posts
      setSelectedCollections([...selectedCollections, collectionId]);
    }
    
    if (onSaved) {
      onSaved();
    }
  };

  const handleSave = async () => {
    // If no collections selected, create a default one
    if (selectedCollections.length === 0 && collections.length === 0) {
      const imageUrl = post.type === 'real' 
        ? (post as any).imageUrl 
        : (post as any).outfitImageUrl;
      
      await db.createCollection('Saved', undefined, imageUrl);
      await db.addPostToCollection(
        (await db.getCollections())[0].id,
        post.id
      );
    }
    
    await db.savePost(post.id);
    if (onSaved) {
      onSaved();
    }
    onClose();
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Save to Collection</Text>
          <View style={styles.closeButton} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
          {/* Create New Collection */}
          {!showCreateForm ? (
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => setShowCreateForm(true)}
              activeOpacity={0.7}
            >
              <View style={styles.createButtonIcon}>
                <Ionicons name="add" size={24} color={colors.primary} />
              </View>
              <Text style={styles.createButtonText}>Create new collection</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.createForm}>
              <TextInput
                style={styles.createInput}
                placeholder="Collection name"
                placeholderTextColor={colors.textTertiary}
                value={newCollectionName}
                onChangeText={setNewCollectionName}
                autoFocus
              />
              <TextInput
                style={[styles.createInput, styles.createInputDescription]}
                placeholder="Description (optional)"
                placeholderTextColor={colors.textTertiary}
                value={newCollectionDescription}
                onChangeText={setNewCollectionDescription}
                multiline
                numberOfLines={2}
              />
              <View style={styles.createFormActions}>
                <TouchableOpacity
                  style={styles.createFormCancel}
                  onPress={() => {
                    setShowCreateForm(false);
                    setNewCollectionName('');
                    setNewCollectionDescription('');
                  }}
                >
                  <Text style={styles.createFormCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.createFormCreate}
                  onPress={handleCreateCollection}
                >
                  <Text style={styles.createFormCreateText}>Create</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Collections List */}
          <View style={styles.collectionsList}>
            <Text style={styles.collectionsListTitle}>Your Collections</Text>
            {collections.length === 0 ? (
              <View style={styles.emptyCollections}>
                <Ionicons name="folder-outline" size={48} color={colors.textTertiary} />
                <Text style={styles.emptyCollectionsText}>No collections yet</Text>
                <Text style={styles.emptyCollectionsSubtext}>
                  Create your first collection to organize saved posts
                </Text>
              </View>
            ) : (
              collections.map((collection) => {
                const isSelected = selectedCollections.includes(collection.id);
                return (
                  <TouchableOpacity
                    key={collection.id}
                    style={styles.collectionItem}
                    onPress={() => handleToggleCollection(collection.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.collectionCover}>
                      {collection.coverImageUrl ? (
                        <ExpoImage
                          source={{ uri: collection.coverImageUrl }}
                          style={styles.collectionCoverImage}
                          contentFit="cover"
                        />
                      ) : (
                        <View style={styles.collectionCoverPlaceholder}>
                          <Ionicons name="images-outline" size={24} color={colors.textTertiary} />
                        </View>
                      )}
                      {isSelected && (
                        <View style={styles.collectionSelectedOverlay}>
                          <View style={styles.collectionSelectedCheck}>
                            <Ionicons name="checkmark" size={20} color={colors.textInverse} />
                          </View>
                        </View>
                      )}
                    </View>
                    <View style={styles.collectionInfo}>
                      <Text style={styles.collectionName} numberOfLines={1}>
                        {collection.name}
                      </Text>
                      <Text style={styles.collectionCount}>
                        {collection.postIds.length} {collection.postIds.length === 1 ? 'post' : 'posts'}
                      </Text>
                    </View>
                    {isSelected && (
                      <View style={styles.collectionCheckIcon}>
                        <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </ScrollView>
        </KeyboardAvoidingView>

        {/* Save Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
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
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: 100,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    marginBottom: spacing.xl,
  },
  createButtonIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  createButtonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary,
  },
  createForm: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  createInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: typography.fontSize.base,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  createInputDescription: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  createFormActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  createFormCancel: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  createFormCancelText: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  createFormCreate: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
  },
  createFormCreateText: {
    fontSize: typography.fontSize.base,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.semibold,
  },
  collectionsList: {
    marginTop: spacing.md,
  },
  collectionsListTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  emptyCollections: {
    alignItems: 'center',
    paddingVertical: spacing['4xl'],
    paddingHorizontal: spacing.xl,
  },
  emptyCollectionsText: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  emptyCollectionsSubtext: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  collectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  collectionCover: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: colors.divider,
    marginRight: spacing.md,
    position: 'relative',
  },
  collectionCoverImage: {
    width: '100%',
    height: '100%',
  },
  collectionCoverPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.divider,
  },
  collectionSelectedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  collectionSelectedCheck: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  collectionInfo: {
    flex: 1,
  },
  collectionName: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  collectionCount: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  collectionCheckIcon: {
    marginLeft: spacing.sm,
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    ...shadows.md,
  },
  saveButtonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textInverse,
  },
});
