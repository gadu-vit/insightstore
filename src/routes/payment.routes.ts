import { Router } from "express";
import { create, consult, simulate } from "../controllers/payment.controller";
import { requireAuth } from "../middlewares/auth.middleware";

const router = Router();

// Criar novo pagamento
router.post("/", requireAuth, create);

// Consultar um pagamento
router.get("/:id", requireAuth, consult);

// Simular aprovação ou recusa de pagamento
router.post("/:id/:action", requireAuth, simulate);

export default router;
