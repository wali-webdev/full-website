/* ============================================================
   GLOW & BLOOM — API WRAPPER
   The backend serves this site on the same origin by default.
   Set window.__API_BASE_URL__ before this script for a separate API host.
   ============================================================ */

const API_BASE_URL = String(window.__API_BASE_URL__ || '').replace(/\/+$/, '');

/**
 * Public fetch helper.
 */
async function apiFetch(path, options = {}) {
  const res = await fetch(API_BASE_URL + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/**
 * Multipart upload helper for public customer uploads.
 */
async function apiUpload(path, formData) {
  const res = await fetch(API_BASE_URL + path, {
    method: 'POST',
    body: formData
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
  return data;
}

/**
 * Admin fetch helper (adds Authorization: Bearer token).
 */
async function apiAdminFetch(path, options = {}) {
  const token = localStorage.getItem('gb_admin_token');
  if (!token) throw new Error('Not authenticated');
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
    if (location.pathname.endsWith('login.html') === false) location.href = 'login.html';
    throw new Error('Session expired');
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/**
 * Multipart upload helper (admin).
 */
async function apiAdminUpload(path, formData) {
  const token = localStorage.getItem('gb_admin_token');
  const res = await fetch(API_BASE_URL + path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
  return data;
}

/* ---------- Price formatting ---------- */
const CURRENCY_SYMBOLS = { PKR: 'Rs.', USD: '$', SAR: 'SAR' };
function formatPrice(amount, currency = 'PKR') {
  const num = Number(amount || 0);
  const sym = CURRENCY_SYMBOLS[currency] || currency;
  return `${sym} ${num.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

/* ---------- Toast ---------- */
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

/* ---------- Escape HTML ---------- */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- WhatsApp helper ---------- */
async function buildWhatsAppLink(message) {
  let number = '923714333635';
  try {
    const s = await apiFetch('/api/settings');
    if (s && s.whatsapp) number = s.whatsapp.replace(/\D/g, '');
  } catch {}
  const msg = encodeURIComponent(message || 'Hello Glow & Bloom! I would like to know more about your products.');
  return `https://wa.me/${number}?text=${msg}`;
}