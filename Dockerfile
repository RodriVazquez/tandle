# Imagen de producción de Tandem Match (la usa Northflank; ver docs/deploy-northflank.md).
# Etapa 1: instala todo, construye el SPA y deja sólo las dependencias de producción.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# Etapa 2: sólo lo necesario para correr. Las migraciones se corren aparte, con un job
# (`npm run db:migrate`), nunca al arrancar el servidor.
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json /app/package-lock.json /app/knexfile.js ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/server ./server
COPY --from=build /app/db ./db
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/client/dist ./client/dist
EXPOSE 3000
CMD ["node", "server/index.js"]
