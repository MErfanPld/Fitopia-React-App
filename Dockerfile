# ── Stage 1: Build ──────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --include=dev

COPY . .

# Public API base — browser calls this directly (must include scheme)
ARG VITE_API_BASE_URL=http://188.121.112.17/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN echo "Building with VITE_API_BASE_URL=$VITE_API_BASE_URL" \
 && npm run build

# ── Stage 2: SPA nginx ──────────────────────────────────────────
FROM nginx:1.27-alpine AS production

RUN apk add --no-cache wget \
 && rm -f /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
