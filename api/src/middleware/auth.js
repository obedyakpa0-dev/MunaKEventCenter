import { supabase } from '../lib/supabase.js';

export async function requireUser(req, res, next) {
  if (!supabase) return res.status(503).json({ error: 'Supabase is not configured.' });
  const token = req.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return res.status(401).json({ error: 'Sign in to continue.' });
  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: 'Your session is invalid or expired.' });
    req.user = data.user;
    return next();
  } catch (error) {
    return next(error);
  }
}

export async function requireAdmin(req, res, next) {
  try {
    return await requireUser(req, res, async () => {
      const { data, error } = await supabase.from('profiles').select('role').eq('id', req.user.id).maybeSingle();
      if (error) return res.status(503).json({ error: 'Could not verify venue management access.' });
      if (data?.role !== 'admin') return res.status(403).json({ error: 'Venue management access is required.' });
      return next();
    });
  } catch (error) {
    return next(error);
  }
}
