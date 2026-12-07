const { createClient } = require('@supabase/supabase-js');
const { supabaseAnon } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { requireFields } = require('../utils/validation');

/**
 * POST /api/auth/login
 * Authenticate with the public key, then read the user's own profile using
 * their access token so the profiles_select_self RLS policy applies.
 */
exports.login = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'password']);
  const { email, password } = req.body;

  const { data, error } = await supabaseAnon.auth.signInWithPassword({ email, password });
  if (error) return res.status(401).json({ error: 'Invalid credentials' });

  const userClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${data.session.access_token}` } },
    auth: { autoRefreshToken: false, persistSession: false }
  });

  const { data: profile, error: profileError } = await userClient
    .from('profiles')
    .select('id, email, role')
    .eq('id', data.user.id)
    .maybeSingle();

  if (profileError) {
    console.error('Admin profile lookup failed:', profileError.message);
    return res.status(500).json({ error: 'Could not verify admin profile' });
  }

  if (!profile || profile.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  res.json({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    user: { id: profile.id, email: profile.email, role: profile.role }
  });
});

/**
 * GET /api/auth/me (protected)
 */
exports.me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});
