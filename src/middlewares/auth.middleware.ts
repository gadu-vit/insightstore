import { Request, Response, NextFunction } from "express";

// Verificar se o usuário está autenticado
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({
      message: "Você precisa estar autenticado.",
    });
  }

  next();
}
