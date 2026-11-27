import express from "express";
import path from "node:path";
import helmet from "helmet";

const app = express();

// Segurança HTTP
app.use(helmet());

// Processamento de dados recebidos
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Configuração do EJS
app.set("view engine", "ejs");
app.set("views", path.join(process.cwd(), "src", "views"));

// Arquivos estáticos
app.use(express.static(path.join(process.cwd(), "src", "public")));

// Rota de verificação
app.get("/api/health", (req, res) => {
  res.status(200).json({
    application: "InsightStore",
    status: "ok",
  });
});

export default app;
