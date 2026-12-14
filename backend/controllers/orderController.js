const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { requireFields, isValidPhone, ALLOWED_STATUS, ALLOWED_PAYMENT } = require('../utils/validation');
const crypto = require('crypto');

function genOrderNumber() {
  const y = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `GB-${y}-${rand}`;
}

/**
 * POST /api/orders  (public)
 * Body: {
 *   customer: { name, phone, city, area, address, instructions },
 *   items: [{ product_id, quantity }],
 *   payment_method: 'cod' | 'bank_transfer',
 *   transaction_id?: string
 * }
 */
exports.create = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { customer, items, payment_method } = body;

  requireFields(customer || {}, ['name','phone','city','area','address']);
  if (!isValidPhone(customer.phone)) {
    return res.status(400).json({ error: 'Invalid phone number' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }
  if (!['cod','bank_transfer'].includes(payment_method)) {
    return res.status(400).json({ error: 'Invalid payment method' });
  }

  const groupedItems = new Map();
  for (const item of items) {
    if (!item || typeof item !== 'object') {
      return res.status(400).json({ error: 'Invalid cart item' });
    }
    const productId = String(item.product_id || '').toLowerCase();
    const quantity = Number(item.quantity);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(productId)) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 2147483647) {
      return res.status(400).json({ error: 'Invalid quantity' });
    }
    const combinedQuantity = (groupedItems.get(productId) || 0) + quantity;
    if (combinedQuantity > 2147483647) {
      return res.status(400).json({ error: 'Invalid quantity' });
    }
    groupedItems.set(productId, combinedQuantity);
  }

  const cleanItems = Array.from(groupedItems, ([product_id, quantity]) => ({ product_id, quantity }));
  const productIds = cleanItems.map(item => item.product_id);
  const { data: products, error: pErr } = await supabaseAdmin
    .from('products')
    .select('id, name, price, currency, stock, is_published')
    .in('id', productIds);
  if (pErr) { const e = new Error(pErr.message); e.status = 500; throw e; }

  const productMap = Object.fromEntries((products || []).map(p => [p.id, p]));
  const hasSaudiCurrencyProduct = (products || []).some(p => String(p.currency || '').toUpperCase() === 'SAR');
  if (hasSaudiCurrencyProduct && payment_method !== 'bank_transfer') {
    return res.status(400).json({ error: 'Orders priced in SAR require bank transfer.' });
  }
  for (const item of cleanItems) {
    const p = productMap[item.product_id];
    if (!p || !p.is_published) {
      return res.status(400).json({ error: `Product unavailable: ${item.product_id}` });
    }
    if (p.stock < item.quantity) {
      return res.status(400).json({ error: `Insufficient stock for ${p.name}` });
    }
  }

  const tracking_token = crypto.randomBytes(16).toString('hex');
  const order_number = genOrderNumber();
  const { data: order, error: orderError } = await supabaseAdmin.rpc('create_order_with_items', {
    p_customer: {
      name: customer.name.trim(),
      phone: customer.phone.trim(),
      city: customer.city.trim(),
      area: customer.area.trim(),
      address: customer.address.trim(),
      instructions: customer.instructions || null
    },
    p_items: cleanItems,
    p_payment_method: payment_method,
    p_order_number: order_number,
    p_tracking_token: tracking_token
  });
  if (orderError) {
    const e = new Error(orderError.message);
    e.status = orderError.code === 'P0001' ? 409 : 500;
    throw e;
  }

  res.status(201).json({
    order: {
      id: order.id,
      order_number: order.order_number,
      tracking_token: order.tracking_token,
      payment_method: order.payment_method,
      payment_status: order.payment_status,
      order_status: order.order_status,
      total_pkr: order.total_pkr,
      total_usd: order.total_usd,
      total_sar: order.total_sar
    }
  });
});

/**
 * POST /api/orders/track  (public)
 * Body: { order_number, phone }
 */
exports.track = asyncHandler(async (req, res) => {
  const { order_number, phone } = req.body;
  requireFields(req.body, ['order_number', 'phone']);

  const { data: order, error } = await supabaseAdmin.from('orders')
    .select('*, order_items(product_name, price, currency, quantity)')
    .eq('order_number', String(order_number).trim())
    .eq('phone', String(phone).trim())
    .maybeSingle();

  if (error) { const e = new Error(error.message); e.status = 500; throw e; }
  if (!order) return res.status(404).json({ error: 'Order not found' });

  // Never expose tracking_token or private info
  delete order.tracking_token;
  res.json(order);
});

/** GET /api/orders  (admin) */
exports.adminList = asyncHandler(async (req, res) => {
  const { status, payment_status, limit } = req.query;
  let q = supabaseAdmin.from('orders')
    .select('*, order_items(product_name, price, currency, quantity)')
    .order('created_at', { ascending: false });
  if (status) q = q.eq('order_status', status);
  if (payment_status) q = q.eq('payment_status', payment_status);
  if (limit) q = q.limit(Number(limit));
  const { data, error } = await q;
  if (error) { const e = new Error(error.message); e.status = 500; throw e; }
  res.json(data);
});

/** GET /api/orders/:id  (admin) */
exports.adminDetail = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('orders')
    .select('*, order_items(*), payment_proofs(*)')
    .eq('id', req.params.id).maybeSingle();
  if (error) { const e = new Error(error.message); e.status = 500; throw e; }
  if (!data) return res.status(404).json({ error: 'Order not found' });
  res.json(data);
});

/** PUT /api/orders/:id/status  (admin) */
exports.updateStatus = asyncHandler(async (req, res) => {
  const { order_status, payment_status } = req.body;
  const patch = {};
  if (order_status) {
    if (!ALLOWED_STATUS.includes(order_status)) {
      return res.status(400).json({ error: 'Invalid order_status' });
    }
    patch.order_status = order_status;
  }
  if (payment_status) {
    if (!ALLOWED_PAYMENT.includes(payment_status)) {
      return res.status(400).json({ error: 'Invalid payment_status' });
    }
    patch.payment_status = payment_status;
  }
  if (!Object.keys(patch).length) {
    return res.status(400).json({ error: 'Nothing to update' });
  }
  const { data, error } = await supabaseAdmin.from('orders')
    .update(patch).eq('id', req.params.id).select().single();
  if (error) { const e = new Error(error.message); e.status = 400; throw e; }
  res.json(data);
});

/** GET /api/orders/stats/overview  (admin) */
exports.stats = asyncHandler(async (req, res) => {
  const [total, pending, confirmed, completed, bankPending] = await Promise.all([
    supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }).eq('order_status','pending'),
    supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }).eq('order_status','confirmed'),
    supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }).eq('order_status','delivered'),
    supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }).eq('payment_status','pending_verification')
  ]);

  const { data: productsCount } = await supabaseAdmin
    .from('products').select('*', { count: 'exact', head: true });

  // Total sales (delivered only)
  const { data: delivered } = await supabaseAdmin
    .from('orders').select('total_pkr, total_usd, total_sar')
    .eq('order_status', 'delivered');

  let sales_pkr = 0, sales_usd = 0, sales_sar = 0;
  (delivered || []).forEach(o => {
    sales_pkr += Number(o.total_pkr || 0);
    sales_usd += Number(o.total_usd || 0);
    sales_sar += Number(o.total_sar || 0);
  });

  // Recent 5 orders
  const { data: recent } = await supabaseAdmin.from('orders')
    .select('id, order_number, customer_name, total_pkr, total_usd, total_sar, order_status, payment_status, created_at')
    .order('created_at', { ascending: false }).limit(5);

  res.json({
    total_products: productsCount?.count ?? productsCount?.length ?? 0,
    total_orders: total.count ?? 0,
    pending_orders: pending.count ?? 0,
    confirmed_orders: confirmed.count ?? 0,
    completed_orders: completed.count ?? 0,
    pending_payments: bankPending.count ?? 0,
    sales_pkr, sales_usd, sales_sar,
    recent_orders: recent || []
  });
});