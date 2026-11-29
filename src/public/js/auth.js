// ========================================
// Identificar os elementos da página
// ========================================

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");

const loginMessage = document.getElementById("login-message");
const registerMessage = document.getElementById("register-message");

const forgotPassword = document.getElementById("forgot-password");
const forgotMessage = document.getElementById("forgot-message");

// Identificar o produto selecionado antes do login
const authPage = document.getElementById("auth-page");
const selectedProductId = authPage.dataset.productId;

// ========================================
// Alternar entre login e cadastro
// ========================================

function switchTab(tab) {
  const isLogin = tab === "login";

  // Exibir apenas o form seleciona
  loginForm.hidden = !isLogin;
  registerForm.hidden = isLogin;

  // Atualizar a aparência das abas
  loginTab.classList.toggle("active", isLogin);
  registerTab.classList.toggle("active", !isLogin);

  // Atualizar o estado de acessibilidade
  loginTab.setAttribute("aria-pressed", String(isLogin));

  registerTab.setAttribute("aria-pressed", String(!isLogin));

  // Ocultar mensagens anteriores
  loginMessage.hidden = true;
  registerMessage.hidden = true;
  forgotMessage.hidden = true;

  forgotPassword.setAttribute("aria-expanded", "false");
}

// Selecionar a aba de login
loginTab.addEventListener("click", function () {
  switchTab("login");
});

// Selecionar a aba de cadastro
registerTab.addEventListener("click", function () {
  switchTab("register");
});

// ========================================
// Exibir mensagens de retorno
// ========================================

function showMessage(e, message, type) {
  e.textContent = message;
  e.className = `message ${type}`;
  e.hidden = false;
}

// ========================================
// Enviar requisições para a API
// ========================================

async function sendAuthRequest(url, data) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify(data),
  });

  // Verificar se o servidor retornou JSON
  const contentType = response.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    throw new Error("Não foi possível processar a solicitação.");
  }

  const result = await response.json();

  // Verificar se a requisição foi bem sucedida
  if (!response.ok) {
    throw new Error(
      result.message || "Não foi possível concluir a solicitação.",
    );
  }

  return result;
}

// ========================================
// Processar o login
// ========================================

loginForm.addEventListener("submit", async function (event) {
  // Impedir o recarregamento da página
  event.preventDefault();
  loginMessage.hidden = true;

  // Identificar o botão de envio
  const button = loginForm.querySelector('button[type="submit"]');

  // Desabilitar o botão durante a requisição
  button.disabled = true;
  button.textContent = "Entrando...";

  // Obter os dados do formulário
  const data = Object.fromEntries(new FormData(loginForm));

  try {
    // Enviar os dados para o backend
    const result = await sendAuthRequest("/api/auth/login", data);

    // Informar que o login foi realizado
    showMessage(loginMessage, result.message, "success");

    // Redirecionar para o checkout ou para o catálogo
    if (selectedProductId) {
      window.location.href = `/checkout/${selectedProductId}`;
    } else {
      window.location.href = "/";
    }
  } catch (error) {
    //Exibir a mensagem de erro
    showMessage(
      loginMessage,
      error.message || "Não foi possível realizar o login.",
      "error",
    );
  } finally {
    // Reabilitar o botão
    button.disabled = false;
    button.textContent = "Entrar";
  }
});

// ========================================
// Processar o cadastro
// ========================================

registerForm.addEventListener("submit", async function (event) {
  // Impedir o recarregamento da página
  event.preventDefault();

  registerMessage.hidden = true;

  // Obter os dados do form
  const data = Object.fromEntries(new FormData(registerForm));

  // Verificar se as senhas coincidem
  if (data.password !== data.confirmPassword) {
    showMessage(registerMessage, "As senhas não coincidem.", "error");

    return;
  }

  // Identificar o botão de envio
  const button = registerForm.querySelector('button[type="submit"]');

  // Desabilitar o botão durante a requisição
  button.disabled = true;
  button.textContent = "Cadastrando...";

  try {
    // Enviar os dados para o backend
    const result = await sendAuthRequest("/api/auth/register", data);

    // Limpar o fomulário de cadastro
    registerForm.reset();
  } catch (error) {
    // Exibir a mensagem de erro
    showMessage(
      registerMessage,
      error.message || "Não foi possível realizar o cadastro.",
      "error",
    );
  } finally {
    // Reabilitar o botão
    button.disabled = false;
    button.textContent = "Criar conta";
  }
});

// ========================================
// Recuperação de senha
// ========================================

forgotPassword.addEventListener("click", function () {
  // Alternar a visibilidade da mensagem
  forgotMessage.hidden = !forgotMessage.hidden;
  forgotPassword.setAttribute("aria-expanded", String(!forgotMessage.hidden));
});
