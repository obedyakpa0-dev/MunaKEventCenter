import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const supabaseReady = Boolean(url && serviceRoleKey);

// Server-only client. Never expose the service role key to browser code.
export const supabase = supabaseReady
  ? createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })
  : null;
