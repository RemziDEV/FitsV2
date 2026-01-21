-- Add gender column to posts table for advanced personalization
-- This allows filtering posts by gender (male/female/non-binary/unisex)

-- Add gender column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'posts' 
    AND column_name = 'gender'
  ) THEN
    ALTER TABLE posts ADD COLUMN gender TEXT CHECK (gender IN ('male', 'female', 'non-binary', 'unisex'));
    RAISE NOTICE 'Added gender column to posts table';
  ELSE
    RAISE NOTICE 'Gender column already exists in posts table';
  END IF;
END $$;

-- Create index for faster gender filtering
CREATE INDEX IF NOT EXISTS idx_posts_gender ON posts(gender);

-- Add comment
COMMENT ON COLUMN posts.gender IS 'Target gender for the outfit: male, female, non-binary, or unisex';
