/* ============================================================
   GLOW & BLOOM — PRODUCT DETAIL PAGE
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('year').textContent = new Date().getFullYear();

  const id = new URLSearchParams(location.search).get('id');
  const wrap = document.getElementById('productWrap');
  if (!id) { wrap.innerHTML = '<div class="empty-state"><h3>Product not found</h3></div>'; return; }

  try {
    const p = await apiFetch('/api/products/' + encodeURIComponent(id));
    renderProduct(p);
    trackEvent('ViewContent', { content_ids: [p.id], content_name: p.name, value: p.price, currency: p.currency });
  } catch (e) {
    wrap.innerHTML = `<div class="empty-state"><h3>Product not found</h3><p>${esc(e.message)}</p><a href="products.html" class="btn btn-primary" style="margin-top:20px;">Browse Products</a></div>`;
  }
});

function updateProductSeo(p) {
  const title = `${p.name} | Glow & Bloom`;
  const description = String(p.description || `Explore ${p.name} at Glow & Bloom.`).replace(/\s+/g, ' ').trim().slice(0, 160);
  const canonical = `${location.origin}${location.pathname}?id=${encodeURIComponent(p.id)}`;
  document.title = title;

  const setMeta = (selector, attribute, value) => {
    let element = document.head.querySelector(selector);
    if (!element) {
      element = document.createElement('meta');
      const propertyMatch = selector.match(/property="([^"]+)"/);
      const nameMatch = selector.match(/name="([^"]+)"/);
      if (propertyMatch) element.setAttribute('property', propertyMatch[1]);
      else if (nameMatch) element.setAttribute('name', nameMatch[1]);
      document.head.appendChild(element);
    }
    element.setAttribute(attribute, value);
  };

  setMeta('meta[name="description"]', 'content', description);
  setMeta('meta[property="og:title"]', 'content', title);
  setMeta('meta[property="og:description"]', 'content', description);
  setMeta('meta[property="og:url"]', 'content', canonical);

  let canonicalLink = document.head.querySelector('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.rel = 'canonical';
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.href = canonical;

  const image = p.product_images?.[0]?.image_url;
  if (image) setMeta('meta[property="og:image"]', 'content', image);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": p.name,
    "description": description,
    "sku": String(p.id),
    ...(image ? { "image": [image] } : {}),
    "offers": {
      "@type": "Offer",
      "url": canonical,
      "price": String(p.price),
      "priceCurrency": String(p.currency || "PKR").toUpperCase(),
      "availability": Number(p.stock) > 0
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock"
    }
  };
  const isDemoProduct = /^demo\\b/i.test(String(p.name || "").trim());
  setMeta('meta[name="robots"]', 'content', isDemoProduct ? 'noindex, nofollow' : 'index, follow');

  const schemaElement = document.getElementById('productStructuredData');
  if (schemaElement) schemaElement.textContent = isDemoProduct ? '' : JSON.stringify(structuredData);
}

function renderProduct(p) {
  updateProductSeo(p);
  const wrap = document.getElementById('productWrap');
  const images = (p.product_images || []).slice().sort((a, b) => a.sort_order - b.sort_order);
  const mainImg = images[0]?.image_url || 'images/placeholder.svg';
  const out = Number(p.stock) <= 0;

  wrap.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:start;" class="product-layout">
      <div class="product-gallery">
        <div style="aspect-ratio:1;border-radius:var(--radius);overflow:hidden;background:var(--pink-50);">
          <img id="mainImage" src="${esc(mainImg)}" alt="${esc(p.name)}" style="width:100%;height:100%;object-fit:cover;" onerror="this.onerror=null;this.src='images/placeholder.svg'" />
        </div>
        ${images.length > 1 ? `
          <div style="display:grid;grid-template-columns:repeat(${Math.min(images.length,5)},1fr);gap:10px;margin-top:12px;">
            ${images.map((img, i) => `
              <button onclick="document.getElementById('mainImage').src='${esc(img.image_url)}'"
                style="aspect-ratio:1;border-radius:10px;overflow:hidden;border:2px solid ${i===0?'var(--pink-400)':'transparent'};">
                <img src="${esc(img.image_url)}" alt="" style="width:100%;height:100%;object-fit:cover;" onerror="this.onerror=null;this.src='images/placeholder.svg'" />
              </button>`).join('')}
          </div>` : ''}
      </div>

      <div>
        ${p.categories?.name ? `<div style="font-size:0.78rem;letter-spacing:0.18em;text-transform:uppercase;color:var(--pink-600);margin-bottom:14px;">${esc(p.categories.name)}</div>` : ''}
        <h1 style="font-size:2.4rem;margin-bottom:16px;">${esc(p.name)}</h1>
        <div style="font-size:1.6rem;font-weight:600;margin-bottom:20px;">${formatPrice(p.price, p.currency)}</div>
        <p style="font-size:1rem;line-height:1.8;color:var(--ink-soft);margin-bottom:24px;">${esc(p.description || '')}</p>

        <div style="display:flex;align-items:center;gap:14px;margin-bottom:22px;">
          <span class="badge ${out ? 'badge-cancelled' : 'badge-delivered'}">${out ? 'Out of Stock' : `${p.stock} in stock`}</span>
          <span style="font-size:0.85rem;color:var(--ink-soft);">Free delivery in Saudi Arabia · 3–6 days</span>
        </div>

        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:32px;">
          <div style="display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;">
            <button onclick="stepQty(-1)" style="width:44px;height:44px;font-size:1.2rem;">−</button>
            <input id="qtyInput" type="number" value="1" min="1" max="${p.stock}" style="width:60px;text-align:center;border:none;outline:none;background:transparent;" />
            <button onclick="stepQty(1)" style="width:44px;height:44px;font-size:1.2rem;">+</button>
          </div>
          <button class="btn btn-outline" style="flex:1;min-width:180px;" ${out ? 'disabled' : ''} onclick='handleAdd(${JSON.stringify(p).replace(/'/g, "&#39;")})'>
            Add to Cart
          </button>
          <button class="btn btn-primary" style="flex:1;min-width:180px;" ${out ? 'disabled' : ''} onclick='handleBuyNow(${JSON.stringify(p).replace(/'/g, "&#39;")})'>
            Buy Now
          </button>
        </div>

        ${p.features ? `<details style="margin-bottom:16px;padding:16px;border:1px solid var(--line);border-radius:var(--radius);background:var(--white);">
          <summary style="cursor:pointer;font-weight:600;">Features</summary>
          <p style="margin-top:10px;white-space:pre-line;">${esc(p.features)}</p>
        </details>` : ''}
        ${p.usage_instructions ? `<details style="padding:16px;border:1px solid var(--line);border-radius:var(--radius);background:var(--white);">
          <summary style="cursor:pointer;font-weight:600;">How to Use</summary>
          <p style="margin-top:10px;white-space:pre-line;">${esc(p.usage_instructions)}</p>
        </details>` : ''}
      </div>
    </div>

    <style>
      @media (max-width: 800px) {
        .product-layout { grid-template-columns: 1fr !important; gap: 32px !important; }
      }
    </style>
  `;
}

function stepQty(delta) {
  const input = document.getElementById('qtyInput');
  const min = 1, max = Number(input.max) || 99;
  let v = Number(input.value) + delta;
  if (v < min) v = min;
  if (v > max) v = max;
  input.value = v;
}

function handleAdd(p) {
  const qty = Number(document.getElementById('qtyInput').value) || 1;
  addToCart(p, qty);
  trackEvent('AddToCart', { content_ids: [p.id], content_name: p.name, value: p.price * qty, currency: p.currency });
}

function handleBuyNow(p) {
  handleAdd(p);
  location.href = 'checkout.html';
}