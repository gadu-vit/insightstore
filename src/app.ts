import express from "express";
import path from "path";
import helmet from "helmet";

import sessionMiddleware from "./config/session";

import authRoutes from "./routes/auth.routes";
import pageRoutes from "./routes/page.routes";

import paymentRoutes from "./routes/payment.routes";

const app = express();

// Configurar segurança
app.use(helmet());

// Configurar recebimento de dados
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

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
