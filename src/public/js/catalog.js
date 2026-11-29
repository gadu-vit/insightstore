// Identificar os elementos do catálogo
const buyButton = document.querySelectorAll(".buy-button");
const loginModal = document.getElementById("login-modal");
const modalLoginButton = document.getElementById("modal-login-button");
const closeLoginModal = document.getElementById("close-login-modal");

// Verficar a autenticação ao selecionar um produto
buyButton.forEach(function (button) {
  button.addEventListener("click", function (event) {
    const authenticated = button.dataset.authenticated === "true";

    console.log("Valor recebido:", button.dataset.authenticated);
    console.log("Usuário autenticado:", authenticated);

    // Usuários autenticados seguem normalmente
    if (authenticated) {
      return;
    }

    // Impedir o redirecionameto imediato
    event.preventDefault();

    const productId = button.dataset.productId;

    // Preservar o produto selecionado
    modalLoginButton.href = `/auth?productId=${productId}`;

    // Exibir a janela de confirmação
    loginModal.showModal();
  });
});

// Fechar a janela de confirmação
closeLoginModal.addEventListener("click", () => {
  loginModal.close();
});
