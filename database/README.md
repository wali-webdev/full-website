# Glow & Bloom — Supabase Setup Guide

## Step 1: Create Supabase Project
1. Go to https://supabase.com → New Project
2. Save these credentials:
   - Project URL
   - anon public key
   - service_role key (SECRET — server only)

## Step 2: Run SQL Files (in this order)
1. `schema.sql`        → creates all tables
2. `rls_policies.sql`  → enables RLS + policies
3. `storage_setup.sql` → creates storage buckets
4. `seed.sql`          → (optional) demo data

After updating an existing project, re-run `schema.sql` and `rls_policies.sql` to add the newsletter table and atomic order-creation function. The schema uses `IF NOT EXISTS` and `CREATE OR REPLACE` for these additions.

## Step 3: Create Admin User
1. Supabase Dashboard → Authentication → Users → Add User
2. Email: admin@glowandbloom.com
3. Password: (strong password)
4. Copy the new user's UUID

5. Run this in SQL Editor:
   ```sql
   insert into public.profiles (id, email, full_name, role)
   values ('PASTE-UUID-HERE', 'admin@glowandbloom.com', 'Store Owner', 'admin');