import { randomUUID } from "crypto";
import pool from "../config/database";
import { getProductById } from "./product.service";
import { createPayment } from "./gateway.service";

// Criar e registrar uma nova transação
export async function createTransaction(userId: number, productId: number) {
  // Buscar o produto no banco de dados
  const product = await getProductById(productId);

  if (!product) {
    return null;
  }

  // Gerar uma referência única para o pagamento
  const reference = randomUUID();

  // Criar o pagamento no gateway
  const payment = await createPayment({
    amount: product.price_cents / 100,
    currency: "BRL",
    reference: reference,
    method: "pix",
  });

  // Validar os dados retornados pelo gateway
  if (
    typeof payment.id !== "string" ||
    !payment.id ||
    typeof payment.pix_code !== "string" ||
    !payment.pix_code ||
    payment.environment !== "staging" ||
    payment.simulated !== true ||
    !["pending", "approved", "declined", "failed"].includes(payment.status)
  ) {
    throw new Error("Resposta inválida do gateway");
  }

  // Registrar a transação no banco de dados
  const result = await pool.query(
    `
      INSERT INTO transactions (
        user_id,
        product_id,
        amount_cents,
        gateway_payment_id,
        pix_code,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
      `,
    [
      userId,
      productId,
      product.price_cents,
      payment.id,
      payment.pix_code,
      payment.status,
    ],
  );
  return result.rows[0];
}
