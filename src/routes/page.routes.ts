import { Router } from "express";
import { getProducts, getProductById } from "../services/product.service";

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
  // Identificar se o usuário selecionou um produto
  const productId = Number(req.query.productId);

  const validProductId =
    Number.isInteger(productId) && productId > 0 && productId <= 2147483647;

  // Redirecionar usuários que já estão autenticados
  if (req.session.userId) {
    if (validProductId) {
      return res.redirect(`/checkout/${productId}`);
    }

    return res.redirect("/");
  }

  // Renderizar a página de autenticação
  return res.render("auth", {
    authenticated: false,
    productId: validProductId ? productId : null,
  });
});

// Página de checkout
router.get("/checkout/:productId", async (req, res) => {
  const productId = Number(req.params.productId);

  // Validar o identificador do produto
  if (
    !Number.isInteger(productId) ||
    productId <= 0 ||
    productId > 2147483647
  ) {
    return res.status(400).send("Produto inválido");
  }

  if (!req.session.userId) {
    return res.redirect(`/auth?productId=${productId}`);
  }

  try {
    // Buscar o produto no banco de dados
    const product = await getProductById(productId);

    if (!product) {
      return res.status(404).send("Produto não encontrado.");
    }

    return res.render("checkout", {
      product,
      authenticated: true,
    });
  } catch (error) {
    console.error("Erro ao consultar o produto");

    return res.status(500).send("Não foi possível carregar o checkout.");
  }
});

export default router;
