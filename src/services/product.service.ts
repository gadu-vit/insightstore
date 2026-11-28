import pool from "../config/database";

// Buscar todows os produtos cadastrados
export async function getProducts() {
  const result = await pool.query(`
    SELECT
      id,
      name,
      description,
      price_cents
    FROM products
    ORDER BY id
  `);

  return result.rows;
}

// Buscar um produto específico pelo ID
export async function getProductById(id: number) {
  const result = await pool.query(
    `
    SELECT
      id,
      name,
      description,
      price_cents
    FROM products
    WHERE id = $1
  `,
    [id],
  );

  return result.rows[0];
}
