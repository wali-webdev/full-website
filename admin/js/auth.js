/* ============================================================
   GLOW & BLOOM — ADMIN AUTH
   ============================================================ */

const API_BASE_URL = String(window.__API_BASE_URL__ || '').replace(/\/+$/, '');

function getToken() { return localStorage.getItem('gb_admin_token'); }
function getUser() { return JSON.parse(localStorage.getItem('gb_admin_user') || 'null'); }

function requireAuth() {
  if (!getToken()) { location.href = 'login.html'; return false; }
  return true;
}

async function adminFetch(path, options = {}) {
  const token = getToken();
  if (!token) { location.href = 'login.html'; throw new Error('Not authenticated'); }
  const res = await fetch(API_BASE_URL + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    localStorage.removeItem('gb_admin_token');
    localStorage.removeItem('gb_admin_user');
    location.href = 'login.html';
    throw new Error('Session expired');
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

async function adminUpload(path, formData) {
  const token = getToken();
  const res = await fetch(API_BASE_URL + path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
  return data;
}

function adminLogout() {
  localStorage.removeItem('gb_admin_token');
  localStorage.removeItem('gb_admin_user');
  location.href = 'login.html';
}

function toast(message, type = 'success') {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'toast-wrap';
    document.body.appendChild(wrap);
  }
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

function formatPrice(amount, currency = 'PKR') {
  const sym = { PKR: 'Rs.', USD: '$', SAR: 'SAR' }[currency] || currency;
  return `${sym} ${Number(amount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function renderSidebar(active) {
  const nav = [
    { href: 'dashboard.html',  label: 'Dashboard',  icon: '▤' },
    { href: 'products.html',   label: 'Products',   icon: '❖' },
    { href: 'categories.html', label: 'Categories', icon: '◈' },
    { href: 'orders.html',     label: 'Orders',     icon: '🛍' },
    { href: 'payments.html',   label: 'Payments',   icon: '💳' },
    { href: 'settings.html',   label: 'Settings',   icon: '⚙' }
  ];
  const user = getUser();
  return `
    <aside class="sidebar">
      <div class="sidebar-brand">Glow &amp; <span>Bloom</span></div>
      <nav class="sidebar-nav">
        ${nav.map(n => `<a href="${n.href}" class="${active === n.href ? 'active' : ''}"><span>${n.icon}</span> ${n.label}</a>`).join('')}
        <a href="#" class="logout" onclick="event.preventDefault();adminLogout();"><span>⎋</span> Logout</a>
      </nav>
      <div style="margin-top:32px;padding:14px;background:var(--pink-50);border-radius:8px;font-size:0.78rem;">
        <strong>${esc(user?.email || 'Admin')}</strong><br/>
        <span style="color:var(--ink-soft);">Store Owner</span>
      </div>
    </aside>`;
}