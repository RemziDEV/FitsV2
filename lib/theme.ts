// Farbora Design System - Unique Branding & Identity

export const colors = {
  // Primary Brand Colors
  primary: '#FF6B9D', // Vibrant pink
  primaryDark: '#E55A8A',
  primaryLight: '#FF8FB3',
  
  // Secondary Colors
  secondary: '#9B59B6', // Purple
  secondaryDark: '#8E44AD',
  secondaryLight: '#BB8FCE',
  
  // Accent Colors
  accent: '#FFD93D', // Golden yellow
  accentDark: '#F4C430',
  
  // Neutral Colors (Dark Mode)
  background: '#000000',
  surface: '#1A1A1A',
  surfaceElevated: '#2A2A2A',
  
  // Text Colors (Dark Mode)
  textPrimary: '#FFFFFF',
  textSecondary: '#B0B0B0',
  textTertiary: '#808080',
  textInverse: '#1A1A1A',
  
  // Border & Divider (Dark Mode)
  border: '#333333',
  divider: '#2A2A2A',
  
  // Status Colors
  success: '#10B981',
  error: '#EF4444',
  warning: '#F59E0B',
  info: '#3B82F6',
  
  // Social Colors
  like: '#EF4444',
  save: '#000000',
  share: '#3B82F6',
  
  // Gradient
  gradientStart: '#FF6B9D',
  gradientEnd: '#9B59B6',
  
  // Shadows (Dark Mode - lighter shadows for dark backgrounds)
  shadowLight: 'rgba(0, 0, 0, 0.3)',
  shadowMedium: 'rgba(0, 0, 0, 0.5)',
  shadowHeavy: 'rgba(0, 0, 0, 0.7)',
};

export const typography = {
  // Font Families (using system fonts for now, can add custom fonts later)
  fontFamily: {
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
  },
  
  // Font Sizes
  fontSize: {
    xs: 11,
    sm: 13,
    base: 15,
    lg: 17,
    xl: 19,
    '2xl': 21,
    '3xl': 24,
    '4xl': 28,
  },
  
  // Line Heights
  lineHeight: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
  },
  
  // Font Weights
  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
};

export const borderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 20,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: colors.shadowLight,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: colors.shadowMedium,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: colors.shadowHeavy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 6,
  },
  xl: {
    shadowColor: colors.shadowHeavy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 10,
  },
};

export const animations = {
  fast: 150,
  normal: 250,
  slow: 350,
  spring: {
    tension: 300,
    friction: 30,
  },
};
