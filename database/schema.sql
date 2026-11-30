-- Criar tabela de usuários
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Criar tabela de produtos
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  description TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),

  -- Configurações de promoção
  discount_percent INTEGER NOT NULL DEFAULT 0
    CHECK (discount_percent BETWEEN 0 AND 99),

  promotion_ends_at TIMESTAMPTZ
);

-- Criar tabela de transações
CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  gateway_payment_id VARCHAR(255) NOT NULL UNIQUE,
  idempotency_key UUID NOT NULL,
  pix_code TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN (
      'pending',
      'approved',
      'declined',
      'failed'
    )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT unique_user_idempotency
    UNIQUE (user_id, idempotency_key)
);

-- Criar índice para facilitar consultas ao histórico de compras
CREATE INDEX IF NOT EXISTS idx_transactions_user_id
ON transactions(user_id);