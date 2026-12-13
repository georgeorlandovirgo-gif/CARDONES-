CREATE TABLE IF NOT EXISTS store_bank_approvals (
 id TEXT PRIMARY KEY CHECK(length(id)=48),
 actor TEXT NOT NULL,
 change_digest TEXT NOT NULL CHECK(length(change_digest)=64),
 code_digest TEXT NOT NULL CHECK(length(code_digest)=64),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 expires_at TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5),
 consumed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_bank_approval_actor ON store_bank_approvals(actor,created_at);
