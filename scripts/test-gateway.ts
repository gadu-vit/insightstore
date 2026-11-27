import axios from "axios";
import {
  checkHealth,
  createPayment,
  getPayment,
  approvePayment,
  declinePayment,
} from "../src/services/gateway.service";

async function main() {
  try {
    // 1. Verificar conexão com o gateway
    const health = await checkHealth();
    console.log("\n1. Conexão com o gateway:", health);

    // 2. Criar um pagamento via Pix
    const payment = await createPayment({
      amount: 39.9,
      currency: "BRL",
      reference: "insightstore-teste-01",
      method: "pix",
    });

    console.log("\n2. Pagamento criado:", payment);

    // 3. Consultar o pagamento criado
    const consultation = await getPayment(payment.id);
    console.log("\n3. Consulta do pagamento:", consultation);

    // 4. Simular aprovação
    const approved = await approvePayment(payment.id);
    console.log("\n4. Pagamento aprovado:", approved);

    // 5. Criar outro pagamento para testar a recusa
    const secondPayment = await createPayment({
      amount: 49.9,
      currency: "BRL",
      reference: "insightstore-teste-02",
      method: "pix",
    });

    console.log("\n5. Segundo pagamento:", secondPayment);

    // 6. Simular recusa do segundo pagamento
    const declined = await declinePayment(secondPayment.id);
    console.log("\n6. Pagamento recusado:", declined);
  } catch (error) {
    // Tratar erros de comunicação com a API
    if (axios.isAxiosError(error)) {
      console.error("Erro HTTP:", error.response?.status);
      console.error("Resposta:", error.response?.data);
      console.error("Mensagem:", error.message);
    } else {
      console.error("Erro inesperado.");
    }

    process.exitCode = 1;
  }
}

// Executar os testes
main();
