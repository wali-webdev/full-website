const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { requireFields } = require('../utils/validation');

const slugify = (s) => String(s).toLowerCase()
  .replace(/[^a-z0-9\s-]/g, '').trim()
  .replace(/\s+/g, '-').replace(/-+/g, '-');

exports.list = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('categories')
    .select('*').order('sort_order', { ascending: true });
  if (error) { const e = new Error(error.message); e.status = 500; throw e; }
  res.json(data);
});

exports.create = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name']);
  const { name, image_url, sort_order } = req.body;
  const { data, error } = await supabaseAdmin.from('categories').insert({
    name, slug: slugify(name) + '-' + Date.now().toString(36),
    image_url: image_url || null, sort_order: Number(sort_order) || 0
  }).select().single();
  if (error) { const e = new Error(error.message); e.status = 400; throw e; }
  res.status(201).json(data);
});

exports.update = asyncHandler(async (req, res) => {
  const patch = {};
  for (const k of ['name','image_url','sort_order']) if (k in req.body) patch[k] = req.body[k];
  if (patch.sort_order !== undefined) patch.sort_order = Number(patch.sort_order);
  const { data, error } = await supabaseAdmin.from('categories')
    .update(patch).eq('id', req.params.id).select().single();
  if (error) { const e = new Error(error.message); e.status = 400; throw e; }
  res.json(data);
});

exports.remove = asyncHandler(async (req, res) => {
  const { error } = await supabaseAdmin.from('categories').delete().eq('id', req.params.id);
  if (error) { const e = new Error(error.message); e.status = 400; throw e; }
  res.json({ success: true });
});