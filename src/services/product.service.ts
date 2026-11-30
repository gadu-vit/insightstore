import pool from "../config/database";
import { PoolClient } from "pg";

// Calcular o preço considerando a promoção vigente
function calculateProductPrice(product: any) {
  const promotionActive =
    product.discount_percent > 0 &&
    product.promotion_ends_at !== null &&
    new Date(product.promotion_ends_at).getTime() > Date.now();

  const discountPercent = promotionActive ? product.discount_percent : 0;

  const finalPriceCents = Math.max(
    1,
    Math.round((product.price_cents * (100 - discountPercent)) / 100),
  );

  return {
    ...product,
    promotion_active: promotionActive,
    discount_percent: discountPercent,
    final_price_cents: finalPriceCents,
  };
}

// Buscar todos os produtos cadastrados
export async function getProducts() {
  const result = await pool.query(`
    SELECT
      id,
      name,
      description,
      price_cents,
      discount_percent,
      promotion_ends_at
    FROM products
    ORDER BY id
  `);

  return result.rows.map(calculateProductPrice);
}

// Buscar um produto específico pelo ID
export async function getProductById(id: number, client?: PoolClient) {
  const database = client ?? pool;

  const result = await database.query(
    `
    SELECT
      id,
      name,
      description,
      price_cents,
      discount_percent,
      promotion_ends_at
    FROM products
    WHERE id = $1
    `,
    [id],
  );

  if (!result.rows[0]) {
    return null;
  }

  return calculateProductPrice(result.rows[0]);
}
