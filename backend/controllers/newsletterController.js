const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { isValidEmail } = require('../utils/validation');

exports.subscribe = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (email.length > 254 || !isValidEmail(email)) {
    return res.status(400).json({ error: 'Enter a valid email address' });
  }

  const { error } = await supabaseAdmin
    .from('newsletter_subscribers')
    .upsert({ email }, { onConflict: 'email' });
  if (error) {
    const e = new Error(error.message);
    e.status = 500;
    throw e;
  }

  res.status(200).json({ success: true });
});
