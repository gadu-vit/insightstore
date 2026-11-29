import { Request, Response } from "express";

import {
  createTransaction,
  consultTransaction,
  updateTransactionStatus,
} from "../services/payment.service";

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

export async function consult(req: Request, res: Response) {
  try {
    const userId = req.session.userId;
    const transactionId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        message: "Você precisa estar autenticado.",
      });
    }

    if (
      !Number.isInteger(transactionId) ||
      transactionId <= 0 ||
      transactionId > 2147483647
    ) {
      return res.status(400).json({
        message: "Transação inválida.",
      });
    }

    const transaction = await consultTransaction(transactionId, userId);

    if (!transaction) {
      return res.status(404).json({
        message: "Transação não encontrada.",
      });
    }

    return res.status(200).json({
      transaction: {
        id: transaction.id,
        productName: transaction.product_name,
        amountCents: transaction.amount_cents,
        status: transaction.status,
        pixCode: transaction.pix_code,
      },
    });
  } catch (error) {
    console.error("Erro ao consultar pagamento.");

    return res.status(500).json({
      message: "Não foi possível consultar pagamento.",
    });
  }
}

export async function simulate(req: Request, res: Response) {
  try {
    const userId = req.session.userId;
    const transactionId = Number(req.params.id);
    const action = req.params.action;

    if (!userId) {
      return res.status(401).json({
        message: "Você precisa estar autenticado.",
      });
    }

    if (
      !Number.isInteger(transactionId) ||
      transactionId <= 0 ||
      transactionId > 2147483647
    ) {
      return res.status(400).json({
        message: "Transação inválida.",
      });
    }

    // Validar a operação solicitada
    if (action !== "approve" && action !== "decline") {
      return res.status(400).json({
        message: "Operação inválida",
      });
    }

    const result = await updateTransactionStatus(transactionId, userId, action);

    if (result.outcome === "not_found") {
      return res.status(404).json({
        message: "Transação não encontrada.",
      });
    }

    if (result.outcome === "invalid_status") {
      return res.status(409).json({
        message: "Essa transação já foi finalizada.",
      });
    }

    const transaction = result.transaction;

    return res.status(200).json({
      message:
        action === "approve"
          ? "Pagamento aprovado com sucesso."
          : "Pagamento recusado.",
      transaction: {
        id: transaction.id,
        status: transaction.status,
      },
    });
  } catch (error) {
    console.error("Erro ao simular pagamento.");

    return res.status(500).json({
      message: "Não foi possível simular o pagamento.",
    });
  }
}
