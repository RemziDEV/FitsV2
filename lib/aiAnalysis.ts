import { Post, OutfitItem } from '../types/post';
import { db } from './database';
import { UserPreferences } from './database';

// AI Analysis Interface
export interface AIAnalysis {
  // Style Analysis
  detectedStyle: string[]; // e.g., ['streetwear', 'casual', 'minimalist']
  colorPalette: string[]; // Dominant colors in the outfit
  season: 'spring' | 'summer' | 'fall' | 'winter' | 'all-season';
  occasion: string[]; // e.g., ['everyday', 'party', 'work']
  
  // Target Audience
  targetGender: 'male' | 'female' | 'non-binary' | 'unisex';
  targetAgeRange: { min: number; max: number };
  targetStylePreferences: string[];
  targetBudgetRange: { min: number; max: number };
  
  // Engagement Prediction
  predictedEngagement: {
    likes: number;
    saves: number;
    comments: number;
    reach: number;
  };
  
  // Recommendations
  optimalPostingTime: string;
  suggestedHashtags: string[];
  suggestedCaption: string;
  improvementTips: string[];
  
  // Item Analysis
  itemCategories: string[];
  brandDiversity: number; // 0-1 score
  priceRange: { min: number; max: number; average: number };
  qualityScore: number; // 0-100
}

// Simulate AI analysis (in production, this would call a real AI service)
export async function analyzePostWithAI(
  imageUri: string,
  items: OutfitItem[],
  caption: string
): Promise<AIAnalysis> {
  // Simulate AI processing delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Extract information from items
  const categories = items.map(item => item.category);
  const brands = items.map(item => item.brand).filter(Boolean) as string[];
  const prices = items.map(item => item.price || 0).filter(p => p > 0);
  
  // Detect style from items and categories
  const detectedStyle = detectStyle(categories, brands, prices);
  
  // Detect color palette (simplified - in production would analyze image)
  const colorPalette = detectColorPalette(categories, brands);
  
  // Determine season based on items
  const season = detectSeason(categories);
  
  // Determine occasion
  const occasion = detectOccasion(categories, detectedStyle);
  
  // Determine target gender (from items and style)
  const targetGender = detectTargetGender(categories, detectedStyle);
  
  // Calculate target age range
  const targetAgeRange = detectTargetAgeRange(detectedStyle, brands);
  
  // Calculate price range
  const priceRange = {
    min: prices.length > 0 ? Math.min(...prices) : 0,
    max: prices.length > 0 ? Math.max(...prices) : 0,
    average: prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0,
  };
  
  // Predict engagement
  const predictedEngagement = predictEngagement(detectedStyle, priceRange, brands);
  
  // Generate recommendations
  const optimalPostingTime = getOptimalPostingTime();
  const suggestedHashtags = generateHashtags(detectedStyle, categories, brands);
  const suggestedCaption = generateCaption(caption, detectedStyle, items);
  const improvementTips = generateImprovementTips(items, detectedStyle, priceRange);
  
  // Calculate quality score
  const qualityScore = calculateQualityScore(items, detectedStyle, priceRange);
  
  // Brand diversity
  const brandDiversity = brands.length > 0 ? Math.min(1, brands.length / items.length) : 0;
  
  return {
    detectedStyle,
    colorPalette,
    season,
    occasion,
    targetGender,
    targetAgeRange,
    targetStylePreferences: detectedStyle,
    targetBudgetRange: {
      min: priceRange.min * 0.7,
      max: priceRange.max * 1.3,
    },
    predictedEngagement,
    optimalPostingTime,
    suggestedHashtags,
    suggestedCaption,
    improvementTips,
    itemCategories: [...new Set(categories)],
    brandDiversity,
    priceRange,
    qualityScore,
  };
}

// Style detection based on items
function detectStyle(categories: string[], brands: string[], prices: number[]): string[] {
  const styles: string[] = [];
  const avgPrice = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
  
  // Streetwear detection
  if (categories.includes('shoes') && categories.includes('top') && avgPrice > 500) {
    styles.push('streetwear');
  }
  
  // Minimalist detection
  if (categories.length <= 3 && avgPrice < 1000) {
    styles.push('minimalist');
  }
  
  // Casual detection
  if (categories.includes('top') && categories.includes('bottom')) {
    styles.push('casual');
  }
  
  // Luxury detection
  if (avgPrice > 2000 || brands.some(b => ['gucci', 'prada', 'versace', 'dior'].includes(b.toLowerCase()))) {
    styles.push('luxury');
  }
  
  // Vintage detection
  if (brands.some(b => ['vintage', 'thrift', 'retro'].some(v => b.toLowerCase().includes(v)))) {
    styles.push('vintage');
  }
  
  // Sporty detection
  if (categories.includes('shoes') && categories.some(c => ['outerwear', 'top'].includes(c))) {
    styles.push('sporty');
  }
  
  return styles.length > 0 ? styles : ['casual'];
}

// Color palette detection (simplified)
function detectColorPalette(categories: string[], brands: string[]): string[] {
  // In production, this would analyze the actual image
  const colors = ['#000000', '#FFFFFF', '#808080']; // Default neutral
  return colors;
}

// Season detection
function detectSeason(categories: string[]): 'spring' | 'summer' | 'fall' | 'winter' | 'all-season' {
  if (categories.includes('outerwear')) {
    return 'winter';
  }
  if (!categories.includes('outerwear') && categories.length <= 2) {
    return 'summer';
  }
  return 'all-season';
}

// Occasion detection
function detectOccasion(categories: string[], styles: string[]): string[] {
  const occasions: string[] = [];
  
  if (styles.includes('casual')) {
    occasions.push('everyday');
  }
  if (styles.includes('luxury')) {
    occasions.push('party', 'formal');
  }
  if (styles.includes('sporty')) {
    occasions.push('sport', 'active');
  }
  if (categories.includes('outerwear')) {
    occasions.push('outdoor');
  }
  
  return occasions.length > 0 ? occasions : ['everyday'];
}

// Target gender detection
function detectTargetGender(categories: string[], styles: string[]): 'male' | 'female' | 'non-binary' | 'unisex' {
  // In production, this would analyze the image to detect gender
  // For now, return unisex as default
  return 'unisex';
}

// Target age range detection
function detectTargetAgeRange(styles: string[], brands: string[]): { min: number; max: number } {
  if (styles.includes('streetwear')) {
    return { min: 16, max: 30 };
  }
  if (styles.includes('luxury')) {
    return { min: 25, max: 50 };
  }
  if (styles.includes('vintage')) {
    return { min: 20, max: 40 };
  }
  return { min: 18, max: 35 };
}

// Predict engagement
function predictEngagement(styles: string[], priceRange: { min: number; max: number; average: number }, brands: string[]): {
  likes: number;
  saves: number;
  comments: number;
  reach: number;
} {
  let baseScore = 50;
  
  // Style boost
  if (styles.includes('streetwear')) baseScore += 30;
  if (styles.includes('luxury')) baseScore += 20;
  if (styles.includes('minimalist')) baseScore += 15;
  
  // Brand boost
  if (brands.length > 0) baseScore += 10;
  
  // Price range boost (affordable but quality)
  if (priceRange.average > 200 && priceRange.average < 1000) baseScore += 20;
  
  const likes = Math.round(baseScore * (0.8 + Math.random() * 0.4));
  const saves = Math.round(likes * 0.3);
  const comments = Math.round(likes * 0.1);
  const reach = Math.round(likes * 5);
  
  return { likes, saves, comments, reach };
}

// Get optimal posting time
function getOptimalPostingTime(): string {
  const now = new Date();
  const hour = now.getHours();
  
  // Best times: 8-10 AM, 12-2 PM, 5-7 PM
  if (hour >= 8 && hour <= 10) return 'Now is optimal!';
  if (hour >= 12 && hour <= 14) return 'Good time to post';
  if (hour >= 17 && hour <= 19) return 'Peak engagement time';
  
  return 'Post in 2-3 hours for better reach';
}

// Generate hashtags
function generateHashtags(styles: string[], categories: string[], brands: string[]): string[] {
  const hashtags: string[] = [];
  
  styles.forEach(style => {
    hashtags.push(`#${style}`, `#${style}style`, `#${style}fashion`);
  });
  
  categories.forEach(category => {
    hashtags.push(`#${category}`, `#${category}outfit`);
  });
  
  brands.forEach(brand => {
    if (brand) hashtags.push(`#${brand.toLowerCase().replace(/\s+/g, '')}`);
  });
  
  hashtags.push('#outfit', '#fashion', '#style', '#ootd');
  
  return hashtags.slice(0, 15);
}

// Generate caption suggestion
function generateCaption(currentCaption: string, styles: string[], items: OutfitItem[]): string {
  if (currentCaption) return currentCaption;
  
  const styleText = styles.join(' & ');
  const itemCount = items.length;
  
  return `${styleText} vibes ✨ ${itemCount} pieces that work perfectly together. What do you think? 👀`;
}

// Generate improvement tips
function generateImprovementTips(items: OutfitItem[], styles: string[], priceRange: { min: number; max: number; average: number }): string[] {
  const tips: string[] = [];
  
  if (items.length < 3) {
    tips.push('Add more items to create a complete outfit');
  }
  
  if (priceRange.average > 2000) {
    tips.push('Consider adding budget-friendly alternatives');
  }
  
  if (!styles.includes('casual') && !styles.includes('streetwear')) {
    tips.push('Try adding casual elements for broader appeal');
  }
  
  if (items.filter(i => i.brand).length < items.length * 0.5) {
    tips.push('Add brand names for better discoverability');
  }
  
  return tips.length > 0 ? tips : ['Your outfit looks great! Ready to post 🚀'];
}

// Calculate quality score
function calculateQualityScore(items: OutfitItem[], styles: string[], priceRange: { min: number; max: number; average: number }): number {
  let score = 50;
  
  // Item count
  if (items.length >= 3) score += 15;
  if (items.length >= 5) score += 10;
  
  // Brand diversity
  const brands = items.filter(i => i.brand).length;
  if (brands >= items.length * 0.5) score += 15;
  
  // Style detection
  if (styles.length > 0) score += 10;
  
  // Price range (affordable but quality)
  if (priceRange.average > 100 && priceRange.average < 1500) score += 10;
  
  return Math.min(100, score);
}

// Analyze user preferences to find best target audience
export async function findOptimalTargetAudience(post: Post, aiAnalysis: AIAnalysis): Promise<string[]> {
  const allUsers = await db.getAllUsers();
  const allPreferences = await Promise.all(
    allUsers.map(async user => {
      const prefs = await db.getUserPreferences();
      return { userId: user.id, prefs };
    })
  );
  
  // Find users that match target audience
  const matchingUsers = allPreferences
    .filter(({ prefs }) => {
      if (!prefs) return false;
      
      // Gender match
      if (prefs.gender && aiAnalysis.targetGender !== 'unisex') {
        if (prefs.gender !== aiAnalysis.targetGender && prefs.gender !== 'non-binary') {
          return false;
        }
      }
      
      // Style match
      if (prefs.styles && prefs.styles.length > 0) {
        const styleMatch = prefs.styles.some(style => 
          aiAnalysis.targetStylePreferences.some(targetStyle => 
            targetStyle.toLowerCase().includes(style.toLowerCase())
          )
        );
        if (!styleMatch) return false;
      }
      
      // Budget match
      if (prefs.budget) {
        const budgetOverlap = 
          prefs.budget.max >= aiAnalysis.targetBudgetRange.min &&
          prefs.budget.min <= aiAnalysis.targetBudgetRange.max;
        if (!budgetOverlap) return false;
      }
      
      return true;
    })
    .map(({ userId }) => userId);
  
  return matchingUsers;
}

// Update post with AI insights for better personalization
export async function enhancePostWithAI(post: Post, aiAnalysis: AIAnalysis): Promise<Post> {
  // Add AI-detected metadata to post
  return {
    ...post,
    // Store AI insights (would be stored in database in production)
    aiAnalysis: {
      detectedStyle: aiAnalysis.detectedStyle,
      targetAudience: aiAnalysis.targetGender,
      predictedEngagement: aiAnalysis.predictedEngagement,
      qualityScore: aiAnalysis.qualityScore,
    },
  } as Post;
}
