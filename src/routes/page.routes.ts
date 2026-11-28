import { Router } from "express";
import { getProducts } from "../services/product.service";

const router = Router();

// Página inicial e catálogo de produtos
router.get("/", async (req, res) => {
  try {
    // Buscar os produtos no banco de dados
    const products = await getProducts();

    // Verficar se o usuário está autenticado
    const authenticated = Boolean(req.session.userId);

    // Renderizar o catálogo
    return res.render("catalog", {
      products,
      authenticated,
      error: null,
    });
  } catch (error) {
    console.error("Erro ao consultar os produtos");

    return res.status(500).render("catalog", {
      products: [],
      authenticated: Boolean(req.session.userId),
      error: "Não foi possível carregar os produtos",
    });
  }
});

// Página de login e cadastro
router.get("/auth", (req, res) => {
  // Redirecionar usuários que já estão autenticados
  if (req.session.userId) {
    return res.redirect("/");
  }

  // Renderizar a página de autenticação
  return res.render("auth", {
    authenticated: false,
  });
});

export default router;
