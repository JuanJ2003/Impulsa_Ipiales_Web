# Etapa 1: compilación del frontend Angular en modo producción
FROM node:24-slim AS client-builder

WORKDIR /app/client

COPY client/package*.json ./
RUN npm ci

COPY client/ ./
RUN npm run build

# Etapa 2: imagen de producción del servidor Node.js + Express sirviendo API y SPA
FROM node:24-slim AS production

WORKDIR /app/server
ENV NODE_ENV=production

COPY server/package*.json ./
RUN npm ci --omit=dev

COPY server/ ./
COPY --from=client-builder /app/client/dist /app/client/dist

EXPOSE 3001

CMD ["node", "src/server.js"]
