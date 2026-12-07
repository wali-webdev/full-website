/* ============================================================
   GLOW & BLOOM — CART (localStorage)
   Cart shape: [{ product_id, name, price, currency, quantity, image, slug }]
   ============================================================ */

const CART_KEY = 'gb_cart_v1';

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); }
  catch { return []; }
}
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
  document.dispatchEvent(new CustomEvent('cart:change'));
}
function addToCart(product, quantity = 1) {
  const cart = getCart();
  const idx = cart.findIndex(i => i.product_id === product.id);
  if (idx >= 0) {
    cart[idx].quantity += quantity;
  } else {
    cart.push({
      product_id: product.id,
      name: product.name,
      price: Number(product.price),
      currency: product.currency || 'PKR',
      quantity,
      image: (product.product_images && product.product_images[0]?.image_url) || '',
      slug: product.slug || ''
    });
  }
  saveCart(cart);
  toast('Added to cart', 'success');
}
function removeFromCart(productId) {
  saveCart(getCart().filter(i => i.product_id !== productId));
}
function updateQty(productId, qty) {
  const cart = getCart();
  const idx = cart.findIndex(i => i.product_id === productId);
  if (idx < 0) return;
  if (qty <= 0) { cart.splice(idx, 1); }
  else { cart[idx].quantity = qty; }
  saveCart(cart);
}
function clearCart() { saveCart([]); }
function updateCartCount() {
  const n = getCart().reduce((s, i) => s + i.quantity, 0);
  document.querySelectorAll('.cart-count').forEach(el => {
    el.textContent = n;
    el.style.display = n ? 'grid' : 'none';
  });
}
document.addEventListener('DOMContentLoaded', updateCartCount);