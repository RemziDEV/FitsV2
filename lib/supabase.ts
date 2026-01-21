// Supabase configuration from API_KEYS.md
const SUPABASE_URL = 'https://rznmgowrbryrqtqoigzt.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ6bm1nb3dyYnJ5cnF0cW9pZ3p0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIzMzE5MzIsImV4cCI6MjA2NzkwNzkzMn0.jrDDdCd8Jf2KSayvJvUPx_PLb8K2Z_-phxrzq5Iw8Ec';

// Lazy load Supabase to avoid bundling issues
let supabaseClient: any = null;

const getSupabaseClient = () => {
  if (supabaseClient) {
    return supabaseClient;
  }
  
  try {
    const { createClient } = require('@supabase/supabase-js');
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return supabaseClient;
  } catch (error) {
    console.warn('Supabase not available:', error);
    // Return a mock client that does nothing
    return {
      from: () => ({
        select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: null, error: null }) }) }),
        upsert: () => Promise.resolve({ error: null }),
      }),
    };
  }
};

export const supabase = new Proxy({} as any, {
  get: (target, prop) => {
    const client = getSupabaseClient();
    return client[prop];
  },
});
