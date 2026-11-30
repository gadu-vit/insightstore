// Identificar os elementos do form
const checkoutForm = document.getElementById("checkout-form");
const checkoutMessage = document.getElementById("checkout-message");

// Gerar uma chave única para esta intenção de compra
const idempotencyKey = crypto.randomUUID();

// Exibir mensagens de sucesso ou erro
function showMessage(message, type) {
  checkoutMessage.textContent = message;
  checkoutMessage.className = `message ${type}`;
  checkoutMessage.hidden = false;
}

// Processar a confirmação da compra
checkoutForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  checkoutMessage.hidden = true;

  const button = checkoutForm.querySelector('button[type="submit"]');

  // Evitar cliques repetidos durante a requisição
  button.disabled = true;
  button.textContent = "Realizando pagamento...";

  let paymentCreated = false;

  // Recuperar os dados do form
  const formData = Object.fromEntries(new FormData(checkoutForm));

  try {
    // Enviar a solicitação para a API
    const response = await fetch("/api/payments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        productId: Number(formData.productId),
        method: formData.method,
        idempotencyKey: idempotencyKey,
        expectedPriceCents: Number(formData.expectedPriceCents),
      }),
    });

    // Verificar se a sessão expirou
    if (response.status === 401) {
      window.location.href = `/auth?productId=${Number(formData.productId)}`;

      return;
    }

    // Verificar o formato da resposta do servidor
    const contentType = response.headers.get("content-type");

    if (!contentType?.includes("application/json")) {
      console.error("Status HTTP:", response.status);
      console.error("Resposta do servidor:", await response.text());

      throw new Error("Não foi possível processar o pagamento.");
    }

    const result = await response.json();

    // Verificar se o preço foi atualizado
    if (response.status === 409 && result.code === "PRICE_CHANGED") {
      showMessage(result.message, "error");

      return;
    }

    // Verificar se ocorreu algum erro
    if (!response.ok) {
      throw new Error(
        result.message || "Não foi possível concluir o pagamento.",
      );
    }

    paymentCreated = true;

    // Exibir a confirmação da criação
    showMessage(result.message, "success");

    // Redirecionar para a página de pagamento
    window.location.href = `/payment/${result.transaction.id}`;
  } catch (error) {
    showMessage(
      error.message || "Não foi possível concluir o pagamento.",
      "error",
    );
  } finally {
    if (paymentCreated) {
      button.textContent = "Pagamento criado.";
    } else {
      button.disabled = false;
      button.textContent = "Confirmar compra";
    }
  }
});
