import pool from "../src/config/database";

async function main() {
  try {
    // Verificar a conexão com o PostgreSQL
    const connection = await pool.query(
      "SELECT current_database(), current_user",
    );

    console.log("Conexão com o banco realizada!");
    console.table(connection.rows);

    // Consultar os produtos cadastrados
    const products = await pool.query(
      "SELECT id, name, price_cents FROM products ORDER BY id",
    );

    console.log("Produtos cadastrados:");
    console.table(products.rows);
  } catch (error) {
    // Tratar erros de conexão ou consulta
    console.error("Erro no banco de dados:", error);
    process.exitCode = 1;
  } finally {
    // Encerrar as conexões após o teste
    await pool.end();
  }
}

// Executar o teste
main();
