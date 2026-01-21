-- Fix Row Level Security (RLS) for outfit_items table
-- This allows inserts/updates/deletes for outfit_items

-- Enable RLS if not already enabled
ALTER TABLE outfit_items ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow all operations on outfit_items" ON outfit_items;
DROP POLICY IF EXISTS "Users can insert outfit_items" ON outfit_items;
DROP POLICY IF EXISTS "Users can update outfit_items" ON outfit_items;
DROP POLICY IF EXISTS "Users can delete outfit_items" ON outfit_items;
DROP POLICY IF EXISTS "Users can select outfit_items" ON outfit_items;

-- Policy: Allow all operations (since we're using anon key and need to allow inserts)
-- For production, you might want to restrict this based on user_id or post ownership
CREATE POLICY "Allow all operations on outfit_items"
  ON outfit_items
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Alternative: More restrictive policy (uncomment if you want to restrict based on post ownership)
-- This would require checking if the user owns the post
-- CREATE POLICY "Users can insert outfit_items for their posts"
--   ON outfit_items
--   FOR INSERT
--   WITH CHECK (
--     EXISTS (
--       SELECT 1 FROM posts 
--       WHERE posts.id = outfit_items.post_id
--       -- Add user check here if needed
--     )
--   );
--
-- CREATE POLICY "Users can view outfit_items"
--   ON outfit_items
--   FOR SELECT
--   USING (true);
--
-- CREATE POLICY "Users can update outfit_items for their posts"
--   ON outfit_items
--   FOR UPDATE
--   USING (
--     EXISTS (
--       SELECT 1 FROM posts 
--       WHERE posts.id = outfit_items.post_id
--       -- Add user check here if needed
--     )
--   );
--
-- CREATE POLICY "Users can delete outfit_items for their posts"
--   ON outfit_items
--   FOR DELETE
--   USING (
--     EXISTS (
--       SELECT 1 FROM posts 
--       WHERE posts.id = outfit_items.post_id
--       -- Add user check here if needed
--     )
--   );

-- Verify the policy was created
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'outfit_items';
