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
const protectedApiPath = (path) => ['/api/admin/', '/api/bookings', '/api/my/', '/api/event-requests'].some((prefix) => path.startsWith(prefix));

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body !== undefined) headers.set('content-type', 'application/json');
  const send = async () => {
    try { return await fetch(`${apiBase}${path}`, { ...options, headers, cache: 'no-store' }); }
    catch (cause) { throw new Error('The venue service could not be reached. Check your connection and try again.', { cause }); }
  };
  const requiresSession = protectedApiPath(path);
  let auth;
  try {
    auth = getSupabase().auth;
    const { data, error } = await auth.getSession();
    if (error) throw error;
    const session = data.session;
    if (session?.access_token) headers.set('authorization', `Bearer ${session.access_token}`);
  } catch (error) {
    if (requiresSession) throw error;
  }
  let response = await send();
  if (response.status === 401 && requiresSession && auth) {
    const { data, error } = await auth.refreshSession();
    if (error || !data?.session?.access_token) {
      const { error: clearError } = await auth.signOut({ scope: 'local' });
      if (clearError) throw new Error(`Your session expired. Please sign in again. ${clearError.message}`);
      throw new Error('Your session expired. Please sign in again.');
    }
    headers.set('authorization', `Bearer ${data.session.access_token}`);
    response = await send();
    if (response.status === 401) {
      const { error: clearError } = await auth.signOut({ scope: 'local' });
      if (clearError) throw new Error(`Your session is no longer valid. Please sign in again. ${clearError.message}`);
    }
  }
  const responseText = await response.text();
  let result;
  try { result = JSON.parse(responseText); }
  catch {
    if (response.ok) throw new Error('The service returned an unreadable response. Please try again.');
    result = { error: responseText.trim() };
  }
  if (!response.ok) throw new Error(result?.error || result?.message || 'The request could not be completed.');
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('The service returned an invalid response. Please try again.');
  return result;
}
