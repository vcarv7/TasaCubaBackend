FROM node:22-alpine

WORKDIR /app

# Copiamos los archivos de dependencias
COPY package.json pnpm-lock.yaml ./

# Instalamos pnpm usando corepack (que viene con Node)
RUN corepack enable && corepack prepare pnpm@latest --activate

# Instalamos las dependencias del proyecto usando pnpm
RUN pnpm install --frozen-lockfile

# Copiamos el resto del código
COPY . .

# Exponemos el puerto (Fly.io lo mapea internamente)
EXPOSE 3000

# Arrancamos la app
CMD ["pnpm", "start"]