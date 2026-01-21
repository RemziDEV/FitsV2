-- Fix missing columns in posts table
-- This script adds ALL missing columns to posts table

-- First ensure posts table exists with minimal structure
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY
);

-- Add ALL missing columns if they don't exist
DO $$
DECLARE
  r RECORD;
BEGIN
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
    RAISE NOTICE 'Converted posts.id from UUID to TEXT';
  END IF;
  
  -- Add or fix user_id column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'user_id'
  ) THEN
    -- Add user_id column as TEXT if it doesn't exist
    ALTER TABLE posts ADD COLUMN user_id TEXT NOT NULL DEFAULT '';
    RAISE NOTICE 'Added user_id column to posts table';
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'user_id' 
    AND data_type = 'uuid'
  ) THEN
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
    RAISE NOTICE 'Converted user_id from UUID to TEXT in posts table';
  END IF;
  
  -- Add username column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'username'
  ) THEN
    ALTER TABLE posts ADD COLUMN username TEXT NOT NULL DEFAULT '';
    RAISE NOTICE 'Added username column to posts table';
  END IF;
  
  -- Add user_avatar column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'user_avatar'
  ) THEN
    ALTER TABLE posts ADD COLUMN user_avatar TEXT;
    RAISE NOTICE 'Added user_avatar column to posts table';
  END IF;
  
  -- Add type column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'type'
  ) THEN
    ALTER TABLE posts ADD COLUMN type TEXT NOT NULL DEFAULT 'real';
    -- Add check constraint if it doesn't exist
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'posts_type_check'
    ) THEN
      ALTER TABLE posts ADD CONSTRAINT posts_type_check CHECK (type IN ('real', 'digital'));
    END IF;
    RAISE NOTICE 'Added type column to posts table';
  END IF;
  
  -- Add image_url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'image_url'
  ) THEN
    ALTER TABLE posts ADD COLUMN image_url TEXT;
    RAISE NOTICE 'Added image_url column to posts table';
  END IF;
  
  -- Add outfit_image_url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'outfit_image_url'
  ) THEN
    ALTER TABLE posts ADD COLUMN outfit_image_url TEXT;
    RAISE NOTICE 'Added outfit_image_url column to posts table';
  END IF;
  
  -- Add caption column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'caption'
  ) THEN
    ALTER TABLE posts ADD COLUMN caption TEXT;
    RAISE NOTICE 'Added caption column to posts table';
  END IF;
  
  -- Add likes column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'likes'
  ) THEN
    ALTER TABLE posts ADD COLUMN likes INTEGER DEFAULT 0;
    UPDATE posts SET likes = 0 WHERE likes IS NULL;
    RAISE NOTICE 'Added likes column to posts table';
  END IF;
  
  -- Add saves column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'saves'
  ) THEN
    ALTER TABLE posts ADD COLUMN saves INTEGER DEFAULT 0;
    UPDATE posts SET saves = 0 WHERE saves IS NULL;
    RAISE NOTICE 'Added saves column to posts table';
  END IF;
  
  -- Add comments column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'comments'
  ) THEN
    ALTER TABLE posts ADD COLUMN comments INTEGER DEFAULT 0;
    UPDATE posts SET comments = 0 WHERE comments IS NULL;
    RAISE NOTICE 'Added comments column to posts table';
  END IF;
  
  -- Add liked_by column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'liked_by'
  ) THEN
    ALTER TABLE posts ADD COLUMN liked_by TEXT[] DEFAULT '{}';
    UPDATE posts SET liked_by = '{}' WHERE liked_by IS NULL;
    RAISE NOTICE 'Added liked_by column to posts table';
  END IF;
  
  -- Add saved_by column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'saved_by'
  ) THEN
    ALTER TABLE posts ADD COLUMN saved_by TEXT[] DEFAULT '{}';
    UPDATE posts SET saved_by = '{}' WHERE saved_by IS NULL;
    RAISE NOTICE 'Added saved_by column to posts table';
  END IF;
  
  -- Add remix_count column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'remix_count'
  ) THEN
    ALTER TABLE posts ADD COLUMN remix_count INTEGER DEFAULT 0;
    RAISE NOTICE 'Added remix_count column to posts table';
  END IF;
  
  -- Add created_at column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'created_at'
  ) THEN
    ALTER TABLE posts ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    RAISE NOTICE 'Added created_at column to posts table';
  END IF;
  
  -- Add updated_at column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE posts ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    RAISE NOTICE 'Added updated_at column to posts table';
  END IF;
END $$;

-- Verify the columns were added
SELECT 
  column_name, 
  data_type, 
  column_default,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'posts' 
ORDER BY column_name;
