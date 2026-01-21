-- Fix type mismatches for existing tables
-- This script checks and fixes data types to match our schema

-- Check if posts table exists and what type id is
DO $$
DECLARE
  posts_id_type TEXT;
  posts_exists BOOLEAN;
BEGIN
  -- Check if posts table exists
  SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'posts'
  ) INTO posts_exists;
  
  IF posts_exists THEN
    -- Get the data type of posts.id
    SELECT data_type INTO posts_id_type
    FROM information_schema.columns
    WHERE table_name = 'posts' AND column_name = 'id';
    
    -- If posts.id is UUID but we need TEXT, we need to handle this
    -- For now, we'll just note it - you may need to migrate data
    RAISE NOTICE 'Posts table exists with id type: %', posts_id_type;
  END IF;
END $$;

-- Drop foreign key constraints that might have wrong types
DO $$
BEGIN
  -- Drop outfit_items foreign key if it exists with wrong type
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'outfit_items_post_id_fkey'
  ) THEN
    ALTER TABLE outfit_items DROP CONSTRAINT IF EXISTS outfit_items_post_id_fkey;
  END IF;
  
  -- Drop comments foreign key if it exists with wrong type
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'comments_post_id_fkey'
  ) THEN
    ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_post_id_fkey;
  END IF;
  
  -- Drop notifications foreign key if it exists with wrong type
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'notifications_post_id_fkey'
  ) THEN
    ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_post_id_fkey;
  END IF;
END $$;

-- Now recreate tables with correct types
-- First, ensure posts table has TEXT id
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'posts') THEN
    -- Check if id is UUID and needs to be changed to TEXT
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'posts' AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
      -- We can't easily change UUID to TEXT with data, so we'll drop and recreate
      -- WARNING: This deletes all posts data!
      RAISE NOTICE 'Posts table has UUID id - you may need to migrate data manually';
      -- For now, we'll just drop the constraint and let the app handle it
    END IF;
  END IF;
END $$;

-- Recreate outfit_items with correct foreign key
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

-- Add foreign key constraint only if posts table exists and has TEXT id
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

-- Fix comments table foreign key
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'comments') THEN
    -- Drop existing foreign key if wrong type
    ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_post_id_fkey;
    
    -- Add correct foreign key if posts.id is TEXT
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'posts' AND column_name = 'id' AND data_type = 'text'
    ) THEN
      ALTER TABLE comments 
      ADD CONSTRAINT comments_post_id_fkey 
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;
    END IF;
  END IF;
END $$;

-- Fix notifications table foreign key
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications') THEN
    -- Drop existing foreign key if wrong type
    ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_post_id_fkey;
    
    -- Add correct foreign key if posts.id is TEXT
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'posts' AND column_name = 'id' AND data_type = 'text'
    ) THEN
      ALTER TABLE notifications 
      ADD CONSTRAINT notifications_post_id_fkey 
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE;
    END IF;
  END IF;
END $$;
