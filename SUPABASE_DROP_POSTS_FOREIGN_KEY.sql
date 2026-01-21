-- Drop foreign key constraint on posts.user_id
-- This is needed because user_id is TEXT, not UUID, and foreign keys can cause issues

DO $$
BEGIN
  -- Drop foreign key constraint if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'posts_user_id_fkey'
    AND table_name = 'posts'
  ) THEN
    ALTER TABLE posts DROP CONSTRAINT posts_user_id_fkey;
    RAISE NOTICE 'Dropped foreign key constraint posts_user_id_fkey';
  ELSE
    RAISE NOTICE 'Foreign key constraint posts_user_id_fkey does not exist';
  END IF;
END $$;

-- Verify the constraint was dropped
SELECT 
  constraint_name,
  table_name,
  constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'posts'
AND constraint_type = 'FOREIGN KEY';
