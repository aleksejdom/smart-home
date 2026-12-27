FROM node:22-slim AS bau
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Adresse und Suchmaschinen-Sperre stecken in den fertigen Seiten, deshalb gelten sie beim Bauen
ARG SITE_URL
ARG INDEXIERBAR=false
ENV SITE_URL=$SITE_URL INDEXIERBAR=$INDEXIERBAR ASTRO_TELEMETRY_DISABLED=1
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
COPY --from=bau --chown=node:node /app/package.json ./
COPY --from=bau --chown=node:node /app/node_modules ./node_modules
COPY --from=bau --chown=node:node /app/dist ./dist
USER node
EXPOSE 4321
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD node -e "fetch('http://127.0.0.1:4321/api/gesund/').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "./dist/server/entry.mjs"]
