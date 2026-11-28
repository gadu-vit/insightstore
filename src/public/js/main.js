// Identificar o form de logout
const logoutForm = document.getElementById("logout-form");

// Verificar se form existe na página
if (logoutFrom) {
  logoutForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    // Identificar o botão de logout
    const button = logoutForm.querySelector('button[type="submit"]');

    button.disabled = true;
    button.textContent = "Saindo...";

    try {
      // Solicitar o encerramento da sessão
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      // Verificar se ocorreu algum erro
      if (!response.ok && response.status !== 401) {
        throw new Error("Não foi possível encerrar a sessão.");
      }

      // Redirecionar para a página inicial
      window.location.href = "/";
    } catch (error) {
      // Informar o erro ao usuário
      alert(error.message || "Não foi possível realizar o logout.");
    } finally {
      button.disabled = false;
      button.textContent = "Sair";
    }
  });
}
