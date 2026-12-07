/* ============================================================
   GLOW & BLOOM — PRODUCTS PAGE
   Loads categories + products, applies search/filter/sort
   ============================================================ */

let allProducts = [];

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('year').textContent = new Date().getFullYear();

  // Pre-fill category filter from URL
  const params = new URLSearchParams(location.search);
  const urlCategory = params.get('category') || '';
  const urlSearch = params.get('search') || '';

  const searchEl = document.getElementById('searchInput');
  const catEl = document.getElementById('categoryFilter');
  const sortEl = document.getElementById('sortFilter');
  if (urlSearch) searchEl.value = urlSearch;

  // Load categories
  try {
    const cats = await apiFetch('/api/categories');
    catEl.innerHTML = '<option value="">All Categories</option>' +
      cats.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    if (urlCategory) catEl.value = urlCategory;
  } catch {}

  // Load products
  await loadProducts();

  // Wire filters
  let searchTimer;
  searchEl.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderProducts, 250);
  });
  catEl.addEventListener('change', renderProducts);
  sortEl.addEventListener('change', renderProducts);
});

async function loadProducts() {
  const grid = document.getElementById('productsGrid');
  try {
    allProducts = await apiFetch('/api/products');
    renderProducts();
  } catch (e) {
    grid.innerHTML = `<div class="empty-state"><h3>Failed to load products</h3><p>${esc(e.message)}</p></div>`;
  }
}

function renderProducts() {
  const grid = document.getElementById('productsGrid');
  const empty = document.getElementById('emptyState');
  const search = document.getElementById('searchInput').value.toLowerCase().trim();
  const cat = document.getElementById('categoryFilter').value;
  const sort = document.getElementById('sortFilter').value;

  let list = allProducts.slice();
  if (cat) list = list.filter(p => p.category_id === cat);
  if (search) {
    list = list.filter(p =>
      p.name.toLowerCase().includes(search) ||
      (p.description || '').toLowerCase().includes(search)
    );
  }
  if (sort === 'price_asc') list.sort((a, b) => Number(a.price) - Number(b.price));
  else if (sort === 'price_desc') list.sort((a, b) => Number(b.price) - Number(a.price));

  if (!list.length) {
    grid.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  grid.innerHTML = list.map(p => {
    const img = p.product_images?.[0]?.image_url || 'images/placeholder.svg';
    const catName = p.categories?.name || '';
    const outOfStock = Number(p.stock) <= 0;
    return `
      <article class="product-card">
        <a href="product-details.html?id=${encodeURIComponent(p.id)}" class="product-media">
          ${p.is_featured ? '<span class="product-tag featured">Featured</span>' : ''}
          ${outOfStock ? '<span class="product-tag" style="left:auto;right:12px;background:var(--danger);color:#fff;">Sold Out</span>' : ''}
          <img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='images/placeholder.svg'" />
        </a>
        <div class="product-body">
          ${catName ? `<div class="product-cat">${esc(catName)}</div>` : ''}
          <h3 class="product-name">${esc(p.name)}</h3>
          <div class="product-price">${formatPrice(p.price, p.currency)}</div>
          <button class="btn btn-primary btn-block" ${outOfStock ? 'disabled' : ''}
            onclick='addToCart(${JSON.stringify(p).replace(/'/g, "&#39;")})'>
            ${outOfStock ? 'Sold Out' : 'Add to Cart'}
          </button>
        </div>
      </article>`;
  }).join('');
}