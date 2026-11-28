import { Request, Response } from "express";
import { registerUser, authenticateUser } from "../services/auth.service";

// Cadastrar um novo usuário
export async function register(req: Request, res: Response) {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // Verificar os campos obrigatórios
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof confirmPassword !== "string"
    ) {
      return res.status(400).json({
        message: "Preencha todos os campos",
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Validar o nome
    if (cleanName.length < 2 || cleanName.length > 255) {
      return res.status(400).json({
        message: "Informe um nome válido.",
      });
    }

    // Validar o formato do email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail) || cleanEmail.length > 255) {
      return res.status(400).json({
        message: "Informe um e-mail válido.",
      });
    }

    // Validar o tamanho da senha
    if (password.length < 8) {
      return res.status(400).json({
        message: "A senha deve ter no mínimo 8 caracteres.",
      });
    }

    // Verificar a confirmação de senha
    if (password !== confirmPassword) {
      return res.status(400).json({
        message: "As senhas não coincidem",
      });
    }

    // Cadastrar o usuário
    const user = await registerUser(cleanName, cleanEmail, password);

    return res.status(201).json({
      message: "Cadastro realizado com sucesso.",
      user,
    });
  } catch (error) {
    // Verificar se o email já está cadastrado
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return res.status(409).json({
        message: "E-mail já cadastrado.",
      });
    }

    return res.status(500).json({
      message: "Não foi possível realizar o cadastro.",
    });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    // Validar os dados recebidos
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Informe o e-mail e a senha.",
      });
    }

    const user = await authenticateUser(email.trim().toLowerCase(), password);

    if (!user) {
      return res.status(401).json({
        message: "E-mail ou senha incorretos",
      });
    }

    // Gerar uma nova sessão por segurança
    req.session.regenerate((error) => {
      if (error) {
        return res.status(500).json({
          message: "Não foi possível iniciar a sessão",
        });
      }

      // Armazenar o identificador do usuário
      req.session.userId = user.id;

      req.session.save((error) => {
        if (error) {
          return res.status(500).json({
            message: "Não foi possível salvar a sessão",
          });
        }

        return res.status(200).json({
          message: "Login realizado com sucesso.",
        });
      });
    });
  } catch (error) {
    return res.status(500).json({
      message: "Não foi possível realizar o login.",
    });
  }
}

export function logout(req: Request, res: Response) {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: "Não foi possível encerrar a sessão.",
      });
    }

    // Remover o cookie de autenticação
    res.clearCookie("insightstore.sid");

    return res.status(200).json({
      message: "Logout realizado com sucesso.",
    });
  });
}
