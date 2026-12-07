const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { requireFields, isValidCurrency } = require('../utils/validation');

const slugify = (s) => String(s).toLowerCase()
  .replace(/[^a-z0-9\s-]/g, '')
  .trim().replace(/\s+/g, '-').replace(/-+/g, '-');

/** GET /api/products  (public) */
exports.list = asyncHandler(async (req, res) => {
  const { category, search, sort, featured, limit } = req.query;
  let q = supabaseAdmin.from('products')
    .select('id, name, slug, description, price, currency, stock, category_id, is_featured, created_at, categories(name, slug), product_images(id, image_url, sort_order)')
    .eq('is_published', true);

  if (category) q = q.eq('category_id', category);
  if (featured === 'true') q = q.eq('is_featured', true);
  if (search) q = q.ilike('name', `%${search}%`);

  if (sort === 'price_asc') q = q.order('price', { ascending: true });
  else if (sort === 'price_desc') q = q.order('price', { ascending: false });
  else q = q.order('created_at', { ascending: false });

  if (limit !== undefined) {
    const parsedLimit = Number(limit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 1000) {
      return res.status(400).json({ error: 'Limit must be an integer between 1 and 1000' });
    }
    q = q.limit(parsedLimit);
  }

  const { data, error } = await q;
  if (error) { const e = new Error(error.message); e.status = 500; throw e; }
  res.json(data);
});

/** GET /api/products/admin (admin) */
exports.adminList = asyncHandler(async (req, res) => {
  let q = supabaseAdmin.from('products')
    .select('*, categories(name, slug), product_images(id, image_url, sort_order)')
    .order('created_at', { ascending: false });

  if (req.query.limit !== undefined) {
    const limit = Number(req.query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 1000) {
      return res.status(400).json({ error: 'Limit must be an integer between 1 and 1000' });
    }
    q = q.limit(limit);
  }

  const { data, error } = await q;
  if (error) { const e = new Error(error.message); e.status = 500; throw e; }
  res.json(data);
});

/** GET /api/products/:id  (public) */
exports.detail = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('products')
    .select('*, categories(name, slug), product_images(id, image_url, sort_order)')
    .eq('id', req.params.id)
    .eq('is_published', true)
    .maybeSingle();
  if (error) { const e = new Error(error.message); e.status = 500; throw e; }
  if (!data) return res.status(404).json({ error: 'Product not found' });
  res.json(data);
});

/** GET /api/products/admin/:id (admin) */
exports.adminDetail = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('products')
    .select('*, categories(name, slug), product_images(id, image_url, sort_order)')
    .eq('id', req.params.id)
    .maybeSingle();
  if (error) { const e = new Error(error.message); e.status = 500; throw e; }
  if (!data) return res.status(404).json({ error: 'Product not found' });
  res.json(data);
});

/** POST /api/products  (admin) */
exports.create = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name', 'price', 'currency']);
  const { name, description, features, usage_instructions, price, currency,
          stock, category_id, is_published, is_featured } = req.body;

  if (!isValidCurrency(currency)) return res.status(400).json({ error: 'Invalid currency' });
  if (Number(price) < 0) return res.status(400).json({ error: 'Price must be >= 0' });

  const slug = slugify(name) + '-' + Date.now().toString(36);

  const { data, error } = await supabaseAdmin.from('products').insert({
    name, slug, description, features, usage_instructions,
    price: Number(price), currency,
    stock: Number(stock) || 0,
    category_id: category_id || null,
    is_published: is_published !== false,
    is_featured: !!is_featured
  }).select().single();

  if (error) { const e = new Error(error.message); e.status = 400; throw e; }
  res.status(201).json(data);
});

/** PUT /api/products/:id  (admin) */
exports.update = asyncHandler(async (req, res) => {
  const allowed = ['name','description','features','usage_instructions','price',
                   'currency','stock','category_id','is_published','is_featured'];
  const patch = {};
  for (const k of allowed) if (k in req.body) patch[k] = req.body[k];
  if (patch.currency && !isValidCurrency(patch.currency)) {
    return res.status(400).json({ error: 'Invalid currency' });
  }
  if (patch.price !== undefined) patch.price = Number(patch.price);
  if (patch.stock !== undefined) patch.stock = Number(patch.stock);

  const { data, error } = await supabaseAdmin.from('products')
    .update(patch).eq('id', req.params.id).select().single();
  if (error) { const e = new Error(error.message); e.status = 400; throw e; }
  res.json(data);
});

/** DELETE /api/products/:id  (admin) */
exports.remove = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('products')
    .delete().eq('id', req.params.id).select('id').maybeSingle();
  if (error) { const e = new Error(error.message); e.status = 400; throw e; }
  if (!data) return res.status(404).json({ error: 'Product not found' });
  res.json({ success: true });
});

/** POST /api/products/:id/images  (admin) — upload one image */
exports.uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const productId = req.params.id;
  const { data: product, error: productErr } = await supabaseAdmin.from('products')
    .select('id').eq('id', productId).maybeSingle();
  if (productErr) { const e = new Error(productErr.message); e.status = 500; throw e; }
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const ext = req.file.originalname.split('.').pop().toLowerCase();
  const fileName = `${productId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error: upErr } = await supabaseAdmin.storage
    .from('product-images')
    .upload(fileName, req.file.buffer, { contentType: req.file.mimetype, upsert: false });
  if (upErr) { const e = new Error(upErr.message); e.status = 500; throw e; }

  const { data: pub } = supabaseAdmin.storage.from('product-images').getPublicUrl(fileName);

  // Determine next sort_order
  const { data: imgs, error: imagesErr } = await supabaseAdmin.from('product_images')
    .select('sort_order').eq('product_id', productId)
    .order('sort_order', { ascending: false }).limit(1);
  if (imagesErr) {
    const { error: cleanupErr } = await supabaseAdmin.storage
      .from('product-images').remove([fileName]);
    if (cleanupErr) console.error('Failed to remove product image after lookup error:', cleanupErr.message);
    const e = new Error(imagesErr.message);
    e.status = 500;
    throw e;
  }
  const nextOrder = imgs && imgs[0] ? imgs[0].sort_order + 1 : 0;

  const { data, error } = await supabaseAdmin.from('product_images').insert({
    product_id: productId,
    image_url: pub.publicUrl,
    sort_order: nextOrder
  }).select().single();
  if (error) {
    const { error: cleanupErr } = await supabaseAdmin.storage
      .from('product-images').remove([fileName]);
    if (cleanupErr) console.error('Failed to remove orphaned product image:', cleanupErr.message);
    const e = new Error(error.message);
    e.status = 500;
    throw e;
  }
  res.status(201).json(data);
});

/** DELETE /api/products/images/:imageId  (admin) */
exports.removeImage = asyncHandler(async (req, res) => {
  const { data: img, error: imageErr } = await supabaseAdmin.from('product_images')
    .select('image_url').eq('id', req.params.imageId).maybeSingle();
  if (imageErr) { const e = new Error(imageErr.message); e.status = 500; throw e; }
  if (!img) return res.status(404).json({ error: 'Image not found' });

  // Extract path from public URL
  const marker = '/product-images/';
  const idx = img.image_url.indexOf(marker);
  if (idx !== -1) {
    const path = img.image_url.substring(idx + marker.length);
    const { error: storageErr } = await supabaseAdmin.storage.from('product-images').remove([path]);
    if (storageErr) { const e = new Error(storageErr.message); e.status = 500; throw e; }
  }
  const { error: deleteErr } = await supabaseAdmin.from('product_images')
    .delete().eq('id', req.params.imageId);
  if (deleteErr) { const e = new Error(deleteErr.message); e.status = 500; throw e; }
  res.json({ success: true });
});