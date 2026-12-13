-- Populate the baseline from reconciled R2 objects before enabling uploads.
CREATE TABLE IF NOT EXISTS store_storage_budget(id TEXT PRIMARY KEY CHECK(id='main'),reserved_bytes INTEGER NOT NULL CHECK(reserved_bytes>=0),ready INTEGER NOT NULL DEFAULT 0 CHECK(ready IN(0,1)));
INSERT OR IGNORE INTO store_storage_budget(id,reserved_bytes,ready) VALUES('main',0,0);
