-- Private Vault — Row Level Security Policies
-- Run AFTER schema.sql in the Supabase SQL Editor

-- ─── Enable RLS on all tables ─────────────────────────────────────────────────
ALTER TABLE users              ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users        ENABLE ROW LEVEL SECURITY;
ALTER TABLE products           ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders             ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_qc_images    ENABLE ROW LEVEL SECURITY;
ALTER TABLE sourcing_requests  ENABLE ROW LEVEL SECURITY;
ALTER TABLE faq_items          ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_questions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods    ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_zones     ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_logs         ENABLE ROW LEVEL SECURITY;

-- ─── Products ─────────────────────────────────────────────────────────────────
-- Public read for visible products
CREATE POLICY "products_public_read" ON products
  FOR SELECT USING (is_visible = true);

-- Service role can do everything (admin ops go through API routes with service role)
CREATE POLICY "products_service_all" ON products
  FOR ALL USING (auth.role() = 'service_role');

-- ─── FAQ ──────────────────────────────────────────────────────────────────────
CREATE POLICY "faq_public_read" ON faq_items
  FOR SELECT USING (is_visible = true);

CREATE POLICY "faq_service_all" ON faq_items
  FOR ALL USING (auth.role() = 'service_role');

-- ─── Product Questions ────────────────────────────────────────────────────────
CREATE POLICY "pq_public_read" ON product_questions
  FOR SELECT USING (is_visible = true);

CREATE POLICY "pq_service_all" ON product_questions
  FOR ALL USING (auth.role() = 'service_role');

-- ─── Payment Methods ──────────────────────────────────────────────────────────
CREATE POLICY "pm_public_read" ON payment_methods
  FOR SELECT USING (is_enabled = true);

CREATE POLICY "pm_service_all" ON payment_methods
  FOR ALL USING (auth.role() = 'service_role');

-- ─── Shipping Zones ───────────────────────────────────────────────────────────
CREATE POLICY "sz_public_read" ON shipping_zones
  FOR SELECT USING (true);

CREATE POLICY "sz_service_all" ON shipping_zones
  FOR ALL USING (auth.role() = 'service_role');

-- ─── Orders ───────────────────────────────────────────────────────────────────
-- Anyone can insert (create an order)
CREATE POLICY "orders_insert_anon" ON orders
  FOR INSERT WITH CHECK (true);

-- Users can read their own orders (by telegram_id)
-- Note: Since we don't use Supabase Auth, we read all orders client-side and filter.
-- For higher security, use a server-side function that validates telegram_id.
-- This policy allows anon key reads for v1. Tighten in production with proper auth.
CREATE POLICY "orders_read_anon" ON orders
  FOR SELECT USING (true);

-- Service role can do everything
CREATE POLICY "orders_service_all" ON orders
  FOR ALL USING (auth.role() = 'service_role');

-- ─── Order QC Images ──────────────────────────────────────────────────────────
CREATE POLICY "qc_read_anon" ON order_qc_images
  FOR SELECT USING (true);

CREATE POLICY "qc_service_all" ON order_qc_images
  FOR ALL USING (auth.role() = 'service_role');

-- ─── Sourcing Requests ────────────────────────────────────────────────────────
-- Anyone can insert
CREATE POLICY "sourcing_insert_anon" ON sourcing_requests
  FOR INSERT WITH CHECK (true);

-- Read all (users filter by telegram_id client-side)
CREATE POLICY "sourcing_read_anon" ON sourcing_requests
  FOR SELECT USING (true);

CREATE POLICY "sourcing_service_all" ON sourcing_requests
  FOR ALL USING (auth.role() = 'service_role');

-- ─── Users ────────────────────────────────────────────────────────────────────
CREATE POLICY "users_insert_anon" ON users
  FOR INSERT WITH CHECK (true);

CREATE POLICY "users_service_all" ON users
  FOR ALL USING (auth.role() = 'service_role');

-- ─── Admin Users ──────────────────────────────────────────────────────────────
-- Only service role
CREATE POLICY "admin_users_service_all" ON admin_users
  FOR ALL USING (auth.role() = 'service_role');

-- ─── Admin Logs ───────────────────────────────────────────────────────────────
-- Anyone can insert (for client-side admin logging — acceptable for v1)
CREATE POLICY "admin_logs_insert_anon" ON admin_logs
  FOR INSERT WITH CHECK (true);

-- Only service role can read
CREATE POLICY "admin_logs_service_read" ON admin_logs
  FOR SELECT USING (auth.role() = 'service_role');

-- ─── Storage Buckets ─────────────────────────────────────────────────────────
-- Run these in Supabase Dashboard > Storage, or via the SQL editor:

-- Create buckets (do this in Supabase Dashboard UI or use the API):
-- Bucket: products         (public)
-- Bucket: qc-images        (public)
-- Bucket: payment-screenshots (public, but with obfuscated paths)
-- Bucket: sourcing         (public)

-- Storage RLS policies (run in SQL editor after creating buckets):

-- Products bucket: anyone can read, anyone can upload (v1 — tighten later)
CREATE POLICY "products_storage_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'products');

CREATE POLICY "products_storage_upload" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'products');

-- QC images
CREATE POLICY "qc_storage_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'qc-images');

CREATE POLICY "qc_storage_upload" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'qc-images');

-- Payment screenshots
CREATE POLICY "ps_storage_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'payment-screenshots');

CREATE POLICY "ps_storage_upload" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'payment-screenshots');

-- Sourcing images
CREATE POLICY "sourcing_storage_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'sourcing');

CREATE POLICY "sourcing_storage_upload" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'sourcing');

-- ─── NOTE: Production Security Improvements ───────────────────────────────────
-- Before going live with real customer data:
--
-- 1. Replace anon-read policies on orders/sourcing with server-side validation:
--    Use Supabase Edge Functions or Vercel API routes that validate Telegram initData
--    and use the service role key to query data.
--
-- 2. Replace admin client-side mutations with API routes:
--    AdminProductForm, AdminOrderDetail etc. currently use the anon key.
--    For production, route all mutations through /api/admin/* endpoints that
--    validate Telegram initData + admin status, then use service role key.
--
-- 3. Add Telegram initData validation in API routes (already done in validate-init.ts).
--
-- 4. Add rate limiting to order creation and sourcing request endpoints.
--
-- 5. Restrict storage uploads to authenticated admins only for product images.
