import { test, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

import app from "../src/app";
import pool from "../src/config/database";

// Verificar se a API está disponível
test("A API deve retornar status 200", async () => {
  const response = await request(app).get("/api/health");

  assert.equal(response.status, 200);
  assert.equal(response.body.application, "InsightStore");
  assert.equal(response.body.status, "ok");
});

// Encerrar a conexão com o banco após os testes
after(async () => {
  await pool.end();
});
