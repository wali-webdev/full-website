const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey  = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey     = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !anonKey) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variable.');
}

// Restricted fallback keeps the storefront bootable; privileged actions need the service key.
const supabaseAdmin = createClient(supabaseUrl, serviceKey || anonKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});
if (!serviceKey) {
  console.warn('SUPABASE_SERVICE_ROLE_KEY is not configured; privileged API actions are unavailable.');
}

// Anon client — used only to verify user JWTs
const supabaseAnon = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

module.exports = { supabaseAdmin, supabaseAnon };