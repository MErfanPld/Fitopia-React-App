# Fitopia User App — Deploy

## پیش‌نیاز
- Docker + Docker Compose
- دامنه/پورت باز روی سرور
- بک‌اند API در دسترس: `https://fitopiaapi.pythonanywhere.com/api`

## استقرار با Docker (پیشنهادی)

```bash
git clone https://github.com/MErfanPld/Fitopia-React-App.git
cd Fitopia-React-App

# اختیاری: تنظیم پورت و API
cp .env.docker.example .env
# HOST_PORT=80
# VITE_API_BASE_URL=/api   ← همان‌origin از طریق nginx

chmod +x docker-deploy.sh
./docker-deploy.sh
```

یا:

```bash
docker compose build --no-cache
docker compose up -d
```

- اپ: `http://SERVER_IP/` یا دامنه
- Health: `http://SERVER_IP/health`

### API
- در حالت پیش‌فرض Docker، فرانت با مسیر نسبی `/api` صحبت می‌کند و nginx به `fitopiaapi.pythonanywhere.com` پروکسی می‌کند (بدون CORS).
- اگر می‌خواهید مستقیم به API وصل شوید:

```bash
VITE_API_BASE_URL=https://fitopiaapi.pythonanywhere.com/api docker compose build --no-cache
docker compose up -d
```

## بدون Docker

```bash
npm ci
VITE_API_BASE_URL=https://fitopiaapi.pythonanywhere.com/api npm run build
# سرو کردن پوشه dist با nginx/caddy
```

## چک‌لیست قبل از انتشار
- [ ] `npm run lint` و `npm run build` بدون خطا
- [ ] لاگین با remember_me و بدون آن
- [ ] صفحه اعتبار، اشتراک، نقشه، باشگاه‌ها
- [ ] `/health` روی کانتینر
- [ ] HTTPS روی دامنه (ترجیحاً پشت reverse proxy سرور)

## نکات
- توکن‌ها: `localStorage` (مرا به خاطر بسپار) یا `sessionStorage`
- PWA از طریق `vite-plugin-pwa` فعال است
