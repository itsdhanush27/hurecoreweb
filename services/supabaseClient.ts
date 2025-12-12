import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://jqipriogemlsbhmpjvev.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpxaXByaW9nZW1sc2JobXBqdmV2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzNDAyNzIsImV4cCI6MjA4MDkxNjI3Mn0.xb7oJcZV2K2WkKr__OojH__xTVvdBGrPboq3awj0K_k';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);