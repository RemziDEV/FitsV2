import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Modal,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { Post, DigitalPost, RealPost } from '../types/post';
import { db } from '../lib/database';
import { format } from 'date-fns';
import { da } from 'date-fns/locale/da';
import PostOptionsModal from '../components/modals/PostOptionsModal';
import CommentsModal from '../components/modals/CommentsModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface PostDetailScreenProps {
  post: Post;
  isVisible: boolean;
  onClose: () => void;
  onLike?: (postId: string) => void;
}

export default function PostDetailScreen({
  post,
  isVisible,
  onClose,
  onLike,
}: PostDetailScreenProps) {
  const [currentPost, setCurrentPost] = useState(post);
  const [isLiked, setIsLiked] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [isOwnPost, setIsOwnPost] = useState(false);

  useEffect(() => {
    checkOwnership();
    checkLikedStatus();
  }, []);

  const checkOwnership = async () => {
    const user = await db.getUser();
    setIsOwnPost(user?.id === currentPost.userId);
  };

  const checkLikedStatus = async () => {
    const user = await db.getUser();
    const userId = user?.id || 'current-user';
    setIsLiked(currentPost.likedBy.includes(userId));
  };

  const handleLike = async () => {
    const user = await db.getUser();
    const userId = user?.id || 'current-user';
    const newLiked = !isLiked;

    setIsLiked(newLiked);
    setCurrentPost({
      ...currentPost,
      likes: newLiked ? currentPost.likes + 1 : currentPost.likes - 1,
      likedBy: newLiked
        ? [...currentPost.likedBy, userId]
        : currentPost.likedBy.filter(id => id !== userId),
    });

    // Update in database
    await db.updatePost(currentPost.id, {
      likes: newLiked ? currentPost.likes + 1 : currentPost.likes - 1,
      likedBy: newLiked
        ? [...currentPost.likedBy, userId]
        : currentPost.likedBy.filter(id => id !== userId),
    });

    if (onLike) {
      onLike(currentPost.id);
    }
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.container} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Post</Text>
          <TouchableOpacity onPress={() => setShowOptions(true)} style={styles.headerButton}>
            <Ionicons name="ellipsis-horizontal" size={24} color="#000" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* User Info */}
          <View style={styles.userInfo}>
            {currentPost.userAvatar ? (
              <ExpoImage
                source={{ uri: currentPost.userAvatar }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={20} color="#8e8e8e" />
              </View>
            )}
            <View style={styles.userText}>
              <Text style={styles.username}>{currentPost.username}</Text>
              <Text style={styles.date}>
                {format(currentPost.createdAt, 'd. MMM yyyy', { locale: da })}
              </Text>
            </View>
          </View>

          {/* Post Image */}
          {currentPost.type === 'real' ? (
            <ExpoImage
              source={{ uri: (currentPost as RealPost).imageUrl }}
              style={styles.postImage}
              contentFit="cover"
            />
          ) : (
            <ExpoImage
              source={{ uri: (currentPost as DigitalPost).outfitImageUrl }}
              style={styles.postImage}
              contentFit="cover"
            />
          )}

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleLike}
            >
              <Ionicons
                name={isLiked ? 'heart' : 'heart-outline'}
                size={28}
                color={isLiked ? '#ff3040' : '#000'}
              />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => setShowComments(true)}
            >
              <Ionicons name="chatbubble-outline" size={28} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="bookmark-outline" size={28} color="#000" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, styles.shareButton]}>
              <Ionicons name="share-outline" size={28} color="#000" />
            </TouchableOpacity>
          </View>

          {/* Likes & Info */}
          <View style={styles.postInfo}>
            <Text style={styles.likes}>
              {currentPost.likes} {currentPost.likes === 1 ? 'like' : 'likes'}
            </Text>
            {currentPost.caption && (
              <View style={styles.captionContainer}>
                <Text style={styles.caption}>
                  <Text style={styles.captionUsername}>
                    {currentPost.username}{' '}
                  </Text>
                  {currentPost.caption}
                </Text>
              </View>
            )}
            {currentPost.comments > 0 && (
              <TouchableOpacity onPress={() => setShowComments(true)}>
                <Text style={styles.viewComments}>
                  View all {currentPost.comments} comments
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Items */}
          {currentPost.items && currentPost.items.length > 0 && (
            <View style={styles.itemsSection}>
              <Text style={styles.itemsTitle}>Items in this outfit</Text>
              {currentPost.items.map((item) => (
                <TouchableOpacity key={item.id} style={styles.itemCard}>
                  {item.imageUrl ? (
                    <ExpoImage
                      source={{ uri: item.imageUrl }}
                      style={styles.itemImage}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={styles.itemImagePlaceholder}>
                      <Ionicons name="image-outline" size={24} color="#8e8e8e" />
                    </View>
                  )}
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>
                      {item.name || 'Unnamed item'}
                    </Text>
                    {item.brand && (
                      <Text style={styles.itemBrand}>{item.brand}</Text>
                    )}
                    {item.price && (
                      <Text style={styles.itemPrice}>
                        {item.price.toLocaleString('da-DK')} kr
                      </Text>
                    )}
                  </View>
                  {item.affiliateLink && (
                    <TouchableOpacity 
                      style={styles.buyButton}
                      onPress={() => {
                        if (item.affiliateLink) {
                          Linking.openURL(item.affiliateLink).catch(err => {
                            Alert.alert('Error', 'Could not open link');
                          });
                        }
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="cart" size={16} color="#fff" />
                      <Text style={styles.buyButtonText}>Buy</Text>
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Comments Modal */}
        <CommentsModal
          isVisible={showComments}
          post={currentPost}
          onClose={() => setShowComments(false)}
          onCommentAdded={async () => {
            const updatedPost = (await db.getPosts()).find(p => p.id === currentPost.id);
            if (updatedPost) {
              setCurrentPost(updatedPost);
            }
          }}
        />
        {/* Post Options Modal */}
        <PostOptionsModal
          isVisible={showOptions}
          post={currentPost}
          isOwnPost={isOwnPost}
          onClose={() => setShowOptions(false)}
          onDelete={async (postId) => {
            await db.deletePost(postId);
            setShowOptions(false);
            onClose();
          }}
          onReport={(postId) => {
            // Report handled in modal
          }}
          onBlock={async (userId) => {
            await db.blockUser(userId);
            setShowOptions(false);
            onClose();
          }}
        />
      </SafeAreaView>
    </Modal>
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
  closeButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    flex: 1,
    textAlign: 'center',
  },
  headerButton: {
    width: 36,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  userText: {
    flex: 1,
  },
  username: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  date: {
    fontSize: 12,
    color: '#8e8e8e',
    marginTop: 2,
  },
  postImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
    backgroundColor: '#fafafa',
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 16,
  },
  actionButton: {
    padding: 4,
  },
  shareButton: {
    marginLeft: 'auto',
  },
  postInfo: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  likes: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  captionContainer: {
    marginBottom: 8,
  },
  caption: {
    fontSize: 14,
    color: '#262626',
    lineHeight: 20,
  },
  captionUsername: {
    fontWeight: '600',
    color: '#000',
  },
  viewComments: {
    fontSize: 14,
    color: '#8e8e8e',
    marginTop: 4,
  },
  itemsSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
    borderTopWidth: 0.5,
    borderTopColor: '#dbdbdb',
  },
  itemsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fafafa',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: '#f0f0f0',
  },
  itemImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  itemBrand: {
    fontSize: 12,
    color: '#8e8e8e',
    marginBottom: 2,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  buyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#000',
    justifyContent: 'center',
    minWidth: 80,
  },
  buyButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

