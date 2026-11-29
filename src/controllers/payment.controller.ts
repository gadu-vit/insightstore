import { Request, Response } from "express";
import { createTransaction } from "../services/payment.service";

// Receber a solicitação de criação de pagamento
export async function create(req: Request, res: Response) {
  try {
    const { productId, method } = req.body ?? {};
    const userId = req.session.userId;

    // Verificar a autenticação
    if (!userId) {
      return res.status(401).json({
        message: "Você precisa star autenticado",
      });
    }

    // Validar o identificador do produto
    if (
      typeof productId !== "number" ||
      !Number.isInteger(productId) ||
      productId <= 0 ||
      productId > 2147483647
    ) {
      return res.status(400).json({
        message: "Produto inválido",
      });
    }

    // Validar a forma de pagamento
    if (method !== "pix") {
      return res.status(400).json({
        message: "Forma de pagamento inválida",
      });
    }

    // Criar a transação
    const transaction = await createTransaction(userId, productId);

    if (!transaction) {
      return res.status(400).json({
        message: "Produto não encontrado",
      });
    }

    // Retornar os dados necessários ao frontend
    return res.status(201).json({
      message: "Pagamento criado com sucesso",
      transaction: {
        id: transaction.id,
        productId: transaction.productId,
        amountCents: transaction.amount_cents,
        status: transaction.status,
        pixCode: transaction.pix_code,
      },
    });
  } catch (error) {
    console.error("Erro ao criar o pagamento");

    return res.status(500).json({
      message: "Não foi possível criar o pagamento. Tente novamente.",
    });
  }
}
