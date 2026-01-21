-- Fix user ID type from UUID to TEXT to match app's ID format
-- Run this in Supabase SQL Editor to fix the UUID mismatch error

-- Step 1: Drop foreign key constraints that reference users.id
DO $$
BEGIN
  -- Drop foreign keys from posts table
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
             WHERE constraint_name = 'posts_user_id_fkey' AND table_name = 'posts') THEN
    ALTER TABLE posts DROP CONSTRAINT posts_user_id_fkey;
  END IF;
  
  -- Drop foreign keys from comments table
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
             WHERE constraint_name = 'comments_user_id_fkey' AND table_name = 'comments') THEN
    ALTER TABLE comments DROP CONSTRAINT comments_user_id_fkey;
  END IF;
  
  -- Drop foreign keys from stories table
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
             WHERE constraint_name = 'stories_user_id_fkey' AND table_name = 'stories') THEN
    ALTER TABLE stories DROP CONSTRAINT stories_user_id_fkey;
  END IF;
  
  -- Drop foreign keys from collections table
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
             WHERE constraint_name = 'collections_user_id_fkey' AND table_name = 'collections') THEN
    ALTER TABLE collections DROP CONSTRAINT collections_user_id_fkey;
  END IF;
  
  -- Drop foreign keys from follows table
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
             WHERE constraint_name = 'follows_follower_id_fkey' AND table_name = 'follows') THEN
    ALTER TABLE follows DROP CONSTRAINT follows_follower_id_fkey;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
             WHERE constraint_name = 'follows_following_id_fkey' AND table_name = 'follows') THEN
    ALTER TABLE follows DROP CONSTRAINT follows_following_id_fkey;
  END IF;
  
  -- Drop foreign keys from notifications table
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
             WHERE constraint_name = 'notifications_user_id_fkey' AND table_name = 'notifications') THEN
    ALTER TABLE notifications DROP CONSTRAINT notifications_user_id_fkey;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
             WHERE constraint_name = 'notifications_target_user_id_fkey' AND table_name = 'notifications') THEN
    ALTER TABLE notifications DROP CONSTRAINT notifications_target_user_id_fkey;
  END IF;
  
  -- Drop foreign keys from referrals table (if it exists)
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
             WHERE constraint_name = 'referrals_referrer_id_fkey' AND table_name = 'referrals') THEN
    ALTER TABLE referrals DROP CONSTRAINT referrals_referrer_id_fkey;
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints 
             WHERE constraint_name = 'referrals_referred_user_id_fkey' AND table_name = 'referrals') THEN
    ALTER TABLE referrals DROP CONSTRAINT referrals_referred_user_id_fkey;
  END IF;
END $$;

-- Step 2: Change user_id columns in dependent tables to TEXT
DO $$
BEGIN
  -- Change posts.user_id to TEXT
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'posts' AND column_name = 'user_id' AND data_type = 'uuid') THEN
    ALTER TABLE posts ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
  END IF;
  
  -- Change comments.user_id to TEXT
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'comments' AND column_name = 'user_id' AND data_type = 'uuid') THEN
    ALTER TABLE comments ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
  END IF;
  
  -- Change stories.user_id to TEXT
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'stories' AND column_name = 'user_id' AND data_type = 'uuid') THEN
    ALTER TABLE stories ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
  END IF;
  
  -- Change collections.user_id to TEXT
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'collections' AND column_name = 'user_id' AND data_type = 'uuid') THEN
    ALTER TABLE collections ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
  END IF;
  
  -- Change follows.follower_id to TEXT
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'follows' AND column_name = 'follower_id' AND data_type = 'uuid') THEN
    ALTER TABLE follows ALTER COLUMN follower_id TYPE TEXT USING follower_id::TEXT;
  END IF;
  
  -- Change follows.following_id to TEXT
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'follows' AND column_name = 'following_id' AND data_type = 'uuid') THEN
    ALTER TABLE follows ALTER COLUMN following_id TYPE TEXT USING following_id::TEXT;
  END IF;
  
  -- Change notifications.user_id to TEXT
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'notifications' AND column_name = 'user_id' AND data_type = 'uuid') THEN
    ALTER TABLE notifications ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
  END IF;
  
  -- Change notifications.target_user_id to TEXT
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'notifications' AND column_name = 'target_user_id' AND data_type = 'uuid') THEN
    ALTER TABLE notifications ALTER COLUMN target_user_id TYPE TEXT USING target_user_id::TEXT;
  END IF;
  
  -- Change referrals.referrer_id to TEXT (if referrals table exists)
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'referrals' AND column_name = 'referrer_id' AND data_type = 'uuid') THEN
    ALTER TABLE referrals ALTER COLUMN referrer_id TYPE TEXT USING referrer_id::TEXT;
  END IF;
  
  -- Change referrals.referred_user_id to TEXT (if referrals table exists)
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'referrals' AND column_name = 'referred_user_id' AND data_type = 'uuid') THEN
    ALTER TABLE referrals ALTER COLUMN referred_user_id TYPE TEXT USING referred_user_id::TEXT;
  END IF;
END $$;

-- Step 3: Change users.id from UUID to TEXT
-- This is tricky - we need to recreate the table or use a workaround
-- Since we can't directly change PRIMARY KEY type, we'll use ALTER COLUMN with USING clause
DO $$
BEGIN
  -- Check if users.id is UUID and change it to TEXT
  IF EXISTS (SELECT 1 FROM information_schema.columns 
             WHERE table_name = 'users' AND column_name = 'id' AND data_type = 'uuid') THEN
    -- First, drop the primary key constraint with CASCADE to handle dependent objects
    ALTER TABLE users DROP CONSTRAINT IF EXISTS users_pkey CASCADE;
    
    -- Change the column type
    ALTER TABLE users ALTER COLUMN id TYPE TEXT USING id::TEXT;
    
    -- Recreate the primary key
    ALTER TABLE users ADD PRIMARY KEY (id);
  END IF;
END $$;

-- Step 4: Clean up orphaned records (records referencing non-existent users)
-- Delete posts without valid users
DELETE FROM posts 
WHERE user_id NOT IN (SELECT id FROM users);

-- Delete comments without valid users
DELETE FROM comments 
WHERE user_id NOT IN (SELECT id FROM users);

-- Delete stories without valid users
DELETE FROM stories 
WHERE user_id NOT IN (SELECT id FROM users);

-- Delete collections without valid users
DELETE FROM collections 
WHERE user_id NOT IN (SELECT id FROM users);

-- Delete follows without valid users
DELETE FROM follows 
WHERE follower_id NOT IN (SELECT id FROM users) 
   OR following_id NOT IN (SELECT id FROM users);

-- Delete notifications without valid users
DELETE FROM notifications 
WHERE user_id NOT IN (SELECT id FROM users) 
   OR target_user_id NOT IN (SELECT id FROM users);

-- Delete referrals without valid users (if table exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referrals') THEN
    DELETE FROM referrals 
    WHERE referrer_id NOT IN (SELECT id FROM users) 
       OR referred_user_id NOT IN (SELECT id FROM users);
  END IF;
END $$;

-- Step 5: Recreate foreign key constraints with TEXT types
-- Only add constraints if there are no orphaned records
DO $$
BEGIN
  -- Recreate foreign key for posts.user_id
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                 WHERE constraint_name = 'posts_user_id_fkey' AND table_name = 'posts') THEN
    -- Only add constraint if all user_ids exist in users table
    IF NOT EXISTS (
      SELECT 1 FROM posts p 
      WHERE p.user_id NOT IN (SELECT id FROM users)
    ) THEN
      ALTER TABLE posts 
      ADD CONSTRAINT posts_user_id_fkey 
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;
  
  -- Recreate foreign key for comments.user_id
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                 WHERE constraint_name = 'comments_user_id_fkey' AND table_name = 'comments') THEN
    IF NOT EXISTS (
      SELECT 1 FROM comments c 
      WHERE c.user_id NOT IN (SELECT id FROM users)
    ) THEN
      ALTER TABLE comments 
      ADD CONSTRAINT comments_user_id_fkey 
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;
  
  -- Recreate foreign key for stories.user_id
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                 WHERE constraint_name = 'stories_user_id_fkey' AND table_name = 'stories') THEN
    IF NOT EXISTS (
      SELECT 1 FROM stories s 
      WHERE s.user_id NOT IN (SELECT id FROM users)
    ) THEN
      ALTER TABLE stories 
      ADD CONSTRAINT stories_user_id_fkey 
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;
  
  -- Recreate foreign key for collections.user_id
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                 WHERE constraint_name = 'collections_user_id_fkey' AND table_name = 'collections') THEN
    IF NOT EXISTS (
      SELECT 1 FROM collections col 
      WHERE col.user_id NOT IN (SELECT id FROM users)
    ) THEN
      ALTER TABLE collections 
      ADD CONSTRAINT collections_user_id_fkey 
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;
  
  -- Recreate foreign keys for follows table
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                 WHERE constraint_name = 'follows_follower_id_fkey' AND table_name = 'follows') THEN
    IF NOT EXISTS (
      SELECT 1 FROM follows f 
      WHERE f.follower_id NOT IN (SELECT id FROM users)
    ) THEN
      ALTER TABLE follows 
      ADD CONSTRAINT follows_follower_id_fkey 
      FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                 WHERE constraint_name = 'follows_following_id_fkey' AND table_name = 'follows') THEN
    IF NOT EXISTS (
      SELECT 1 FROM follows f 
      WHERE f.following_id NOT IN (SELECT id FROM users)
    ) THEN
      ALTER TABLE follows 
      ADD CONSTRAINT follows_following_id_fkey 
      FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;
  
  -- Recreate foreign keys for notifications table
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                 WHERE constraint_name = 'notifications_user_id_fkey' AND table_name = 'notifications') THEN
    IF NOT EXISTS (
      SELECT 1 FROM notifications n 
      WHERE n.user_id NOT IN (SELECT id FROM users)
    ) THEN
      ALTER TABLE notifications 
      ADD CONSTRAINT notifications_user_id_fkey 
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                 WHERE constraint_name = 'notifications_target_user_id_fkey' AND table_name = 'notifications') THEN
    IF NOT EXISTS (
      SELECT 1 FROM notifications n 
      WHERE n.target_user_id NOT IN (SELECT id FROM users)
    ) THEN
      ALTER TABLE notifications 
      ADD CONSTRAINT notifications_target_user_id_fkey 
      FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE;
    END IF;
  END IF;
  
  -- Recreate foreign keys for referrals table (if it exists)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'referrals') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'referrals_referrer_id_fkey' AND table_name = 'referrals') THEN
      IF NOT EXISTS (
        SELECT 1 FROM referrals r 
        WHERE r.referrer_id NOT IN (SELECT id FROM users)
      ) THEN
        ALTER TABLE referrals 
        ADD CONSTRAINT referrals_referrer_id_fkey 
        FOREIGN KEY (referrer_id) REFERENCES users(id) ON DELETE CASCADE;
      END IF;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'referrals_referred_user_id_fkey' AND table_name = 'referrals') THEN
      IF NOT EXISTS (
        SELECT 1 FROM referrals r 
        WHERE r.referred_user_id NOT IN (SELECT id FROM users)
      ) THEN
        ALTER TABLE referrals 
        ADD CONSTRAINT referrals_referred_user_id_fkey 
        FOREIGN KEY (referred_user_id) REFERENCES users(id) ON DELETE CASCADE;
      END IF;
    END IF;
  END IF;
END $$;

-- Step 5: Update the CREATE TABLE statement for future reference
-- Note: This won't affect existing tables, but ensures new tables use TEXT
-- The users table should now have TEXT id instead of UUID
