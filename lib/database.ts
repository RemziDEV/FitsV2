import AsyncStorage from '@react-native-async-storage/async-storage';
import { Post, OutfitItem, Comment, RealPost, DigitalPost } from '../types/post';
// Supabase is imported lazily to avoid bundling issues

// Database Keys
const DB_KEYS = {
  USER: '@farbora_user',
  POSTS: '@farbora_posts',
  ITEMS: '@farbora_items',
  ONBOARDING_COMPLETE: '@farbora_onboarding_complete',
  SETTINGS: '@farbora_settings',
  FOLLOWS: '@farbora_follows',
  STORIES: '@farbora_stories',
  SAVED_POSTS: '@farbora_saved_posts',
  NOTIFICATIONS: '@farbora_notifications',
  USERS: '@farbora_users', // Store all users for search
  USER_PREFERENCES: '@farbora_user_preferences',
  USER_BEHAVIOR: '@farbora_user_behavior',
  WARDROBE: '@farbora_wardrobe',
  COMMENTS: '@farbora_comments',
  COLLECTIONS: '@farbora_collections', // Pinterest-like collections/boards
  PREMIUM: '@farbora_premium',
};

// Premium Subscription Interface
export interface PremiumSubscription {
  isActive: boolean;
  tier: 'free' | 'pro' | 'premium';
  expiresAt?: Date;
  features: {
    unlimitedCollections: boolean;
    advancedAnalytics: boolean;
    prioritySupport: boolean;
    advancedAIFeatures: boolean;
    customThemes: boolean;
    earlyAccess: boolean;
    exportData: boolean;
  };
}

// User Data
export interface UserData {
  id: string;
  username: string;
  email?: string;
  avatar?: string;
  bio?: string;
  followers: number;
  following: number;
  posts: number;
  createdAt: Date;
  // Social login provider IDs for matching users
  appleId?: string;
  googleId?: string;
  premium?: PremiumSubscription;
}

// Notification Interface
export interface AppNotification {
  id: string;
  type: 'like' | 'comment' | 'follow';
  userId: string;
  username: string;
  userAvatar?: string;
  targetUserId: string;
  postId?: string;
  read: boolean;
  createdAt: Date;
}

// Database Interface
class Database {
  private syncingPosts = false; // Guard to prevent multiple simultaneous syncs
  // User
  async saveUser(user: UserData): Promise<void> {
    try {
      // Validate user data
      if (!user || !user.id || !user.username) {
        console.error('Invalid user data:', user);
        throw new Error('Invalid user data: missing id or username');
      }
      
      // Convert Date objects to ISO strings for storage
      const userToSave = {
        ...user,
        createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : user.createdAt,
      };
      
      // Save to local storage first (critical - must succeed)
      await AsyncStorage.setItem(DB_KEYS.USER, JSON.stringify(userToSave));
      console.log(`Saved user ${user.id} to local storage`);
      
      // Also save to users list for search
      await this.saveUserToUsersList(user);
      
      // Also sync to Supabase (async, don't wait - failure here shouldn't affect local storage)
      this.syncUserToSupabase(user).catch(err => {
        console.error('Error syncing user to Supabase (non-critical):', err);
      });
    } catch (error) {
      console.error('Error saving user:', error);
      throw error; // Re-throw to let caller handle
    }
  }
  
  // Sync user to Supabase
  private async syncUserToSupabase(user: UserData): Promise<void> {
    try {
      // Lazy load Supabase to avoid bundling issues
      const { supabase } = require('./supabase');
      
      // First, check if user exists by id or email/apple_id/google_id
      let existingUser = null;
      
      // Try to find by id first
      const { data: userById } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (userById) {
        existingUser = userById;
      } else if (user.email) {
        // Try to find by email
        const { data: userByEmail } = await supabase
          .from('users')
          .select('*')
          .eq('email', user.email)
          .single();
        
        if (userByEmail) {
          existingUser = userByEmail;
        }
      }
      
      // If user exists but has different id, update the existing user instead
      if (existingUser && existingUser.id !== user.id) {
        // Update existing user with new data
        const updateData: any = {
          username: user.username,
          avatar: user.avatar || existingUser.avatar,
          bio: user.bio || existingUser.bio,
          updated_at: new Date().toISOString(),
        };
        
        if (user.appleId) updateData.apple_id = user.appleId;
        if (user.googleId) updateData.google_id = user.googleId;
        if (user.followers !== undefined) updateData.followers = user.followers;
        if (user.following !== undefined) updateData.following = user.following;
        if (user.posts !== undefined) updateData.posts = user.posts;
        
        const { error: updateError } = await supabase
          .from('users')
          .update(updateData)
          .eq('id', existingUser.id);
        
        if (updateError) {
          console.error('Supabase user update error:', updateError);
        }
        return;
      }
      
      // Build user data object, only including fields that exist
      const userData: any = {
        id: user.id,
        username: user.username,
        avatar: user.avatar,
        bio: user.bio,
        created_at: user.createdAt instanceof Date ? user.createdAt.toISOString() : user.createdAt,
        updated_at: new Date().toISOString(),
      };
      
      // Only add email if it doesn't conflict (check first)
      if (user.email) {
        const { data: emailCheck } = await supabase
          .from('users')
          .select('id')
          .eq('email', user.email)
          .single();
        
        if (!emailCheck) {
          userData.email = user.email;
        }
      }
      
      // Add optional fields if they exist
      if (user.followers !== undefined) userData.followers = user.followers;
      if (user.following !== undefined) userData.following = user.following;
      if (user.posts !== undefined) userData.posts = user.posts;
      if (user.appleId) userData.apple_id = user.appleId;
      if (user.googleId) userData.google_id = user.googleId;
      
      const { error } = await supabase
        .from('users')
        .upsert(userData, {
          onConflict: 'id'
        });
      
      if (error) {
        // If error is about missing columns, log a helpful message
        if (error.message?.includes('column') && error.message?.includes('does not exist')) {
          console.warn('Supabase sync error - missing columns. Please run SUPABASE_ADD_COLUMNS.sql in Supabase SQL Editor:', error.message);
        } else if (error.code === '23505') {
          // Duplicate key - try to update instead
          console.warn('Duplicate key error, attempting update instead:', error.message);
          const { error: updateError } = await supabase
            .from('users')
            .update(userData)
            .eq('id', user.id);
          
          if (updateError) {
            console.error('Supabase user update error:', updateError);
          }
        } else {
          console.error('Supabase sync error:', error);
        }
      }
    } catch (error) {
      console.error('Error in syncUserToSupabase:', error);
    }
  }

  async getUser(): Promise<UserData | null> {
    const data = await AsyncStorage.getItem(DB_KEYS.USER);
    if (!data) {
      // Try to load from Supabase if available
      return await this.loadUserFromSupabase();
    }
    const user = JSON.parse(data);
    // Load premium subscription if available
    const premium = await this.getPremiumSubscription();
    if (premium) {
      user.premium = premium;
    }
    // Convert ISO string back to Date
    if (user.createdAt) {
      user.createdAt = new Date(user.createdAt);
    }
    return user;
  }
  
  // Load user from Supabase by provider ID
  private async loadUserFromSupabase(): Promise<UserData | null> {
    try {
      // This will be called when we have provider info but no local user
      // For now, return null - will be handled by login flow
      return null;
    } catch (error) {
      console.error('Error loading user from Supabase:', error);
      return null;
    }
  }
  
  // Find user by provider ID (for social login)
  async findUserByProviderId(provider: 'apple' | 'google', providerId: string): Promise<UserData | null> {
    // First check local storage
    const allUsers = await this.getAllUsers();
    const localUser = allUsers.find(u => 
      (provider === 'apple' && u.appleId === providerId) ||
      (provider === 'google' && u.googleId === providerId)
    );
    
    if (localUser) {
      return {
        ...localUser,
        createdAt: localUser.createdAt instanceof Date ? localUser.createdAt : new Date(localUser.createdAt),
      };
    }
    
    // Then check Supabase
    try {
      // Lazy load Supabase to avoid bundling issues
      const { supabase: supabaseClient } = require('./supabase');
      const providerKey = provider === 'apple' ? 'apple_id' : 'google_id';
      const { data, error } = await supabaseClient
        .from('users')
        .select('*')
        .eq(providerKey, providerId)
        .single();
      
      if (error || !data) {
        return null;
      }
      
      // Convert Supabase user to UserData format
      const userData: UserData = {
        id: data.id,
        username: data.username,
        email: data.email,
        avatar: data.avatar,
        bio: data.bio,
        followers: data.followers || 0,
        following: data.following || 0,
        posts: data.posts || 0,
        appleId: data.apple_id,
        googleId: data.google_id,
        createdAt: new Date(data.created_at),
      };
      
      // Save to local storage
      await AsyncStorage.setItem(DB_KEYS.USER, JSON.stringify({
        ...userData,
        createdAt: userData.createdAt.toISOString(),
      }));
      await this.saveUserToUsersList(userData);
      
      return userData;
    } catch (error) {
      console.error('Error finding user in Supabase:', error);
      return null;
    }
  }

  async updateUser(updates: Partial<UserData>): Promise<void> {
    const user = await this.getUser();
    if (user) {
      const updated = { ...user, ...updates };
      await this.saveUser(updated);
    }
  }

  // Posts
  async savePosts(posts: Post[]): Promise<void> {
    try {
      // Ensure posts is an array
      if (!Array.isArray(posts)) {
        console.error('savePosts called with non-array data:', posts);
        return;
      }
      
      // Convert Date objects to ISO strings
      const postsToSave = posts.map(post => ({
        ...post,
        createdAt: post.createdAt instanceof Date ? post.createdAt.toISOString() : post.createdAt,
      }));
      
      await AsyncStorage.setItem(DB_KEYS.POSTS, JSON.stringify(postsToSave));
      console.log(`Saved ${postsToSave.length} posts to local storage`);
    } catch (error) {
      console.error('Error saving posts:', error);
      throw error; // Re-throw to let caller handle
    }
  }

  async getPosts(): Promise<Post[]> {
    try {
      const data = await AsyncStorage.getItem(DB_KEYS.POSTS);
      let posts: Post[] = [];
      
      if (data) {
        try {
          posts = JSON.parse(data);
          // Ensure posts is an array
          if (!Array.isArray(posts)) {
            console.warn('Posts data is not an array, resetting to empty array');
            posts = [];
          } else {
            // Convert ISO strings back to Date objects and ensure savedBy, likedBy, and items exist
            posts = posts.map((post: any) => ({
              ...post,
              createdAt: post.createdAt ? new Date(post.createdAt) : new Date(),
              savedBy: post.savedBy || [],
              likedBy: post.likedBy || [],
              items: post.items || [], // Ensure items is always an array
            }));
          }
        } catch (parseError) {
          console.error('Error parsing posts data:', parseError);
          // If parsing fails, return empty array instead of crashing
          posts = [];
        }
      }
      
      return posts;
    } catch (error) {
      console.error('Error getting posts:', error);
      return [];
    }
  }
  
  // Sync posts from Supabase to local storage with retry logic
  async syncPostsFromSupabase(maxRetries: number = 3): Promise<void> {
    // Prevent multiple simultaneous syncs
    if (this.syncingPosts) {
      console.log('Sync already in progress, skipping...');
      return;
    }
    
    this.syncingPosts = true;
    let lastError: any = null;
    
    // IMPORTANT: Get existing local posts FIRST to preserve them if sync fails
    const existingLocalPosts = await this.getPosts();
    console.log(`Starting sync with ${existingLocalPosts.length} existing local posts`);
    
    // Retry logic
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const { supabase: supabaseClient } = require('./supabase');
        const user = await this.getUser();
        
        if (!user) {
          console.log('No user logged in, skipping sync');
          this.syncingPosts = false;
          return; // No user logged in, can't sync
        }
        
        // First, sync any local posts that haven't been synced yet
        // This ensures we don't lose posts when syncing
        const localPostsToSync = existingLocalPosts.filter(post => {
          // Try to sync posts that belong to current user
          return post.userId === user.id;
        });
        
        // Sync local posts to Supabase first (critical step)
        for (const post of localPostsToSync) {
          try {
            await this.syncPostToSupabase(post);
          } catch (syncErr) {
            console.warn(`Failed to sync local post ${post.id} to Supabase:`, syncErr);
            // Continue with other posts even if one fails
          }
        }
        
        // Fetch all posts from Supabase with timeout handling
        const postsPromise = supabaseClient
          .from('posts')
          .select('*')
          .order('created_at', { ascending: false });
        
        const { data: postsData, error: postsError } = await Promise.race([
          postsPromise,
          new Promise<any>((_, reject) => 
            setTimeout(() => reject(new Error('Request timeout')), 15000)
          )
        ]) as any;
        
        if (postsError) {
          throw new Error(`Posts fetch error: ${postsError.message || postsError}`);
        }
        
        // Convert Supabase posts to Post format
        let posts: Post[] = [];
        if (postsData && postsData.length > 0) {
          // Fetch outfit items for all posts
          const itemsPromise = supabaseClient
            .from('outfit_items')
            .select('*');
          
          let itemsData = null;
          try {
            const itemsResult = await Promise.race([
              itemsPromise,
              new Promise<any>((_, reject) => 
                setTimeout(() => reject(new Error('Request timeout')), 5000)
              )
            ]) as any;
            
            if (!itemsResult.error) {
              itemsData = itemsResult.data;
            }
          } catch (itemsErr) {
            console.warn('Error fetching items (non-critical):', itemsErr);
            // Continue without items if fetch fails
          }
          
          // Convert Supabase posts to Post format
          posts = postsData.map((post: any) => {
            const postItems = itemsData?.filter((item: any) => item.post_id === post.id) || [];
            
          const basePost: any = {
            id: post.id,
            userId: post.user_id,
            username: post.username,
            userAvatar: post.user_avatar,
            type: post.type,
            caption: post.caption,
            likes: post.likes || 0,
            likedBy: Array.isArray(post.liked_by) ? post.liked_by : [],
            comments: post.comments || 0,
            saves: post.saves || 0,
            savedBy: Array.isArray(post.saved_by) ? post.saved_by : [],
            createdAt: post.created_at ? new Date(post.created_at) : new Date(),
            gender: post.gender || undefined, // Add gender field
            items: postItems.map((item: any) => ({
              id: item.id,
              name: item.name,
              brand: item.brand,
              price: item.price,
              category: item.category,
              affiliateLink: item.affiliate_link,
              imageUrl: item.image_url,
            })),
          };
            
            if (post.type === 'real') {
              return {
                ...basePost,
                imageUrl: post.image_url,
              } as RealPost;
            } else {
              return {
                ...basePost,
                outfitImageUrl: post.outfit_image_url,
                remixCount: post.remix_count || 0,
              } as DigitalPost;
            }
          });
        }
        
        // CRITICAL: Merge strategy - prioritize keeping ALL local posts
        // Create a map of Supabase posts by ID
        const supabasePostMap = new Map(posts.map(p => [p.id, p]));
        const supabasePostIds = new Set(posts.map(p => p.id));
        
        // Start with existing local posts (preserve them)
        const mergedPostsMap = new Map<string, Post>();
        
        // First, add all existing local posts (preserve local state)
        for (const localPost of existingLocalPosts) {
          // If post exists in Supabase, use Supabase version (has latest data)
          // But preserve local-only posts
          if (supabasePostMap.has(localPost.id)) {
            // Use Supabase version but keep local metadata if needed
            mergedPostsMap.set(localPost.id, supabasePostMap.get(localPost.id)!);
          } else {
            // Local-only post - keep it
            mergedPostsMap.set(localPost.id, localPost);
          }
        }
        
        // Then add any Supabase posts that aren't in local storage
        for (const supabasePost of posts) {
          if (!mergedPostsMap.has(supabasePost.id)) {
            mergedPostsMap.set(supabasePost.id, supabasePost);
          }
        }
        
        // Convert map to array and sort by creation date (newest first)
        const mergedPosts = Array.from(mergedPostsMap.values()).sort((a, b) => {
          const dateA = a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime();
          const dateB = b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime();
          return dateB - dateA;
        });
        
        // Save to local storage
        await this.savePosts(mergedPosts);
        const localOnlyCount = existingLocalPosts.filter(p => !supabasePostIds.has(p.id)).length;
        console.log(`Synced ${posts.length} posts from Supabase, kept ${localOnlyCount} local-only posts, total: ${mergedPosts.length}`);
        
        // Success - exit retry loop
        this.syncingPosts = false;
        return;
      } catch (error: any) {
        lastError = error;
        console.error(`Sync attempt ${attempt}/${maxRetries} failed:`, error);
        
        // If it's the last attempt, preserve local posts and give up
        if (attempt === maxRetries) {
          console.error('All sync attempts failed, preserving local posts:', lastError);
          // Ensure local posts are still saved (they should be, but double-check)
          const currentPosts = await this.getPosts();
          if (currentPosts.length === 0 && existingLocalPosts.length > 0) {
            console.warn('Local posts were lost during sync failure, restoring...');
            await this.savePosts(existingLocalPosts);
          }
          this.syncingPosts = false;
          return;
        }
        
        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }
    
    this.syncingPosts = false;
  }

  async addPost(post: Post): Promise<void> {
    try {
      // Validate post data
      if (!post || !post.id || !post.userId) {
        console.error('Invalid post data:', post);
        throw new Error('Invalid post data: missing id or userId');
      }
      
      // Ensure items array is always initialized
      if (!post.items) {
        post.items = [];
      }
      
      // Get existing posts
      const posts = await this.getPosts();
      
      // Check if post already exists (prevent duplicates)
      const existingPostIndex = posts.findIndex(p => p.id === post.id);
      if (existingPostIndex >= 0) {
        console.warn(`Post ${post.id} already exists, updating instead of adding`);
        posts[existingPostIndex] = {
          ...post,
          createdAt: post.createdAt instanceof Date ? post.createdAt : new Date(post.createdAt),
        };
      } else {
        // Add new post to beginning
        const postToAdd = {
          ...post,
          createdAt: post.createdAt instanceof Date ? post.createdAt : new Date(post.createdAt),
        };
        posts.unshift(postToAdd);
      }
      
      // Save to local storage FIRST (critical - must succeed)
      await this.savePosts(posts);
      console.log(`Added post ${post.id} to local storage (${posts.length} total posts)`);
      
      // Ensure user exists in Supabase before syncing post
      const user = await this.getUser();
      if (user) {
        // Sync user to Supabase first (wait for it to complete)
        try {
          await this.syncUserToSupabase(user);
        } catch (err) {
          console.error('Error syncing user to Supabase:', err);
          // Continue even if user sync fails
        }
      }
      
      // Sync post to Supabase with retry logic (critical for data persistence)
      let syncSuccess = false;
      let syncAttempts = 0;
      const maxSyncAttempts = 3;
      
      while (!syncSuccess && syncAttempts < maxSyncAttempts) {
        syncAttempts++;
        try {
          await this.syncPostToSupabase(post);
          syncSuccess = true;
          console.log(`Successfully synced post ${post.id} to Supabase`);
        } catch (err) {
          console.error(`Error syncing post to Supabase (attempt ${syncAttempts}/${maxSyncAttempts}):`, err);
          if (syncAttempts < maxSyncAttempts) {
            // Wait before retry
            await new Promise(resolve => setTimeout(resolve, 1000 * syncAttempts));
          } else {
            // Last attempt failed - log error but don't throw (post is saved locally)
            console.error(`Failed to sync post ${post.id} to Supabase after ${maxSyncAttempts} attempts. Post saved locally.`);
          }
        }
      }
    } catch (error) {
      console.error('Error adding post:', error);
      throw error; // Re-throw to let caller handle
    }
  }
  
  // Sync post to Supabase
  private async syncPostToSupabase(post: Post): Promise<void> {
    try {
      // Lazy load Supabase to avoid bundling issues
      const { supabase: supabaseClient } = require('./supabase');
      
      // First, ensure user exists in Supabase
      const user = await this.getUser();
      if (user && user.id === post.userId) {
        try {
          await this.syncUserToSupabase(user);
        } catch (userSyncErr) {
          console.warn('Error syncing user before post sync:', userSyncErr);
          // Continue anyway - user might already exist
        }
      }
      
      // Check if user exists in Supabase before syncing post
      const { data: userCheck, error: userCheckError } = await supabaseClient
        .from('users')
        .select('id')
        .eq('id', post.userId)
        .single();
      
      if (userCheckError || !userCheck) {
        // User doesn't exist - try to create it
        if (user && user.id === post.userId) {
          console.warn(`User ${post.userId} not found in Supabase, creating user first...`);
          try {
            await this.syncUserToSupabase(user);
            // Wait a bit for user to be created
            await new Promise(resolve => setTimeout(resolve, 500));
          } catch (userCreateErr) {
            console.error('Failed to create user in Supabase:', userCreateErr);
            throw new Error(`User ${post.userId} must exist in Supabase before syncing post`);
          }
        } else {
          throw new Error(`User ${post.userId} not found in Supabase and cannot be created`);
        }
      }
      
      const postData: any = {
        id: post.id,
        user_id: post.userId,
        username: post.username,
        user_avatar: post.userAvatar,
        type: post.type,
        caption: post.caption || '',
        likes: post.likes || 0,
        liked_by: Array.isArray(post.likedBy) ? post.likedBy : [],
        comments: post.comments || 0,
        saves: post.saves || 0,
        saved_by: Array.isArray(post.savedBy) ? post.savedBy : [],
        created_at: post.createdAt instanceof Date ? post.createdAt.toISOString() : post.createdAt,
        updated_at: new Date().toISOString(),
        gender: post.gender || null, // Add gender field
      };
      
      if (post.type === 'real') {
        postData.image_url = (post as RealPost).imageUrl;
      } else if (post.type === 'digital') {
        postData.outfit_image_url = (post as DigitalPost).outfitImageUrl;
        postData.remix_count = (post as DigitalPost).remixCount || 0;
      }
      
      const { error } = await supabaseClient
        .from('posts')
        .upsert(postData, {
          onConflict: 'id'
        });
      
      if (error) {
        if (error.code === '23503') {
          // Foreign key constraint - user doesn't exist, try to create user first
          console.warn(`Foreign key error: User ${post.userId} not found. Attempting to sync user first.`);
          if (user && user.id === post.userId) {
            await this.syncUserToSupabase(user);
            // Wait a bit
            await new Promise(resolve => setTimeout(resolve, 500));
            // Retry post sync
            const { error: retryError } = await supabaseClient
              .from('posts')
              .upsert(postData, {
                onConflict: 'id'
              });
            
            if (retryError) {
              throw new Error(`Supabase post sync error after user sync: ${retryError.message}`);
            }
          } else {
            throw new Error(`Supabase post sync error - user not found: ${error.message}`);
          }
        } else {
          throw new Error(`Supabase post sync error: ${error.message || error}`);
        }
      }
      
      // Also sync outfit items if any
      if (post.items && post.items.length > 0) {
        try {
          await this.syncItemsToSupabase(post.id, post.items);
        } catch (itemsErr) {
          console.warn('Error syncing items (non-critical):', itemsErr);
          // Don't throw - items are optional
        }
      }
    } catch (error: any) {
      console.error('Error in syncPostToSupabase:', error);
      throw error; // Re-throw so caller can handle retry
    }
  }
  
  // Sync outfit items to Supabase
  private async syncItemsToSupabase(postId: string, items: OutfitItem[]): Promise<void> {
    try {
      // Lazy load Supabase to avoid bundling issues
      const { supabase: supabaseClient } = require('./supabase');
      const itemsData = items.map(item => ({
        id: item.id,
        post_id: postId,
        name: item.name,
        brand: item.brand,
        price: item.price,
        category: item.category,
        affiliate_link: item.affiliateLink,
        image_url: item.imageUrl,
        created_at: new Date().toISOString(),
      }));
      
      const { error } = await supabaseClient
        .from('outfit_items')
        .upsert(itemsData, {
          onConflict: 'id'
        });
      
      if (error) {
        console.error('Supabase items sync error:', error);
      }
    } catch (error) {
      console.error('Error in syncItemsToSupabase:', error);
    }
  }

  async updatePost(postId: string, updates: Partial<Post>): Promise<void> {
    const posts = await this.getPosts();
    const index = posts.findIndex(p => p.id === postId);
    if (index !== -1) {
      const updatedPost: Post = { 
        ...posts[index], 
        ...updates,
      } as Post;
      // Ensure savedBy exists
      if (!updatedPost.savedBy) {
        updatedPost.savedBy = [];
      }
      // Ensure likedBy exists
      if (!updatedPost.likedBy) {
        updatedPost.likedBy = [];
      }
      posts[index] = updatedPost;
      await this.savePosts(posts);
      
      // Sync updated post to Supabase (async, don't block)
      this.syncPostToSupabase(updatedPost).catch(err => {
        console.error('Error syncing updated post to Supabase:', err);
      });
    }
  }

  async deletePost(postId: string): Promise<void> {
    const posts = await this.getPosts();
    const filtered = posts.filter(p => p.id !== postId);
    await this.savePosts(filtered);
    
    // Also delete from Supabase (async, don't block)
    try {
      const { supabase: supabaseClient } = require('./supabase');
      const { error } = await supabaseClient
        .from('posts')
        .delete()
        .eq('id', postId);
      
      if (error) {
        console.error('Error deleting post from Supabase:', error);
      } else {
        console.log(`Deleted post ${postId} from Supabase`);
      }
    } catch (error) {
      console.error('Error deleting post from Supabase:', error);
      // Don't throw - post is deleted locally
    }
  }

  // Items Library
  async saveItems(items: OutfitItem[]): Promise<void> {
    await AsyncStorage.setItem(DB_KEYS.ITEMS, JSON.stringify(items));
  }

  async getItems(): Promise<OutfitItem[]> {
    const data = await AsyncStorage.getItem(DB_KEYS.ITEMS);
    return data ? JSON.parse(data) : [];
  }

  async addItem(item: OutfitItem): Promise<void> {
    const items = await this.getItems();
    items.push(item);
    await this.saveItems(items);
  }

  async removeItem(itemId: string): Promise<void> {
    const items = await this.getItems();
    const filtered = items.filter(i => i.id !== itemId);
    await this.saveItems(filtered);
  }

  // Onboarding
  async setOnboardingComplete(complete: boolean): Promise<void> {
    await AsyncStorage.setItem(DB_KEYS.ONBOARDING_COMPLETE, JSON.stringify(complete));
  }

  async isOnboardingComplete(): Promise<boolean> {
    const data = await AsyncStorage.getItem(DB_KEYS.ONBOARDING_COMPLETE);
    return data ? JSON.parse(data) : false;
  }

  // Settings
  async saveSettings(settings: any): Promise<void> {
    await AsyncStorage.setItem(DB_KEYS.SETTINGS, JSON.stringify(settings));
  }

  async getSettings(): Promise<any> {
    const data = await AsyncStorage.getItem(DB_KEYS.SETTINGS);
    return data ? JSON.parse(data) : {};
  }

  // Follows
  async getFollows(): Promise<string[]> {
    const data = await AsyncStorage.getItem(DB_KEYS.FOLLOWS);
    if (!data) return [];
    try {
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.error('Error parsing follows data:', e);
      return [];
    }
  }

  async addFollow(userId: string): Promise<void> {
    const follows = await this.getFollows();
    if (!follows.includes(userId)) {
      follows.push(userId);
      await AsyncStorage.setItem(DB_KEYS.FOLLOWS, JSON.stringify(follows));
    }
  }

  async removeFollow(userId: string): Promise<void> {
    const follows = await this.getFollows();
    const filtered = follows.filter(id => id !== userId);
    await AsyncStorage.setItem(DB_KEYS.FOLLOWS, JSON.stringify(filtered));
  }

  async isFollowing(userId: string): Promise<boolean> {
    const follows = await this.getFollows();
    return follows.includes(userId);
  }

  // Stories
  async getStories(): Promise<any[]> {
    const data = await AsyncStorage.getItem(DB_KEYS.STORIES);
    if (!data) return [];
    const stories = JSON.parse(data);
    // Convert ISO strings back to Date objects
    return stories.map((story: any) => ({
      ...story,
      createdAt: story.createdAt instanceof Date ? story.createdAt : new Date(story.createdAt),
    }));
  }

  async saveStories(stories: any[]): Promise<void> {
    // Convert Date objects to ISO strings
    const storiesToSave = stories.map(story => ({
      ...story,
      createdAt: story.createdAt instanceof Date ? story.createdAt.toISOString() : story.createdAt,
    }));
    await AsyncStorage.setItem(DB_KEYS.STORIES, JSON.stringify(storiesToSave));
  }

  async addStory(story: any): Promise<void> {
    const stories = await this.getStories();
    const storyToAdd = {
      ...story,
      createdAt: story.createdAt instanceof Date ? story.createdAt : new Date(story.createdAt),
    };
    stories.unshift(storyToAdd);
    await this.saveStories(stories);
  }

  // Saved Posts
  async getSavedPosts(): Promise<string[]> {
    const data = await AsyncStorage.getItem(DB_KEYS.SAVED_POSTS);
    return data ? JSON.parse(data) : [];
  }

  async savePost(postId: string): Promise<void> {
    const user = await this.getUser();
    const userId = user?.id || 'current-user';
    
    const saved = await this.getSavedPosts();
    if (!saved.includes(postId)) {
      saved.push(postId);
      await AsyncStorage.setItem(DB_KEYS.SAVED_POSTS, JSON.stringify(saved));
      
      // Update post saves count and savedBy array
      const post = (await this.getPosts()).find(p => p.id === postId);
      if (post) {
        const savedBy = post.savedBy || [];
        if (!savedBy.includes(userId)) {
          await this.updatePost(postId, {
            saves: post.saves + 1,
            savedBy: [...savedBy, userId],
          });
        }
      }
    }
  }

  async unsavePost(postId: string): Promise<void> {
    const user = await this.getUser();
    const userId = user?.id || 'current-user';
    
    const saved = await this.getSavedPosts();
    const filtered = saved.filter(id => id !== postId);
    await AsyncStorage.setItem(DB_KEYS.SAVED_POSTS, JSON.stringify(filtered));
    
    // Update post saves count and savedBy array
    const post = (await this.getPosts()).find(p => p.id === postId);
    if (post) {
      const savedBy = post.savedBy || [];
      await this.updatePost(postId, {
        saves: Math.max(0, post.saves - 1),
        savedBy: savedBy.filter(id => id !== userId),
      });
    }
  }

  async isPostSaved(postId: string): Promise<boolean> {
    const saved = await this.getSavedPosts();
    return saved.includes(postId);
  }

  // Reports
  async getReports(): Promise<any[]> {
    const data = await AsyncStorage.getItem('@farbora_reports');
    return data ? JSON.parse(data) : [];
  }

  async reportPost(postId: string, reason: string, userId: string): Promise<void> {
    const reportData = {
      postId,
      reason,
      userId,
      reportedAt: new Date().toISOString(),
    };
    
    // Save to local storage first
    const reports = await this.getReports();
    reports.push(reportData);
    await AsyncStorage.setItem('@farbora_reports', JSON.stringify(reports));
    
    // Also sync to Supabase (critical for App Store compliance)
    try {
      const { supabase: supabaseClient } = require('./supabase');
      const { error } = await supabaseClient
        .from('reports')
        .insert({
          post_id: postId,
          user_id: userId,
          reason: reason,
          reported_at: reportData.reportedAt,
          status: 'pending', // pending, reviewed, resolved
        });
      
      if (error) {
        console.error('Error syncing report to Supabase:', error);
        // Don't throw - report is saved locally
      } else {
        console.log(`Report synced to Supabase for post ${postId}`);
      }
    } catch (error) {
      console.error('Error syncing report to Supabase:', error);
      // Don't throw - report is saved locally
    }
  }

  // Blocked Users
  async getBlockedUsers(): Promise<string[]> {
    const data = await AsyncStorage.getItem('@farbora_blocked_users');
    return data ? JSON.parse(data) : [];
  }

  async blockUser(userId: string): Promise<void> {
    const blocked = await this.getBlockedUsers();
    if (!blocked.includes(userId)) {
      blocked.push(userId);
      await AsyncStorage.setItem('@farbora_blocked_users', JSON.stringify(blocked));
    }
  }

  async unblockUser(userId: string): Promise<void> {
    const blocked = await this.getBlockedUsers();
    const filtered = blocked.filter(id => id !== userId);
    await AsyncStorage.setItem('@farbora_blocked_users', JSON.stringify(filtered));
  }

  async isUserBlocked(userId: string): Promise<boolean> {
    const blocked = await this.getBlockedUsers();
    return blocked.includes(userId);
  }

  // Notifications
  async getNotifications(userId: string): Promise<AppNotification[]> {
    const data = await AsyncStorage.getItem(DB_KEYS.NOTIFICATIONS);
    if (!data) return [];
    const allNotifications = JSON.parse(data);
    const userNotifications = allNotifications.filter((n: AppNotification) => n.targetUserId === userId);
    return userNotifications.map((n: any) => ({
      ...n,
      createdAt: new Date(n.createdAt),
    }));
  }

  async addNotification(notification: AppNotification): Promise<void> {
    const data = await AsyncStorage.getItem(DB_KEYS.NOTIFICATIONS);
    const notifications = data ? JSON.parse(data) : [];
    const notificationToAdd = {
      ...notification,
      createdAt: notification.createdAt instanceof Date ? notification.createdAt.toISOString() : notification.createdAt,
    };
    notifications.unshift(notificationToAdd);
    await AsyncStorage.setItem(DB_KEYS.NOTIFICATIONS, JSON.stringify(notifications));

    // Send push notification
    try {
      const { notificationService } = require('./notifications');
      await notificationService.createNotificationFromAppNotification(notification);
    } catch (error) {
      console.error('Error sending push notification:', error);
    }
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    const data = await AsyncStorage.getItem(DB_KEYS.NOTIFICATIONS);
    if (!data) return;
    const notifications = JSON.parse(data);
    const updated = notifications.map((n: any) =>
      n.id === notificationId ? { ...n, read: true } : n
    );
    await AsyncStorage.setItem(DB_KEYS.NOTIFICATIONS, JSON.stringify(updated));
  }

  async markAllNotificationsAsRead(userId: string): Promise<void> {
    const data = await AsyncStorage.getItem(DB_KEYS.NOTIFICATIONS);
    if (!data) return;
    const notifications = JSON.parse(data);
    const updated = notifications.map((n: any) =>
      n.targetUserId === userId ? { ...n, read: true } : n
    );
    await AsyncStorage.setItem(DB_KEYS.NOTIFICATIONS, JSON.stringify(updated));
  }

  async getUnreadCount(userId: string): Promise<number> {
    const notifications = await this.getNotifications(userId);
    return notifications.filter(n => !n.read).length;
  }

  // Users (for search)
  async getAllUsers(): Promise<UserData[]> {
    const data = await AsyncStorage.getItem(DB_KEYS.USERS);
    if (!data) return [];
    const users = JSON.parse(data);
    return users.map((u: any) => ({
      ...u,
      createdAt: new Date(u.createdAt),
    }));
  }

  async saveUserToUsersList(user: UserData): Promise<void> {
    try {
      // Validate user data
      if (!user || !user.id || !user.username) {
        console.error('Invalid user data for users list:', user);
        return; // Don't throw, just skip
      }
      
      const users = await this.getAllUsers();
      const existingIndex = users.findIndex(u => u.id === user.id);
      // Convert Date to ISO string for storage (users array stores as strings)
      const userToSave = {
        ...user,
        createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : (typeof user.createdAt === 'string' ? user.createdAt : new Date().toISOString()),
      };
      
      // Convert to storage format (all users in array are stored with string dates)
      const usersForStorage = users.map(u => ({
        ...u,
        createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : (typeof u.createdAt === 'string' ? u.createdAt : new Date().toISOString()),
      }));
      
      if (existingIndex >= 0) {
        usersForStorage[existingIndex] = userToSave;
      } else {
        usersForStorage.push(userToSave);
      }
      
      await AsyncStorage.setItem(DB_KEYS.USERS, JSON.stringify(usersForStorage));
      console.log(`Saved user ${user.id} to users list (${usersForStorage.length} total users)`);
    } catch (error) {
      console.error('Error saving user to users list:', error);
      // Don't throw - this is non-critical
    }
  }

  async getUserById(userId: string): Promise<UserData | null> {
    const users = await this.getAllUsers();
    const user = users.find(u => u.id === userId);
    if (!user) return null;
    // Ensure createdAt is a Date object
    const createdAt = user.createdAt instanceof Date 
      ? user.createdAt 
      : typeof user.createdAt === 'string' 
        ? new Date(user.createdAt) 
        : new Date();
    const userData: UserData = {
      ...user,
      createdAt,
    };
    return userData;
  }

  // Clear all data (for testing/reset)
  // User Preferences & Personalization
  async getUserPreferences(): Promise<UserPreferences | null> {
    const data = await AsyncStorage.getItem(DB_KEYS.USER_PREFERENCES);
    return data ? JSON.parse(data) : null;
  }

  async saveUserPreferences(prefs: UserPreferences): Promise<void> {
    await AsyncStorage.setItem(DB_KEYS.USER_PREFERENCES, JSON.stringify(prefs));
  }

  async getUserBehavior(): Promise<UserBehavior> {
    const data = await AsyncStorage.getItem(DB_KEYS.USER_BEHAVIOR);
    const defaultBehavior = {
      skippedPosts: [],
      savedPosts: [],
      likedPosts: [],
      usedOutfits: [],
      likedCategories: {},
      dislikedCategories: {},
      preferredStyles: {},
      preferredColors: {},
      preferredBrands: {},
      priceRange: { min: 0, max: 10000 },
    };
    if (!data) return defaultBehavior;
    const parsed = JSON.parse(data);
    // Ensure all arrays exist for backward compatibility
    return {
      ...defaultBehavior,
      ...parsed,
      skippedPosts: Array.isArray(parsed.skippedPosts) ? parsed.skippedPosts : [],
      savedPosts: Array.isArray(parsed.savedPosts) ? parsed.savedPosts : [],
      likedPosts: Array.isArray(parsed.likedPosts) ? parsed.likedPosts : [],
      usedOutfits: Array.isArray(parsed.usedOutfits) ? parsed.usedOutfits : [],
      likedCategories: parsed.likedCategories && typeof parsed.likedCategories === 'object' ? parsed.likedCategories : {},
      dislikedCategories: parsed.dislikedCategories && typeof parsed.dislikedCategories === 'object' ? parsed.dislikedCategories : {},
      preferredStyles: parsed.preferredStyles && typeof parsed.preferredStyles === 'object' ? parsed.preferredStyles : {},
      preferredColors: parsed.preferredColors && typeof parsed.preferredColors === 'object' ? parsed.preferredColors : {},
      preferredBrands: parsed.preferredBrands && typeof parsed.preferredBrands === 'object' ? parsed.preferredBrands : {},
      priceRange: parsed.priceRange && typeof parsed.priceRange === 'object' ? parsed.priceRange : { min: 0, max: 10000 },
    };
  }

  async updateUserBehavior(updates: Partial<UserBehavior>): Promise<void> {
    const behavior = await this.getUserBehavior();
    const updated = { ...behavior, ...updates };
    await AsyncStorage.setItem(DB_KEYS.USER_BEHAVIOR, JSON.stringify(updated));
  }

  async trackSkip(postId: string): Promise<void> {
    const behavior = await this.getUserBehavior();
    if (!behavior.skippedPosts.includes(postId)) {
      behavior.skippedPosts.push(postId);
      await this.updateUserBehavior({ skippedPosts: behavior.skippedPosts });
    }
  }

  async trackSave(postId: string): Promise<void> {
    const behavior = await this.getUserBehavior();
    if (!behavior.savedPosts.includes(postId)) {
      behavior.savedPosts.push(postId);
      await this.updateUserBehavior({ savedPosts: behavior.savedPosts });
    }
  }

  async trackUse(postId: string): Promise<void> {
    const behavior = await this.getUserBehavior();
    if (!behavior.usedOutfits.includes(postId)) {
      behavior.usedOutfits.push(postId);
      await this.updateUserBehavior({ usedOutfits: behavior.usedOutfits });
    }
  }

  async trackLike(postId: string, post: Post): Promise<void> {
    const behavior = await this.getUserBehavior();
    
    // Track liked post
    if (!behavior.likedPosts.includes(postId)) {
      behavior.likedPosts.push(postId);
    }
    
    // Track categories - ensure items exists
    const items = post.items || [];
    items.forEach(item => {
      const category = item.category;
      behavior.likedCategories[category] = (behavior.likedCategories[category] || 0) + 1;
      
      // Track brands
      if (item.brand) {
        behavior.preferredBrands[item.brand] = (behavior.preferredBrands[item.brand] || 0) + 1;
      }
    });
    
    await this.updateUserBehavior(behavior);
  }

  // Wardrobe
  async getWardrobe(): Promise<OutfitItem[]> {
    const data = await AsyncStorage.getItem(DB_KEYS.WARDROBE);
    return data ? JSON.parse(data) : [];
  }

  async addToWardrobe(item: OutfitItem): Promise<void> {
    const wardrobe = await this.getWardrobe();
    if (!wardrobe.find(i => i.id === item.id)) {
      wardrobe.push(item);
      await AsyncStorage.setItem(DB_KEYS.WARDROBE, JSON.stringify(wardrobe));
    }
  }

  async removeFromWardrobe(itemId: string): Promise<void> {
    const wardrobe = await this.getWardrobe();
    const filtered = wardrobe.filter(i => i.id !== itemId);
    await AsyncStorage.setItem(DB_KEYS.WARDROBE, JSON.stringify(filtered));
  }

  // Comments
  async getComments(postId: string): Promise<Comment[]> {
    const data = await AsyncStorage.getItem(DB_KEYS.COMMENTS);
    if (!data) return [];
    const allComments = JSON.parse(data);
    const postComments = allComments.filter((c: Comment) => c.postId === postId);
    return postComments.map((c: any) => ({
      ...c,
      createdAt: new Date(c.createdAt),
    }));
  }

  async addComment(comment: Comment): Promise<void> {
    const data = await AsyncStorage.getItem(DB_KEYS.COMMENTS);
    const comments = data ? JSON.parse(data) : [];
    const commentToAdd = {
      ...comment,
      createdAt: comment.createdAt instanceof Date ? comment.createdAt.toISOString() : comment.createdAt,
    };
    comments.unshift(commentToAdd);
    await AsyncStorage.setItem(DB_KEYS.COMMENTS, JSON.stringify(comments));
    
    // Update post comment count
    const post = (await this.getPosts()).find(p => p.id === comment.postId);
    if (post) {
      await this.updatePost(comment.postId, {
        comments: post.comments + 1,
      });
      
      // Create notification if commented (and not own post)
      const user = await this.getUser();
      if (user && post.userId !== user.id) {
        await this.addNotification({
          id: `notif-${Date.now()}`,
          type: 'comment',
          userId: user.id,
          username: user.username,
          userAvatar: user.avatar,
          targetUserId: post.userId,
          postId: post.id,
          read: false,
          createdAt: new Date(),
        });
      }
    }
  }

  async deleteComment(commentId: string, postId: string): Promise<void> {
    const data = await AsyncStorage.getItem(DB_KEYS.COMMENTS);
    if (!data) return;
    const comments = JSON.parse(data);
    const filtered = comments.filter((c: Comment) => c.id !== commentId);
    await AsyncStorage.setItem(DB_KEYS.COMMENTS, JSON.stringify(filtered));
    
    // Update post comment count
    const post = (await this.getPosts()).find(p => p.id === postId);
    if (post) {
      await this.updatePost(postId, {
        comments: Math.max(0, post.comments - 1),
      });
    }
  }

  async clearAll(): Promise<void> {
    await AsyncStorage.multiRemove([
      DB_KEYS.USER,
      DB_KEYS.POSTS,
      DB_KEYS.ITEMS,
      DB_KEYS.ONBOARDING_COMPLETE,
      DB_KEYS.SETTINGS,
      DB_KEYS.FOLLOWS,
      DB_KEYS.STORIES,
      DB_KEYS.SAVED_POSTS,
      '@farbora_reports',
      '@farbora_blocked_users',
      DB_KEYS.NOTIFICATIONS,
      DB_KEYS.USERS,
      DB_KEYS.USER_PREFERENCES,
      DB_KEYS.USER_BEHAVIOR,
      DB_KEYS.WARDROBE,
      DB_KEYS.COMMENTS,
      DB_KEYS.COLLECTIONS,
    ]);
  }

  // Collections (Pinterest-like boards)
  async getCollections(): Promise<Collection[]> {
    const data = await AsyncStorage.getItem(DB_KEYS.COLLECTIONS);
    if (!data) return [];
    const collections = JSON.parse(data);
    return collections.map((c: any) => ({
      ...c,
      createdAt: new Date(c.createdAt),
    }));
  }

  async createCollection(name: string, description?: string, coverImageUrl?: string): Promise<Collection> {
    const user = await this.getUser();
    const userId = user?.id || 'current-user';
    
    const collections = await this.getCollections();
    const newCollection: Collection = {
      id: `collection-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      name: name.trim(),
      description: description?.trim(),
      coverImageUrl,
      postIds: [],
      createdAt: new Date(),
    };
    
    collections.push(newCollection);
    await AsyncStorage.setItem(DB_KEYS.COLLECTIONS, JSON.stringify(collections.map(c => ({
      ...c,
      createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt,
    }))));
    
    return newCollection;
  }

  async addPostToCollection(collectionId: string, postId: string): Promise<void> {
    const collections = await this.getCollections();
    const collection = collections.find(c => c.id === collectionId);
    if (collection && !collection.postIds.includes(postId)) {
      collection.postIds.push(postId);
      // Update cover image if collection is empty
      if (collection.postIds.length === 1) {
        const post = (await this.getPosts()).find(p => p.id === postId);
        if (post) {
          const imageUrl = post.type === 'real' 
            ? (post as RealPost).imageUrl 
            : (post as DigitalPost).outfitImageUrl;
          collection.coverImageUrl = imageUrl;
        }
      }
      await AsyncStorage.setItem(DB_KEYS.COLLECTIONS, JSON.stringify(collections.map(c => ({
        ...c,
        createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt,
      }))));
    }
  }

  async removePostFromCollection(collectionId: string, postId: string): Promise<void> {
    const collections = await this.getCollections();
    const collection = collections.find(c => c.id === collectionId);
    if (collection) {
      collection.postIds = collection.postIds.filter(id => id !== postId);
      // Update cover image if collection becomes empty
      if (collection.postIds.length === 0) {
        collection.coverImageUrl = undefined;
      } else if (collection.coverImageUrl && collection.postIds[0] !== postId) {
        // Update cover to first post if removed post was cover
        const firstPost = (await this.getPosts()).find(p => p.id === collection.postIds[0]);
        if (firstPost) {
          const imageUrl = firstPost.type === 'real' 
            ? (firstPost as RealPost).imageUrl 
            : (firstPost as DigitalPost).outfitImageUrl;
          collection.coverImageUrl = imageUrl;
        }
      }
      await AsyncStorage.setItem(DB_KEYS.COLLECTIONS, JSON.stringify(collections.map(c => ({
        ...c,
        createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt,
      }))));
    }
  }

  async deleteCollection(collectionId: string): Promise<void> {
    const collections = await this.getCollections();
    const filtered = collections.filter(c => c.id !== collectionId);
    await AsyncStorage.setItem(DB_KEYS.COLLECTIONS, JSON.stringify(filtered.map(c => ({
      ...c,
      createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt,
    }))));
  }

  async getCollectionsForPost(postId: string): Promise<Collection[]> {
    const collections = await this.getCollections();
    return collections.filter(c => c.postIds.includes(postId));
  }

  // Delete specific user account and all associated data
  async deleteUserAccount(userId: string): Promise<void> {
    // Get all posts once
    const allPosts = await this.getPosts();
    
    // Delete all user's posts
    const userPosts = allPosts.filter(p => p.userId === userId);
    for (const post of userPosts) {
      await this.deletePost(post.id);
    }

    // Remove user from users list
    const allUsers = await this.getAllUsers();
    const filteredUsers = allUsers.filter(u => u.id !== userId);
    await AsyncStorage.setItem(DB_KEYS.USERS, JSON.stringify(filteredUsers));

    // Remove user from follows (both following and followers)
    const follows = await this.getFollows();
    const filteredFollows = follows.filter(id => id !== userId);
    await AsyncStorage.setItem(DB_KEYS.FOLLOWS, JSON.stringify(filteredFollows));

    // Remove user's saved posts
    // Note: Saved posts are stored per user, so clearing current user's saved posts
    await AsyncStorage.removeItem(DB_KEYS.SAVED_POSTS);

    // Remove user's stories
    const stories = await this.getStories();
    const filteredStories = stories.filter(s => s.userId !== userId);
    await this.saveStories(filteredStories);

    // Remove user's comments from all posts
    for (const post of allPosts) {
      const comments = await this.getComments(post.id);
      const userComments = comments.filter(c => c.userId === userId);
      // Delete user's comments
      for (const comment of userComments) {
        await this.deleteComment(comment.id, post.id);
      }
    }

    // Remove user's notifications (get all notifications and filter)
    const allNotificationsData = await AsyncStorage.getItem(DB_KEYS.NOTIFICATIONS);
    if (allNotificationsData) {
      const allNotifications: AppNotification[] = JSON.parse(allNotificationsData);
      const filteredNotifications = allNotifications.filter(n => n.userId !== userId && n.targetUserId !== userId);
      await AsyncStorage.setItem(DB_KEYS.NOTIFICATIONS, JSON.stringify(filteredNotifications));
    }

    // If this is the current user, clear all data
    const currentUser = await this.getUser();
    if (currentUser && currentUser.id === userId) {
      await this.clearAll();
    }
  }

  // Premium Subscription Management
  async getPremiumSubscription(): Promise<PremiumSubscription> {
    try {
      const data = await AsyncStorage.getItem(DB_KEYS.PREMIUM);
      if (!data) return this.getDefaultPremiumSubscription();
      const sub = JSON.parse(data);
      // Check if subscription is still valid
      if (sub.expiresAt && new Date(sub.expiresAt) < new Date()) {
        // Subscription expired, return free tier
        return this.getDefaultPremiumSubscription();
      }
      return sub;
    } catch (error) {
      console.error('Error getting premium subscription:', error);
      return this.getDefaultPremiumSubscription();
    }
  }

  async savePremiumSubscription(subscription: PremiumSubscription): Promise<void> {
    try {
      await AsyncStorage.setItem(DB_KEYS.PREMIUM, JSON.stringify(subscription));
      // Also update user object
      const user = await this.getUser();
      if (user) {
        user.premium = subscription;
        await this.saveUser(user);
      }
    } catch (error) {
      console.error('Error saving premium subscription:', error);
      throw error;
    }
  }

  getDefaultPremiumSubscription(): PremiumSubscription {
    return {
      isActive: false,
      tier: 'free',
      features: {
        unlimitedCollections: false,
        advancedAnalytics: false,
        prioritySupport: false,
        advancedAIFeatures: false,
        customThemes: false,
        earlyAccess: false,
        exportData: false,
      },
    };
  }

  // Check if user has a specific premium feature
  async hasPremiumFeature(feature: keyof PremiumSubscription['features']): Promise<boolean> {
    const sub = await this.getPremiumSubscription();
    if (!sub || !sub.isActive) return false;
    return sub.features[feature] || false;
  }

  // Check if user is premium
  async isPremium(): Promise<boolean> {
    const sub = await this.getPremiumSubscription();
    return sub?.isActive === true && (sub.tier === 'pro' || sub.tier === 'premium');
  }
}

// User Preferences Interface
export interface UserPreferences {
  gender?: 'male' | 'female' | 'non-binary' | 'prefer-not-to-say';
  bodyType?: 'petite' | 'regular' | 'tall' | 'plus';
  height?: number; // in cm
  budget?: { min: number; max: number };
  styles?: string[]; // e.g., ['casual', 'streetwear', 'minimalist', 'vintage']
  occasions?: string[]; // e.g., ['everyday', 'work', 'party', 'sport']
  favoriteColors?: string[];
  preferredBrands?: string[];
}

// User Behavior Interface
export interface UserBehavior {
  skippedPosts: string[];
  savedPosts: string[];
  likedPosts: string[];
  usedOutfits: string[];
  likedCategories: { [category: string]: number };
  dislikedCategories: { [category: string]: number };
  preferredStyles: { [style: string]: number };
  preferredColors: { [color: string]: number };
  preferredBrands: { [brand: string]: number };
  priceRange: { min: number; max: number };
}

// Collection Interface (Pinterest-like boards)
export interface Collection {
  id: string;
  userId: string;
  name: string;
  description?: string;
  coverImageUrl?: string;
  postIds: string[]; // Array of post IDs in this collection
  createdAt: Date;
}

export const db = new Database();

