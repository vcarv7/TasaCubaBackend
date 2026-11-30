FROM node:22-alpine

WORKDIR /app

# Copiamos los archivos de dependencias
COPY package.json pnpm-lock.yaml ./

# Instalamos pnpm y las dependencias del proyecto
RUN corepack enable && corepack prepare pnpm@latest --activate
RUN pnpm install --frozen-lockfile

# Copiamos el resto del código
COPY . .

# Exponemos el puerto (Fly.io lo mapea internamente)
EXPOSE 3000

# Comando de arranque
CMD ["pnpm", "start"]