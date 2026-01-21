# Supabase Database Setup Guide

## 📋 Database Schema

Følgende tabeller skal oprettes i Supabase:

**⚠️ VIGTIGT:** Hvis tabellerne allerede eksisterer, kan du enten:
1. Slette dem først: `DROP TABLE IF EXISTS users CASCADE;` (sletter også afhængige tabeller)
2. Eller springe over CREATE TABLE statements og kun køre indexes og policies

### 1. **users** table
```sql
-- Drop existing table if you want to start fresh (WARNING: This deletes all data!)
-- DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE,
  avatar TEXT,
  bio TEXT,
  followers INTEGER DEFAULT 0,
  following INTEGER DEFAULT 0,
  posts INTEGER DEFAULT 0,
  apple_id TEXT UNIQUE,
  google_id TEXT UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_apple_id ON users(apple_id);
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
```

### 2. **posts** table
```sql
-- DROP TABLE IF EXISTS posts CASCADE;

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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

CREATE INDEX idx_posts_user_id ON posts(user_id);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
```

### 3. **outfit_items** table
```sql
-- DROP TABLE IF EXISTS outfit_items CASCADE;

CREATE TABLE IF NOT EXISTS outfit_items (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  brand TEXT,
  price DECIMAL(10,2),
  category TEXT,
  affiliate_link TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outfit_items_post_id ON outfit_items(post_id);
```

### 4. **comments** table
```sql
-- DROP TABLE IF EXISTS comments CASCADE;

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  user_avatar TEXT,
  text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_comments_post_id ON comments(post_id);
CREATE INDEX idx_comments_user_id ON comments(user_id);
```

### 5. **stories** table
```sql
-- DROP TABLE IF EXISTS stories CASCADE;

CREATE TABLE IF NOT EXISTS stories (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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
```

### 6. **collections** table
```sql
-- DROP TABLE IF EXISTS collections CASCADE;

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

CREATE INDEX idx_collections_user_id ON collections(user_id);
```

### 7. **follows** table
```sql
-- DROP TABLE IF EXISTS follows CASCADE;

CREATE TABLE IF NOT EXISTS follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(follower_id, following_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_follower_id ON follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following_id ON follows(following_id);
```

### 8. **notifications** table
```sql
CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('like', 'comment', 'follow')),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  user_avatar TEXT,
  target_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id TEXT REFERENCES posts(id) ON DELETE CASCADE,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notifications_target_user_id ON notifications(target_user_id);
CREATE INDEX idx_notifications_read ON notifications(read);
```

## 🔐 Row Level Security (RLS) Policies

Aktiver RLS på alle tabeller og opret følgende policies:

**⚠️ NOTE:** Da vi ikke bruger Supabase Auth endnu, skal RLS policies være mere åbne. Vi kan opdatere dem senere når auth er implementeret.

### Users
```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can read all users" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Users can insert" ON users;

-- Create new policies (open for now since we're not using Supabase Auth yet)
CREATE POLICY "Users can read all users" ON users FOR SELECT USING (true);
CREATE POLICY "Users can insert" ON users FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (true);
```

### Posts
```sql
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read posts" ON posts;
DROP POLICY IF EXISTS "Users can insert own posts" ON posts;
DROP POLICY IF EXISTS "Users can update own posts" ON posts;
DROP POLICY IF EXISTS "Users can delete own posts" ON posts;

CREATE POLICY "Anyone can read posts" ON posts FOR SELECT USING (true);
CREATE POLICY "Users can insert posts" ON posts FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update posts" ON posts FOR UPDATE USING (true);
CREATE POLICY "Users can delete posts" ON posts FOR DELETE USING (true);
```

### Comments
```sql
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read comments" ON comments;
DROP POLICY IF EXISTS "Users can insert comments" ON comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON comments;

CREATE POLICY "Anyone can read comments" ON comments FOR SELECT USING (true);
CREATE POLICY "Users can insert comments" ON comments FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can delete comments" ON comments FOR DELETE USING (true);
```

### Other Tables (Stories, Collections, Follows, Notifications, Outfit Items)
```sql
-- Enable RLS but allow all operations for now
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE outfit_items ENABLE ROW LEVEL SECURITY;

-- Open policies for all operations (we'll restrict later with auth)
DO $$
BEGIN
  -- Stories
  DROP POLICY IF EXISTS "Anyone can read stories" ON stories;
  DROP POLICY IF EXISTS "Anyone can insert stories" ON stories;
  CREATE POLICY "Anyone can read stories" ON stories FOR SELECT USING (true);
  CREATE POLICY "Anyone can insert stories" ON stories FOR INSERT WITH CHECK (true);
  
  -- Collections
  DROP POLICY IF EXISTS "Anyone can read collections" ON collections;
  DROP POLICY IF EXISTS "Anyone can insert collections" ON collections;
  CREATE POLICY "Anyone can read collections" ON collections FOR SELECT USING (true);
  CREATE POLICY "Anyone can insert collections" ON collections FOR INSERT WITH CHECK (true);
  
  -- Follows
  DROP POLICY IF EXISTS "Anyone can read follows" ON follows;
  DROP POLICY IF EXISTS "Anyone can insert follows" ON follows;
  CREATE POLICY "Anyone can read follows" ON follows FOR SELECT USING (true);
  CREATE POLICY "Anyone can insert follows" ON follows FOR INSERT WITH CHECK (true);
  
  -- Notifications
  DROP POLICY IF EXISTS "Anyone can read notifications" ON notifications;
  DROP POLICY IF EXISTS "Anyone can insert notifications" ON notifications;
  CREATE POLICY "Anyone can read notifications" ON notifications FOR SELECT USING (true);
  CREATE POLICY "Anyone can insert notifications" ON notifications FOR INSERT WITH CHECK (true);
  
  -- Outfit Items
  DROP POLICY IF EXISTS "Anyone can read outfit_items" ON outfit_items;
  DROP POLICY IF EXISTS "Anyone can insert outfit_items" ON outfit_items;
  CREATE POLICY "Anyone can read outfit_items" ON outfit_items FOR SELECT USING (true);
  CREATE POLICY "Anyone can insert outfit_items" ON outfit_items FOR INSERT WITH CHECK (true);
END $$;
```

## 🚀 Setup Steps

1. Gå til [Supabase Dashboard](https://app.supabase.com)
2. Vælg dit projekt: `rznmgowrbryrqtqoigzt`
3. Gå til **SQL Editor**
4. Kør alle CREATE TABLE statements ovenfor
5. Kør alle CREATE INDEX statements
6. Kør alle RLS policies

## 📝 Notes

- Alle `id` felter i posts, comments, etc. bruger TEXT for at matche eksisterende AsyncStorage IDs
- `user_id` i posts bruger UUID for at referere til users tabel
- RLS policies kan justeres efter behov for mere restriktiv adgang
