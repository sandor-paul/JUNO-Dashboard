
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://cqrlwgxdsldkzjlfzwpg.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxcmx3Z3hkc2xka3pqbGZ6d3BnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2MzY5NjksImV4cCI6MjA3OTIxMjk2OX0.9cYed7ZlPqmsytIuUVT8cxtbZ73b-YbenK_4hKgXzMo';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
