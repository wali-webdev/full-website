const { supabaseAnon, supabaseAdmin } = require('../config/supabase');

/**
 * Verifies Supabase JWT and ensures user is admin.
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

    const { data: profile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('id, email, role')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profErr || !profile || profile.role !== 'admin') {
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