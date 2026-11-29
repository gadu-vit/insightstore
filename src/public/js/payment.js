// Identificar os elementos da página
const paymentPage = document.getElementById("payment-page");

const transactionId = paymentPage.dataset.transactionId;

const paymentStatus = document.getElementById("payment-status");
const paymentMessage = document.getElementById("payment-message");

const pendingPayment = document.getElementById("pending-payment");
const finishedPayment = document.getElementById("finished-payment");

const pixCode = document.getElementById("pix-code");
const copyButton = document.getElementById("copy-pix");

const approveButton = document.getElementById("approve-payment");
const declineButton = document.getElementById("decline-payment");
const refreshButton = document.getElementById("refresh-status");

// Tradução dos status
const statusLabels = {
  pending: "Aguardando pagamento",
  approved: "Pagamento aprovado",
  declined: "Pagamento recusado",
  failed: "Falha no pagamento",
};

// Exibir mensagens
function showMessage(message, type) {
  paymentMessage.textContent = message;
  paymentMessage.className = `message ${type}`;
  paymentMessage.hidden = false;
}

// Atualizar o status exibido na página
function updateStatus(status) {
  paymentStatus.textContent = statusLabels[status];
  paymentStatus.className = `payment-status ${status}`;

  const isPending = status === "pending";

  pendingPayment.hidden = !isPending;
  finishedPayment.hidden = isPending;
}

// Desabilitar operações durante uma requisição
function setLoading(loading) {
  approveButton.disabled = loading;
  declineButton.disabled = loading;
  refreshButton.disabled = loading;
}

// Enviar requisições para a API
async function sendPaymentRequest(url, method) {
  const response = await fetch(url, {
    method: method,
  });

  if (response.status === 401) {
    window.location.href = "/auth";

    throw new Error("Sua sessão expirou.");
  }

  const contentType = response.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    throw new Error("Resposta inesperada do servidor.");
  }

  const result = await response.json();

  if (!response.ok) {
    throw new Error("Não foi possível concluir a operação.");
  }

  return result;
}

// Copiar o código pix
copyButton.addEventListener("click", async function () {
  try {
    await navigator.clipboard.writeText(pixCode.value);

    showMessage("Código Pix copiado com sucesso.", "success");
  } catch (error) {
    pixCode.focus();
    pixCode.select();

    showMessage("Selecione e copie o código manualmente.", "info");
  }
});

// Consultar o status do pagamento
refreshButton.addEventListener("click", async function () {
  paymentMessage.hidden = true;
  setLoading(true);
  refreshButton.textContent = "Carregando...";

  try {
    const result = await sendPaymentRequest(
      `/api/payments/${transactionId}`,
      "GET",
    );

    updateStatus(result.transaction.status);

    // Informar que a consulta foi realizada
    showMessage("Status atualizado.", "info");
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    setLoading(false);
    refreshButton.textContent = "Atualizar status";
  }
});

// Simular aprovação ou recusa do pagamento
async function simulatePayment(action) {
  paymentMessage.hidden = true;
  setLoading(true);

  const button = action === "approve" ? approveButton : declineButton;
  const originalText = button.textContent;

  button.textContent = "Processando...";

  try {
    const result = await sendPaymentRequest(
      `/api/payments/${transactionId}/${action}`,
      "POST",
    );

    updateStatus(result.transaction.status);

    // Definir a cor conforme o resultado do pagamento
    const messageType =
      result.transaction.status === "approved" ? "success" : "error";

    showMessage(result.message, messageType);
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    setLoading(false);
    button.textContent = originalText;
  }
}

// Eventos dos botões de simulação
approveButton.addEventListener("click", function () {
  simulatePayment("approve");
});

declineButton.addEventListener("click", function () {
  simulatePayment("decline");
});
