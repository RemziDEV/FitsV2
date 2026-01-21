import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Alert,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { Post, Comment } from '../../types/post';
import { db } from '../../lib/database';
import { format } from 'date-fns';
import { da } from 'date-fns/locale/da';
import { colors, typography, spacing, borderRadius, shadows } from '../../lib/theme';

interface CommentsModalProps {
  isVisible: boolean;
  post: Post;
  onClose: () => void;
  onCommentAdded?: () => void;
}

export default function CommentsModal({
  isVisible,
  post,
  onClose,
  onCommentAdded,
}: CommentsModalProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUsername, setCurrentUsername] = useState<string>('');
  const [currentUserAvatar, setCurrentUserAvatar] = useState<string | undefined>(undefined);
  const [isFocused, setIsFocused] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);
  const focusAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isVisible) {
      loadComments();
      loadCurrentUser();
    }
  }, [isVisible, post.id]);

  useEffect(() => {
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        const height = e.endCoordinates.height;
        setKeyboardHeight(height);
        // Scroll to input when keyboard appears
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, Platform.OS === 'ios' ? 250 : 100);
      }
    );

    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);

  const loadCurrentUser = async () => {
    const user = await db.getUser();
    if (user) {
      setCurrentUserId(user.id);
      setCurrentUsername(user.username);
      setCurrentUserAvatar(user.avatar);
    }
  };

  const loadComments = async () => {
    const postComments = await db.getComments(post.id);
    setComments(postComments);
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !currentUserId) return;

    const newComment: Comment = {
      id: `comment-${Date.now()}-${Math.random()}`,
      postId: post.id,
      userId: currentUserId,
      username: currentUsername,
      userAvatar: currentUserAvatar,
      text: commentText.trim(),
      createdAt: new Date(),
    };

    await db.addComment(newComment);
    setCommentText('');
    inputRef.current?.blur();
    setIsFocused(false);
    await loadComments();
    
    if (onCommentAdded) {
      onCommentAdded();
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
    Animated.spring(focusAnimation, {
      toValue: 1,
      useNativeDriver: false,
      tension: 300,
      friction: 30,
    }).start();
    // Scroll to bottom when input is focused
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 300);
  };

  const handleBlur = () => {
    setIsFocused(false);
    Animated.spring(focusAnimation, {
      toValue: 0,
      useNativeDriver: false,
      tension: 300,
      friction: 30,
    }).start();
  };

  const characterCount = commentText.length;
  const maxCharacters = 500;

  const handleDeleteComment = async (commentId: string) => {
    Alert.alert(
      'Delete Comment',
      'Are you sure you want to delete this comment?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await db.deleteComment(commentId, post.id);
            await loadComments();
            
            if (onCommentAdded) {
              onCommentAdded();
            }
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Comments</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Comments List */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.commentsList}
          contentContainerStyle={[
            styles.commentsContent,
            { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 120 : spacing.xl },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          onContentSizeChange={() => {
            if (isFocused) {
              setTimeout(() => {
                scrollViewRef.current?.scrollToEnd({ animated: true });
              }, 100);
            }
          }}
        >
          {comments.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="chatbubble-outline" size={48} color={colors.textTertiary} />
              <Text style={styles.emptyStateText}>No comments yet</Text>
              <Text style={styles.emptyStateSubtext}>
                Be the first to comment on this post
              </Text>
            </View>
          ) : (
            comments.map((comment) => (
              <View key={comment.id} style={styles.commentItem}>
                {comment.userAvatar ? (
                  <ExpoImage
                    source={{ uri: comment.userAvatar }}
                    style={styles.commentAvatar}
                  />
                ) : (
                  <View style={styles.commentAvatarPlaceholder}>
                    <Ionicons name="person" size={18} color={colors.textSecondary} />
                  </View>
                )}
                <View style={styles.commentContent}>
                  <View style={styles.commentHeader}>
                    <Text style={styles.commentUsername}>{comment.username}</Text>
                    <Text style={styles.commentTime}>
                      {format(comment.createdAt, 'd. MMM', { locale: da })}
                    </Text>
                  </View>
                  <Text style={styles.commentText}>{comment.text}</Text>
                </View>
                {comment.userId === currentUserId && (
                  <TouchableOpacity
                    onPress={() => handleDeleteComment(comment.id)}
                    style={styles.deleteButton}
                    activeOpacity={0.6}
                  >
                    <Ionicons name="ellipsis-horizontal" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}
        </ScrollView>

        {/* Comment Input - Fixed at bottom */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? -50 : 0}
          style={styles.keyboardView}
        >
          <View style={styles.inputWrapper}>
            <Animated.View
              style={[
                styles.inputContainer,
                {
                  borderColor: focusAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [colors.border, colors.primary],
                  }),
                  shadowOpacity: focusAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.05, 0.15],
                  }),
                },
              ]}
            >
              <View style={styles.inputContent}>
                {currentUserAvatar ? (
                  <ExpoImage
                    source={{ uri: currentUserAvatar }}
                    style={styles.inputAvatar}
                  />
                ) : (
                  <View style={styles.inputAvatarPlaceholder}>
                    <Ionicons name="person" size={18} color={colors.textSecondary} />
                  </View>
                )}
                
                <View style={styles.inputFieldWrapper}>
                  <TextInput
                    ref={inputRef}
                    style={styles.input}
                    placeholder="Write a comment..."
                    placeholderTextColor={colors.textTertiary}
                    value={commentText}
                    onChangeText={setCommentText}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    multiline
                    maxLength={maxCharacters}
                    textAlignVertical="top"
                  />
                  
                  {characterCount > 0 && (
                    <View style={styles.characterCountContainer}>
                      <Text
                        style={[
                          styles.characterCount,
                          characterCount > maxCharacters * 0.9 && styles.characterCountWarning,
                        ]}
                      >
                        {characterCount}/{maxCharacters}
                      </Text>
                    </View>
                  )}
                </View>

                <TouchableOpacity
                  onPress={handleAddComment}
                  disabled={!commentText.trim()}
                  style={styles.sendButtonContainer}
                  activeOpacity={0.7}
                >
                  {commentText.trim() ? (
                    <LinearGradient
                      colors={[colors.primary, colors.primaryDark]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.sendButtonGradient}
                    >
                      <Ionicons name="send" size={18} color={colors.textInverse} />
                    </LinearGradient>
                  ) : (
                    <View style={styles.sendButtonDisabled}>
                      <Ionicons name="send" size={18} color={colors.textTertiary} />
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </Animated.View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
  },
  closeButton: {
    position: 'absolute',
    right: spacing.md,
    padding: spacing.xs,
  },
  commentsList: {
    flex: 1,
    flexGrow: 1,
  },
  commentsContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing['5xl'],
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
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: spacing.xl,
    alignItems: 'flex-start',
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  commentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  commentAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.divider,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  commentContent: {
    flex: 1,
    paddingTop: spacing.xs / 2,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },
  commentUsername: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  commentText: {
    fontSize: typography.fontSize.base,
    color: colors.textPrimary,
    lineHeight: typography.fontSize.base * typography.lineHeight.relaxed,
    letterSpacing: -0.1,
  },
  commentTime: {
    fontSize: typography.fontSize.xs,
    color: colors.textTertiary,
    fontWeight: typography.fontWeight.regular,
  },
  deleteButton: {
    padding: spacing.xs,
    marginLeft: spacing.xs,
    marginTop: spacing.xs / 2,
  },
  keyboardView: {
    backgroundColor: colors.background,
  },
  inputWrapper: {
    backgroundColor: colors.background,
    paddingTop: spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? spacing.md : spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  inputContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1.5,
    marginHorizontal: spacing.md,
    ...shadows.md,
  },
  inputContent: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  inputAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  inputAvatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.divider,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  inputFieldWrapper: {
    flex: 1,
    minHeight: 36,
  },
  input: {
    fontSize: typography.fontSize.base,
    color: colors.textPrimary,
    lineHeight: typography.fontSize.base * typography.lineHeight.normal,
    paddingVertical: spacing.xs,
    paddingHorizontal: 0,
    minHeight: 36,
    maxHeight: 120,
  },
  characterCountContainer: {
    marginTop: spacing.xs / 2,
    alignItems: 'flex-end',
  },
  characterCount: {
    fontSize: typography.fontSize.xs,
    color: colors.textTertiary,
    fontWeight: typography.fontWeight.medium,
  },
  characterCountWarning: {
    color: colors.warning,
  },
  sendButtonContainer: {
    marginLeft: spacing.xs,
    marginBottom: spacing.xs / 2,
  },
  sendButtonGradient: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  sendButtonDisabled: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.divider,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
