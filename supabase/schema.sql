-- =============================================================================
-- Mini Museum Admin Panel — PostgreSQL Schema (Supabase)
-- Run this script in the Supabase SQL Editor for both `minimuseum-dev` and `minimuseum-prod`.
-- Idempotent: safe to re-run without dropping existing data.
-- =============================================================================

-- 1. Components Table (Handmade shadow-box miniature details)
CREATE TABLE IF NOT EXISTS public.components (
  id              TEXT PRIMARY KEY,
  category        TEXT NOT NULL CHECK (category IN (
                    'Արձան',
                    'Թղթեր',
                    'Մեծ ռամկա',
                    'Հատակ',
                    'Լույս',
                    'Մարդ',
                    'Ռամկա',
                    'Նստարան',
                    'Դեկ․ լամպ',
                    'Թղթե տոպրակ'
                  )),
  title           TEXT NOT NULL,
  count           INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  used_count      INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  cost            INTEGER NOT NULL DEFAULT 0 CHECK (cost >= 0),
  on_way          BOOLEAN NOT NULL DEFAULT FALSE,
  note            TEXT NOT NULL DEFAULT '',
  photo_url       TEXT NOT NULL DEFAULT '',
  photo_public_id TEXT NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Orders Table (Sold Mini Museums / Custom Orders)
CREATE TABLE IF NOT EXISTS public.orders (
  id          TEXT PRIMARY KEY,
  date        DATE NOT NULL DEFAULT CURRENT_DATE,
  title       TEXT NOT NULL DEFAULT 'Custom Mini Museum',
  customer    TEXT NOT NULL DEFAULT 'No Name',
  phone       TEXT NOT NULL DEFAULT '',
  sale_price  INTEGER NOT NULL DEFAULT 0 CHECK (sale_price >= 0),
  extra_cost  INTEGER NOT NULL DEFAULT 0 CHECK (extra_cost >= 0),
  note        TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Order Components Table (Details & quantities consumed inside each Mini Museum)
-- ON DELETE CASCADE on order_id: deleting an order removes its component lines.
-- ON UPDATE CASCADE on component_id: renaming a component ID automatically updates all past orders.
-- ON DELETE SET NULL on component_id: deleting a component preserves historical order records.
CREATE TABLE IF NOT EXISTS public.order_components (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  component_id  TEXT REFERENCES public.components(id) ON UPDATE CASCADE ON DELETE SET NULL,
  category      TEXT NOT NULL CHECK (category IN (
                  'Արձան',
                  'Թղթեր',
                  'Մեծ ռամկա',
                  'Հատակ',
                  'Լույս',
                  'Մարդ',
                  'Ռամկա',
                  'Նստարան',
                  'Դեկ․ լամպ',
                  'Թղթե տոպրակ'
                )),
  title         TEXT NOT NULL,
  qty           INTEGER NOT NULL CHECK (qty > 0),
  unit_cost     INTEGER NOT NULL DEFAULT 0 CHECK (unit_cost >= 0)
);

-- 4. Indexes for Fast Filtering & Joins
CREATE INDEX IF NOT EXISTS idx_components_category      ON public.components (category);
CREATE INDEX IF NOT EXISTS idx_components_on_way        ON public.components (on_way);
CREATE INDEX IF NOT EXISTS idx_components_created_at    ON public.components (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_date              ON public.orders (date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_components_order   ON public.order_components (order_id);
CREATE INDEX IF NOT EXISTS idx_order_components_comp    ON public.order_components (component_id);

-- 5. Automatic `updated_at` Trigger on Components
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_components_updated_at ON public.components;
CREATE TRIGGER trg_components_updated_at
  BEFORE UPDATE ON public.components
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6. Explicit Role Grants for Supabase API Keys (service_role)
GRANT USAGE ON SCHEMA public TO service_role, anon, authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;

-- =============================================================================
-- Access Note:
-- All database reads/writes execute exclusively from Next.js server-side
-- API routes (/api/*) using SUPABASE_SERVICE_ROLE_KEY (which bypasses RLS).
-- No client-side browser credentials are exposed to the database directly.
-- =============================================================================
