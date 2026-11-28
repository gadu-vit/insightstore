import "express-session";

// Adicionar o identificador do usuário à sessão
declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}
