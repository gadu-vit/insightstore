import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pool from "./database";

// Configurar o armazenamento das sessões no PostgreSQL
const PgSession = connectPgSimple(session);

// Obter a chave secreta das variáveis de ambiente
const secret = process.env.SESSION_SECRET;

if (!secret) {
  throw new Error("SESSION_SECRET não configurada.");
}

// Configurar o middleware de sessão
const sessionMiddleware = session({
  store: new PgSession({
    pool,
    tableName: "sessions",
    createTableIfMissing: true,
  }),

  secret: secret,
  resave: false,
  saveUninitialized: false,
  name: "insightstore.sid",

  // Configurar a segurança e a duração do cookie
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24,
  },
});

export default sessionMiddleware;
