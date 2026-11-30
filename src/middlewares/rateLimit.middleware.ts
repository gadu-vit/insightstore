import { rateLimit } from "express-rate-limit";

// Limite geral de requisições da API
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Muitas requisições. Tente novamente mais tarde." },
});

// Limite de tentativas de login
export const loginLimiter = rateLimit({
  // Janela de tempo de 15 minutos
  windowMs: 15 * 60 * 1000,

  // Limite de requisições por IP
  limit: 10,

  // Habilitar cabeçalhos HTTP padronizados
  standardHeaders: true,

  // Desabilitar cabeçalhos antigos
  legacyHeaders: false,

  // Descontar requisições bem-sucedidas
  skipSuccessfulRequests: true,
  message: {
    message: "Muitas tentativas de login. Tente novamente mais tarde.",
  },
});

// Limite de cadastros
export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Limite de cadastros atingido. Tente novamente mais tarde.",
  },
});

// Limite de criação de pagamentos
export const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Muitas solicitações de pagamento. Tente novamente mais tarde.",
  },
});
