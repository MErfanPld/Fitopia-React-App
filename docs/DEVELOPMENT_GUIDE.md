# راهنمای توسعه

## راه‌اندازی
```bash
npm ci
cp .env.example .env.local   # مقادیر را خودتان تنظیم کنید
npm run dev                  # http://localhost:3000 ، /api → proxy
```
Node 22 (مطابق Dockerfile). `npm install` / ارتقا فقط با دستور صریح.

## متغیرهای محیطی (فقط نام)
`VITE_API_BASE_URL` (باید `/api` یا URL کامل با scheme باشد) · `VITE_API_PROXY_TARGET` (فقط dev، در vite.config) · `VITE_NESHAN_API_KEY` · `VITE_NESHAN_MAP_STYLE` · `HOST_PORT` (docker-compose) · `VITE_GEMINI_API_KEY` (فقط در `vite-env.d.ts` تعریف شده، مصرف نمی‌شود). مقادیر Vite هنگام build تزریق می‌شوند → بعد از تغییر باید rebuild کرد. **`.env` در git ردیابی شده — مقدارش را در جایی کپی نکنید.**

## Build / بررسی
| کار | دستور | وضعیت |
|---|---|---|
| Type-check | `npm run lint` (`tsc --noEmit`) | موجود؛ با `node_modules` کامل اجرا نشد (نصب `npm ci` در محیط audit گیر کرد). بررسی استاتیک جایگزین: `tsc --noEmit -p . --strict false` با tsc سراسری (6.0.2) — پروژه non-strict است؛ نتیجه فقط وقتی معتبر است که خطاهای «module not found» پکیج‌های نصب‌نشده فیلتر شوند |
| Build | `npm run build` → `dist/` | اجرا نشد (وابستگی‌ها کامل نیست) |
| تست | — | وجود ندارد |
| Docker | `./docker-deploy.sh` / `docker compose up -d --build` | طبق `DEPLOY.md` |

## قراردادهای کد (مشاهده‌شده)
- Componentها: function component + named export (`export function X`)؛ صفحات lazy در `App.tsx` با `.then(m => ({default: m.X}))`.
- UI فارسی/RTL؛ رنگ‌ها hex مستقیم در className؛ آیکون‌ها `lucide-react`؛ انیمیشن `motion`.
- فرم‌ها با `react-hook-form` (`mode: "onTouched"`).
- Hookها در `src/hooks/useX.ts` با الگوی `{data, loading, error, refresh}`.
- پیام‌های خطا برای کاربر فارسی.

## افزودن صفحه
1. `src/pages/XPage.tsx` با `export function XPage()`.
2. در `App.tsx` یک `lazy(...)` و یک `<Route>`؛ صفحات خصوصی داخل `<ProtectedRoute>`.
3. لینک ناوبری در `BottomNavigation`/`SidebarMenu` در صورت نیاز؛ `document.title` فارسی ست شود.

## افزودن اتصال API
1. تایپ پاسخ در `src/types/`.
2. تابع در `src/services/xService.ts` با **`apiClient`** (refresh/401 خودکار). از `fetch` خام و `api.ts` برای کد جدید پرهیز کنید؛ اگر ناچار به fetch خام هستید، توکن را از `getFreshAccessToken()` (`utils/jwt.ts`) بگیرید، نه مستقیم از storage.
3. Hook در `src/hooks/` با loading/error/empty. پاسخ DRF را normalize کنید (فیلد آرایه‌ای، pagination احتمالی).
4. خطاهای دامنه‌ای را مثل `TokenRequestError` با `code` مدل کنید.

## افزودن کامپوننت
در `src/components/` (یا زیرپوشه‌ی فیچر). از `FormInput`, `PasswordInput`, `SubmitButton`, `Toast`, `PageLoader` دوباره‌استفاده کنید.

## تست
زیرساخت تست وجود ندارد. پیشنهاد: Vitest + React Testing Library + MSW (نیاز به تأیید برای نصب). اولویت: `utils/jwt.ts`, `tokenService` parse، `ProtectedRoute`، جریان login/purchase.
