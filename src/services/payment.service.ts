import pool from "../config/database";

import { getProductById } from "./product.service";

import {
  createPayment,
  getPayment,
  approvePayment,
  declinePayment,
} from "./gateway.service";

// Criar e registrar uma nova transação
export async function createTransaction(
  userId: number,
  productId: number,
  idempotencyKey: string,
  expectedPriceCents: number,
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Bloquear temporariamente o registro do usuário
    // para controlar solicitações simultâneas
    await client.query("SELECT id FROM users WHERE id = $1 FOR UPDATE", [
      userId,
    ]);

    // Verificar se a solicitação já foi processada
    const existing = await client.query(
      `
      SELECT *
      FROM transactions
      WHERE user_id = $1
        AND idempotency_key = $2
      `,
      [userId, idempotencyKey],
    );

    // Retornar a transação existente
    if (existing.rows.length > 0) {
      const transaction = existing.rows[0];

      await client.query("COMMIT");

      // Impedir a reutilização da chave para outro produto
      if (transaction.product_id !== productId) {
        return {
          outcome: "conflict",
          transaction: null,
        };
      }

      return {
        outcome: "existing",
        transaction,
      };
    }

    // Buscar o produto no banco de dados
    const product = await getProductById(productId, client);

    if (!product) {
      await client.query("ROLLBACK");

      return {
        outcome: "not_found",
        transaction: null,
      };
    }

    // Verificar se o preço vigente corresponde ao preço confirmado
    if (product.final_price_cents !== expectedPriceCents) {
      await client.query("ROLLBACK");

      return {
        outcome: "price_changed",
        transaction: null,
      };
    }

    // Criar o pagamento no gateway
    const payment = await createPayment({
      amount: product.final_price_cents / 100,
      currency: "BRL",
      reference: idempotencyKey,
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
      throw new Error("Resposta inválida do gateway.");
    }

    // Registrar a nova transação no banco de dados
    const result = await client.query(
      `
      INSERT INTO transactions (
        user_id,
        product_id,
        amount_cents,
        gateway_payment_id,
        pix_code,
        status,
        idempotency_key
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
      `,
      [
        userId,
        productId,
        product.final_price_cents,
        payment.id,
        payment.pix_code,
        payment.status,
        idempotencyKey,
      ],
    );

    await client.query("COMMIT");

    return {
      outcome: "created",
      transaction: result.rows[0],
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Buscar uma transação pertencente ao usuário
export async function getTransactionById(
  transactionId: number,
  userId: number,
) {
  const result = await pool.query(
    `
    SELECT
      t.*,
      p.name AS product_name
    FROM transactions t
    INNER JOIN products p
      ON t.product_id = p.id
    WHERE t.id = $1
      AND t.user_id = $2
    `,
    [transactionId, userId],
  );

  return result.rows[0];
}

// Consultar o pagamento no gateway
export async function consultTransaction(
  transactionId: number,
  userId: number,
) {
  const transaction = await getTransactionById(transactionId, userId);

  if (!transaction) {
    return null;
  }

  // Consultar o identificador externo no pagamento
  const payment = await getPayment(transaction.gateway_payment_id);

  // Validar a resposta do ambiente de testes
  if (
    payment.id !== transaction.gateway_payment_id ||
    payment.environment !== "staging" ||
    payment.simulated !== true
  ) {
    throw new Error("Resposta inválida do gateway.");
  }

  // O status local é preservado porque o sandbox não mantém o histórico das transações
  return transaction;
}

// Simular a aprovação ou recusa de uma transação
export async function updateTransactionStatus(
  transactionId: number,
  userId: number,
  action: "approve" | "decline",
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Buscar e bloquear a transação durante a operação
    const result = await client.query(
      `
      SELECT *
      FROM transactions
      WHERE id = $1
        AND user_id = $2
      FOR UPDATE
      `,
      [transactionId, userId],
    );

    const transaction = result.rows[0];

    if (!transaction) {
      await client.query("ROLLBACK");

      return {
        outcome: "not_found",
        transaction: null,
      };
    }

    // Somente pagamentos pendentes podem ser alterados
    if (transaction.status !== "pending") {
      await client.query("ROLLBACK");

      return {
        outcome: "invalid_status",
        transaction,
      };
    }

    // Executar a operação do gateway
    const payment =
      action === "approve"
        ? await approvePayment(transaction.gateway_payment_id)
        : await declinePayment(transaction.gateway_payment_id);

    const expectedStatus = action === "approve" ? "approved" : "declined";

    // Validar o retorno do gateway
    if (
      payment.id !== transaction.gateway_payment_id ||
      payment.status !== expectedStatus ||
      payment.environment !== "staging" ||
      payment.simulated !== true
    ) {
      throw new Error("Resposta inválida do gateway.");
    }

    // Atualizar o status no PostgreSQL
    const updated = await client.query(
      `
      UPDATE transactions
      SET status = $1
      WHERE id = $2
        AND user_id = $3
      RETURNING *
      `,
      [payment.status, transactionId, userId],
    );

    await client.query("COMMIT");

    return {
      outcome: "success",
      transaction: updated.rows[0],
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Buscar o histórico de transações do usuário
export async function getTransactionsByUser(userId: number) {
  const result = await pool.query(
    `
    SELECT
      t.id,
      t.amount_cents,
      t.status,
      t.created_at,
      p.name AS product_name
    FROM transactions t
    INNER JOIN products p
      ON t.product_id = p.id
    WHERE t.user_id = $1
    ORDER BY t.created_at DESC, t.id DESC
    `,
    [userId],
  );

  return result.rows;
}
