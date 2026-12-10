-- Separate read-only secret, never reuse the invoice payment-upload token.
ALTER TABLE public.store_orders ADD COLUMN IF NOT EXISTS tracking_hash text CHECK(tracking_hash IS NULL OR tracking_hash ~ '^[a-f0-9]{64}$');
