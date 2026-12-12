CREATE INDEX IF NOT EXISTS idx_request_limits_created ON store_request_limits(created_at);
CREATE INDEX IF NOT EXISTS idx_bot_tokens_created ON store_bot_tokens(created_at);
CREATE INDEX IF NOT EXISTS idx_bank_approvals_expiry ON store_bank_approvals(expires_at);
CREATE INDEX IF NOT EXISTS idx_orders_receipt_path ON store_orders(receipt_path);
CREATE INDEX IF NOT EXISTS idx_products_image ON store_products(image);
CREATE INDEX IF NOT EXISTS idx_products_label_image ON store_products(label_image);
