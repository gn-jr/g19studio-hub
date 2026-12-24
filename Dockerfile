FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install --legacy-peer-deps --no-audit --no-fund
COPY . .
ENV NITRO_PRESET=node-server
RUN npm run build && \
    if [ ! -f /app/.output/server/index.mjs ]; then \
      echo "=== Isi /app ==="; ls -la /app; \
      echo "=== Isi .output ==="; ls -la /app/.output /app/.output/server 2>/dev/null || true; \
      echo "=== Isi dist ==="; ls -la /app/dist /app/dist/server /app/dist/client 2>/dev/null || true; \
      exit 1; \
    fi

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
COPY --from=build /app/.output ./.output
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
