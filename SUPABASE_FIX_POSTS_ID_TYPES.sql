-- Fix posts table ID and user_id types
-- Converts id and user_id from UUID to TEXT if they're currently UUID

DO $$
DECLARE
  r RECORD;
BEGIN
  -- First, drop all foreign key constraints that reference posts.id
  -- This is necessary before we can change the primary key type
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
  
  -- Fix posts.id column - convert from UUID to TEXT if needed
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'id' 
    AND data_type = 'uuid'
  ) THEN
    -- Convert id from UUID to TEXT
    ALTER TABLE posts ALTER COLUMN id TYPE TEXT USING id::TEXT;
    RAISE NOTICE 'Converted posts.id from UUID to TEXT';
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'id'
  ) THEN
    -- Add id column as TEXT if it doesn't exist
    ALTER TABLE posts ADD COLUMN id TEXT;
    ALTER TABLE posts ADD PRIMARY KEY (id);
    RAISE NOTICE 'Added id column as TEXT to posts table';
  ELSE
    RAISE NOTICE 'posts.id is already TEXT type';
  END IF;
  
  -- Fix posts.user_id column - convert from UUID to TEXT if needed
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'user_id' 
    AND data_type = 'uuid'
  ) THEN
    -- Drop foreign key constraint if it exists
    IF EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name LIKE '%posts_user_id%'
      AND table_name = 'posts'
    ) THEN
      ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_user_id_fkey;
    END IF;
    
    -- Convert user_id from UUID to TEXT
    ALTER TABLE posts ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;
    RAISE NOTICE 'Converted posts.user_id from UUID to TEXT';
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'user_id'
  ) THEN
    -- Add user_id column as TEXT if it doesn't exist
    ALTER TABLE posts ADD COLUMN user_id TEXT NOT NULL DEFAULT '';
    RAISE NOTICE 'Added user_id column as TEXT to posts table';
  ELSE
    RAISE NOTICE 'posts.user_id is already TEXT type';
  END IF;
END $$;

-- Verify the column types
SELECT 
  column_name, 
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'posts' 
  AND column_name IN ('id', 'user_id')
ORDER BY column_name;
