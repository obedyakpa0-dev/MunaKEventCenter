'use client';

import { createClient } from '@supabase/supabase-js';

let client;
export function getSupabase() {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) throw new Error('Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to the frontend environment.');
    client = createClient(url, anonKey);
  }
  return client;
}

const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');
export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body !== undefined) headers.set('content-type', 'application/json');
  try {
    const { data: { session } } = await getSupabase().auth.getSession();
    if (session?.access_token) headers.set('authorization', `Bearer ${session.access_token}`);
  } catch (error) {
    if (path.startsWith('/api/admin') || path.startsWith('/api/bookings') || path.startsWith('/api/my') || path.startsWith('/api/event-requests')) throw error;
  }
  const response = await fetch(`${apiBase}${path}`, { ...options, headers, cache: 'no-store' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
  return result;
}
