-- Inserir os produtos iniciais do catálogo
INSERT INTO products (name, description, price_cents)
VALUES
(
  'Relatório de Tendências de Consumo',
  'Análise das principais tendências e mudanças no comportamento do consumidor',
  3990
),
(
  'Guia de Inteligência de Mercado',
  'Guia prático de ferramentas e metodologias para análise estratégica de mercado.',
  4990
),
(
  'Template de Dashboard Estratégico',
  'Modelo de dashboard para acompanhamento de indicadores de negócio.',
  5990
)
ON CONFLICT (name) DO NOTHING;