import "dotenv/config";
import { pool } from "./db.js";

const sql = `
CREATE TABLE IF NOT EXISTS staff (
  id BIGSERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner','manager','cashier','storekeeper')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  sku TEXT UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  unit TEXT NOT NULL DEFAULT 'pcs',
  buying_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (buying_price >= 0),
  selling_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (selling_price >= 0),
  quantity NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  reorder_level NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchases (
  id BIGSERIAL PRIMARY KEY,
  supplier TEXT,
  reference TEXT,
  total NUMERIC(14,2) NOT NULL DEFAULT 0,
  notes TEXT,
  recorded_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_items (
  id BIGSERIAL PRIMARY KEY,
  purchase_id BIGINT NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id),
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  unit_cost NUMERIC(14,2) NOT NULL CHECK (unit_cost >= 0),
  line_total NUMERIC(14,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS sales (
  id BIGSERIAL PRIMARY KEY,
  receipt_no TEXT NOT NULL UNIQUE,
  subtotal NUMERIC(14,2) NOT NULL,
  total NUMERIC(14,2) NOT NULL,
  payment_method TEXT NOT NULL,
  cash_paid NUMERIC(14,2) NOT NULL DEFAULT 0,
  mpesa_paid NUMERIC(14,2) NOT NULL DEFAULT 0,
  recorded_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sale_items (
  id BIGSERIAL PRIMARY KEY,
  sale_id BIGINT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id),
  quantity NUMERIC(14,3) NOT NULL,
  unit_price NUMERIC(14,2) NOT NULL,
  line_total NUMERIC(14,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS agency_transactions (
  id BIGSERIAL PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('M-Pesa','Equity Bank','KCB','Co-operative Bank')),
  outlet_name TEXT,
  agent_number TEXT,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('deposit','withdrawal','buy_goods','paybill','airtime','other')),
  customer_reference TEXT,
  transaction_reference TEXT,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  cash_in NUMERIC(14,2) NOT NULL DEFAULT 0,
  cash_out NUMERIC(14,2) NOT NULL DEFAULT 0,
  commission NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'successful' CHECK (status IN ('successful','pending','failed','reversed')),
  notes TEXT,
  recorded_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS provider_float (
  id BIGSERIAL PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('M-Pesa','Equity Bank','KCB','Co-operative Bank')),
  outlet_name TEXT NOT NULL DEFAULT 'Main outlet',
  agent_number TEXT,
  opening_float NUMERIC(14,2) NOT NULL DEFAULT 0,
  current_float NUMERIC(14,2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(provider, outlet_name, agent_number)
);

CREATE TABLE IF NOT EXISTS expenses (
  id BIGSERIAL PRIMARY KEY,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'cash',
  recorded_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cash_movements (
  id BIGSERIAL PRIMARY KEY,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('opening','deposit','withdrawal','adjustment')),
  amount NUMERIC(14,2) NOT NULL,
  description TEXT,
  recorded_by BIGINT REFERENCES staff(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  staff_id BIGINT REFERENCES staff(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_sales_created ON sales(created_at);
CREATE INDEX IF NOT EXISTS idx_agency_created ON agency_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_expenses_created ON expenses(created_at);
`;

try {
  await pool.query(sql);
  console.log("Kirathimo database schema initialized successfully.");
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
