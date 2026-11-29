import { Router } from "express";
import { create } from "../controllers/payment.controller";
import { requireAuth } from "../middlewares/auth.middleware";

const router = Router();

// Criar novo pagamento
router.post("/", requireAuth, create);

export default router;
