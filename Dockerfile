# ── Stage 1: Build ──────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --include=dev

COPY . .

ARG VITE_API_BASE_URL=http://188.121.112.17/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

ARG VITE_NESHAN_API_KEY=
ENV VITE_NESHAN_API_KEY=$VITE_NESHAN_API_KEY

ARG VITE_NESHAN_MAP_STYLE=https://static.neshan.org/sdk/maplibre/styles/neshanNight.json
ENV VITE_NESHAN_MAP_STYLE=$VITE_NESHAN_MAP_STYLE

RUN echo "Building with VITE_API_BASE_URL=$VITE_API_BASE_URL" \
 && echo "Neshan key set: $([ -n \"$VITE_NESHAN_API_KEY\" ] && echo yes || echo NO)" \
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
