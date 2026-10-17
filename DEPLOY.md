# Fitopia User App — Deploy

| Service | URL |
|---------|-----|
| User App | http://188.121.112.17:8082 |
| API | http://188.121.112.17/api/ |
| Domain | https://fitopia-app.com (when SSL ready) |

## Server

```bash
git pull origin main
cp .env.example .env   # or use committed .env defaults

# Edit .env if needed:
# HOST_PORT=8082
# VITE_API_BASE_URL=http://188.121.112.17/api

docker compose down
docker compose up -d --build
```

**Important:** `VITE_API_BASE_URL` must start with `http://` or `https://`.
Never use `host.docker.internal` or a bare IP without scheme.

After changing env, always `--build` (Vite bakes the URL at build time).

## Domain later

```env
VITE_API_BASE_URL=https://fitopia-app.com/api
```

Then rebuild. Point DNS + reverse proxy (Caddy/Nginx) to port 8082.

## CORS

API must allow origin `http://188.121.112.17:8082` (and later the domain).
