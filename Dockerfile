FROM node:24-alpine

WORKDIR /app

# pnpm instalado de forma explícita para evitar problemas de corepack
RUN npm install -g pnpm@12.23.0

# Dependencias primero: esta capa se reutiliza si no cambia el lockfile
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

COPY . .

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "index.js"]
