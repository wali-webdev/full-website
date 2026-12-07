function requireFields(body, fields) {
  const missing = [];
  for (const f of fields) {
    const v = body[f];
    if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) {
      missing.push(f);
    }
  }
  if (missing.length) {
    const err = new Error(`Missing required fields: ${missing.join(', ')}`);
    err.status = 400;
    throw err;
  }
}

function isValidPhone(phone) {
  return /^[0-9+\-\s()]{7,20}$/.test(String(phone || '').trim());
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function isValidCurrency(cur) {
  return ['PKR', 'USD', 'SAR'].includes(cur);
}

const ALLOWED_STATUS = ['pending','confirmed','processing','shipped','delivered','cancelled'];
const ALLOWED_PAYMENT = ['unpaid','pending_verification','paid','rejected','refunded'];

module.exports = {
  requireFields, isValidPhone, isValidEmail, isValidCurrency,
  ALLOWED_STATUS, ALLOWED_PAYMENT
};