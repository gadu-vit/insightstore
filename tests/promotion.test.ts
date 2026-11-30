import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "crypto";

import app from "../src/app";
import pool from "../src/config/database";
import { getProductById } from "../src/services/product.service";

// Impedir a execução dos testes no banco principal
if (
  process.env.NODE_ENV !== "test" ||
  process.env.DB_NAME !== "insightstore_test"
) {
  throw new Error("Ambiente de testes incorreto.");
}

const agent = request.agent(app);
const origin = process.env.APP_ORIGIN!;

// Criar um usuário fictício
const user = {
  name: "Usuário Teste Promoção",
  email: `promotion-${randomUUID()}@example.com`,
  password: "SenhaTeste123",
  confirmPassword: "SenhaTeste123",
};

// Definir os dados do pagamento promocional
const paymentData = {
  productId: 1,
  method: "pix",
  idempotencyKey: randomUUID(),
  expectedPriceCents: 2793,
};

let transactionId: number;

// Armazenar as configurações originais do produto
let originalPromotion:
  | {
      discount_percent: number;
      promotion_ends_at: Date | null;
    }
  | undefined;

// Preparar o ambiente de testes
before(async () => {
  // Confirmar o banco conectado
  const database = await pool.query("SELECT current_database() AS name");

  assert.equal(database.rows[0].name, "insightstore_test");

  // Armazenar a configuração original
  const result = await pool.query(`
    SELECT discount_percent, promotion_ends_at
    FROM products
    WHERE id = 1
  `);

  originalPromotion = result.rows[0];

  assert.ok(originalPromotion);

  // Ativar uma promoção válida por uma hora
  await pool.query(`
    UPDATE products
    SET
      discount_percent = 30,
      promotion_ends_at = NOW() + INTERVAL '1 hour'
    WHERE id = 1
  `);

  // Cadastrar o usuário
  const register = await agent
    .post("/api/auth/register")
    .set("Origin", origin)
    .send(user);

  assert.equal(register.status, 201);

  // Autenticar o usuário
  const login = await agent.post("/api/auth/login").set("Origin", origin).send({
    email: user.email,
    password: user.password,
  });

  assert.equal(login.status, 200);
});

// Testar as regras de negócio da promoção
test("Fluxo de promoções", async (t) => {
  // Verificar o cálculo do desconto
  await t.test("Deve calcular o preço promocional", async () => {
    const product = await getProductById(1);

    assert.ok(product);
    assert.equal(product.promotion_active, true);
    assert.equal(product.discount_percent, 30);
    assert.equal(product.price_cents, 3990);
    assert.equal(product.final_price_cents, 2793);
  });

  // Criar um pagamento durante a promoção
  await t.test("Deve criar pagamento promocional", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send(paymentData);

    assert.equal(response.status, 201);
    assert.equal(response.body.transaction.amountCents, 2793);

    transactionId = response.body.transaction.id;
  });

  // Impedir a manipulação do preço esperado
  await t.test("Deve rejeitar preço manipulado", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send({
        ...paymentData,
        idempotencyKey: randomUUID(),
        expectedPriceCents: 1,
      });

    assert.equal(response.status, 409);
    assert.equal(response.body.code, "PRICE_CHANGED");
  });

  // Simular o encerramento da promoção
  await t.test("Deve retornar ao preço original", async () => {
    await pool.query(`
      UPDATE products
      SET promotion_ends_at = NOW() - INTERVAL '1 hour'
      WHERE id = 1
    `);

    const product = await getProductById(1);

    assert.ok(product);
    assert.equal(product.promotion_active, false);
    assert.equal(product.discount_percent, 0);
    assert.equal(product.final_price_cents, 3990);
  });

  // Impedir compras com preço desatualizado
  await t.test("Deve rejeitar preço promocional expirado", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send({
        ...paymentData,
        idempotencyKey: randomUUID(),
      });

    assert.equal(response.status, 409);
    assert.equal(response.body.code, "PRICE_CHANGED");
  });

  // Criar uma compra após a promoção
  await t.test("Deve cobrar o preço original", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send({
        ...paymentData,
        idempotencyKey: randomUUID(),
        expectedPriceCents: 3990,
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.transaction.amountCents, 3990);
  });

  // Preservar o valor das compras anteriores
  await t.test("Deve preservar o valor promocional registrado", async () => {
    const response = await agent.get(`/api/payments/${transactionId}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.transaction.amountCents, 2793);
  });

  // Preservar a idempotência após a promoção
  await t.test("Deve recuperar a transação promocional existente", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send(paymentData);

    assert.equal(response.status, 200);
    assert.equal(response.body.transaction.id, transactionId);
    assert.equal(response.body.transaction.amountCents, 2793);
  });
});

// Restaurar o ambiente após os testes
after(async () => {
  try {
    const database = await pool.query("SELECT current_database() AS name");

    assert.equal(database.rows[0].name, "insightstore_test");

    // Restaurar a configuração original do produto
    if (originalPromotion) {
      await pool.query(
        `
        UPDATE products
        SET
          discount_percent = $1,
          promotion_ends_at = $2
        WHERE id = 1
        `,
        [
          originalPromotion.discount_percent,
          originalPromotion.promotion_ends_at,
        ],
      );
    }

    // Encerrar a sessão
    await agent.post("/api/auth/logout").set("Origin", origin);

    // Excluir as transações fictícias
    await pool.query(
      `
      DELETE FROM transactions
      WHERE user_id IN (
        SELECT id FROM users WHERE email = $1
      )
      `,
      [user.email],
    );

    // Excluir o usuário fictício
    await pool.query("DELETE FROM users WHERE email = $1", [user.email]);
  } finally {
    await pool.end();
  }
});
