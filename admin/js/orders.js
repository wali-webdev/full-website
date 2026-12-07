/* ============================================================
   GLOW & BLOOM — ADMIN ORDERS
   ============================================================ */

if (requireAuth()) {
  document.getElementById('sidebarSlot').outerHTML = renderSidebar('orders.html');
  document.getElementById('statusFilter').addEventListener('change', loadOrders);
  document.getElementById('paymentFilter').addEventListener('change', loadOrders);
  loadOrders();

  // Deep link ?id=
  const openId = new URLSearchParams(location.search).get('id');
  if (openId) setTimeout(() => openOrder(openId), 300);
}

async function loadOrders() {
  const wrap = document.getElementById('ordersWrap');
  const status = document.getElementById('statusFilter').value;
  const payment = document.getElementById('paymentFilter').value;
  const qs = [];
  if (status) qs.push('status=' + encodeURIComponent(status));
  if (payment) qs.push('payment_status=' + encodeURIComponent(payment));

  try {
    const list = await adminFetch('/api/orders' + (qs.length ? '?' + qs.join('&') : ''));
    if (!list.length) {
      wrap.innerHTML = '<p style="padding:40px;text-align:center;color:var(--ink-soft);">No orders found.</p>';
      return;
    }
    wrap.innerHTML = `
      <table>
        <thead><tr><th>Order #</th><th>Customer</th><th>Phone</th><th>Total</th><th>Order</th><th>Payment</th><th>Date</th><th></th></tr></thead>
        <tbody>
          ${list.map(o => {
            const total = Number(o.total_pkr) > 0 ? formatPrice(o.total_pkr, 'PKR') :
                          Number(o.total_usd) > 0 ? formatPrice(o.total_usd, 'USD') :
                          formatPrice(o.total_sar, 'SAR');
            return `
              <tr>
                <td><strong>${esc(o.order_number)}</strong></td>
                <td>${esc(o.customer_name)}</td>
                <td>${esc(o.phone)}</td>
                <td>${total}</td>
                <td><span class="badge badge-${esc(o.order_status)}">${esc(o.order_status)}</span></td>
                <td><span class="badge badge-${esc(o.payment_status)}">${esc(o.payment_status.replace(/_/g,' '))}</span></td>
                <td style="font-size:0.8rem;color:var(--ink-soft);">${new Date(o.created_at).toLocaleDateString()}</td>
                <td><button class="btn btn-outline btn-sm" onclick="openOrder('${esc(o.id)}')">View</button></td>
              </tr>`;
          }).join('')}
        </tbody>
      </table>`;
  } catch (e) { wrap.innerHTML = `<p style="padding:20px;color:var(--danger);">${esc(e.message)}</p>`; }
}

async function openOrder(id) {
  try {
    const o = await adminFetch('/api/orders/' + id);
    const items = (o.order_items || []).map(i => `
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:0.88rem;">
        <span>${esc(i.product_name)} × ${i.quantity}</span>
        <span>${formatPrice(i.price * i.quantity, i.currency)}</span>
      </div>`).join('');

    const proofs = (o.payment_proofs || []).map(p => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-top:1px solid var(--line);font-size:0.85rem;">
        <span>Uploaded ${new Date(p.uploaded_at).toLocaleString()}${p.transaction_id ? ' · Txn: ' + esc(p.transaction_id) : ''}</span>
        <button class="btn btn-outline btn-sm" onclick="viewProof('${esc(p.id)}')">View Receipt</button>
      </div>`).join('');

    const totals = `
      ${Number(o.total_pkr)>0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Total PKR</span><strong>${formatPrice(o.total_pkr,'PKR')}</strong></div>` : ''}
      ${Number(o.total_usd)>0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Total USD</span><strong>${formatPrice(o.total_usd,'USD')}</strong></div>` : ''}
      ${Number(o.total_sar)>0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Total SAR</span><strong>${formatPrice(o.total_sar,'SAR')}</strong></div>` : ''}
    `;

    document.getElementById('orderDetail').innerHTML = `
      <h2>Order ${esc(o.order_number)}</h2>
      <p style="color:var(--ink-soft);font-size:0.85rem;margin-bottom:20px;">${new Date(o.created_at).toLocaleString()}</p>

      <div style="background:var(--pink-50);padding:16px;border-radius:8px;margin-bottom:16px;font-size:0.88rem;">
        <div style="font-weight:600;margin-bottom:6px;">${esc(o.customer_name)}</div>
        <div>${esc(o.phone)}</div>
        <div style="margin-top:6px;">${esc(o.area)}, ${esc(o.city)}</div>
        <div>${esc(o.address)}</div>
        ${o.instructions ? `<div style="margin-top:6px;font-style:italic;color:var(--ink-soft);">Note: ${esc(o.instructions)}</div>` : ''}
      </div>

      <div style="margin-bottom:14px;">
        <div style="font-weight:600;margin-bottom:6px;">Items</div>
        ${items}
      </div>

      <div style="border-top:1px solid var(--line);padding-top:10px;margin-bottom:16px;">
        ${totals}
      </div>

      <div style="margin-bottom:16px;">
        <div style="font-weight:600;margin-bottom:8px;">Update Status</div>
        <div class="form-row">
          <div class="form-group">
            <label>Order Status</label>
            <select class="form-control" id="newOrderStatus">
              ${['pending','confirmed','processing','shipped','delivered','cancelled'].map(s =>
                `<option value="${s}" ${o.order_status===s?'selected':''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Payment Status</label>
            <select class="form-control" id="newPaymentStatus">
              ${['unpaid','pending_verification','paid','rejected','refunded'].map(s =>
                `<option value="${s}" ${o.payment_status===s?'selected':''}>${s.replace(/_/g,' ')}</option>`).join('')}
            </select>
          </div>
        </div>
        <button class="btn btn-primary btn-block" onclick="updateStatus('${esc(o.id)}')">Update</button>
      </div>

      ${o.payment_method === 'bank_transfer' ? `
        <div style="margin-top:16px;">
          <div style="font-weight:600;margin-bottom:8px;">Payment Receipts</div>
          ${proofs || '<p style="font-size:0.85rem;color:var(--ink-soft);">No receipt uploaded yet.</p>'}
        </div>` : ''}
    `;

    document.getElementById('orderModal').classList.add('open');
  } catch (e) { toast(e.message, 'error'); }
}

function closeOrderModal() { document.getElementById('orderModal').classList.remove('open'); }

async function updateStatus(id) {
  const order_status = document.getElementById('newOrderStatus').value;
  const payment_status = document.getElementById('newPaymentStatus').value;
  try {
    await adminFetch('/api/orders/' + id + '/status', {
      method: 'PUT',
      body: JSON.stringify({ order_status, payment_status })
    });
    toast('Order updated');
    closeOrderModal();
    loadOrders();
  } catch (e) { toast(e.message, 'error'); }
}

async function viewProof(proofId) {
  try {
    const res = await adminFetch('/api/payments/' + proofId + '/signed-url');
    window.open(res.url, '_blank');
  } catch (e) { toast(e.message, 'error'); }
}