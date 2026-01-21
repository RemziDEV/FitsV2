-- Add missing columns to existing tables
-- Run this if you get "column does not exist" errors

-- Add ALL missing columns to users table
-- Run this if you get "column does not exist" errors

-- First ensure table exists
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT,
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

-- Add missing columns to users table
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

-- Create indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_unique ON users(username) WHERE username IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique ON users(email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_apple_id_unique ON users(apple_id) WHERE apple_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_id_unique ON users(google_id) WHERE google_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_apple_id ON users(apple_id) WHERE apple_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id) WHERE google_id IS NOT NULL;

-- Update existing rows to have default values for new columns
UPDATE users 
SET followers = COALESCE(followers, 0),
    following = COALESCE(following, 0),
    posts = COALESCE(posts, 0),
    created_at = COALESCE(created_at, NOW()),
    updated_at = COALESCE(updated_at, NOW())
WHERE followers IS NULL OR following IS NULL OR posts IS NULL 
   OR created_at IS NULL OR updated_at IS NULL;

-- Create indexes for new columns
CREATE INDEX IF NOT EXISTS idx_users_apple_id ON users(apple_id) WHERE apple_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id) WHERE google_id IS NOT NULL;

-- Add columns to posts table if it exists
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

-- Add columns to notifications table if it exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='notifications') THEN
    -- Add target_user_id if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='notifications' AND column_name='target_user_id') THEN
      ALTER TABLE notifications ADD COLUMN target_user_id UUID REFERENCES users(id) ON DELETE CASCADE;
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
  END IF;
END $$;
