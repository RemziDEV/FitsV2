import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { db, Collection } from '../lib/database';
import { Post, RealPost, DigitalPost } from '../types/post';
import PostDetailScreen from './PostDetailScreen';
import { colors, typography, spacing, borderRadius, shadows } from '../lib/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface CollectionsScreenProps {
  onClose?: () => void;
}

export default function CollectionsScreen({ onClose }: CollectionsScreenProps) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);
  const [collectionPosts, setCollectionPosts] = useState<Post[]>([]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDescription, setNewCollectionDescription] = useState('');

  useEffect(() => {
    loadCollections();
  }, []);

  useEffect(() => {
    if (selectedCollection) {
      loadCollectionPosts(selectedCollection.id);
    }
  }, [selectedCollection]);

  const loadCollections = async () => {
    const userCollections = await db.getCollections();
    setCollections(userCollections);
  };

  const loadCollectionPosts = async (collectionId: string) => {
    const collection = collections.find(c => c.id === collectionId);
    if (collection) {
      const allPosts = await db.getPosts();
      const posts = allPosts.filter(p => collection.postIds.includes(p.id));
      setCollectionPosts(posts);
    }
  };

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim()) {
      Alert.alert('Error', 'Please enter a collection name');
      return;
    }

    try {
      await db.createCollection(newCollectionName, newCollectionDescription);
      setNewCollectionName('');
      setNewCollectionDescription('');
      setShowCreateModal(false);
      await loadCollections();
    } catch (error) {
      console.error('Error creating collection:', error);
      Alert.alert('Error', 'Failed to create collection');
    }
  };

  const handleDeleteCollection = async (collectionId: string) => {
    Alert.alert(
      'Delete Collection',
      'Are you sure you want to delete this collection? Posts will not be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await db.deleteCollection(collectionId);
            if (selectedCollection?.id === collectionId) {
              setSelectedCollection(null);
              setCollectionPosts([]);
            }
            await loadCollections();
          },
        },
      ]
    );
  };

  if (selectedCollection) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => {
              setSelectedCollection(null);
              setCollectionPosts([]);
            }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {selectedCollection.name}
            </Text>
            {selectedCollection.description && (
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {selectedCollection.description}
              </Text>
            )}
          </View>
          <TouchableOpacity
            onPress={() => handleDeleteCollection(selectedCollection.id)}
            style={styles.headerButton}
          >
            <Ionicons name="trash-outline" size={22} color={colors.error} />
          </TouchableOpacity>
        </View>

        {/* Posts Grid */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {collectionPosts.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="images-outline" size={64} color={colors.textTertiary} />
              <Text style={styles.emptyStateText}>No posts in this collection</Text>
              <Text style={styles.emptyStateSubtext}>
                Save posts to organize them here
              </Text>
            </View>
          ) : (
            <View style={styles.postsGrid}>
              {collectionPosts.map((post) => {
                const imageUrl = post.type === 'real' 
                  ? (post as RealPost).imageUrl 
                  : (post as DigitalPost).outfitImageUrl;
                return (
                  <TouchableOpacity
                    key={post.id}
                    style={styles.postThumbnail}
                    onPress={() => setSelectedPost(post)}
                    activeOpacity={0.8}
                  >
                    <ExpoImage
                      source={{ uri: imageUrl }}
                      style={styles.thumbnailImage}
                      contentFit="cover"
                    />
                    {post.type === 'digital' && (
                      <View style={styles.digitalBadge}>
                        <Ionicons name="grid" size={12} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </ScrollView>

        {/* Post Detail Modal */}
        {selectedPost && (
          <PostDetailScreen
            post={selectedPost}
            isVisible={!!selectedPost}
            onClose={() => setSelectedPost(null)}
          />
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>Collections</Text>
        <TouchableOpacity
          onPress={() => setShowCreateModal(true)}
          style={styles.headerButton}
        >
          <Ionicons name="add" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Collections Grid */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {collections.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="folder-outline" size={64} color={colors.textTertiary} />
            <Text style={styles.emptyStateText}>No collections yet</Text>
            <Text style={styles.emptyStateSubtext}>
              Create collections to organize your saved posts
            </Text>
            <TouchableOpacity
              style={styles.createFirstButton}
              onPress={() => setShowCreateModal(true)}
            >
              <Text style={styles.createFirstButtonText}>Create Collection</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.collectionsGrid}>
            {collections.map((collection) => (
              <TouchableOpacity
                key={collection.id}
                style={styles.collectionCard}
                onPress={() => setSelectedCollection(collection)}
                activeOpacity={0.8}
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
                      <Ionicons name="images-outline" size={32} color={colors.textTertiary} />
                    </View>
                  )}
                  <View style={styles.collectionOverlay}>
                    <Text style={styles.collectionName} numberOfLines={2}>
                      {collection.name}
                    </Text>
                    <Text style={styles.collectionCount}>
                      {collection.postIds.length} {collection.postIds.length === 1 ? 'post' : 'posts'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Create Collection Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Collection</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowCreateModal(false);
                  setNewCollectionName('');
                  setNewCollectionDescription('');
                }}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.modalInput}
              placeholder="Collection name"
              placeholderTextColor={colors.textTertiary}
              value={newCollectionName}
              onChangeText={setNewCollectionName}
              autoFocus
            />
            <TextInput
              style={[styles.modalInput, styles.modalInputDescription]}
              placeholder="Description (optional)"
              placeholderTextColor={colors.textTertiary}
              value={newCollectionDescription}
              onChangeText={setNewCollectionDescription}
              multiline
              numberOfLines={3}
            />
            <TouchableOpacity
              style={styles.modalCreateButton}
              onPress={handleCreateCollection}
            >
              <Text style={styles.modalCreateButtonText}>Create</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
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
  backButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: spacing.md,
  },
  headerTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  headerButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing['5xl'],
    paddingHorizontal: spacing.xl,
  },
  emptyStateText: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  emptyStateSubtext: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  createFirstButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.md,
  },
  createFirstButtonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textInverse,
  },
  collectionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  collectionCard: {
    width: (SCREEN_WIDTH - spacing.md * 3) / 2,
    aspectRatio: 0.75,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.md,
  },
  collectionCover: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  collectionCoverImage: {
    width: '100%',
    height: '100%',
  },
  collectionCoverPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.divider,
    justifyContent: 'center',
    alignItems: 'center',
  },
  collectionOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  collectionName: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textInverse,
    marginBottom: spacing.xs,
  },
  collectionCount: {
    fontSize: typography.fontSize.sm,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  postThumbnail: {
    width: (SCREEN_WIDTH - spacing.md * 2 - spacing.xs * 2) / 3,
    height: (SCREEN_WIDTH - spacing.md * 2 - spacing.xs * 2) / 3,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  digitalBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalKeyboardView: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
    paddingBottom: spacing['2xl'],
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: typography.fontSize.base,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  modalInputDescription: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalCreateButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
    ...shadows.md,
  },
  modalCreateButtonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textInverse,
  },
});
