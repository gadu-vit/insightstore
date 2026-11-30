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

const origin = process.env.APP_ORIGIN!;

// Criar agentes com sessões independentes
const agentA = request.agent(app);
const agentB = request.agent(app);

// Criar dois usuários fictícios
const userA = {
  name: "Usuário Teste A",
  email: `security-a-${randomUUID()}@example.com`,
  password: "SenhaTeste123",
  confirmPassword: "SenhaTeste123",
};

const userB = {
  name: "Usuário Teste B",
  email: `security-b-${randomUUID()}@example.com`,
  password: "SenhaTeste123",
  confirmPassword: "SenhaTeste123",
};

let transactionId: number;

// Preparar os usuários e uma transação
before(async () => {
  // Cadastrar e autenticar o usuário A
  const registerA = await agentA
    .post("/api/auth/register")
    .set("Origin", origin)
    .send(userA);

  assert.equal(registerA.status, 201);

  const loginA = await agentA
    .post("/api/auth/login")
    .set("Origin", origin)
    .send({
      email: userA.email,
      password: userA.password,
    });

  assert.equal(loginA.status, 200);

  // Cadastrar e autenticar o usuário B
  const registerB = await agentB
    .post("/api/auth/register")
    .set("Origin", origin)
    .send(userB);

  assert.equal(registerB.status, 201);

  const loginB = await agentB
    .post("/api/auth/login")
    .set("Origin", origin)
    .send({
      email: userB.email,
      password: userB.password,
    });

  assert.equal(loginB.status, 200);

  // Criar uma transação pertencente ao usuário A
  const payment = await agentA
    .post("/api/payments")
    .set("Origin", origin)
    .send({
      productId: 1,
      method: "pix",
      idempotencyKey: randomUUID(),
      expectedPriceCents: 3990,
    });

  assert.equal(payment.status, 201);

  transactionId = payment.body.transaction.id;
});

// Testar os mecanismos de segurança
test("Proteções de segurança", async (t) => {
  // Proteção CSRF
  await t.test("Deve bloquear requisições sem Origin", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: userA.email,
      password: userA.password,
    });

    assert.equal(response.status, 403);
  });

  await t.test("Deve bloquear origens não autorizadas", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set("Origin", "https://site-malicioso.example")
      .send({
        email: userA.email,
        password: userA.password,
      });

    assert.equal(response.status, 403);
  });

  // Limite do tamanho da requisição
  await t.test("Deve bloquear requisições muito grandes", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set("Origin", origin)
      .send({
        email: userA.email,
        password: "a".repeat(11000),
      });

    assert.equal(response.status, 413);
  });

  // Autorização entre usuários
  await t.test("Deve proteger a consulta de outro usuário", async () => {
    const response = await agentB.get(`/api/payments/${transactionId}`);

    assert.equal(response.status, 404);
  });

  await t.test("Deve proteger a página de pagamento", async () => {
    const response = await agentB.get(`/payment/${transactionId}`);

    assert.equal(response.status, 404);
  });

  await t.test("Deve impedir aprovação não autorizada", async () => {
    const response = await agentB
      .post(`/api/payments/${transactionId}/approve`)
      .set("Origin", origin);

    assert.equal(response.status, 404);
  });

  await t.test("Deve impedir recusa não autorizada", async () => {
    const response = await agentB
      .post(`/api/payments/${transactionId}/decline`)
      .set("Origin", origin);

    assert.equal(response.status, 404);
  });

  // Verificar se a transação original não foi alterada
  await t.test("Deve preservar o pagamento original", async () => {
    const response = await agentA.get(`/api/payments/${transactionId}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.transaction.status, "pending");
  });

  // Manipulação de preço
  await t.test("Deve ignorar preços enviados pelo usuário", async () => {
    const response = await agentA
      .post("/api/payments")
      .set("Origin", origin)
      .send({
        productId: 1,
        method: "pix",
        idempotencyKey: randomUUID(),
        expectedPriceCents: 3990,
        amount: 0.01,
        amountCents: 1,
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.transaction.amountCents, 3990);
  });

  // Idempotência em requisições simultâneas
  await t.test("Deve impedir transações simultâneas duplicadas", async () => {
    const idempotencyKey = randomUUID();

    const paymentData = {
      productId: 1,
      method: "pix",
      idempotencyKey,
      expectedPriceCents: 3990,
    };

    const responses = await Promise.all([
      agentA.post("/api/payments").set("Origin", origin).send(paymentData),

      agentA.post("/api/payments").set("Origin", origin).send(paymentData),

      agentA.post("/api/payments").set("Origin", origin).send(paymentData),
    ]);

    // Verificar os códigos HTTP
    const statuses = responses.map((response) => response.status).sort();

    assert.deepEqual(statuses, [200, 200, 201]);

    // Verificar se todas retornaram a mesma transação
    const ids = responses.map((response) => response.body.transaction.id);

    assert.equal(new Set(ids).size, 1);

    // Verificar se apenas uma transação foi registrada
    const result = await pool.query(
      `
      SELECT COUNT(*) AS total
      FROM transactions t
      INNER JOIN users u ON t.user_id = u.id
      WHERE t.idempotency_key = $1
        AND u.email = $2
      `,
      [idempotencyKey, userA.email],
    );

    assert.equal(Number(result.rows[0].total), 1);
  });

  // Rate Limiting
  await t.test("Deve limitar tentativas de login", async () => {
    for (let i = 0; i < 10; i++) {
      const response = await request(app)
        .post("/api/auth/login")
        .set("Origin", origin)
        .send({
          email: userA.email,
          password: "SenhaIncorreta",
        });

      assert.equal(response.status, 401);
    }

    // A tentativa seguinte deve ser bloqueada
    const response = await request(app)
      .post("/api/auth/login")
      .set("Origin", origin)
      .send({
        email: userA.email,
        password: "SenhaIncorreta",
      });

    assert.equal(response.status, 429);
  });
});

// Remover os registros fictícios após os testes
after(async () => {
  try {
    if (process.env.DB_NAME !== "insightstore_test") {
      throw new Error("Banco de testes incorreto.");
    }

    // Encerrar as sessões
    await agentA.post("/api/auth/logout").set("Origin", origin);

    await agentB.post("/api/auth/logout").set("Origin", origin);

    // Excluir as transações fictícias
    await pool.query(
      `
      DELETE FROM transactions
      WHERE user_id IN (
        SELECT id
        FROM users
        WHERE email IN ($1, $2)
      )
      `,
      [userA.email, userB.email],
    );

    // Excluir os usuários fictícios
    await pool.query("DELETE FROM users WHERE email IN ($1, $2)", [
      userA.email,
      userB.email,
    ]);
  } finally {
    await pool.end();
  }
});
