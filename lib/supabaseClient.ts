import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://pgrjcoumesezmeljamze.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBncmpjb3VtZXNlem1lbGphbXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2Mzc4NTYsImV4cCI6MjA3OTIxMzg1Nn0.i2KYRU7U_3AcZolPCC2gUIj_UcTOyKR6Qg0bRcEJFoE';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
