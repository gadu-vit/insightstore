import express from "express";
import path from "path";
import helmet from "helmet";

import sessionMiddleware from "./config/session";

import authRoutes from "./routes/auth.routes";
import pageRoutes from "./routes/page.routes";

import paymentRoutes from "./routes/payment.routes";

import { apiLimiter } from "./middlewares/rateLimit.middleware";

import { csrfProtection } from "./middlewares/csrf.middleware";

const app = express();

// Reconhecer o proxy reverso em ambiente de produção
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Configurar segurança
app.use(helmet());
app.use("/api", apiLimiter);

// Proteger a API contra CSRF
app.use("/api", csrfProtection);

// Configurar recebimento de dados / Limitar o tamanho dos dados recebidos
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

// Configurar sessões
app.use(sessionMiddleware);

// Configurar o motor de templates EJS
app.set("view engine", "ejs");
app.set("views", path.join(process.cwd(), "src", "views"));

// Disponibilizar arquivos estáticos
app.use(express.static(path.join(process.cwd(), "src", "public")));

// Verificar o funcionamento da aplicação
app.get("/api/health", (req, res) => {
  res.status(200).json({
    application: "InsightStore",
    status: "ok",
  });
});

// Registrar as rotas da API
app.use("/api/auth", authRoutes);
app.use("/api/payments", paymentRoutes);

// Registrar as rotas das páginas
app.use("/", pageRoutes);

export default app;
