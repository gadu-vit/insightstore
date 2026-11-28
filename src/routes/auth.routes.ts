import { Router } from "express";

import { register, login, logout } from "../controllers/auth.controller";

import { requireAuth } from "../middlewares/auth.middleware";

const router = Router();

// Rotas de cadastro e autenticação
router.post("/register", register);
router.post("/login", login);
router.post("/logout", requireAuth, logout);

// Consultar a sessão atual
router.get("/session", requireAuth, (req, res) => {
  res.status(200).json({
    authenticated: true,
    userId: req.session.userId,
  });
});

export default router;
