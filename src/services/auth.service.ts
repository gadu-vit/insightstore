import bcrypt from "bcrypt";
import pool from "../config/database";

// Buscar usuário pelo email
export async function findUserByEmail(email: string) {
  const result = await pool.query("SELECT * FROM users WHERE email = $1", [
    email,
  ]);
  return result.rows[0];
}

// Cadastrar um novo usuário
export async function registerUser(
  name: string,
  email: string,
  password: string,
) {
  // Gerar o hash da senha
  const passwordHash = await bcrypt.hash(password, 12);

  // Inserir o usuário no banco de dados
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash)
    VALUES ($1, $2, $3)
    RETURNING id, name, email`,
    [name, email, passwordHash],
  );

  return result.rows[0];
}

// Validar as credenciais de acesso
export async function authenticateUser(email: string, password: string) {
  const user = await findUserByEmail(email);

  if (!user) {
    return null;
  }

  // Comparar a senha informada com o hash armazenado
  const validPassword = await bcrypt.compare(password, user.password_hash);

  if (!validPassword) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}
