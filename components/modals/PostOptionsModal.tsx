import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Post } from '../../types/post';
import { db } from '../../lib/database';

interface PostOptionsModalProps {
  isVisible: boolean;
  post: Post;
  isOwnPost: boolean;
  onClose: () => void;
  onDelete?: (postId: string) => void;
  onEdit?: (post: Post) => void;
  onReport?: (postId: string) => void;
  onBlock?: (userId: string) => void;
}

const REPORT_REASONS = [
  'Spam',
  'Nudity or sexual content',
  'Hate speech or symbols',
  'Violence or dangerous organizations',
  'Bullying or harassment',
  'Intellectual property violation',
  'False information',
  'Something else',
];

export default function PostOptionsModal({
  isVisible,
  post,
  isOwnPost,
  onClose,
  onDelete,
  onEdit,
  onReport,
  onBlock,
}: PostOptionsModalProps) {
  const [showReportReasons, setShowReportReasons] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDelete = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      await db.deletePost(post.id);
      if (onDelete) {
        onDelete(post.id);
      }
      Alert.alert('Deleted', 'Your post has been deleted.');
      onClose();
    } catch (error) {
      Alert.alert('Error', 'Failed to delete post.');
    }
  };

  const handleReport = (reason: string) => {
    const user = db.getUser();
    user.then(async (currentUser) => {
      if (currentUser) {
        await db.reportPost(post.id, reason, currentUser.id);
        Alert.alert(
          'Reported',
          'Thank you for reporting. We will review this post.',
          [{ text: 'OK', onPress: onClose }]
        );
        if (onReport) {
          onReport(post.id);
        }
      }
    });
  };

  const handleBlock = async () => {
    Alert.alert(
      'Block User',
      `Are you sure you want to block ${post.username}? You won't see their posts anymore.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            await db.blockUser(post.userId);
            Alert.alert('Blocked', `${post.username} has been blocked.`);
            if (onBlock) {
              onBlock(post.userId);
            }
            onClose();
          },
        },
      ]
    );
  };

  const handleEditPrivacy = async () => {
    const currentPrivacy = (post as any).privacy || 'public';
    const newPrivacy = currentPrivacy === 'public' ? 'friends' : 'public';
    
    await db.updatePost(post.id, { privacy: newPrivacy });
    Alert.alert(
      'Privacy Updated',
      `Your post is now ${newPrivacy === 'public' ? 'public' : 'visible to friends only'}.`
    );
    onClose();
  };

  if (showReportReasons) {
    return (
      <Modal
        visible={isVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <SafeAreaView style={styles.modalOverlay} edges={['bottom']}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowReportReasons(false)}>
                <Ionicons name="arrow-back" size={24} color="#000" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Why are you reporting this?</Text>
              <View style={{ width: 24 }} />
            </View>
            <ScrollView style={styles.reasonsList}>
              {REPORT_REASONS.map((reason, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.reasonItem}
                  onPress={() => handleReport(reason)}
                >
                  <Text style={styles.reasonText}>{reason}</Text>
                  <Ionicons name="chevron-forward" size={20} color="#8e8e8e" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </SafeAreaView>
      </Modal>
    );
  }

  if (showDeleteConfirm) {
    return (
      <Modal
        visible={isVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmContent}>
            <Text style={styles.confirmTitle}>Delete Post?</Text>
            <Text style={styles.confirmText}>
              Are you sure you want to delete this post? This action cannot be undone.
            </Text>
            <View style={styles.confirmButtons}>
              <TouchableOpacity
                style={[styles.confirmButton, styles.cancelButton]}
                onPress={() => setShowDeleteConfirm(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, styles.deleteButton]}
                onPress={confirmDelete}
              >
                <Text style={styles.deleteButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.modalOverlay} edges={['bottom']}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={onClose}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Options</Text>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.optionsList}>
              {isOwnPost ? (
                <>
                  <TouchableOpacity
                    style={styles.optionItem}
                    onPress={handleEditPrivacy}
                  >
                    <Ionicons name="lock-closed-outline" size={24} color="#000" />
                    <Text style={styles.optionText}>
                      {(post as any).privacy === 'friends'
                        ? 'Make Public'
                        : 'Make Private (Friends Only)'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.optionItem}
                    onPress={() => {
                      if (onEdit) {
                        onEdit(post);
                      }
                      onClose();
                    }}
                  >
                    <Ionicons name="create-outline" size={24} color="#000" />
                    <Text style={styles.optionText}>Edit Post</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.optionItem, styles.dangerOption]}
                    onPress={handleDelete}
                  >
                    <Ionicons name="trash-outline" size={24} color="#ff3b30" />
                    <Text style={[styles.optionText, styles.dangerText]}>
                      Delete Post
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <TouchableOpacity
                    style={styles.optionItem}
                    onPress={() => setShowReportReasons(true)}
                  >
                    <Ionicons name="flag-outline" size={24} color="#000" />
                    <Text style={styles.optionText}>Report</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.optionItem, styles.dangerOption]}
                    onPress={handleBlock}
                  >
                    <Ionicons name="ban-outline" size={24} color="#ff3b30" />
                    <Text style={[styles.optionText, styles.dangerText]}>
                      Block {post.username}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.optionItem}
                    onPress={async () => {
                      const isFollowing = await db.isFollowing(post.userId);
                      if (isFollowing) {
                        await db.removeFollow(post.userId);
                        Alert.alert('Unfollowed', `You unfollowed ${post.username}`);
                      } else {
                        await db.addFollow(post.userId);
                        Alert.alert('Following', `You are now following ${post.username}`);
                      }
                      onClose();
                    }}
                  >
                    <Ionicons name="person-add-outline" size={24} color="#000" />
                    <Text style={styles.optionText}>
                      {db.isFollowing(post.userId).then(following =>
                        following ? 'Unfollow' : 'Follow'
                      )}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  optionsList: {
    paddingVertical: 8,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 16,
  },
  dangerOption: {
    borderTopWidth: 0.5,
    borderTopColor: '#dbdbdb',
    marginTop: 8,
  },
  optionText: {
    fontSize: 16,
    color: '#000',
    flex: 1,
  },
  dangerText: {
    color: '#ff3b30',
  },
  reasonsList: {
    paddingVertical: 8,
  },
  reasonItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#f0f0f0',
  },
  reasonText: {
    fontSize: 16,
    color: '#000',
  },
  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  confirmContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  confirmTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
    textAlign: 'center',
  },
  confirmText: {
    fontSize: 15,
    color: '#8e8e8e',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  deleteButton: {
    backgroundColor: '#ff3b30',
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});



