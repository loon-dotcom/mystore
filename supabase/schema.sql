-- Private Vault — Supabase Schema
-- Run this in the Supabase SQL Editor: https://app.supabase.com/project/_/sql

-- ─── Extensions ───────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Users ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id           uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  telegram_id  text UNIQUE NOT NULL,
  username     text,
  first_name   text,
  last_name    text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- ─── Admin Users ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_users (
  id           uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  telegram_id  text UNIQUE NOT NULL,
  role         text NOT NULL DEFAULT 'admin',
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- ─── Products ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id                 uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name               text NOT NULL,
  slug               text UNIQUE NOT NULL,
  category           text NOT NULL DEFAULT 'Other',
  price              numeric,
  old_price          numeric,
  currency           text NOT NULL DEFAULT 'USD',
  badge              text,
  status             text,
  short_description  text NOT NULL DEFAULT '',
  description        text NOT NULL DEFAULT '',
  bullet_points      jsonb NOT NULL DEFAULT '[]',
  included_items     jsonb NOT NULL DEFAULT '[]',
  shipping_estimate  text NOT NULL DEFAULT '',
  qc_available       boolean NOT NULL DEFAULT true,
  image_urls         jsonb NOT NULL DEFAULT '[]',
  video_url          text,
  options            jsonb NOT NULL DEFAULT '[]',
  is_featured        boolean NOT NULL DEFAULT false,
  is_visible         boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS products_slug_idx ON products(slug);
CREATE INDEX IF NOT EXISTS products_visible_idx ON products(is_visible);
CREATE INDEX IF NOT EXISTS products_featured_idx ON products(is_featured);

-- ─── Shipping Zones ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS shipping_zones (
  id                  uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  country             text NOT NULL,
  is_enabled          boolean NOT NULL DEFAULT true,
  estimated_days_min  integer NOT NULL DEFAULT 7,
  estimated_days_max  integer NOT NULL DEFAULT 21,
  notes               text
);

-- ─── Payment Methods ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payment_methods (
  id              uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            text NOT NULL,
  type            text NOT NULL DEFAULT 'crypto',
  instructions    text NOT NULL DEFAULT '',
  wallet_address  text,
  network         text,
  is_enabled      boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ─── Orders ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id                       uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number             text UNIQUE NOT NULL,
  user_id                  uuid REFERENCES users(id) ON DELETE SET NULL,
  telegram_id              text NOT NULL,
  product_id               uuid REFERENCES products(id) ON DELETE SET NULL,
  product_snapshot         jsonb NOT NULL DEFAULT '{}',
  selected_options         jsonb NOT NULL DEFAULT '{}',
  customer_name            text NOT NULL DEFAULT '',
  country                  text NOT NULL DEFAULT '',
  address                  text NOT NULL DEFAULT '',
  phone                    text NOT NULL DEFAULT '',
  telegram_username        text NOT NULL DEFAULT '',
  price                    numeric NOT NULL DEFAULT 0,
  currency                 text NOT NULL DEFAULT 'USD',
  payment_method           text,
  payment_status           text NOT NULL DEFAULT 'Pending',
  order_status             text NOT NULL DEFAULT 'Pending Payment',
  payment_screenshot_url   text,
  tracking_number          text,
  admin_notes              text,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS orders_telegram_id_idx ON orders(telegram_id);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(order_status);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at DESC);

-- ─── Order QC Images ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_qc_images (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id    uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  image_url   text NOT NULL,
  caption     text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS qc_images_order_idx ON order_qc_images(order_id);

-- ─── Sourcing Requests ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sourcing_requests (
  id                      uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id                 uuid REFERENCES users(id) ON DELETE SET NULL,
  telegram_id             text NOT NULL,
  product_reference       text NOT NULL,
  image_url               text,
  uploaded_image_url      text,
  target_budget           numeric,
  currency                text NOT NULL DEFAULT 'USD',
  preferred_quality_level text,
  country                 text NOT NULL DEFAULT '',
  notes                   text,
  status                  text NOT NULL DEFAULT 'New',
  quoted_price            numeric,
  admin_notes             text,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sourcing_telegram_idx ON sourcing_requests(telegram_id);
CREATE INDEX IF NOT EXISTS sourcing_status_idx ON sourcing_requests(status);

-- ─── FAQ Items ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS faq_items (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  category    text NOT NULL,
  question    text NOT NULL,
  answer      text NOT NULL,
  sort_order  integer NOT NULL DEFAULT 99,
  is_visible  boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- ─── Product Questions (Q&A per product) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS product_questions (
  id          uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id  uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  question    text NOT NULL,
  answer      text NOT NULL,
  is_visible  boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pq_product_idx ON product_questions(product_id);

-- ─── Admin Logs ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_logs (
  id                  uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_telegram_id   text NOT NULL,
  action              text NOT NULL,
  entity_type         text NOT NULL,
  entity_id           text,
  metadata            jsonb NOT NULL DEFAULT '{}',
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_logs_created_idx ON admin_logs(created_at DESC);

-- ─── Seed: Default Payment Methods ───────────────────────────────────────────
INSERT INTO payment_methods (name, type, instructions, wallet_address, network, is_enabled)
VALUES
  ('USDT TRC20', 'crypto',
   'Send USDT on the TRC20 (TRON) network only. Do not send on any other network. Upload your transaction screenshot once sent.',
   NULL, 'TRC20', true),
  ('USDT ERC20', 'crypto',
   'Send USDT on the ERC20 (Ethereum) network. Gas fees apply. Upload your transaction screenshot once sent.',
   NULL, 'ERC20', true),
  ('TON', 'crypto',
   'Send TON to the address below. Include your order number in the memo/comment field.',
   NULL, 'TON', true),
  ('Wise', 'transfer',
   'Send via Wise transfer. Contact support on Telegram to get the recipient details for your region.',
   NULL, NULL, true),
  ('Bank Transfer', 'bank',
   'Bank transfer details will be sent to you on Telegram. Please include your order number in the reference.',
   NULL, NULL, true),
  ('Revolut', 'transfer',
   'Revolut payment link will be sent to you on Telegram. Available in supported regions only.',
   NULL, NULL, false)
ON CONFLICT DO NOTHING;

-- ─── Seed: Default FAQ ────────────────────────────────────────────────────────
INSERT INTO faq_items (category, question, answer, sort_order)
VALUES
  ('Ordering', 'How does ordering work?',
   'Browse the catalog, select a product, and click Order. Fill in your details, choose a payment method, and confirm. You will receive an order ID and payment instructions in the app.',
   1),
  ('Ordering', 'What payment methods are accepted?',
   'We accept USDT (TRC20 and ERC20), TON, Wise, bank transfer, and Revolut where available. Payment is confirmed manually after you upload a screenshot.',
   2),
  ('Quality', 'Can I see QC photos before paying?',
   'Yes. QC photos are available on request before payment for in-stock items. For sourced items, photos are sent once the item is inspected.',
   3),
  ('Shipping', 'How long does delivery take?',
   'Delivery times vary by country and are shown on each product page. Most orders ship within 5 to 10 business days after payment confirmation.',
   4),
  ('Shipping', 'Do you provide tracking?',
   'Yes. All orders include a tracking number sent via Telegram once shipped.',
   5),
  ('Customs', 'Who is responsible for customs and import fees?',
   'The buyer is responsible for any customs duties or import taxes at destination. We ship discreetly where possible but cannot guarantee customs clearance.',
   6),
  ('Sourcing', 'Can you source a specific item not listed?',
   'Yes. Use the Request tab to submit a sourcing request with a reference, photo, or budget. We will send a quote via Telegram within 24 to 48 hours.',
   7),
  ('Issues', 'What if my order has a problem?',
   'Contact support on Telegram with your order number, photos, and a description. We handle each case individually.',
   8)
ON CONFLICT DO NOTHING;
