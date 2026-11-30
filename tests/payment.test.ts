import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "crypto";

import app from "../src/app";
import pool from "../src/config/database";

// Impedir a execução dos testes no banco principal
if (
  process.env.NODE_ENV !== "test" ||
  process.env.DB_NAME !== "insightstore_test"
) {
  throw new Error("Ambiente de testes incorreto.");
}

// Configurar o agente e a origem autorizada
const agent = request.agent(app);
const origin = process.env.APP_ORIGIN!;

// Gerar um usuário fictício
const user = {
  name: "Usuário Teste Pagamento",
  email: `payment-${randomUUID()}@example.com`,
  password: "SenhaTeste123",
  confirmPassword: "SenhaTeste123",
};

// Definir os dados utilizados nos pagamentos
const paymentData = {
  productId: 1,
  method: "pix",
  idempotencyKey: randomUUID(),
  expectedPriceCents: 3990,
};

let transactionId: number;
let secondTransactionId: number;
let pixCode: string;

// Cadastrar e autenticar o usuário antes dos testes
before(async () => {
  const register = await agent
    .post("/api/auth/register")
    .set("Origin", origin)
    .send(user);

  assert.equal(register.status, 201);

  const login = await agent.post("/api/auth/login").set("Origin", origin).send({
    email: user.email,
    password: user.password,
  });

  assert.equal(login.status, 200);
});

// Testar o fluxo completo de pagamentos
test("Fluxo de pagamentos", async (t) => {
  // Pagamento sem autenticação
  await t.test("Deve exigir autenticação", async () => {
    const response = await request(app)
      .post("/api/payments")
      .set("Origin", origin)
      .send(paymentData);

    assert.equal(response.status, 401);
  });

  // Criar pagamento Pix
  await t.test("Deve criar um pagamento Pix", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send(paymentData);

    assert.equal(response.status, 201);
    assert.equal(response.body.transaction.status, "pending");
    assert.equal(response.body.transaction.productId, 1);
    assert.equal(response.body.transaction.amountCents, 3990);
    assert.ok(response.body.transaction.pixCode);

    transactionId = response.body.transaction.id;
    pixCode = response.body.transaction.pixCode;
  });

  // Consultar pagamento
  await t.test("Deve consultar o pagamento", async () => {
    const response = await agent.get(`/api/payments/${transactionId}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.transaction.id, transactionId);
    assert.equal(response.body.transaction.status, "pending");
  });

  // Validar idempotência
  await t.test("Deve impedir pagamentos duplicados", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send(paymentData);

    assert.equal(response.status, 200);
    assert.equal(response.body.transaction.id, transactionId);
    assert.equal(response.body.transaction.pixCode, pixCode);
  });

  // Chave inválida
  await t.test("Deve rejeitar chave inválida", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send({
        ...paymentData,
        idempotencyKey: "chave-invalida",
      });

    assert.equal(response.status, 400);
  });

  // Reutilização indevida da chave
  await t.test("Deve impedir conflito de idempotência", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send({
        ...paymentData,
        productId: 2,
      });

    assert.equal(response.status, 409);
  });

  // Produto inexistente
  await t.test("Deve rejeitar produto inexistente", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send({
        ...paymentData,
        productId: 999999,
        idempotencyKey: randomUUID(),
      });

    assert.equal(response.status, 404);
  });

  // Forma de pagamento inválida
  await t.test("Deve aceitar somente Pix", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send({
        ...paymentData,
        method: "credit_card",
        idempotencyKey: randomUUID(),
      });

    assert.equal(response.status, 400);
  });

  // Aprovar pagamento
  await t.test("Deve aprovar um pagamento", async () => {
    const response = await agent
      .post(`/api/payments/${transactionId}/approve`)
      .set("Origin", origin);

    assert.equal(response.status, 200);
    assert.equal(response.body.transaction.status, "approved");
  });

  // Consultar pagamento aprovado
  await t.test("Deve preservar o status aprovado", async () => {
    const response = await agent.get(`/api/payments/${transactionId}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.transaction.status, "approved");
  });

  // Impedir alteração de pagamento finalizado
  await t.test("Deve proteger pagamentos finalizados", async () => {
    const response = await agent
      .post(`/api/payments/${transactionId}/decline`)
      .set("Origin", origin);

    assert.equal(response.status, 409);
  });

  // Criar um novo pagamento
  await t.test("Deve permitir uma nova compra", async () => {
    const response = await agent
      .post("/api/payments")
      .set("Origin", origin)
      .send({
        ...paymentData,
        idempotencyKey: randomUUID(),
      });

    assert.equal(response.status, 201);
    assert.notEqual(response.body.transaction.id, transactionId);

    secondTransactionId = response.body.transaction.id;
  });

  // Recusar pagamento
  await t.test("Deve recusar um pagamento", async () => {
    const response = await agent
      .post(`/api/payments/${secondTransactionId}/decline`)
      .set("Origin", origin);

    assert.equal(response.status, 200);
    assert.equal(response.body.transaction.status, "declined");
  });

  // Consultar pagamento recusado
  await t.test("Deve preservar o status recusado", async () => {
    const response = await agent.get(`/api/payments/${secondTransactionId}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.transaction.status, "declined");
  });
});

// Remover os registros fictícios após os testes
after(async () => {
  try {
    if (process.env.DB_NAME !== "insightstore_test") {
      throw new Error("Banco de testes incorreto.");
    }

    // Encerrar a sessão do usuário
    await agent.post("/api/auth/logout").set("Origin", origin);

    // Excluir as transações do usuário de teste
    await pool.query(
      `
      DELETE FROM transactions
      WHERE user_id IN (
        SELECT id FROM users WHERE email = $1
      )
      `,
      [user.email],
    );

    // Excluir o usuário de teste
    await pool.query("DELETE FROM users WHERE email = $1", [user.email]);
  } finally {
    await pool.end();
  }
});
