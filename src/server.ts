import app from "./app";

const PORT = Number(process.env.PORT || 3000);

app.listen(PORT, () => {
  console.log(`InsightStore rodando em http://localhost:${PORT}`);
});
