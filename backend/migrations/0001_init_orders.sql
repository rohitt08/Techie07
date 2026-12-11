-- Techie07 D1 Order & Entitlement Ledger Schema
CREATE TABLE IF NOT EXISTS orders (
  order_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'PENDING',
  payment_id TEXT UNIQUE,
  buyer_email TEXT,
  receipt_token TEXT UNIQUE,
  download_count INTEGER NOT NULL DEFAULT 0,
  max_downloads INTEGER NOT NULL DEFAULT 5,
  created_at TEXT NOT NULL,
  paid_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_orders_receipt_token ON orders (receipt_token);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);

-- Idempotency table for Razorpay webhooks and replay prevention
CREATE TABLE IF NOT EXISTS webhook_events (
  event_key TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  received_at TEXT NOT NULL
);
