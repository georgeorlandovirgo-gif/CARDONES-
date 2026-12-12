-- Apply only after migration review and backup. Existing historical records must be reconciled first.
CREATE TRIGGER IF NOT EXISTS cardones_verified_order_update BEFORE UPDATE ON store_orders
WHEN NEW.invoice_upload_hash IS NOT NULL AND (NEW.payment_verified_at IS NOT NULL OR NEW.status IN ('payment_verified','processing','ready_for_pickup','dispatched','completed','fulfilled','confirmed'))
BEGIN
 SELECT CASE WHEN NEW.submitted_at IS NULL OR NEW.receipt_path IS NULL OR NEW.proof_sha256 IS NULL OR NEW.has_unpriced<>0 OR NEW.bank_credit_reference IS NULL OR NEW.bank_credit_normalized IS NULL OR length(NEW.bank_credit_normalized)<4 OR NEW.bank_checked_by IS NULL OR NEW.bank_received_jmd IS NULL OR NEW.delivery_fee_jmd IS NULL OR NEW.bank_received_jmd<>NEW.priced_subtotal_jmd+NEW.delivery_fee_jmd OR NEW.payment_verified_at IS NULL OR (json_array_length(NEW.review_flags)>0 AND length(trim(coalesce(NEW.bank_review_note,'')))<10) THEN RAISE(ABORT,'Independent bank verification required') END;
END;
CREATE TRIGGER IF NOT EXISTS cardones_verified_order_insert BEFORE INSERT ON store_orders
WHEN NEW.invoice_upload_hash IS NOT NULL AND (NEW.payment_verified_at IS NOT NULL OR NEW.status IN ('payment_verified','processing','ready_for_pickup','dispatched','completed','fulfilled','confirmed'))
BEGIN
 SELECT RAISE(ABORT,'Import verified historical orders before installing this trigger');
END;
CREATE TRIGGER IF NOT EXISTS cardones_cancelled_order BEFORE UPDATE ON store_orders
WHEN OLD.status='cancelled' AND NEW.status<>'cancelled'
BEGIN SELECT RAISE(ABORT,'Cancelled orders cannot reopen'); END;
CREATE TRIGGER IF NOT EXISTS cardones_dispatch_day BEFORE UPDATE ON store_orders
WHEN NEW.status='dispatched' AND OLD.dispatched_at IS NULL AND (NEW.dispatched_at IS NULL OR strftime('%w','now','-5 hours') NOT IN ('3','6'))
BEGIN SELECT RAISE(ABORT,'Dispatch Wednesday or Saturday Jamaica time only'); END;
CREATE TRIGGER IF NOT EXISTS cardones_completion BEFORE UPDATE ON store_orders
WHEN NEW.status IN ('completed','fulfilled') AND OLD.dispatched_at IS NULL
BEGIN SELECT RAISE(ABORT,'Record dispatch before completion'); END;
