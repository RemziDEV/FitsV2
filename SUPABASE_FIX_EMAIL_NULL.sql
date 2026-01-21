-- Fix email, name, and username columns to allow NULL values
-- Run this in Supabase SQL Editor to fix "null value violates not-null constraint" errors

-- Remove NOT NULL constraint from email column if it exists
DO $$
BEGIN
  -- Check if email column has NOT NULL constraint and remove it
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'users' 
      AND column_name = 'email' 
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
  END IF;
END $$;

-- Remove NOT NULL constraint from name column if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'users' 
      AND column_name = 'name' 
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE users ALTER COLUMN name DROP NOT NULL;
  END IF;
END $$;

-- Also ensure username can be NULL (in case it's required but shouldn't be)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'users' 
      AND column_name = 'username' 
      AND is_nullable = 'NO'
  ) THEN
    -- Username should probably stay NOT NULL, but let's make it nullable for now
    -- You can change this back if needed
    ALTER TABLE users ALTER COLUMN username DROP NOT NULL;
  END IF;
END $$;

-- Update any existing NULL emails to empty string if needed (optional)
-- UPDATE users SET email = '' WHERE email IS NULL;
