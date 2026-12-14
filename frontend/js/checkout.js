/* ============================================================
   GLOW & BLOOM — CHECKOUT
   ============================================================ */

let selectedMethod = 'cod';
let receiptFile = null;
let storeSettings = null;
let saudiBankTransferOnly = false;

document.addEventListener('DOMContentLoaded', async () => {
  const cart = getCart();
  if (!cart.length) {
    toast('Your cart is empty', 'error');
    setTimeout(() => location.href = 'products.html', 900);
    return;
  }

  saudiBankTransferOnly = cart.some(item => String(item.currency || '').toUpperCase() === 'SAR');
  await loadSettings();
  renderSummary();

  // Saudi orders must use bank transfer only.
  const codOption = document.getElementById('codPaymentOption');
  if (saudiBankTransferOnly) {
    selectedMethod = 'bank_transfer';
    if (codOption) codOption.style.display = 'none';
    document.getElementById('bankTransferPaymentOption')?.classList.add('active');
    document.getElementById('bankDetails').style.display = 'block';
  } else {
    selectedMethod = 'cod';
    document.querySelector('[data-method="cod"]')?.classList.add('active');
    document.getElementById('bankDetails').style.display = 'none';
  }

  // Payment method switch
  document.querySelectorAll('.pay-method').forEach(el => {
    el.addEventListener('click', () => {
      if (saudiBankTransferOnly && el.dataset.method !== 'bank_transfer') return;
      document.querySelectorAll('.pay-method').forEach(x => x.classList.remove('active'));
      el.classList.add('active');
      selectedMethod = el.dataset.method;
      document.getElementById('bankDetails').style.display = selectedMethod === 'bank_transfer' ? 'block' : 'none';
    });
  });

  // Receipt upload
  const receiptInput = document.getElementById('receiptInput');
  const defaultUploadText = document.getElementById('uploadText').innerHTML;
  const resetReceiptSelection = () => {
    receiptFile = null;
    receiptInput.value = '';
    document.getElementById('uploadText').innerHTML = defaultUploadText;
  };
  receiptInput.addEventListener('change', e => {
    const f = e.target.files[0];
    if (!f) {
      resetReceiptSelection();
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      resetReceiptSelection();
      toast('File too large (max 5 MB)', 'error');
      return;
    }
    if (!['image/jpeg','image/png','image/webp'].includes(f.type)) {
      resetReceiptSelection();
      toast('Only JPG, PNG, or WebP allowed', 'error');
      return;
    }
    receiptFile = f;
    document.getElementById('uploadText').innerHTML = `
      <strong style="color:var(--success);">✓ ${esc(f.name)}</strong>
      <p style="font-size:0.85rem;margin-top:4px;">${(f.size/1024).toFixed(0)} KB</p>`;
  });

  // Submit
  document.getElementById('checkoutForm').addEventListener('submit', handleSubmit);

  trackEvent('InitiateCheckout', { value: cart.reduce((s,i)=>s+i.price*i.quantity,0) });
});

async function loadSettings() {
  try {
    storeSettings = await apiFetch('/api/settings');
    const bd = storeSettings.bank_details || {};
    document.getElementById('bankInfo').innerHTML = `
      <strong>Bank:</strong> ${esc(bd.bank_name || '—')}<br/>
      <strong>Account Title:</strong> ${esc(bd.account_title || '—')}<br/>
      <strong>Account Number:</strong> ${esc(bd.account_number || '—')}<br/>
      ${bd.iban ? `<strong>IBAN:</strong> ${esc(bd.iban)}<br/>` : ''}
      ${bd.instructions ? `<span style="display:block;margin-top:10px;font-style:italic;">${esc(bd.instructions)}</span>` : ''}
    `;
  } catch (e) {
    document.getElementById('bankInfo').innerHTML = '<p style="color:var(--danger);">Unable to load bank details. Please contact us.</p>';
  }
}

function renderSummary() {
  const cart = getCart();
  const itemsEl = document.getElementById('summaryItems');
  const totalsEl = document.getElementById('summaryTotals');

  itemsEl.innerHTML = cart.map(i => `
    <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:0.9rem;">
      <span>${esc(i.name)} <span style="color:var(--ink-soft);">× ${i.quantity}</span></span>
      <span>${formatPrice(i.price * i.quantity, i.currency)}</span>
    </div>`).join('');

  const subtotal = { PKR: 0, USD: 0, SAR: 0 };
  cart.forEach(i => subtotal[i.currency] = (subtotal[i.currency] || 0) + i.price * i.quantity);

  const del = {
    PKR: Number(storeSettings?.delivery_pkr ?? 250),
    USD: Number(storeSettings?.delivery_usd ?? 5),
    SAR: 0
  };

  let rows = '';
  ['PKR','USD','SAR'].forEach(cur => {
    if (subtotal[cur] > 0) {
      rows += `<div style="display:flex;justify-content:space-between;padding:6px 0;font-size:0.88rem;color:var(--ink-soft);">
        <span>Subtotal ${cur}</span><span>${formatPrice(subtotal[cur], cur)}</span></div>`;
      rows += `<div style="display:flex;justify-content:space-between;padding:6px 0;font-size:0.88rem;color:var(--ink-soft);">
        <span>Delivery ${cur}</span><span>${formatPrice(del[cur], cur)}</span></div>`;
      rows += `<div style="display:flex;justify-content:space-between;padding:10px 0;font-weight:600;border-top:1px solid var(--line);margin-top:8px;">
        <span>Total ${cur}</span><span>${formatPrice(subtotal[cur] + del[cur], cur)}</span></div>`;
    }
  });
  totalsEl.innerHTML = rows;
}

async function handleSubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('placeOrderBtn');

  const form = e.target;
  const data = new FormData(form);
  const customer = {
    name: data.get('name')?.trim(),
    phone: data.get('phone')?.trim(),
    city: data.get('city')?.trim(),
    area: data.get('area')?.trim(),
    address: data.get('address')?.trim(),
    instructions: data.get('instructions')?.trim() || null
  };

  if (!customer.name || !customer.phone || !customer.city || !customer.area || !customer.address) {
    toast('Please fill all required fields', 'error'); return;
  }
  if (!/^[0-9+\-\s()]{7,20}$/.test(customer.phone)) {
    toast('Invalid phone number', 'error'); return;
  }

  if (selectedMethod === 'bank_transfer' && !receiptFile) {
    toast('Please upload your payment receipt', 'error'); return;
  }

  const cart = getCart();
  const items = cart.map(i => ({ product_id: i.product_id, quantity: i.quantity }));

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Placing order...';

  try {
    const body = {
      customer,
      items,
      payment_method: selectedMethod,
      transaction_id: selectedMethod === 'bank_transfer' ? (document.getElementById('txnId')?.value.trim() || null) : null
    };
    const result = await apiFetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify(body)
    });

    const orderSummary = {
      ...result.order,
      customer,
      transaction_id: body.transaction_id,
      receipt_upload_pending: selectedMethod === 'bank_transfer'
    };
    localStorage.setItem('gb_last_order', JSON.stringify(orderSummary));
    clearCart();

    // Keep the order and give the customer a retry path if receipt upload fails.
    if (selectedMethod === 'bank_transfer' && receiptFile) {
      const fd = new FormData();
      fd.append('receipt', receiptFile);
      if (body.transaction_id) fd.append('transaction_id', body.transaction_id);
      try {
        await apiUpload(`/api/payments/${encodeURIComponent(result.order.id)}/upload`, fd);
        orderSummary.receipt_upload_pending = false;
      } catch (uploadError) {
        orderSummary.receipt_upload_error = uploadError.message;
      }
    }

    localStorage.setItem('gb_last_order', JSON.stringify(orderSummary));

    const currency = Number(result.order.total_pkr) > 0 ? 'PKR' :
      Number(result.order.total_usd) > 0 ? 'USD' : 'SAR';
    const value = Number(result.order[`total_${currency.toLowerCase()}`]) || 0;
    trackEvent('Purchase', {
      value,
      currency,
      content_ids: items.map(i => i.product_id)
    });

    location.href = 'order-success.html';
  } catch (err) {
    toast(err.message || 'Order failed', 'error');
    btn.disabled = false;
    btn.textContent = 'Place Order';
  }
}