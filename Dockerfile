# Utilizar a imagem base do Node.js
FROM node:24-slim

# Definir o diretório de trabalho
WORKDIR /app

# Copiar os arquivos de dependências
COPY package*.json ./

# Instalar as dependências do projeto
RUN npm ci

# Copiar os arquivos da aplicação
COPY . .

# Compilar o TypeScript
RUN npm run build

# Remover dependências exclusivas de desenvolvimento
RUN npm prune --omit=dev

# Executar a aplicação com um usuário sem privilégios administrativos
USER node

# Informar a porta utilizada pela aplicação
EXPOSE 3000

# Inicializar o servidor
CMD ["node", "dist/src/server.js"]