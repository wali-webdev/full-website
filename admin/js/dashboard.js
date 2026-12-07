/* ============================================================
   GLOW & BLOOM — ADMIN DASHBOARD (with Quick Add + Images)
   ============================================================ */

if (requireAuth()) {
  document.getElementById('sidebarSlot').outerHTML = renderSidebar('dashboard.html');
  loadStats();
  loadCategoriesForQuickAdd();

  document.getElementById('quickAddForm').addEventListener('submit', handleQuickAdd);
  document.getElementById('qaImageInput').addEventListener('change', handleImageSelect);
}

// ============================================================
// STATS (same as before)
// ============================================================
async function loadStats() {
  try {
    const s = await adminFetch('/api/orders/stats/overview');
    document.getElementById('statsGrid').innerHTML = `
      <div class="stat-card"><div class="label">Products</div><div class="value">${s.total_products}</div></div>
      <div class="stat-card"><div class="label">Total Orders</div><div class="value">${s.total_orders}</div></div>
      <div class="stat-card warn"><div class="label">Pending Orders</div><div class="value">${s.pending_orders}</div></div>
      <div class="stat-card success"><div class="label">Delivered</div><div class="value">${s.completed_orders}</div></div>
      <div class="stat-card danger"><div class="label">Pending Payments</div><div class="value">${s.pending_payments}</div></div>
      <div class="stat-card"><div class="label">Sales (PKR)</div><div class="value" style="font-size:1.4rem;">${formatPrice(s.sales_pkr, 'PKR')}</div></div>
      <div class="stat-card"><div class="label">Sales (USD)</div><div class="value" style="font-size:1.4rem;">${formatPrice(s.sales_usd, 'USD')}</div></div>
      <div class="stat-card"><div class="label">Sales (SAR)</div><div class="value" style="font-size:1.4rem;">${formatPrice(s.sales_sar, 'SAR')}</div></div>
    `;

    const rows = (s.recent_orders || []).map(o => {
      const total = Number(o.total_pkr) > 0 ? formatPrice(o.total_pkr, 'PKR') :
                    Number(o.total_usd) > 0 ? formatPrice(o.total_usd, 'USD') :
                    formatPrice(o.total_sar, 'SAR');
      return `
        <tr>
          <td><strong>${esc(o.order_number)}</strong></td>
          <td>${esc(o.customer_name)}</td>
          <td>${total}</td>
          <td><span class="badge badge-${esc(o.order_status)}">${esc(o.order_status)}</span></td>
          <td><span class="badge badge-${esc(o.payment_status)}">${esc(o.payment_status.replace(/_/g,' '))}</span></td>
          <td style="color:var(--ink-soft);font-size:0.8rem;">${new Date(o.created_at).toLocaleDateString()}</td>
          <td><a href="orders.html?id=${esc(o.id)}" class="btn btn-outline btn-sm">View</a></td>
        </tr>`;
    }).join('');

    document.getElementById('recentOrdersWrap').innerHTML = `
      <table>
        <thead><tr><th>Order #</th><th>Customer</th><th>Total</th><th>Status</th><th>Payment</th><th>Date</th><th></th></tr></thead>
        <tbody>${rows || '<tr><td colspan="7" style="text-align:center;padding:40px;">No orders yet</td></tr>'}</tbody>
      </table>`;
  } catch (e) {
    toast(e.message, 'error');
  }
}

// ============================================================
// QUICK ADD PRODUCT — with inline image upload
// ============================================================
let qaSelectedFiles = [];

async function loadCategoriesForQuickAdd() {
  try {
    const cats = await adminFetch('/api/categories');
    const sel = document.getElementById('qaCategory');
    sel.innerHTML = '<option value="">— None —</option>' +
      cats.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  } catch (e) { /* silent */ }
}

function openQuickAdd() {
  document.getElementById('quickAddModal').classList.add('open');
  document.getElementById('quickAddForm').reset();
  qaSelectedFiles = [];
  renderImagePreview();
}

function closeQuickAdd() {
  document.getElementById('quickAddModal').classList.remove('open');
  qaSelectedFiles = [];
  renderImagePreview();
}

// Image select handler
function handleImageSelect(e) {
  const files = Array.from(e.target.files || []);

  for (const f of files) {
    if (f.size > 5 * 1024 * 1024) {
      toast(`${f.name} is too large (max 5MB)`, 'error');
      continue;
    }
    if (!['image/jpeg','image/png','image/webp'].includes(f.type)) {
      toast(`${f.name} is not a valid image (JPG/PNG/WebP only)`, 'error');
      continue;
    }
    qaSelectedFiles.push(f);
  }

  renderImagePreview();
  e.target.value = ''; // reset input so same file can be picked again
}

function renderImagePreview() {
  const wrap = document.getElementById('qaImagePreview');
  const counter = document.getElementById('qaImageCount');

  if (!qaSelectedFiles.length) {
    wrap.innerHTML = '';
    counter.textContent = '0 images selected';
    counter.style.color = 'var(--ink-soft)';
    return;
  }

  wrap.innerHTML = qaSelectedFiles.map((f, i) => {
    const url = URL.createObjectURL(f);
    return `
      <div class="image-preview-item">
        <img src="${url}" alt="${esc(f.name)}" />
        <button type="button" class="remove-img" onclick="removeSelectedImage(${i})">×</button>
      </div>`;
  }).join('');

  counter.textContent = `${qaSelectedFiles.length} image${qaSelectedFiles.length > 1 ? 's' : ''} selected`;
  counter.style.color = 'var(--success)';
}

function removeSelectedImage(index) {
  qaSelectedFiles.splice(index, 1);
  renderImagePreview();
}

// Main submit — creates product THEN uploads all images
async function handleQuickAdd(e) {
  e.preventDefault();
  const btn = document.getElementById('qaSaveBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner" style="border-top-color:#fff;"></span> Creating product...';

  const body = {
    name: document.getElementById('qaName').value.trim(),
    description: document.getElementById('qaDesc').value.trim(),
    price: Number(document.getElementById('qaPrice').value),
    currency: document.getElementById('qaCurrency').value,
    stock: Number(document.getElementById('qaStock').value) || 0,
    category_id: document.getElementById('qaCategory').value || null,
    is_published: document.getElementById('qaPublished').checked,
    is_featured: document.getElementById('qaFeatured').checked
  };

  try {
    // Step 1: Create product
    const created = await adminFetch('/api/products', {
      method: 'POST',
      body: JSON.stringify(body)
    });

    toast('Product created ✓');

    // Step 2: Upload all selected images (if any)
    if (qaSelectedFiles.length > 0) {
      btn.innerHTML = `<span class="spinner" style="border-top-color:#fff;"></span> Uploading ${qaSelectedFiles.length} image(s)...`;

      let successCount = 0;
      let failCount = 0;

      for (let i = 0; i < qaSelectedFiles.length; i++) {
        const file = qaSelectedFiles[i];
        btn.innerHTML = `<span class="spinner" style="border-top-color:#fff;"></span> Uploading image ${i + 1}/${qaSelectedFiles.length}...`;

        const fd = new FormData();
        fd.append('image', file);

        try {
          await adminUpload('/api/products/' + created.id + '/images', fd);
          successCount++;
        } catch (err) {
          failCount++;
          console.error('Image upload failed:', file.name, err);
        }
      }

      if (failCount === 0) {
        toast(`✓ ${successCount} image(s) uploaded`);
      } else {
        toast(`${successCount} uploaded, ${failCount} failed`, 'error');
      }
    }

    // Step 3: Reset + refresh stats
    closeQuickAdd();
    loadStats();
  } catch (err) {
    toast(err.message || 'Failed to create product', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Product + Upload Images';
  }
}