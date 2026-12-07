/* ============================================================
   GLOW & BLOOM — ADMIN PAYMENTS
   ============================================================ */

if (requireAuth()) {
  document.getElementById('sidebarSlot').outerHTML = renderSidebar('payments.html');
  loadPayments();
}

async function loadPayments() {
  const wrap = document.getElementById('paymentsWrap');
  try {
    const list = await adminFetch('/api/orders?payment_status=pending_verification');
    if (!list.length) {
      wrap.innerHTML = '<p style="padding:40px;text-align:center;color:var(--ink-soft);">No payments pending verification. 🎉</p>';
      return;
    }
    wrap.innerHTML = `
      <table>
        <thead><tr><th>Order #</th><th>Customer</th><th>Total</th><th>Method</th><th>Date</th><th>Actions</th></tr></thead>
        <tbody>
          ${list.map(o => {
            const total = Number(o.total_pkr) > 0 ? formatPrice(o.total_pkr, 'PKR') :
                          Number(o.total_usd) > 0 ? formatPrice(o.total_usd, 'USD') :
                          formatPrice(o.total_sar, 'SAR');
            return `
              <tr>
                <td><strong>${esc(o.order_number)}</strong></td>
                <td>${esc(o.customer_name)}<br/><span style="color:var(--ink-soft);font-size:0.78rem;">${esc(o.phone)}</span></td>
                <td>${total}</td>
                <td>Bank Transfer</td>
                <td style="font-size:0.8rem;color:var(--ink-soft);">${new Date(o.created_at).toLocaleDateString()}</td>
                <td style="white-space:nowrap;">
                  <button class="btn btn-outline btn-sm" onclick="openOrderDetail('${esc(o.id)}')">Review</button>
                </td>
              </tr>`;
          }).join('')}
        </tbody>
      </table>`;
  } catch (e) { wrap.innerHTML = `<p style="padding:20px;color:var(--danger);">${esc(e.message)}</p>`; }
}

async function openOrderDetail(id) {
  try {
    const o = await adminFetch('/api/orders/' + id);
    const proofs = (o.payment_proofs || []).map(p => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-top:1px solid var(--line);">
        <div style="font-size:0.85rem;">
          ${new Date(p.uploaded_at).toLocaleString()}
          ${p.transaction_id ? '<br/>Txn: ' + esc(p.transaction_id) : ''}
        </div>
        <button class="btn btn-pink btn-sm" onclick="viewProof('${esc(p.id)}')">View Receipt</button>
      </div>`).join('');

    const modal = document.createElement('div');
    modal.className = 'modal-bg open';
    modal.innerHTML = `
      <div class="modal" style="max-width:600px;">
        <button class="modal-close" onclick="this.closest('.modal-bg').remove()">×</button>
        <h2>${esc(o.order_number)}</h2>
        <div style="background:var(--pink-50);padding:14px;border-radius:8px;margin:14px 0;font-size:0.88rem;">
          <strong>${esc(o.customer_name)}</strong> · ${esc(o.phone)}<br/>
          ${esc(o.address)}
        </div>
        <div style="font-weight:600;margin:14px 0 6px;">Payment Proofs</div>
        ${proofs || '<p style="color:var(--ink-soft);font-size:0.85rem;">No receipts.</p>'}
        <div style="display:flex;gap:10px;margin-top:20px;">
          <button class="btn btn-primary" onclick="verifyPayment('${esc(o.id)}','paid',this)">Mark as Paid</button>
          <button class="btn btn-danger" onclick="verifyPayment('${esc(o.id)}','rejected',this)">Reject</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
  } catch (e) { toast(e.message, 'error'); }
}

async function verifyPayment(orderId, status, btn) {
  btn.disabled = true;
  try {
    await adminFetch('/api/orders/' + orderId + '/status', {
      method: 'PUT',
      body: JSON.stringify({ payment_status: status })
    });
    toast('Payment ' + status);
    document.querySelectorAll('.modal-bg.open').forEach(m => m.remove());
    loadPayments();
  } catch (e) {
    toast(e.message, 'error');
    btn.disabled = false;
  }
}

async function viewProof(proofId) {
  try {
    const res = await adminFetch('/api/payments/' + proofId + '/signed-url');
    window.open(res.url, '_blank');
  } catch (e) { toast(e.message, 'error'); }
}