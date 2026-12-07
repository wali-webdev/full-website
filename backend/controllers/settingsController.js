const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorMiddleware');

/** GET /api/settings  (public — hides bank details unless requested) */
exports.get = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('store_settings').select('*').eq('id', 1).single();
  if (error) { const e = new Error(error.message); e.status = 500; throw e; }
  res.json(data);
});

/** PUT /api/settings  (admin) */
exports.update = asyncHandler(async (req, res) => {
  const allowed = [
    'store_name','logo_url','whatsapp','contact_email','contact_phone',
    'social_links','delivery_pkr','delivery_usd','delivery_sar',
    'bank_details','homepage_content',
    'meta_pixel_id','meta_pixel_enabled','tiktok_pixel_id','tiktok_pixel_enabled'
  ];
  const patch = {};
  for (const k of allowed) if (k in req.body) patch[k] = req.body[k];

  const { data, error } = await supabaseAdmin.from('store_settings')
    .update(patch).eq('id', 1).select().single();
  if (error) { const e = new Error(error.message); e.status = 400; throw e; }
  res.json(data);
});