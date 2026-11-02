# Fitopia User App — CLAUDE.md

اپ کاربر فیتوپیا: **SPA موبایل‌محور (PWA)، فارسی/RTL** برای کشف باشگاه، خرید اشتراک و دریافت «اعتبار/توکن ورود».
دامنه‌ی واقعی کد: باشگاه · اشتراک · توکن ورود · پروفایل. برنامه‌ی تمرینی/تغذیه/پیشرفت **پیاده نشده** (کامپوننت‌های هم‌نام متصل نیستند).

## Workflow دائمی (هر تسک)
1. این فایل و فقط مستند مرتبط در `docs/` را بخوانید؛ `git status` را قبل از هر تغییر ببینید.
2. کل ریپو را اسکن/بازخوانی نکنید؛ با Grep/Glob و ارجاع نمادها فایل‌های مرتبط را پیدا کنید و فقط بخش لازم را بخوانید. در صورت نیاز (وابستگی یا رفتار واقعی) بیشتر بخوانید.
3. تغییر کوچک و متمرکز، مطابق معماری و UI موجود. بدون refactor نامرتبط.
4. مستندات را فقط وقتی معماری/قرارداد API/روش توسعه عوض شد، افزایشی به‌روز کنید.
5. کد و تست بر مستندات مقدم است؛ مستند کهنه را اصلاح کنید.
6. **هرگز ادعای پاس‌شدن build/type-check/تست نکنید مگر واقعاً اجرا و موفق شده باشد.** بررسی استاتیک را صریح «اجرا‌نشده/استاتیک» بنویسید.
7. فقط فایل‌های مرتبط را stage کنید (نه `git add .`)؛ diff را بازبینی کنید؛ `.env`/رمز/توکن commit نشود؛ روی شاخه‌ی feature مجاز push شود، نه `main`، بدون force-push.
8. نصب وابستگی/ارتقا فقط با دستور صریح. (`npm ci` در محیط cloud قبلاً گیر کرده است.)

## Stack (از package.json)
React 19 · TypeScript 5.8 (non-strict) · Vite 6 · Tailwind 4 · react-router-dom 7 · react-hook-form · axios + fetch · vite-plugin-pwa · Neshan MapLibre · motion · lucide-react · Vazirmatn. state: Context/hooks؛ بدون React Query/Redux. بدون ESLint و بدون تست.

## دستورات
`npm ci` · `npm run dev` (پورت 3000؛ `/api` proxy) · `npm run build` · `npm run lint` (= `tsc --noEmit`) · تست: ندارد.
بررسی استاتیک بدون نصب: `tsc --noEmit -p . --strict false` (tsc سراسری)؛ خطای «Cannot find module» پکیج‌های نصب‌نشده را نادیده بگیرید.

## ساختار و محل تغییرات
- `src/App.tsx` روت‌ها (lazy + `ProtectedRoute`) · `src/pages/` صفحه · `src/components/` UI (+`home/`, `subscription/`, `GymMap/`)
- `src/services/` API · `src/hooks/` منطق داده · `src/types/` تایپ‌ها · `src/utils/jwt.ts` توکن · `src/config.ts` URL/env
- صفحه‌ی جدید: `pages/XPage.tsx` + `lazy` و `<Route>` (خصوصی در `ProtectedRoute`) در `App.tsx`.

## قراردادها
- **API:** برای کد جدید `services/apiClient.ts` (axios، refresh/401 خودکار). `api.ts` و fetch خام legacy هستند؛ اگر ناچار به fetch خام باشید توکن را از `getFreshAccessToken()` بگیرید. endpoint جدید نسازید/حدس نزنید. پاسخ DRF را normalize کنید (فیلد آرایه‌ای، `results`).
- **Auth:** refresh فقط از `utils/jwt.ts` (single-flight)؛ منقضی‌شدن با `emitAuthExpired()` → `/welcome`. توکن مستقیم از storage نخوانید.
- **UI:** متن فارسی، `dir="rtl"`، تم تیره (`#07070A`, accent `#FF6A00`)، موبایل‌اول؛ ارقام با `utils/formatting.ts`؛ هدف لمسی ≥ 44px؛ loading/empty/error را مدیریت کنید.
- **Env:** فقط `VITE_*`؛ مقدار `.env` را هرگز چاپ/کپی/commit نکنید (`.env` به‌اشتباه ردیابی شده — رفع در docs/PROJECT_STATUS).

## مستندات
[docs/PROJECT_ARCHITECTURE.md](docs/PROJECT_ARCHITECTURE.md) · [docs/DEVELOPMENT_GUIDE.md](docs/DEVELOPMENT_GUIDE.md) · [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) · [docs/FEATURES.md](docs/FEATURES.md) · [docs/USER_FLOWS.md](docs/USER_FLOWS.md) · [docs/INTEGRATION_CONTRACT.md](docs/INTEGRATION_CONTRACT.md)
