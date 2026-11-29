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

// Expressão regular para validar o e-mail
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ========================================
// Exibir mensagens de retorno
// ========================================

function showMessage(element, message, type) {
  element.textContent = message;
  element.className = `message ${type}`;
  element.hidden = false;
}

// ========================================
// Controlar o destaque dos campos inválidos
// ========================================

// Destacar os campos inválidos
function markInvalidFields(...fields) {
  fields.forEach(function (field) {
    field.classList.add("input-error");
    field.setAttribute("aria-invalid", "true");
  });
}

// Remover os destaques de erro do formulário
function clearInvalidFields(form) {
  const fields = form.querySelectorAll(".input-error");

  fields.forEach(function (field) {
    field.classList.remove("input-error");
    field.removeAttribute("aria-invalid");
  });
}

// ========================================
// Alternar entre login e cadastro
// ========================================

function switchTab(tab) {
  const isLogin = tab === "login";

  // Limpar os destaques dos dois formulários
  clearInvalidFields(loginForm);
  clearInvalidFields(registerForm);

  // Exibir apenas o formulário selecionado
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

  // Verificar se a requisição foi bem-sucedida
  if (!response.ok) {
    throw new Error(
      result.message || "Não foi possível concluir a solicitação.",
    );
  }

  return result;
}

// ========================================
// Validar os dados de login
// ========================================

function validateLoginForm() {
  clearInvalidFields(loginForm);

  const email = loginForm.elements.email;
  const password = loginForm.elements.password;

  // Validar o e-mail
  if (!emailRegex.test(email.value.trim()) || email.value.trim().length > 255) {
    markInvalidFields(email);

    showMessage(loginMessage, "Informe um e-mail válido.", "error");

    return false;
  }

  // Verificar se a senha foi preenchida
  if (!password.value) {
    markInvalidFields(password);

    showMessage(loginMessage, "Informe sua senha.", "error");

    return false;
  }

  return true;
}

// ========================================
// Processar o login
// ========================================

loginForm.addEventListener("submit", async function (event) {
  // Impedir o recarregamento da página
  event.preventDefault();

  loginMessage.hidden = true;

  // Validar os campos antes de enviar ao backend
  if (!validateLoginForm()) {
    return;
  }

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
    // Exibir a mensagem de erro retornada pelo backend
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
// Validar os dados de cadastro
// ========================================

function validateRegisterForm() {
  clearInvalidFields(registerForm);

  const name = registerForm.elements.name;
  const email = registerForm.elements.email;
  const password = registerForm.elements.password;
  const confirmPassword = registerForm.elements.confirmPassword;

  // Validar o nome
  if (name.value.trim().length < 2 || name.value.trim().length > 100) {
    markInvalidFields(name);

    showMessage(registerMessage, "Informe um nome válido.", "error");

    return false;
  }

  // Validar o e-mail
  if (!emailRegex.test(email.value.trim()) || email.value.trim().length > 255) {
    markInvalidFields(email);

    showMessage(registerMessage, "Informe um e-mail válido.", "error");

    return false;
  }

  // Validar o tamanho mínimo da senha
  if (password.value.length < 8) {
    markInvalidFields(password, confirmPassword);

    showMessage(
      registerMessage,
      "A senha deve possuir no mínimo 8 caracteres.",
      "error",
    );

    return false;
  }

  // Validar o limite de bytes aceito pelo bcrypt
  if (new TextEncoder().encode(password.value).length > 72) {
    markInvalidFields(password, confirmPassword);

    showMessage(
      registerMessage,
      "A senha deve possuir no máximo 72 bytes.",
      "error",
    );

    return false;
  }

  // Verificar se a confirmação foi preenchida
  if (!confirmPassword.value) {
    markInvalidFields(confirmPassword);

    showMessage(registerMessage, "Confirme sua senha.", "error");

    return false;
  }

  // Verificar se as senhas coincidem
  if (password.value !== confirmPassword.value) {
    markInvalidFields(password, confirmPassword);

    showMessage(registerMessage, "As senhas não coincidem.", "error");

    return false;
  }

  return true;
}

// ========================================
// Processar o cadastro
// ========================================

registerForm.addEventListener("submit", async function (event) {
  // Impedir o recarregamento da página
  event.preventDefault();

  registerMessage.hidden = true;

  // Validar os campos antes de enviar ao backend
  if (!validateRegisterForm()) {
    return;
  }

  // Obter os dados do formulário
  const data = Object.fromEntries(new FormData(registerForm));

  // Identificar o botão de envio
  const button = registerForm.querySelector('button[type="submit"]');

  // Desabilitar o botão durante a requisição
  button.disabled = true;
  button.textContent = "Cadastrando...";

  try {
    // Enviar os dados para o backend
    const result = await sendAuthRequest("/api/auth/register", data);

    // Limpar o formulário de cadastro
    registerForm.reset();

    // Direcionar para a aba de login
    switchTab("login");

    // Preencher automaticamente o e-mail cadastrado
    loginForm.elements.email.value = data.email.trim();
    loginForm.elements.password.value = "";

    // Posicionar o cursor no campo de senha
    loginForm.elements.password.focus();

    // Exibir a confirmação do cadastro
    showMessage(
      loginMessage,
      result.message + " Agora você pode realizar o login.",
      "success",
    );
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
// Limpar erros ao editar os campos
// ========================================

// Limpar os avisos de validação do login
loginForm.addEventListener("input", function (event) {
  const field = event.target;

  if (field.classList.contains("input-error")) {
    clearInvalidFields(loginForm);
  }

  if (loginMessage.classList.contains("error")) {
    loginMessage.hidden = true;
  }
});

// Limpar os avisos de validação do cadastro
registerForm.addEventListener("input", function (event) {
  const field = event.target;

  if (field.classList.contains("input-error")) {
    clearInvalidFields(registerForm);
  }

  if (registerMessage.classList.contains("error")) {
    registerMessage.hidden = true;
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
