BEGIN;

-- Relatório de Tendências de Consumo
UPDATE products
SET
  discount_percent = 30,
  promotion_ends_at = '2026-12-01 00:00:00-03'
WHERE name = 'Relatório de Tendências de Consumo';

-- Guia de Inteligência de Mercado
UPDATE products
SET
  discount_percent = 40,
  promotion_ends_at = '2026-12-15 00:00:00-03'
WHERE name = 'Guia de Inteligência de Mercado';

-- Template de Dashboard Estratégico
UPDATE products
SET
  discount_percent = 25,
  promotion_ends_at = '2026-12-01 00:00:00-03'
WHERE name = 'Template de Dashboard Estratégico';

COMMIT;