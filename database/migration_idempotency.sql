BEGIN;

-- Adicionar a chave de idempotência
ALTER TABLE transactions
ADD COLUMN idempotency_key UUID;

-- Gerar chaves para as transações antigas
UPDATE transactions
SET idempotency_key = gen_random_uuid()
WHERE idempotency_key IS NULL;

-- Tornar a chave obrigatória
ALTER TABLE transactions
ALTER COLUMN idempotency_key SET NOT NULL;

-- Impedir chaves duplicadas para o mesmo usuário
ALTER TABLE transactions
ADD CONSTRAINT unique_user_idempotency
UNIQUE (user_id, idempotency_key);

COMMIT;