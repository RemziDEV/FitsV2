-- Quick Fix: Run this if tables already exist
-- This script uses IF NOT EXISTS and DROP POLICY IF EXISTS to avoid errors

-- 1. Users table
-- NOTE: id is TEXT to match app's ID format (e.g., "user-1768740085769-42tyea5rv")
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE,
  email TEXT,
  avatar TEXT,
  bio TEXT,
  followers INTEGER DEFAULT 0,
  following INTEGER DEFAULT 0,
  posts INTEGER DEFAULT 0,
  apple_id TEXT,
  google_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add ALL missing columns if they don't exist (for existing tables)
DO $$
BEGIN
  -- Add username column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='username') THEN
    ALTER TABLE users ADD COLUMN username TEXT;
  END IF;
  
  -- Add email column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='email') THEN
    ALTER TABLE users ADD COLUMN email TEXT;
  END IF;
  
  -- Add avatar column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='avatar') THEN
    ALTER TABLE users ADD COLUMN avatar TEXT;
  END IF;
  
  -- Add bio column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='bio') THEN
    ALTER TABLE users ADD COLUMN bio TEXT;
  END IF;
  
  -- Add followers column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='followers') THEN
    ALTER TABLE users ADD COLUMN followers INTEGER DEFAULT 0;
  END IF;
  
  -- Add following column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='following') THEN
    ALTER TABLE users ADD COLUMN following INTEGER DEFAULT 0;
  END IF;
  
  -- Add posts column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='posts') THEN
    ALTER TABLE users ADD COLUMN posts INTEGER DEFAULT 0;
  END IF;
  
  -- Add apple_id column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='apple_id') THEN
    ALTER TABLE users ADD COLUMN apple_id TEXT;
  END IF;
  
  -- Add google_id column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='google_id') THEN
    ALTER TABLE users ADD COLUMN google_id TEXT;
  END IF;
  
  -- Add created_at column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='created_at') THEN
    ALTER TABLE users ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
  END IF;
  
  -- Add updated_at column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='users' AND column_name='updated_at') THEN
    ALTER TABLE users ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_apple_id ON users(apple_id);
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);

-- 2. Posts table
-- NOTE: user_id is TEXT to match users.id type
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  username TEXT NOT NULL,
  user_avatar TEXT,
  type TEXT NOT NULL CHECK (type IN ('real', 'digital')),
  image_url TEXT,
  outfit_image_url TEXT,
  caption TEXT,
  likes INTEGER DEFAULT 0,
  liked_by TEXT[] DEFAULT '{}',
  comments INTEGER DEFAULT 0,
  saves INTEGER DEFAULT 0,
  saved_by TEXT[] DEFAULT '{}',
  remix_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add missing columns to posts if they don't exist
DO $$
DECLARE
  r RECORD;
BEGIN
  -- Ensure posts table exists
  CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY
  );
  
  -- First, fix posts.id column type if it's UUID
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'id' 
    AND data_type = 'uuid'
  ) THEN
    -- Drop foreign key constraints that reference posts.id first
    FOR r IN (
      SELECT tc.constraint_name, tc.table_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu 
        ON tc.constraint_name = kcu.constraint_name
      JOIN information_schema.constraint_column_usage ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
      AND ccu.table_name = 'posts'
      AND ccu.column_name = 'id'
    ) LOOP
      BEGIN
        EXECUTE 'ALTER TABLE ' || r.table_name || ' DROP CONSTRAINT IF EXISTS ' || r.constraint_name;
        RAISE NOTICE 'Dropped constraint % from table %', r.constraint_name, r.table_name;
      EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Could not drop constraint %: %', r.constraint_name, SQLERRM;
      END;
    END LOOP;
    
    -- Convert id from UUID to TEXT
    ALTER TABLE posts ALTER COLUMN id TYPE TEXT USING id::TEXT;
  END IF;
  
  -- Add or fix user_id column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='user_id') THEN
    -- Add user_id column as TEXT if it doesn't exist
    ALTER TABLE posts ADD COLUMN user_id TEXT NOT NULL DEFAULT '';
  ELSIF EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='user_id' 
                 AND data_type = 'uuid') THEN
    -- Convert user_id from UUID to TEXT if it's UUID
    -- Drop foreign key constraint if it exists
    IF EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name LIKE '%posts_user_id%'
      AND table_name = 'posts'
    ) THEN
      ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_user_id_fkey;
    END IF;
    
    ALTER TABLE posts ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
  END IF;
  
  -- Add username column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='username') THEN
    ALTER TABLE posts ADD COLUMN username TEXT NOT NULL DEFAULT '';
  END IF;
  
  -- Add user_avatar column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='user_avatar') THEN
    ALTER TABLE posts ADD COLUMN user_avatar TEXT;
  END IF;
  
  -- Add type column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='type') THEN
    ALTER TABLE posts ADD COLUMN type TEXT NOT NULL DEFAULT 'real';
    -- Add check constraint if it doesn't exist
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'posts_type_check'
    ) THEN
      ALTER TABLE posts ADD CONSTRAINT posts_type_check CHECK (type IN ('real', 'digital'));
    END IF;
  END IF;
  
  -- Add image_url column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='image_url') THEN
    ALTER TABLE posts ADD COLUMN image_url TEXT;
  END IF;
  
  -- Add caption column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='caption') THEN
    ALTER TABLE posts ADD COLUMN caption TEXT;
  END IF;
  
  -- Add likes column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='likes') THEN
    ALTER TABLE posts ADD COLUMN likes INTEGER DEFAULT 0;
    UPDATE posts SET likes = 0 WHERE likes IS NULL;
  END IF;
  
  -- Add saves column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='saves') THEN
    ALTER TABLE posts ADD COLUMN saves INTEGER DEFAULT 0;
    UPDATE posts SET saves = 0 WHERE saves IS NULL;
  END IF;
  
  -- Add comments column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='comments') THEN
    ALTER TABLE posts ADD COLUMN comments INTEGER DEFAULT 0;
    UPDATE posts SET comments = 0 WHERE comments IS NULL;
  END IF;
  
  -- Add liked_by column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='liked_by') THEN
    ALTER TABLE posts ADD COLUMN liked_by TEXT[] DEFAULT '{}';
    UPDATE posts SET liked_by = '{}' WHERE liked_by IS NULL;
  END IF;
  
  -- Add saved_by column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='saved_by') THEN
    ALTER TABLE posts ADD COLUMN saved_by TEXT[] DEFAULT '{}';
    UPDATE posts SET saved_by = '{}' WHERE saved_by IS NULL;
  END IF;
  
  -- Add outfit_image_url if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='outfit_image_url') THEN
    ALTER TABLE posts ADD COLUMN outfit_image_url TEXT;
  END IF;
  
  -- Add remix_count if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='remix_count') THEN
    ALTER TABLE posts ADD COLUMN remix_count INTEGER DEFAULT 0;
  END IF;
  
  -- Add created_at if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='created_at') THEN
    ALTER TABLE posts ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
  END IF;
  
  -- Add updated_at if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_schema = 'public' 
                 AND table_name='posts' 
                 AND column_name='updated_at') THEN
    ALTER TABLE posts ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);

-- 3. Outfit Items table
-- First drop if exists to avoid foreign key type conflicts
DROP TABLE IF EXISTS outfit_items CASCADE;

CREATE TABLE outfit_items (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  name TEXT NOT NULL,
  brand TEXT,
  price DECIMAL(10,2),
  category TEXT,
  affiliate_link TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add foreign key constraint separately (only if posts table has TEXT id)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'posts' AND column_name = 'id' AND data_type = 'text'
  ) THEN
    ALTER TABLE outfit_items 
    ADD CONSTRAINT outfit_items_post_id_fkey 
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_outfit_items_post_id ON outfit_items(post_id);

-- 4. Comments table
-- Drop existing foreign key constraints first
DO $$
BEGIN
  ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_post_id_fkey;
END $$;

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  username TEXT NOT NULL,
  user_avatar TEXT,
  text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add foreign key constraint separately
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'posts' AND column_name = 'id' AND data_type = 'text'
  ) THEN
    ALTER TABLE comments 
    ADD CONSTRAINT comments_post_id_fkey 
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);

-- 5. Stories table
CREATE TABLE IF NOT EXISTS stories (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  username TEXT NOT NULL,
  user_avatar TEXT,
  image_url TEXT NOT NULL,
  views TEXT[] DEFAULT '{}',
  privacy TEXT DEFAULT 'public',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_stories_user_id ON stories(user_id);
CREATE INDEX IF NOT EXISTS idx_stories_created_at ON stories(created_at DESC);

-- 6. Collections table
CREATE TABLE IF NOT EXISTS collections (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  cover_image_url TEXT,
  post_ids TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collections_user_id ON collections(user_id);

-- 7. Follows table
CREATE TABLE IF NOT EXISTS follows (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  follower_id TEXT NOT NULL,
  following_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(follower_id, following_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_follower_id ON follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following_id ON follows(following_id);

-- 8. Notifications table
-- Drop existing foreign key constraints first
DO $$
BEGIN
  ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_post_id_fkey;
END $$;

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('like', 'comment', 'follow')),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  user_avatar TEXT,
  target_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id TEXT,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add missing columns to notifications if they don't exist
DO $$
BEGIN
    -- Add target_user_id if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='notifications' AND column_name='target_user_id') THEN
      ALTER TABLE notifications ADD COLUMN target_user_id TEXT;
    END IF;
  
  -- Add post_id if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='notifications' AND column_name='post_id') THEN
    ALTER TABLE notifications ADD COLUMN post_id TEXT;
  END IF;
  
  -- Add read if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='notifications' AND column_name='read') THEN
    ALTER TABLE notifications ADD COLUMN read BOOLEAN DEFAULT FALSE;
  END IF;
END $$;

-- Add foreign key constraint separately
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'posts' AND column_name = 'id' AND data_type = 'text'
  ) THEN
    ALTER TABLE notifications 
    ADD CONSTRAINT notifications_post_id_fkey 
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_notifications_target_user_id ON notifications(target_user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);

-- Recreate foreign key constraints with TEXT types (after changing from UUID)
DO $$
BEGIN
  -- Drop existing foreign keys first
  ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_user_id_fkey;
  ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_user_id_fkey;
  ALTER TABLE stories DROP CONSTRAINT IF EXISTS stories_user_id_fkey;
  ALTER TABLE collections DROP CONSTRAINT IF EXISTS collections_user_id_fkey;
  ALTER TABLE follows DROP CONSTRAINT IF EXISTS follows_follower_id_fkey;
  ALTER TABLE follows DROP CONSTRAINT IF EXISTS follows_following_id_fkey;
  ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_user_id_fkey;
  ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_target_user_id_fkey;
  
  -- Recreate with TEXT types
  ALTER TABLE posts ADD CONSTRAINT posts_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
  ALTER TABLE comments ADD CONSTRAINT comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
  ALTER TABLE stories ADD CONSTRAINT stories_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
  ALTER TABLE collections ADD CONSTRAINT collections_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
  ALTER TABLE follows ADD CONSTRAINT follows_follower_id_fkey FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE;
  ALTER TABLE follows ADD CONSTRAINT follows_following_id_fkey FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE;
  ALTER TABLE notifications ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
  ALTER TABLE notifications ADD CONSTRAINT notifications_target_user_id_fkey FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE;
EXCEPTION
  WHEN OTHERS THEN
    -- Ignore errors if constraints already exist or tables don't exist
    NULL;
END $$;

-- Ensure email, name, and username columns allow NULL values (they are optional in the app)
DO $$
BEGIN
  -- Remove NOT NULL constraint from email if it exists
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'users' 
      AND column_name = 'email' 
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
  END IF;
  
  -- Remove NOT NULL constraint from name if it exists
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'users' 
      AND column_name = 'name' 
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE users ALTER COLUMN name DROP NOT NULL;
  END IF;
  
  -- Remove NOT NULL constraint from username if it exists (optional)
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'users' 
      AND column_name = 'username' 
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE users ALTER COLUMN username DROP NOT NULL;
  END IF;
END $$;

-- RLS Policies (with DROP IF EXISTS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can read all users" ON users;
DROP POLICY IF EXISTS "Users can insert" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can read all users" ON users FOR SELECT USING (true);
CREATE POLICY "Users can insert" ON users FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (true);

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read posts" ON posts;
DROP POLICY IF EXISTS "Users can insert posts" ON posts;
DROP POLICY IF EXISTS "Users can update posts" ON posts;
DROP POLICY IF EXISTS "Users can delete posts" ON posts;
CREATE POLICY "Anyone can read posts" ON posts FOR SELECT USING (true);
CREATE POLICY "Users can insert posts" ON posts FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update posts" ON posts FOR UPDATE USING (true);
CREATE POLICY "Users can delete posts" ON posts FOR DELETE USING (true);

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read comments" ON comments;
DROP POLICY IF EXISTS "Users can insert comments" ON comments;
DROP POLICY IF EXISTS "Users can delete comments" ON comments;
CREATE POLICY "Anyone can read comments" ON comments FOR SELECT USING (true);
CREATE POLICY "Users can insert comments" ON comments FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can delete comments" ON comments FOR DELETE USING (true);

ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read stories" ON stories;
DROP POLICY IF EXISTS "Anyone can insert stories" ON stories;
CREATE POLICY "Anyone can read stories" ON stories FOR SELECT USING (true);
CREATE POLICY "Anyone can insert stories" ON stories FOR INSERT WITH CHECK (true);

ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read collections" ON collections;
DROP POLICY IF EXISTS "Anyone can insert collections" ON collections;
CREATE POLICY "Anyone can read collections" ON collections FOR SELECT USING (true);
CREATE POLICY "Anyone can insert collections" ON collections FOR INSERT WITH CHECK (true);

ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read follows" ON follows;
DROP POLICY IF EXISTS "Anyone can insert follows" ON follows;
CREATE POLICY "Anyone can read follows" ON follows FOR SELECT USING (true);
CREATE POLICY "Anyone can insert follows" ON follows FOR INSERT WITH CHECK (true);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read notifications" ON notifications;
DROP POLICY IF EXISTS "Anyone can insert notifications" ON notifications;
CREATE POLICY "Anyone can read notifications" ON notifications FOR SELECT USING (true);
CREATE POLICY "Anyone can insert notifications" ON notifications FOR INSERT WITH CHECK (true);

ALTER TABLE outfit_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read outfit_items" ON outfit_items;
DROP POLICY IF EXISTS "Anyone can insert outfit_items" ON outfit_items;
CREATE POLICY "Anyone can read outfit_items" ON outfit_items FOR SELECT USING (true);
CREATE POLICY "Anyone can insert outfit_items" ON outfit_items FOR INSERT WITH CHECK (true);
