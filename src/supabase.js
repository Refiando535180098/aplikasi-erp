import { createClient } from '@supabase/supabase-js';

// Di Vite, kita WAJIB menggunakan import.meta.env (bukan process.env)
const supabaseUrl = 'https://vkqrbcyowakcnnqhceyi.supabase.co';
const supabaseKey = 'sb_publishable_aeI9Lp8G41z7jikyJ3MOcw_2peTH6w5';

export const supabase = createClient(supabaseUrl, supabaseKey);