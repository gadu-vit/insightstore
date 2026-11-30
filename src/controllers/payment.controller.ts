import { Request, Response } from "express";

import {
  createTransaction,
  consultTransaction,
  updateTransactionStatus,
} from "../services/payment.service";

// Receber a solicitação de criação de pagamento
export async function create(req: Request, res: Response) {
  try {
    const { productId, method, idempotencyKey, expectedPriceCents } =
      req.body ?? {};
    const userId = req.session.userId;

    // Verificar a autenticação
    if (!userId) {
      return res.status(401).json({
        message: "Você precisa estar autenticado.",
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
        message: "Produto inválido.",
      });
    }

    // Validar a forma de pagamento
    if (method !== "pix") {
      return res.status(400).json({
        message: "Forma de pagamento inválida.",
      });
    }

    // Validar o formato da chave de idempotência
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (typeof idempotencyKey !== "string" || !uuidRegex.test(idempotencyKey)) {
      return res.status(400).json({
        message: "Chave de idempotência inválida.",
      });
    }

    // Validar o preço apresentado ao usuário
    if (
      typeof expectedPriceCents !== "number" ||
      !Number.isInteger(expectedPriceCents) ||
      expectedPriceCents <= 0 ||
      expectedPriceCents > 2147483647
    ) {
      return res.status(400).json({
        message: "Valor do produto inválido.",
      });
    }

    // Criar ou recuperar a transação
    const result = await createTransaction(
      userId,
      productId,
      idempotencyKey,
      expectedPriceCents,
    );

    // Verificar se o produto existe
    if (result.outcome === "not_found") {
      return res.status(404).json({
        message: "Produto não encontrado.",
      });
    }

    // Verificar se a chave foi utilizada para outro produto
    if (result.outcome === "conflict") {
      return res.status(409).json({
        message: "Essa chave já foi utilizada para outro produto.",
      });
    }

    // Verificar se o preço mudou desde a abertura do checkout
    if (result.outcome === "price_changed") {
      return res.status(409).json({
        code: "PRICE_CHANGED",
        message:
          "O preço deste produto foi atualizado. Atualize a página e confira o novo valor antes de confirmar a compra.",
      });
    }

    const transaction = result.transaction;
    const alreadyExists = result.outcome === "existing";

    // Retornar os dados necessários ao frontend
    return res.status(alreadyExists ? 200 : 201).json({
      message: alreadyExists
        ? "Pagamento já registrado."
        : "Pagamento criado com sucesso.",

      transaction: {
        id: transaction.id,
        productId: transaction.product_id,
        amountCents: transaction.amount_cents,
        status: transaction.status,
        pixCode: transaction.pix_code,
      },
    });
  } catch (error) {
    console.error("Erro ao criar o pagamento.");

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
