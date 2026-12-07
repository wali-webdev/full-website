/* ============================================================
   GLOW & BLOOM — ORDER TRACKING
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('year').textContent = new Date().getFullYear();

  document.getElementById('trackForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const order_number = form.order_number.value.trim();
    const phone = form.phone.value.trim();
    const btn = document.getElementById('trackBtn');
    const result = document.getElementById('result');

    if (!order_number || !phone) { toast('Please fill both fields', 'error'); return; }

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Searching...';
    result.innerHTML = '';

    try {
      const order = await apiFetch('/api/orders/track', {
        method: 'POST',
        body: JSON.stringify({ order_number, phone })
      });
      renderResult(order);
    } catch (err) {
      result.innerHTML = `<div class="result-box" style="background:#f8d7da;color:#842029;margin-top:24px;padding:16px;border-radius:var(--radius);">${esc(err.message)}</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Track Order';
    }
  });
});

function renderResult(o) {
  const steps = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const labels = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];
  const currentIdx = steps.indexOf(o.order_status);

  let totals = '';
  if (Number(o.total_pkr) > 0) totals += `<div class="result-row"><span>Total (PKR)</span><strong>${formatPrice(o.total_pkr,'PKR')}</strong></div>`;
  if (Number(o.total_usd) > 0) totals += `<div class="result-row"><span>Total (USD)</span><strong>${formatPrice(o.total_usd,'USD')}</strong></div>`;
  if (Number(o.total_sar) > 0) totals += `<div class="result-row"><span>Total (SAR)</span><strong>${formatPrice(o.total_sar,'SAR')}</strong></div>`;

  const itemsHtml = (o.order_items || []).map(i => `
    <div class="result-row"><span>${esc(i.product_name)} × ${i.quantity}</span><span>${formatPrice(i.price * i.quantity, i.currency)}</span></div>
  `).join('');

  const timeline = steps.map((s, i) => `
    <div class="timeline-step ${i <= currentIdx ? 'done' : ''}">
      <div class="timeline-dot"></div>
      <div>${labels[i]}</div>
    </div>`).join('');

  const cancelled = o.order_status === 'cancelled';

  document.getElementById('result').innerHTML = `
    <div class="result-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
        <div>
          <div style="font-size:0.8rem;letter-spacing:0.15em;text-transform:uppercase;color:var(--pink-600);">Order ${esc(o.order_number)}</div>
          <div style="font-family:var(--font-serif);font-size:1.3rem;font-weight:600;margin-top:4px;">${esc(o.customer_name)}</div>
        </div>
        <span class="badge badge-${esc(o.order_status)}">${esc(o.order_status)}</span>
      </div>

      ${cancelled ? `<p style="color:var(--danger);font-weight:600;">This order was cancelled.</p>` :
        `<div class="timeline">${timeline}</div>`}

      <div style="margin-top:24px;">
        <div class="result-row"><span>Payment Method</span><strong>${o.payment_method === 'cod' ? 'Cash on Delivery' : 'Bank Transfer'}</strong></div>
        <div class="result-row"><span>Payment Status</span><strong style="text-transform:capitalize;">${esc(o.payment_status.replace(/_/g,' '))}</strong></div>
      </div>

      <div style="margin-top:20px;border-top:1px solid var(--line);padding-top:14px;">
        <div style="font-weight:600;margin-bottom:8px;">Items</div>
        ${itemsHtml}
      </div>

      <div style="margin-top:16px;border-top:1px solid var(--line);padding-top:14px;">
        ${totals}
      </div>
    </div>
  `;
}