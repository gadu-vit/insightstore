import axios from "axios";

import { PaymentRequest, PaymentResponse } from "../types/gateway.types";

const baseURL = process.env.GATEWAY_BASE_URL;
const token = process.env.GATEWAY_TOKEN;

if (!baseURL || !token) {
  throw new Error("Configurações do gateway não encontradas");
}

// Configurar o cliente HTTP para comunicação com o gateway
const gateway = axios.create({
  baseURL,
  timeout: 10000,
  maxRedirects: 0,
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
});

// Verificar conexão e autenticação com o gateway
export async function checkHealth() {
  const response = await gateway.get("health");
  return response.data;
}

// Criar pagamento e receber código Pix
export async function createPayment(data: PaymentRequest) {
  const response = await gateway.post<PaymentResponse>("/payments", data);

  // Validar os dados necessários para o pagamento
  if (!response.data.id || !response.data.pix_code) {
    throw new Error("Resposta inválida do gateway.");
  }

  return response.data;
}

// Consultar um pagamento pelo seu identificador
export async function getPayment(id: string) {
  const response = await gateway.get<PaymentResponse>(
    `/payments/${encodeURIComponent(id)}`,
  );

  return response.data;
}

// Simular a aprovação de um pagamento no ambiente de testes
export async function approvePayment(id: string) {
  const response = await gateway.post<PaymentResponse>(
    `/payments/${encodeURIComponent(id)}/approve`,
  );

  return response.data;
}

// Simular a recua de um pagamento no ambiente de testes
export async function declinePayment(id: string) {
  const response = await gateway.post<PaymentResponse>(
    `/payments/${encodeURIComponent(id)}/decline`,
  );

  return response.data;
}
