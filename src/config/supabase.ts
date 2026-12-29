import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = "https://mzufzomtxgkmvznacpcw.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_NCbdL6XvjqCFUbRMHsg2FA_-txRWoqd";

export const SUPER_ADMIN_EMAIL = "ashish@gymdesk.in";
export const DEFAULT_RAZORPAY_499 = "https://rzp.io/rzp/rsYW7o7";
export const DEFAULT_RAZORPAY_999 = "https://rzp.io/rzp/CRYbLUV";

export function isSupabaseConfigured(): boolean {
  return (
    typeof SUPABASE_URL === 'string' &&
    typeof SUPABASE_ANON_KEY === 'string' &&
    SUPABASE_URL.startsWith('http') &&
    !SUPABASE_URL.includes('PASTE YOUR') &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_ANON_KEY.includes('PASTE YOUR')
  );
}

// Create a safe client even before credentials are pasted so imports never crash.
const safeUrl = isSupabaseConfigured() ? SUPABASE_URL : 'https://placeholder.supabase.co';
const safeKey = isSupabaseConfigured() ? SUPABASE_ANON_KEY : 'placeholder-anon-key-not-configured';

export const supabase = createClient(safeUrl, safeKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
