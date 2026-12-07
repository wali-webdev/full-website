const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { requireFields } = require('../utils/validation');

/**
 * POST /api/auth/login
 * Body: { email, password }
 * Uses Supabase Auth on the server, returns access token + refresh token.
 */
exports.login = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'password']);
  const { email, password } = req.body;

  const { data, error } = await supabaseAdmin.auth.signInWithPassword({ email, password });
  if (error) return res.status(401).json({ error: 'Invalid credentials' });

  // Verify the user is an admin
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('id, email, role')
    .eq('id', data.user.id)
    .maybeSingle();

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
 * GET /api/auth/me  (protected)
 */
exports.me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});