import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as AppleAuthentication from 'expo-apple-authentication';
import { AuthRequest, ResponseType, makeRedirectUri } from 'expo-auth-session';
import { db } from '../lib/database';
import { UserData } from '../lib/database';
import { colors } from '../lib/theme';

interface LoginScreenProps {
  onLogin: (isNewUser?: boolean) => void;
}

// Google OAuth Config
const GOOGLE_CLIENT_ID = '143599807524-5eevt0qe0jtue65i8jkvjtnlptcqvrv7.apps.googleusercontent.com';
const GOOGLE_REDIRECT_URI = makeRedirectUri();

// Validation helpers
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

// Validation functions
const validateEmail = (email: string): { valid: boolean; error?: string } => {
  if (!email.trim()) {
    return { valid: false, error: 'Email is required' };
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return { valid: false, error: 'Please enter a valid email address' };
  }
  return { valid: true };
};

const validateUsername = (username: string): { valid: boolean; error?: string } => {
  if (!username.trim()) {
    return { valid: false, error: 'Username is required' };
  }
  const trimmed = username.trim();
  if (trimmed.length < 3) {
    return { valid: false, error: 'Username must be at least 3 characters' };
  }
  if (trimmed.length > 20) {
    return { valid: false, error: 'Username must be less than 20 characters' };
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return { valid: false, error: 'Username can only contain letters, numbers, and underscores' };
  }
  return { valid: true };
};

const validatePassword = (password: string, isSignUp: boolean = false): { valid: boolean; error?: string } => {
  if (!password) {
    return { valid: false, error: 'Password is required' };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { valid: false, error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return { valid: false, error: `Password must be less than ${MAX_PASSWORD_LENGTH} characters` };
  }
  if (isSignUp) {
    // Additional validation for sign up
    if (!/[A-Z]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one uppercase letter' };
    }
    if (!/[a-z]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one lowercase letter' };
    }
    if (!/[0-9]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one number' };
    }
  }
  return { valid: true };
};

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAppleAvailable, setIsAppleAvailable] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'apple' | 'google' | null>(null);
  
  // Form validation states
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  
  // Animation refs
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  
  // Prevent multiple simultaneous operations
  const isProcessing = useRef(false);

  useEffect(() => {
    // Check if Apple Sign-In is available
    AppleAuthentication.isAvailableAsync().then(setIsAppleAvailable);
  }, []);

  // Reset form when switching between login/signup
  useEffect(() => {
    if (isLogin) {
      setUsername('');
      setUsernameError(null);
    }
    setEmailError(null);
    setPasswordError(null);
  }, [isLogin]);

  // Shake animation for errors
  const triggerShake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 50,
        useNativeDriver: true,
      }),
    ]).start();
  }, [shakeAnim]);

  // Check if username is available
  const checkUsernameAvailability = async (username: string): Promise<boolean> => {
    try {
      const allUsers = await db.getAllUsers();
      const isAvailable = !allUsers.some(u => u.username.toLowerCase() === username.toLowerCase().trim());
      return isAvailable;
    } catch (error) {
      console.error('Error checking username availability:', error);
      return false;
    }
  };

  // Generate unique username from email or name
  const generateUniqueUsername = async (baseUsername: string): Promise<string> => {
    const allUsers = await db.getAllUsers();
    let uniqueUsername = baseUsername.toLowerCase().replace(/[^a-z0-9_]/g, '_').substring(0, 20);
    
    if (!allUsers.find(u => u.username.toLowerCase() === uniqueUsername)) {
      return uniqueUsername;
    }
    
    let counter = 1;
    while (counter < 1000) {
      const candidate = `${uniqueUsername}_${counter}`;
      if (!allUsers.find(u => u.username.toLowerCase() === candidate)) {
        return candidate;
      }
      counter++;
    }
    
    // Fallback to timestamp-based username
    return `user_${Date.now()}`;
  };

  const handleLogin = async () => {
    // Prevent multiple simultaneous logins
    if (isProcessing.current) return;
    
    // Validate inputs
    const emailValidation = validateEmail(email);
    const passwordValidation = validatePassword(password, false);
    
    if (!emailValidation.valid) {
      setEmailError(emailValidation.error || null);
      triggerShake();
      return;
    }
    
    if (!passwordValidation.valid) {
      setPasswordError(passwordValidation.error || null);
      triggerShake();
      return;
    }

    isProcessing.current = true;
    setIsLoading(true);
    setEmailError(null);
    setPasswordError(null);
    
    try {
      // Check if user exists in all users list (local + Supabase)
      const allUsers = await db.getAllUsers();
      const existingUser = allUsers.find(u => 
        u.email?.toLowerCase() === email.trim().toLowerCase()
      );
      
      if (existingUser) {
        // User exists - login (no onboarding)
        await db.saveUser(existingUser);
        
        // Sync posts from Supabase after login (don't wait)
        db.syncPostsFromSupabase().catch(err => {
          console.error('Error syncing posts:', err);
        });
        
        setIsLoading(false);
        isProcessing.current = false;
        onLogin(false); // false = existing user, no onboarding
      } else {
        // Create new user - needs onboarding
        const baseUsername = email.split('@')[0];
        const uniqueUsername = await generateUniqueUsername(baseUsername);
        
        const userData: UserData = {
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
          username: uniqueUsername,
          email: email.trim().toLowerCase(),
          followers: 0,
          following: 0,
          posts: 0,
          createdAt: new Date(),
        };
        
        await db.saveUser(userData);
        // Mark onboarding as not complete for new user
        await db.setOnboardingComplete(false);
        
        setIsLoading(false);
        isProcessing.current = false;
        onLogin(true); // true = new user, needs onboarding
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setIsLoading(false);
      isProcessing.current = false;
      
      // Provide specific error messages
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        Alert.alert('Network Error', 'Please check your internet connection and try again.');
      } else {
        Alert.alert('Login Failed', 'Something went wrong. Please try again.');
      }
    }
  };

  const handleSignUp = async () => {
    // Prevent multiple simultaneous signups
    if (isProcessing.current) return;
    
    // Validate all inputs
    const emailValidation = validateEmail(email);
    const usernameValidation = validateUsername(username);
    const passwordValidation = validatePassword(password, true);
    
    let hasErrors = false;
    
    if (!emailValidation.valid) {
      setEmailError(emailValidation.error || null);
      hasErrors = true;
    }
    
    if (!usernameValidation.valid) {
      setUsernameError(usernameValidation.error || null);
      hasErrors = true;
    }
    
    if (!passwordValidation.valid) {
      setPasswordError(passwordValidation.error || null);
      hasErrors = true;
    }
    
    if (hasErrors) {
      triggerShake();
      return;
    }

    isProcessing.current = true;
    setIsLoading(true);
    setEmailError(null);
    setPasswordError(null);
    setUsernameError(null);
    
    try {
      // Check if username or email already exists
      const allUsers = await db.getAllUsers();
      const trimmedEmail = email.trim().toLowerCase();
      const trimmedUsername = username.trim().toLowerCase();
      
      const existingUser = allUsers.find(
        u => u.email?.toLowerCase() === trimmedEmail || 
             u.username.toLowerCase() === trimmedUsername
      );
      
      if (existingUser) {
        if (existingUser.email?.toLowerCase() === trimmedEmail) {
          setEmailError('An account with this email already exists');
        } else {
          setUsernameError('This username is already taken');
        }
        triggerShake();
        setIsLoading(false);
        isProcessing.current = false;
        return;
      }
      
      // Check username availability one more time
      const isUsernameAvailable = await checkUsernameAvailability(trimmedUsername);
      if (!isUsernameAvailable) {
        setUsernameError('This username is already taken');
        triggerShake();
        setIsLoading(false);
        isProcessing.current = false;
        return;
      }
      
      // Create new user - needs onboarding
      const userData: UserData = {
        id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        username: trimmedUsername,
        email: trimmedEmail,
        followers: 0,
        following: 0,
        posts: 0,
        createdAt: new Date(),
      };
      
      await db.saveUser(userData);
      // Mark onboarding as not complete for new user
      await db.setOnboardingComplete(false);
      
      setIsLoading(false);
      isProcessing.current = false;
      onLogin(true); // true = new user, needs onboarding
    } catch (error: any) {
      console.error('Signup error:', error);
      setIsLoading(false);
      isProcessing.current = false;
      
      // Provide specific error messages
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        Alert.alert('Network Error', 'Please check your internet connection and try again.');
      } else if (error.message?.includes('duplicate') || error.message?.includes('already exists')) {
        Alert.alert('Account Exists', 'An account with this email or username already exists.');
      } else {
        Alert.alert('Sign Up Failed', 'Something went wrong. Please try again.');
      }
    }
  };

  const handleSocialLogin = async (provider: 'apple' | 'google', userInfo: {
    id: string;
    email?: string;
    name?: string;
    avatar?: string;
  }) => {
    // Prevent multiple simultaneous social logins
    if (isProcessing.current) return;
    
    isProcessing.current = true;
    
    try {
      // FIRST: Try to find user by provider ID (checks both local and Supabase)
      let existingUser = await db.findUserByProviderId(provider, userInfo.id);
      
      // SECOND: If not found by provider ID, check by email
      if (!existingUser && userInfo.email) {
        const allUsers = await db.getAllUsers();
        existingUser = allUsers.find(u => 
          u.email?.toLowerCase() === userInfo.email?.toLowerCase()
        ) || null;
      }
      
      const providerKey = provider === 'apple' ? 'appleId' : 'googleId';
      
      if (existingUser) {
        // User exists - update with social login info and login (no onboarding)
        const updatedUser: UserData = {
          ...existingUser,
          avatar: userInfo.avatar || existingUser.avatar,
          email: userInfo.email || existingUser.email,
          [providerKey]: userInfo.id, // Ensure provider ID is saved
        };
        
        await db.saveUser(updatedUser);
        
        // Sync posts from Supabase after login (don't wait)
        db.syncPostsFromSupabase().catch(err => {
          console.error('Error syncing posts:', err);
        });
        
        isProcessing.current = false;
        onLogin(false); // false = existing user, no onboarding
      } else {
        // Create new user from social login - needs onboarding
        const baseUsername = userInfo.name 
          ? userInfo.name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')
          : userInfo.email?.split('@')[0] || `user_${Date.now()}`;
        
        const uniqueUsername = await generateUniqueUsername(baseUsername);
        
        const userData: UserData = {
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
          username: uniqueUsername,
          email: userInfo.email?.toLowerCase(),
          avatar: userInfo.avatar,
          followers: 0,
          following: 0,
          posts: 0,
          createdAt: new Date(),
          [providerKey]: userInfo.id, // Save provider ID for future logins
        };
        
        await db.saveUser(userData);
        // Mark onboarding as not complete for new user
        await db.setOnboardingComplete(false);
        
        isProcessing.current = false;
        onLogin(true); // true = new user, needs onboarding
      }
    } catch (error: any) {
      console.error(`${provider} login error:`, error);
      isProcessing.current = false;
      
      // Provide specific error messages
      if (error.code === 'ERR_CANCELED' || error.message?.includes('cancel')) {
        // User canceled - don't show error
        return;
      } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
        Alert.alert('Network Error', 'Please check your internet connection and try again.');
      } else {
        Alert.alert('Sign In Failed', `Failed to sign in with ${provider === 'apple' ? 'Apple' : 'Google'}. Please try again.`);
      }
    } finally {
      setSocialLoading(null);
    }
  };

  const handleAppleSignIn = async () => {
    if (!isAppleAvailable) {
      Alert.alert('Not Available', 'Apple Sign-In is not available on this device');
      return;
    }

    if (isProcessing.current) return;
    
    setSocialLoading('apple');
    
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (credential && credential.user) {
        const fullName = credential.fullName
          ? `${credential.fullName.givenName || ''} ${credential.fullName.familyName || ''}`.trim()
          : undefined;
          
        await handleSocialLogin('apple', {
          id: credential.user,
          email: credential.email || undefined,
          name: fullName,
        });
      }
    } catch (error: any) {
      if (error.code === 'ERR_CANCELED') {
        // User canceled - just reset loading
        setSocialLoading(null);
        isProcessing.current = false;
      } else {
        console.error('Apple Sign-In error:', error);
        Alert.alert('Sign In Failed', 'Failed to sign in with Apple. Please try again.');
        setSocialLoading(null);
        isProcessing.current = false;
      }
    }
  };

  const handleGoogleSignIn = async () => {
    if (isProcessing.current) return;
    
    setSocialLoading('google');
    
    try {
      const request = new AuthRequest({
        clientId: GOOGLE_CLIENT_ID,
        scopes: ['openid', 'profile', 'email'],
        responseType: ResponseType.Token,
        redirectUri: GOOGLE_REDIRECT_URI,
      });

      const result = await request.promptAsync({
        authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      });

      if (result.type === 'success' && result.params.access_token) {
        // Fetch user info from Google
        const userInfoResponse = await fetch(
          `https://www.googleapis.com/oauth2/v2/userinfo?access_token=${result.params.access_token}`,
          {
            method: 'GET',
            headers: {
              'Accept': 'application/json',
            },
          }
        );

        if (!userInfoResponse.ok) {
          throw new Error('Failed to fetch user info from Google');
        }

        const userInfo = await userInfoResponse.json();

        if (!userInfo.id || !userInfo.email) {
          throw new Error('Invalid user info from Google');
        }

        await handleSocialLogin('google', {
          id: userInfo.id,
          email: userInfo.email,
          name: userInfo.name,
          avatar: userInfo.picture,
        });
      } else if (result.type === 'cancel') {
        setSocialLoading(null);
        isProcessing.current = false;
      } else {
        throw new Error('Google sign-in failed');
      }
    } catch (error: any) {
      console.error('Google Sign-In error:', error);
      setSocialLoading(null);
      isProcessing.current = false;
      
      if (error.message?.includes('network') || error.message?.includes('fetch')) {
        Alert.alert('Network Error', 'Please check your internet connection and try again.');
      } else {
        Alert.alert('Sign In Failed', 'Failed to sign in with Google. Please try again.');
      }
    }
  };

  // Real-time validation
  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (emailError && text.trim()) {
      const validation = validateEmail(text);
      if (validation.valid) {
        setEmailError(null);
      }
    }
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (passwordError && text) {
      const validation = validatePassword(text, !isLogin);
      if (validation.valid) {
        setPasswordError(null);
      }
    }
  };

  const handleUsernameChange = (text: string) => {
    // Only allow valid characters
    const cleaned = text.replace(/[^a-zA-Z0-9_]/g, '');
    setUsername(cleaned);
    if (usernameError && cleaned.trim()) {
      const validation = validateUsername(cleaned);
      if (validation.valid) {
        setUsernameError(null);
      }
    }
  };

  const toggleLoginSignup = () => {
    setIsLogin(!isLogin);
    setEmailError(null);
    setPasswordError(null);
    setUsernameError(null);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo */}
          <Animated.View 
            style={[
              styles.logoContainer,
              { opacity: fadeAnim }
            ]}
          >
            <Text style={styles.logo}>Farbora</Text>
            <Text style={styles.tagline}>Where fashion meets creativity</Text>
          </Animated.View>

          {/* Form */}
          <Animated.View 
            style={[
              styles.formContainer,
              { transform: [{ translateX: shakeAnim }] }
            ]}
          >
            {!isLogin && (
              <View style={styles.inputWrapper}>
                <View style={[
                  styles.inputContainer,
                  usernameError && styles.inputContainerError
                ]}>
                  <Ionicons 
                    name="person-outline" 
                    size={20} 
                    color={usernameError ? '#ff3040' : '#8e8e8e'} 
                    style={styles.inputIcon} 
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Username"
                    placeholderTextColor="#8e8e8e"
                    value={username}
                    onChangeText={handleUsernameChange}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={20}
                    editable={!isLoading}
                  />
                </View>
                {usernameError && (
                  <Text style={styles.errorText}>{usernameError}</Text>
                )}
              </View>
            )}

            <View style={styles.inputWrapper}>
              <View style={[
                styles.inputContainer,
                emailError && styles.inputContainerError
              ]}>
                <Ionicons 
                  name="mail-outline" 
                  size={20} 
                  color={emailError ? '#ff3040' : '#8e8e8e'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  placeholderTextColor="#8e8e8e"
                  value={email}
                  onChangeText={handleEmailChange}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  editable={!isLoading}
                />
              </View>
              {emailError && (
                <Text style={styles.errorText}>{emailError}</Text>
              )}
            </View>

            <View style={styles.inputWrapper}>
              <View style={[
                styles.inputContainer,
                passwordError && styles.inputContainerError
              ]}>
                <Ionicons 
                  name="lock-closed-outline" 
                  size={20} 
                  color={passwordError ? '#ff3040' : '#8e8e8e'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor="#8e8e8e"
                  value={password}
                  onChangeText={handlePasswordChange}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete={isLogin ? 'password' : 'password-new'}
                  editable={!isLoading}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeIcon}
                  disabled={isLoading}
                >
                  <Ionicons 
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'} 
                    size={20} 
                    color="#8e8e8e" 
                  />
                </TouchableOpacity>
              </View>
              {passwordError && (
                <Text style={styles.errorText}>{passwordError}</Text>
              )}
              {!isLogin && !passwordError && password.length > 0 && (
                <Text style={styles.hintText}>
                  Must contain uppercase, lowercase, and number
                </Text>
              )}
            </View>

            {isLogin && (
              <TouchableOpacity 
                style={styles.forgotButton}
                disabled={isLoading}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.submitButton, 
                (isLoading || isProcessing.current) && styles.submitButtonDisabled
              ]}
              onPress={isLogin ? handleLogin : handleSignUp}
              disabled={isLoading || isProcessing.current}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {isLogin ? 'Log In' : 'Sign Up'}
                </Text>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Social Login */}
            <TouchableOpacity 
              style={[
                styles.socialButton, 
                (socialLoading === 'google' || isProcessing.current) && styles.socialButtonDisabled
              ]}
              onPress={handleGoogleSignIn}
              disabled={!!socialLoading || isProcessing.current}
              activeOpacity={0.7}
            >
              {socialLoading === 'google' ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Ionicons name="logo-google" size={20} color="#000" />
              )}
              <Text style={styles.socialButtonText}>
                {socialLoading === 'google' ? 'Signing in...' : 'Continue with Google'}
              </Text>
            </TouchableOpacity>

            {isAppleAvailable && (
              <TouchableOpacity 
                style={[
                  styles.socialButton, 
                  (socialLoading === 'apple' || isProcessing.current) && styles.socialButtonDisabled
                ]}
                onPress={handleAppleSignIn}
                disabled={!!socialLoading || isProcessing.current}
                activeOpacity={0.7}
              >
                {socialLoading === 'apple' ? (
                  <ActivityIndicator size="small" color={colors.textPrimary} />
                ) : (
                  <Ionicons name="logo-apple" size={20} color={colors.textPrimary} />
                )}
                <Text style={styles.socialButtonText}>
                  {socialLoading === 'apple' ? 'Signing in...' : 'Continue with Apple'}
                </Text>
              </TouchableOpacity>
            )}
          </Animated.View>

          {/* Toggle Login/Signup */}
          <View style={styles.toggleContainer}>
            <Text style={styles.toggleText}>
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
            </Text>
            <TouchableOpacity 
              onPress={toggleLoginSignup}
              disabled={isLoading || isProcessing.current}
            >
              <Text style={styles.toggleLink}>
                {isLogin ? 'Sign Up' : 'Log In'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 32,
    paddingTop: 60,
    paddingBottom: 40,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    fontSize: 42,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -1,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  formContainer: {
    marginBottom: 32,
  },
  inputWrapper: {
    marginBottom: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8E8E8',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    minHeight: 52,
  },
  inputContainerError: {
    borderColor: '#ff3040',
    borderWidth: 1.5,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: colors.textPrimary,
  },
  eyeIcon: {
    padding: 4,
    marginLeft: 8,
  },
  errorText: {
    color: '#ff3040',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 16,
    fontWeight: '500',
  },
  hintText: {
    color: '#8e8e8e',
    fontSize: 11,
    marginTop: 4,
    marginLeft: 16,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotText: {
    fontSize: 14,
    color: '#6B6B6B',
    fontWeight: '500',
  },
  submitButton: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    minHeight: 52,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    color: colors.textTertiary,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 12,
    backgroundColor: colors.surface,
    minHeight: 48,
  },
  socialButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  socialButtonDisabled: {
    opacity: 0.6,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  toggleLink: {
    fontSize: 15,
    color: colors.textPrimary,
    fontWeight: '600',
  },
});
