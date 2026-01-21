export type PostType = 'real' | 'digital';

export interface OutfitItem {
  id: string;
  name: string;
  brand?: string;
  price?: number;
  affiliateLink?: string;
  imageUrl?: string;
  category: 'top' | 'bottom' | 'shoes' | 'accessories' | 'outerwear' | 'other';
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  username: string;
  userAvatar?: string;
  text: string;
  createdAt: Date;
}

export interface BasePost {
  id: string;
  userId: string;
  username: string;
  userAvatar?: string;
  createdAt: Date;
  likes: number;
  likedBy: string[]; // user IDs
  comments: number;
  saves: number;
  savedBy: string[]; // user IDs
  type: PostType;
  caption?: string;
  gender?: 'male' | 'female' | 'non-binary' | 'unisex'; // Gender target for the outfit
}

export interface RealPost extends BasePost {
  type: 'real';
  imageUrl: string;
  items: OutfitItem[];
  aiSuggestions?: {
    cheaperAlternatives?: OutfitItem[];
    similarStyles?: OutfitItem[];
  };
  aiAnalysis?: {
    detectedStyle?: string[];
    targetAudience?: string;
    predictedEngagement?: {
      likes: number;
      saves: number;
      comments: number;
      reach: number;
    };
    qualityScore?: number;
  };
}

export interface DigitalPost extends BasePost {
  type: 'digital';
  outfitImageUrl: string; // Generated outfit image
  items: OutfitItem[];
  remixCount: number;
  originalPostId?: string; // If this is a remix
}

export type Post = RealPost | DigitalPost;



