const { supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorMiddleware');

/**
 * POST /api/payments/:orderId/upload  (public — customer uploads receipt)
 * Multipart: file = receipt
 */
exports.uploadProof = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  // Check order exists & is bank_transfer
  const { data: order, error: oErr } = await supabaseAdmin
    .from('orders').select('id, payment_method').eq('id', orderId).maybeSingle();
  if (oErr) { const e = new Error(oErr.message); e.status = 500; throw e; }
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.payment_method !== 'bank_transfer') {
    return res.status(400).json({ error: 'Receipt upload only for bank transfers' });
  }

  // Upload to private bucket
  const ext = req.file.originalname.split('.').pop().toLowerCase();
  const fileName = `${orderId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error: upErr } = await supabaseAdmin.storage
    .from('payment-proofs')
    .upload(fileName, req.file.buffer, { contentType: req.file.mimetype, upsert: false });
  if (upErr) { const e = new Error(upErr.message); e.status = 500; throw e; }

  // Store path (NOT public URL — bucket is private)
  const { data: proof, error: pErr } = await supabaseAdmin.from('payment_proofs').insert({
    order_id: orderId,
    receipt_url: fileName,
    transaction_id: req.body.transaction_id || null
  }).select().single();
  if (pErr) {
    const { error: cleanupErr } = await supabaseAdmin.storage
      .from('payment-proofs').remove([fileName]);
    if (cleanupErr) console.error('Failed to remove orphaned payment receipt:', cleanupErr.message);
    const e = new Error(pErr.message);
    e.status = 500;
    throw e;
  }

  // Update order status
  const { error: statusErr } = await supabaseAdmin.from('orders').update({
    payment_status: 'pending_verification'
  }).eq('id', orderId);
  if (statusErr) { const e = new Error(statusErr.message); e.status = 500; throw e; }

  res.status(201).json({ success: true, proof_id: proof.id });
});

/**
 * GET /api/payments/:proofId/signed-url  (admin)
 * Returns a 1-hour signed URL for viewing the receipt.
 */
exports.signedUrl = asyncHandler(async (req, res) => {
  const { data: proof, error } = await supabaseAdmin
    .from('payment_proofs').select('*').eq('id', req.params.proofId).maybeSingle();
  if (error) { const e = new Error(error.message); e.status = 500; throw e; }
  if (!proof) return res.status(404).json({ error: 'Proof not found' });

  const { data: signed, error: sErr } = await supabaseAdmin.storage
    .from('payment-proofs')
    .createSignedUrl(proof.receipt_url, 3600);
  if (sErr) { const e = new Error(sErr.message); e.status = 500; throw e; }

  res.json({ url: signed.signedUrl, proof });
});