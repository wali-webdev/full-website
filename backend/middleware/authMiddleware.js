const { createClient } = require('@supabase/supabase-js');
const { supabaseAnon } = require('../config/supabase');

/**
 * Verifies Supabase JWT and checks the user's own admin profile.
 * The user's JWT is used for the profile query so RLS auth.uid() = id applies.
 */
async function requireAdmin(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'No token provided' });

    const { data: userData, error: userErr } = await supabaseAnon.auth.getUser(token);
    if (userErr || !userData?.user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    const userClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const { data: profile, error: profErr } = await userClient
      .from('profiles')
      .select('id, email, role')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profErr) {
      console.error('Admin middleware profile lookup failed:', profErr.message);
      return res.status(500).json({ error: 'Could not verify admin profile' });
    }

    if (!profile || profile.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    req.user = profile;
    next();
  } catch (err) {
    console.error('requireAdmin error:', err);
    return res.status(500).json({ error: 'Auth check failed' });
  }
}

module.exports = { requireAdmin };
