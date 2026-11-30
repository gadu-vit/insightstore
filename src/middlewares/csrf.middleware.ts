import { Request, Response, NextFunction } from "express";

// Obter a origem autorizada da aplicação
const allowedOrigin = process.env.APP_ORIGIN;

if (!allowedOrigin) {
  throw new Error("APP_ORIGIN não configurada");
}

// Verificar a origem das requisições
export function csrfProtection(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  // Metódos que não devem modificar dados
  const safeMethods = ["GET", "HEAD", "OPTIONS"];

  if (safeMethods.includes(req.method)) {
    return next();
  }

  // Obter a origem da requisição
  const origin = req.get("Origin");

  // Bloquear origens ausentes ou não autorizadas
  if (origin !== allowedOrigin) {
    return res.status(403).json({
      message: "Origem de requisição não autorizada.",
    });
  }

  // Permitir a execução da requisição
  next();
}
