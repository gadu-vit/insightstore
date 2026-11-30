BEGIN;

-- Adicionar configurações de promoção
ALTER TABLE products
ADD COLUMN IF NOT EXISTS discount_percent INTEGER NOT NULL DEFAULT 0
CHECK (discount_percent BETWEEN 0 AND 99);

ALTER TABLE products
ADD COLUMN IF NOT EXISTS promotion_ends_at TIMESTAMPTZ;

COMMIT;