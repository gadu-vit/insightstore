import { test, after } from "node:test";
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

// Criar um agente que mantém os cookies de sessão
const agent = request.agent(app);

// Definir a origem autorizada das requisições
const origin = process.env.APP_ORIGIN!;

// Gerar dados fictícios para os testes
const user = {
  name: "Usuário Teste",
  email: `teste-${randomUUID()}@example.com`,
  password: "SenhaTeste123",
  confirmPassword: "SenhaTeste123",
};

// Testar o fluxo completo de autenticação
test("Fluxo de autenticação", async (t) => {
  // Cadastro válido
  await t.test("Deve cadastrar um usuário", async () => {
    const response = await agent
      .post("/api/auth/register")
      .set("Origin", origin)
      .send(user);

    assert.equal(response.status, 201);
  });

  // Cadastro duplicado
  await t.test("Deve impedir e-mails duplicados", async () => {
    const response = await agent
      .post("/api/auth/register")
      .set("Origin", origin)
      .send(user);

    assert.equal(response.status, 409);
  });

  // E-mail inválido
  await t.test("Deve rejeitar e-mail inválido", async () => {
    const response = await agent
      .post("/api/auth/register")
      .set("Origin", origin)
      .send({
        ...user,
        email: "email-invalido",
      });

    assert.equal(response.status, 400);
  });

  // Senha curta
  await t.test("Deve rejeitar senha curta", async () => {
    const response = await agent
      .post("/api/auth/register")
      .set("Origin", origin)
      .send({
        ...user,
        password: "123",
        confirmPassword: "123",
      });

    assert.equal(response.status, 400);
  });

  // Senhas diferentes
  await t.test("Deve rejeitar senhas diferentes", async () => {
    const response = await agent
      .post("/api/auth/register")
      .set("Origin", origin)
      .send({
        ...user,
        confirmPassword: "OutraSenha123",
      });

    assert.equal(response.status, 400);
  });

  // Login inválido
  await t.test("Deve rejeitar senha incorreta", async () => {
    const response = await agent
      .post("/api/auth/login")
      .set("Origin", origin)
      .send({
        email: user.email,
        password: "SenhaIncorreta",
      });

    assert.equal(response.status, 401);
  });

  // Login válido
  await t.test("Deve autenticar o usuário", async () => {
    const response = await agent
      .post("/api/auth/login")
      .set("Origin", origin)
      .send({
        email: user.email,
        password: user.password,
      });

    assert.equal(response.status, 200);
  });

  // Sessão autenticada
  await t.test("Deve reconhecer a sessão", async () => {
    const response = await agent.get("/api/auth/session");

    assert.equal(response.status, 200);
  });

  // Requisição sem sessão
  await t.test("Deve bloquear usuários não autenticados", async () => {
    const response = await request(app).get("/api/auth/session");

    assert.equal(response.status, 401);
  });

  // Logout
  await t.test("Deve encerrar a sessão", async () => {
    const response = await agent.post("/api/auth/logout").set("Origin", origin);

    assert.equal(response.status, 200);
  });

  // Verificar encerramento da sessão
  await t.test("Deve bloquear acesso após logout", async () => {
    const response = await agent.get("/api/auth/session");

    assert.equal(response.status, 401);
  });
});

// Remover o usuário fictício e encerrar a conexão
after(async () => {
  try {
    if (process.env.DB_NAME !== "insightstore_test") {
      throw new Error("Banco de testes incorreto.");
    }

    await pool.query("DELETE FROM users WHERE email = $1", [user.email]);
  } finally {
    await pool.end();
  }
});
