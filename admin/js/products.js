/* ============================================================
   GLOW & BLOOM — ADMIN PRODUCTS
   ============================================================ */

let categories = [];
let editingId = null;

if (requireAuth()) {
  document.getElementById('sidebarSlot').outerHTML = renderSidebar('products.html');
  init();
}

async function init() {
  await loadCategories();
  await loadProducts();

  document.getElementById('productForm').addEventListener('submit', saveProduct);
  document.getElementById('imageInput').addEventListener('change', uploadImage);
}

async function loadCategories() {
  try {
    categories = await adminFetch('/api/categories');
    const sel = document.getElementById('pCategory');
    sel.innerHTML = '<option value="">— None —</option>' +
      categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  } catch (e) { toast(e.message, 'error'); }
}

async function loadProducts() {
  const wrap = document.getElementById('productsWrap');
  try {
    const list = await adminFetch('/api/products/admin?limit=500');
    if (!list.length) {
      wrap.innerHTML = '<p style="padding:40px;text-align:center;color:var(--ink-soft);">No products yet. Click "+ Add Product" to start.</p>';
      return;
    }
    wrap.innerHTML = `
      <table>
        <thead><tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
        <tbody>
          ${list.map(p => {
            const img = p.product_images?.[0]?.image_url || '';
            return `
              <tr>
                <td>${img ? `<img src="${esc(img)}" class="thumb" />` : '<div class="thumb"></div>'}</td>
                <td>
                  <strong>${esc(p.name)}</strong>
                  ${p.is_featured ? '<span class="badge badge-confirmed" style="margin-left:6px;">Featured</span>' : ''}
                </td>
                <td>${esc(p.categories?.name || '—')}</td>
                <td>${formatPrice(p.price, p.currency)}</td>
                <td>${p.stock}</td>
                <td><span class="badge ${p.is_published ? 'badge-delivered' : 'badge-cancelled'}">${p.is_published ? 'Published' : 'Draft'}</span></td>
                <td style="white-space:nowrap;">
                  <button class="btn btn-outline btn-sm" onclick='openProductModal(${JSON.stringify(p).replace(/'/g,"&#39;")})'>Edit</button>
                  <button class="btn btn-danger btn-sm" onclick="deleteProduct('${esc(p.id)}')">Delete</button>
                </td>
              </tr>`;
          }).join('')}
        </tbody>
      </table>`;
  } catch (e) {
    wrap.innerHTML = `<p style="padding:20px;color:var(--danger);">${esc(e.message)}</p>`;
  }
}

async function openProductModal(p = null) {
  editingId = p?.id || null;
  document.getElementById('modalTitle').textContent = p ? 'Edit Product' : 'Add Product';
  document.getElementById('productId').value = p?.id || '';
  document.getElementById('pName').value = p?.name || '';
  document.getElementById('pDesc').value = p?.description || '';
  document.getElementById('pFeatures').value = p?.features || '';
  document.getElementById('pUsage').value = p?.usage_instructions || '';
  document.getElementById('pPrice').value = p?.price || '';
  document.getElementById('pCurrency').value = p?.currency || 'PKR';
  document.getElementById('pStock').value = p?.stock ?? 0;
  document.getElementById('pCategory').value = p?.category_id || '';
  document.getElementById('pPublished').checked = p ? p.is_published : true;
  document.getElementById('pFeatured').checked = p ? p.is_featured : false;

  document.getElementById('imagesSection').style.display = p ? 'block' : 'none';
  if (p) renderImages(p);

  document.getElementById('productModal').classList.add('open');
}

function closeProductModal() {
  document.getElementById('productModal').classList.remove('open');
}

function renderImages(p) {
  const list = document.getElementById('imagesList');
  const imgs = (p.product_images || []).slice().sort((a,b) => a.sort_order - b.sort_order);
  list.innerHTML = imgs.length
    ? imgs.map(img => `
      <div style="position:relative;">
        <img src="${esc(img.image_url)}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;" />
        <button onclick="deleteImage('${esc(img.id)}')"
          style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,0.7);color:#fff;width:22px;height:22px;border-radius:50%;font-size:0.8rem;">×</button>
      </div>`).join('')
    : '<p style="grid-column:1/-1;color:var(--ink-soft);font-size:0.85rem;">No images yet.</p>';
}

async function saveProduct(e) {
  e.preventDefault();
  const btn = document.getElementById('saveProductBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Saving...';

  const body = {
    name: document.getElementById('pName').value.trim(),
    description: document.getElementById('pDesc').value.trim(),
    features: document.getElementById('pFeatures').value.trim(),
    usage_instructions: document.getElementById('pUsage').value.trim(),
    price: Number(document.getElementById('pPrice').value),
    currency: document.getElementById('pCurrency').value,
    stock: Number(document.getElementById('pStock').value),
    category_id: document.getElementById('pCategory').value || null,
    is_published: document.getElementById('pPublished').checked,
    is_featured: document.getElementById('pFeatured').checked
  };

  try {
    if (editingId) {
      await adminFetch('/api/products/' + editingId, { method: 'PUT', body: JSON.stringify(body) });
      toast('Product updated');
      closeProductModal();
    } else {
      const created = await adminFetch('/api/products', { method: 'POST', body: JSON.stringify(body) });
      toast('Product created');
      // Reopen in edit mode so user can upload images
      const full = await adminFetch('/api/products/admin/' + created.id);
      await loadProducts();
      openProductModal(full);
      return;
    }
    loadProducts();
  } catch (ex) {
    toast(ex.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Product';
  }
}

async function deleteProduct(id) {
  if (!confirm('Delete this product? This cannot be undone.')) return;
  try {
    await adminFetch('/api/products/' + id, { method: 'DELETE' });
    toast('Product deleted');
    loadProducts();
  } catch (e) { toast(e.message, 'error'); }
}

async function uploadImage(e) {
  const file = e.target.files[0];
  if (!file || !editingId) return;
  if (file.size > 5 * 1024 * 1024) { toast('File too large (max 5MB)', 'error'); return; }
  const fd = new FormData();
  fd.append('image', file);
  try {
    await adminUpload('/api/products/' + editingId + '/images', fd);
    toast('Image uploaded');
    const full = await adminFetch('/api/products/admin/' + editingId);
    renderImages(full);
    loadProducts();
  } catch (ex) { toast(ex.message, 'error'); }
  e.target.value = '';
}

async function deleteImage(id) {
  if (!confirm('Delete this image?')) return;
  try {
    await adminFetch('/api/products/images/' + id, { method: 'DELETE' });
    toast('Image deleted');
    const full = await adminFetch('/api/products/admin/' + editingId);
    renderImages(full);
    loadProducts();
  } catch (e) { toast(e.message, 'error'); }
}