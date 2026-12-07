# Glow & Bloom — Full Website

Full-stack storefront and admin panel built with HTML, CSS, vanilla JavaScript, Node.js, Express, and Supabase.

## Deploy

Deploy the repository root on Vercel. The root server.js entry point loads backend/server.js; vercel.json includes the backend, storefront, and admin files in the serverless function.

Configure these Vercel environment variables for Production, Preview, and Development:

- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY (Sensitive; server-side only)

The storefront is /, the admin panel is /admin/, and the health endpoint is /api/health.

Apply database/schema.sql, database/rls_policies.sql, and database/storage_setup.sql to the Supabase project in that order. Create the first admin user in Supabase Auth and add its UUID to public.profiles. Do not commit .env files or service-role secrets.
