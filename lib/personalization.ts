import { Post, OutfitItem } from '../types/post';
import { db } from './database';
import { UserBehavior, UserPreferences } from './database';
import { AIAnalysis } from './aiAnalysis';

// Advanced personalization algorithm - World-class recommendation system

// Calculate similarity between two posts (0-1)
function calculatePostSimilarity(post1: Post, post2: Post): number {
  let similarity = 0;
  let factors = 0;

  // Ensure items arrays exist
  const items1 = post1.items || [];
  const items2 = post2.items || [];

  // Category overlap
  const categories1 = new Set(items1.map(i => i.category));
  const categories2 = new Set(items2.map(i => i.category));
  const categoryOverlap = [...categories1].filter(c => categories2.has(c)).length;
  const categoryUnion = new Set([...categories1, ...categories2]).size;
  if (categoryUnion > 0) {
    similarity += (categoryOverlap / categoryUnion) * 0.3;
    factors++;
  }

  // Brand overlap
  const brands1 = new Set(items1.map(i => i.brand).filter(Boolean));
  const brands2 = new Set(items2.map(i => i.brand).filter(Boolean));
  if (brands1.size > 0 || brands2.size > 0) {
    const brandOverlap = [...brands1].filter(b => brands2.has(b)).length;
    const brandUnion = new Set([...brands1, ...brands2]).size;
    if (brandUnion > 0) {
      similarity += (brandOverlap / brandUnion) * 0.4;
      factors++;
    }
  }

  // Price similarity
  const price1 = post1.items.reduce((sum, i) => sum + (i.price || 0), 0);
  const price2 = post2.items.reduce((sum, i) => sum + (i.price || 0), 0);
  if (price1 > 0 && price2 > 0) {
    const priceDiff = Math.abs(price1 - price2);
    const maxPrice = Math.max(price1, price2);
    const priceSimilarity = Math.max(0, 1 - (priceDiff / maxPrice));
    similarity += priceSimilarity * 0.3;
    factors++;
  }

  return factors > 0 ? similarity / factors : 0;
}

// Find similar users based on behavior (collaborative filtering)
async function findSimilarUsers(currentUserId: string, userBehavior: UserBehavior): Promise<string[]> {
  const allUsers = await db.getAllUsers();
  const allPosts = await db.getPosts();
  
  // Get current user's liked/saved posts
  const currentUserLikedPosts = userBehavior.likedPosts;
  const currentUserSavedPosts = userBehavior.savedPosts;
  const currentUserCategories = new Set<string>();
  const currentUserBrands = new Set<string>();
  
  // Extract preferences from liked/saved posts
  // Ensure arrays exist
  const likedPosts = currentUserLikedPosts || [];
  const savedPosts = currentUserSavedPosts || [];
  
  likedPosts.forEach(postId => {
    const post = allPosts.find(p => p.id === postId);
    if (post && post.items) {
      post.items.forEach(item => {
        currentUserCategories.add(item.category);
        if (item.brand) currentUserBrands.add(item.brand);
      });
    }
  });
  
  savedPosts.forEach(postId => {
    const post = allPosts.find(p => p.id === postId);
    if (post && post.items) {
      post.items.forEach(item => {
        currentUserCategories.add(item.category);
        if (item.brand) currentUserBrands.add(item.brand);
      });
    }
  });

  // Find users with similar preferences
  const similarUsers: { userId: string; similarity: number }[] = [];
  
  // For each other user, calculate similarity
  for (const user of allUsers) {
    if (user.id === currentUserId) continue;
    
    // Get their behavior (simplified - in real app, would fetch from database)
    // For now, we'll use posts they've created as proxy
    const userPosts = allPosts.filter(p => p.userId === user.id);
    if (userPosts.length === 0) continue;
    
    const userCategories = new Set<string>();
    const userBrands = new Set<string>();
    
    userPosts.forEach(post => {
      if (post.items) {
        post.items.forEach(item => {
          userCategories.add(item.category);
          if (item.brand) userBrands.add(item.brand);
        });
      }
    });
    
    // Calculate similarity
    const categoryOverlap = [...currentUserCategories].filter(c => userCategories.has(c)).length;
    const categoryUnion = new Set([...currentUserCategories, ...userCategories]).size;
    const brandOverlap = [...currentUserBrands].filter(b => userBrands.has(b)).length;
    const brandUnion = new Set([...currentUserBrands, ...userBrands]).size;
    
    let similarity = 0;
    if (categoryUnion > 0) similarity += (categoryOverlap / categoryUnion) * 0.6;
    if (brandUnion > 0) similarity += (brandOverlap / brandUnion) * 0.4;
    
    if (similarity > 0.3) {
      similarUsers.push({ userId: user.id, similarity });
    }
  }
  
  // Sort by similarity and return top users
  similarUsers.sort((a, b) => b.similarity - a.similarity);
  return similarUsers.slice(0, 10).map(u => u.userId);
}

// Calculate engagement score (how popular/engaging is this post)
function calculateEngagementScore(post: Post): number {
  // Weighted engagement: saves > likes > comments
  const saveWeight = 3;
  const likeWeight = 2;
  const commentWeight = 1;
  
  // Normalize by time (newer posts get slight boost)
  const daysSinceCreation = (Date.now() - new Date(post.createdAt).getTime()) / (1000 * 60 * 60 * 24);
  const recencyFactor = Math.max(0.5, 1 - (daysSinceCreation / 30)); // Decay over 30 days
  
  const engagement = (post.saves * saveWeight + post.likes * likeWeight + post.comments * commentWeight) * recencyFactor;
  
  // Logarithmic scaling to prevent super popular posts from dominating
  return Math.log10(engagement + 1) * 20;
}

// Calculate recency boost (newer posts get boost)
function calculateRecencyBoost(post: Post): number {
  const hoursSinceCreation = (Date.now() - new Date(post.createdAt).getTime()) / (1000 * 60 * 60);
  
  if (hoursSinceCreation < 1) return 50; // Very new (last hour)
  if (hoursSinceCreation < 6) return 30; // New (last 6 hours)
  if (hoursSinceCreation < 24) return 15; // Today
  if (hoursSinceCreation < 48) return 5; // Yesterday
  if (hoursSinceCreation < 168) return 2; // This week
  
  return 0; // Older posts
}

// Calculate personalization score for a post (ADVANCED VERSION)
export async function calculatePostScore(post: Post, userBehavior: UserBehavior, userPrefs: UserPreferences | null, currentUserId: string): Promise<number> {
  let score = 0;

  // ===== CRITICAL: Gender Filtering =====
  // If user has gender preference and post has gender, filter strictly
  if (userPrefs?.gender && userPrefs.gender !== 'prefer-not-to-say' && post.gender) {
    const userGender = userPrefs.gender;
    const postGender = post.gender;
    
    // Strict filtering: male users only see male/unisex, female only see female/unisex
    if (userGender === 'male' && postGender !== 'male' && postGender !== 'unisex') {
      return -10000; // Completely filter out
    }
    if (userGender === 'female' && postGender !== 'female' && postGender !== 'unisex') {
      return -10000; // Completely filter out
    }
    if (userGender === 'non-binary') {
      // Non-binary users can see all, but prefer unisex
      if (postGender === 'unisex') score += 100;
    } else {
      // Perfect gender match gets huge boost
      if (postGender === userGender) score += 150;
      if (postGender === 'unisex') score += 50;
    }
  } else if (userPrefs?.gender && userPrefs.gender !== 'prefer-not-to-say' && !post.gender) {
    // Post doesn't have gender - small penalty but don't filter
    score -= 20;
  }

  // ===== User Interaction History =====
  // Ensure arrays exist
  const skippedPosts = userBehavior.skippedPosts || [];
  const likedPosts = userBehavior.likedPosts || [];
  const savedPosts = userBehavior.savedPosts || [];
  const usedOutfits = userBehavior.usedOutfits || [];
  
  // Negative: Skip history (strong penalty)
  if (skippedPosts.includes(post.id)) {
    score -= 200;
  }

  // Positive: Like history
  if (likedPosts.includes(post.id)) {
    score += 80;
  }

  // Very positive: Save history
  if (savedPosts.includes(post.id)) {
    score += 100;
  }

  // Extremely positive: Used outfits
  if (usedOutfits.includes(post.id)) {
    score += 200;
  }

  // ===== Content-Based Filtering (Style Matching) =====
  const allPosts = await db.getPosts();
  const likedSavedUsedPosts = allPosts.filter(p => 
    likedPosts.includes(p.id) ||
    savedPosts.includes(p.id) ||
    usedOutfits.includes(p.id)
  );

  if (likedSavedUsedPosts.length > 0) {
    // Calculate average similarity to liked posts
    let totalSimilarity = 0;
    let similarityCount = 0;
    
    likedSavedUsedPosts.forEach(likedPost => {
      const similarity = calculatePostSimilarity(post, likedPost);
      totalSimilarity += similarity;
      similarityCount++;
    });
    
    if (similarityCount > 0) {
      const avgSimilarity = totalSimilarity / similarityCount;
      score += avgSimilarity * 150; // High weight for style matching
    }
  }

  // ===== Category Preferences =====
  const items = post.items || [];
  items.forEach(item => {
    const categoryScore = userBehavior.likedCategories[item.category] || 0;
    const dislikedScore = userBehavior.dislikedCategories[item.category] || 0;
    score += categoryScore * 15;
    score -= dislikedScore * 30; // Strong penalty for disliked categories
  });

  // ===== Brand Preferences =====
  items.forEach(item => {
    if (item.brand) {
      const brandScore = userBehavior.preferredBrands[item.brand] || 0;
      score += brandScore * 12;
    }
  });

  // ===== Style Preferences =====
  if (userPrefs?.styles && Array.isArray(userPrefs.styles) && userPrefs.styles.length > 0) {
    // Boost for posts that might match styles (would need style tags in real app)
    score += 20;
  }

  // ===== Occasion Preferences =====
  if (userPrefs?.occasions && Array.isArray(userPrefs.occasions) && userPrefs.occasions.length > 0) {
    score += 15;
  }

  // ===== Price Range Matching =====
  if (userPrefs?.budget) {
    const totalPrice = items.reduce((sum, item) => sum + (item.price || 0), 0);
    if (totalPrice >= userPrefs.budget.min && totalPrice <= userPrefs.budget.max) {
      score += 60; // Strong boost for budget match
    } else if (totalPrice > userPrefs.budget.max) {
      score -= 50; // Strong penalty for over budget
    } else if (totalPrice < userPrefs.budget.min) {
      score += 15; // Small boost for under budget (good deals)
    }
  }

  // ===== Wardrobe Matching =====
  const wardrobe = await db.getWardrobe();
  const matchingItems = items.filter(item => 
    wardrobe.some(wardrobeItem => wardrobeItem.id === item.id)
  );
  if (matchingItems.length > 0 && items.length > 0) {
    const wardrobeMatchRatio = matchingItems.length / items.length;
    score += wardrobeMatchRatio * 200; // Huge boost for wardrobe matches
  }

  // ===== Collaborative Filtering =====
  // Find similar users and boost posts they liked
  try {
    const similarUsers = await findSimilarUsers(currentUserId, userBehavior);
    if (similarUsers.length > 0) {
      const similarUserLikedPosts = allPosts.filter(p => 
        similarUsers.includes(p.userId) && 
        (p.likes > 0 || p.saves > 0)
      );
      
      // Boost if similar users engaged with similar posts
      similarUserLikedPosts.forEach(similarPost => {
        const similarity = calculatePostSimilarity(post, similarPost);
        if (similarity > 0.5) {
          score += similarity * 40; // Boost from similar users
        }
      });
    }
  } catch (error) {
    // Silently fail - collaborative filtering is nice-to-have
    console.warn('Collaborative filtering error:', error);
  }

  // ===== AI-Based Engagement Prediction =====
  // Use AI predicted engagement if available (more accurate)
  if ((post as any).aiAnalysis?.predictedEngagement) {
    const aiEngagement = (post as any).aiAnalysis.predictedEngagement;
    const aiEngagementScore = (
      aiEngagement.likes * 2 +
      aiEngagement.saves * 3 +
      aiEngagement.comments * 1 +
      aiEngagement.reach * 0.1
    ) * 0.5; // Scale down to match other scores
    score += aiEngagementScore;
  } else {
    // Fallback to calculated engagement
    const engagementScore = calculateEngagementScore(post);
    score += engagementScore;
  }
  
  // ===== AI Style Matching =====
  // Boost if AI-detected style matches user preferences
  if ((post as any).aiAnalysis?.detectedStyle && userPrefs?.styles) {
    const aiStyles = (post as any).aiAnalysis.detectedStyle;
    const userStyles = userPrefs.styles || [];
    const styleMatches = aiStyles.filter(style => 
      Array.isArray(userStyles) && userStyles.some(userStyle => 
        style.toLowerCase().includes(userStyle.toLowerCase()) ||
        userStyle.toLowerCase().includes(style.toLowerCase())
      )
    );
    if (styleMatches.length > 0) {
      score += styleMatches.length * 40; // Big boost for AI-detected style match
    }
  }
  
  // ===== AI Quality Score =====
  // Boost high-quality posts (AI-analyzed)
  if ((post as any).aiAnalysis?.qualityScore) {
    const qualityScore = (post as any).aiAnalysis.qualityScore;
    score += (qualityScore / 100) * 50; // Up to 50 points for quality
  }

  // ===== Recency Boost =====
  // Boost newer posts
  const recencyBoost = calculateRecencyBoost(post);
  score += recencyBoost;

  // ===== Following Boost =====
  // Boost posts from users you follow
  const follows = await db.getFollows();
  if (follows && Array.isArray(follows) && follows.includes(post.userId)) {
    score += 100; // Big boost for followed users
  }

  return score;
}

// Get personalized feed with diversity and advanced ranking
export async function getPersonalizedFeed(posts: Post[]): Promise<Post[]> {
  try {
    // Ensure posts is an array
    if (!posts || !Array.isArray(posts)) {
      return [];
    }
    
    const userBehavior = await db.getUserBehavior();
    const userPrefs = await db.getUserPreferences();
    const currentUser = await db.getUser();
    
    if (!currentUser) {
      return posts; // Return unsorted if no user
    }

  // ===== Step 1: Gender Filtering =====
  let filteredPosts = posts;
  if (userPrefs?.gender && userPrefs.gender !== 'prefer-not-to-say') {
    filteredPosts = posts.filter(post => {
      if (!post.gender) return true; // Keep posts without gender
      const userGender = userPrefs.gender;
      const postGender = post.gender;
      
      // Strict filtering
      if (userGender === 'male') return postGender === 'male' || postGender === 'unisex';
      if (userGender === 'female') return postGender === 'female' || postGender === 'unisex';
      return true; // Non-binary sees all
    });
  }

  // ===== Step 2: Calculate Scores =====
  const postsWithScores = await Promise.all(
    filteredPosts.map(async (post) => {
      const score = await calculatePostScore(post, userBehavior, userPrefs, currentUser.id);
      return { post, score };
    })
  );

  // ===== Step 3: Sort by Score =====
  postsWithScores.sort((a, b) => b.score - a.score);

  // ===== Step 4: Diversity Injection =====
  // Prevent too many posts from same user or same style in a row
  const diversifiedPosts: Post[] = [];
  const usedPostIds = new Set<string>();
  const recentUserIds = new Set<string>();
  const recentCategories = new Set<string>();
  
  // First pass: Add top-scoring posts with diversity
  for (const { post, score } of postsWithScores) {
    if (usedPostIds.has(post.id)) continue;
    
    // Check diversity constraints
    const postItems = post.items || [];
    const postCategories = new Set(postItems.map(i => i.category));
    const categoryOverlap = [...postCategories].filter(c => recentCategories.has(c)).length;
    const isSameUser = recentUserIds.has(post.userId);
    
    // Allow if diverse enough or score is very high
    if (score > 500 || (!isSameUser && categoryOverlap < 3)) {
      diversifiedPosts.push(post);
      usedPostIds.add(post.id);
      recentUserIds.add(post.userId);
      postCategories.forEach(c => recentCategories.add(c));
      
      // Reset diversity tracking every 5 posts
      if (diversifiedPosts.length % 5 === 0) {
        recentUserIds.clear();
        recentCategories.clear();
      }
    }
  }
  
    // Second pass: Add remaining posts
    for (const { post } of postsWithScores) {
      if (!usedPostIds.has(post.id)) {
        diversifiedPosts.push(post);
      }
    }

    return diversifiedPosts;
  } catch (error) {
    console.error('Error in getPersonalizedFeed:', error);
    // Return original posts if personalization fails
    return Array.isArray(posts) ? posts : [];
  }
}

// Get context-aware outfit recommendation
export async function getContextualOutfit(
  weather?: { temp: number; condition: string },
  occasion?: string,
  timeOfDay?: 'morning' | 'afternoon' | 'evening'
): Promise<Post | null> {
  const allPosts = await db.getPosts();
  const userBehavior = await db.getUserBehavior();
  const userPrefs = await db.getUserPreferences();
  const currentUser = await db.getUser();
  
  if (!currentUser) return null;

  // Filter and score posts
  const scoredPosts = await Promise.all(
    allPosts.map(async (post) => {
      let score = await calculatePostScore(post, userBehavior, userPrefs, currentUser.id);
      
      // Context scoring
      if (weather) {
        const postItems = post.items || [];
        const hasOuterwear = postItems.some(item => item.category === 'outerwear');
        if (weather.temp < 15 && hasOuterwear) score += 60;
        if (weather.temp > 25 && !hasOuterwear) score += 60;
        if (weather.condition?.toLowerCase().includes('rain') && hasOuterwear) score += 40;
      }

      if (occasion) {
        if (userPrefs?.occasions && Array.isArray(userPrefs.occasions) && userPrefs.occasions.includes(occasion)) {
          score += 50;
        }
      }

      // Wardrobe-first: prioritize outfits where user owns most items
      const wardrobe = await db.getWardrobe();
      const postItems = post.items || [];
      const ownedItems = postItems.filter(item => 
        wardrobe.some(w => w.id === item.id)
      );
      if (ownedItems.length === postItems.length && postItems.length > 0) {
        score += 300; // Complete outfit from wardrobe
      } else if (ownedItems.length > 0) {
        score += ownedItems.length * 40;
      }

      return { post, score };
    })
  );

  // Sort and return best match
  scoredPosts.sort((a, b) => b.score - a.score);
  return scoredPosts.length > 0 ? scoredPosts[0].post : null;
}
