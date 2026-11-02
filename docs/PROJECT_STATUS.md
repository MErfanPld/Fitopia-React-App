# وضعیت پروژه (Audit کامل — 2026-10-31)

لینک‌ها: [FEATURES.md](FEATURES.md) · [USER_FLOWS.md](USER_FLOWS.md) · [PROJECT_ARCHITECTURE.md](PROJECT_ARCHITECTURE.md)

## اعتبارسنجی انجام‌شده (صادقانه)
- `npm ci`: **گیر کرد** (بعد از دانلود در مرحله‌ی استخراج، بدون فعالیت ~۹ دقیقه)، kill شد؛ `node_modules` ناقص است. بنابراین **`npm run build` و `npm run lint` اجرا نشدند**.
- اجرا شد: `tsc --noEmit -p . --strict false` با tsc سراسری 6.0.2 (نه 5.8 پروژه). بعد از اصلاح‌ها، تنها خطاها «Cannot find module» برای پکیج‌های نصب‌نشده (`axios`, `react-multi-date-picker`, `react-date-object`) بودند. حالت `--strict` پیش‌فرض TS6 چند خطای null/any نشان می‌دهد (`ShaderBackground`, `GymDetailPage:227`, `main.tsx` بدون `@types/react-dom`) که پروژه‌ی non-strict را تحت تأثیر نمی‌گذارد؛ اصلاح نشد.
- `git diff --check`: پاک. تست: وجود ندارد.

## به‌روزرسانی بعدی (توکن + نقشه)
- `GymAccessTokenPage`: کارت بدون-اشتراک (قبلاً `noSubscription` ست می‌شد ولی رندر نمی‌شد و 404 خطای عمومی می‌داد)، تفکیک وضعیت نامشخص/۴۰۱.
- `GymMap`: جستجو/فیلتر، حالت‌های بارگذاری/خطا، پنل کناری دسکتاپ، فوکوس کیبورد، escape کردن HTML پاپ‌آپ (قبلاً داده‌ی API خام در `setHTML` تزریق می‌شد). همه فقط استاتیک بررسی شدند؛ اجرا در مرورگر انجام نشد.

## احراز هویت با کد پیامکی (به‌روزرسانی چهارم)
- ثبت‌نام دو مرحله‌ای، ورود با کد پیامکی، صفحه‌ی `/forgot-password`، ورودی کد ۵رقمی با شمارنده‌ها، قفل پس از ۵ تلاش، نگاشت ۴۲۹/۴۰۰، محدودیت آواتار ۲MB در پروفایل.
- پنل باشگاه‌دار/مربی/اسکن توکن (آیتم ۶ درخواست) **در این ریپو وجود ندارد** (فقط اپ کاربر) و تغییری نکرد.
- تأییدنشده: قرارداد واقعی بک‌اند (پیام‌های ۴۰۰، هدر `Retry-After`)، رندر UI در مرورگر.

## سازگاری با بک‌اند (به‌روزرسانی هفتم — بک‌اند `a050c2b`)
نتایج قدیمی (`fd06f46`) منسوخ شد: master بک‌اند اکنون route refresh، پرداخت امن، نظرات یکتا، رسانه‌ی خصوصی و حذف فیلدهای تسویه را دارد. ماتریس کامل قرارداد، ترتیب استقرار، env و مانع‌ها: **[INTEGRATION_CONTRACT.md](INTEGRATION_CONTRACT.md)**.
- تأییدشده با اجرا: ۱۸۷ تست بک‌اند روی SQLite و روی PostgreSQL 16 محلی (همه OK).
- فرانت: `authFetch` مشترک برای tokenService/gymService/پروفایل، `Idempotency-Key` برای فعال‌سازی، پیام‌های ۴۰۹/۴۲۹/۵۰۳، refresh آواتار امضاشده، logout با refresh قبل از blacklist.
- مانع‌ها: migrationها (`accounts.0001`, `gym.0013`, `subscriptions.0002`) و `SMS_BACKEND` واقعی روی سرور؛ درگاه پرداخت وجود ندارد.

## ممیزی مسیر کاربر واقعی (به‌روزرسانی پنجم)
- افزوده: `ErrorBoundary`، `utils/returnTo.ts` (بازگشت به مقصد پس از ورود/ثبت‌نام و پس از پرداخت)، سیاست یکتای ۴۰۱ در `services/api.ts` (حذف نشت متن `TOKEN_REFRESHED`)، مخفی‌کردن بنر نصب روی فرم‌های ورود/ثبت‌نام/فراموشی، رفع خطای کهنه‌ی «تکرار رمز»، حذف هدر تکراری صفحه‌ی جزئیات داخل iframe نقشه.
- اعتبارسنجی: tsc استاتیک؛ build تولید با shim برای ۳ پکیج نصب‌نشده؛ ۸۸ بررسی مرورگر روی API **شبیه‌سازی‌شده** (۸۴ پاس؛ ۴ مورد باقی‌مانده نویز console یا ایراد تست، نه نقص اپ).
- باقی‌مانده: `gymService`/`tokenService`/`useGymAPI`/`GymDetailPage` (fetch خام) هنوز روی ۴۰۱ وسط‌راه retry نمی‌کنند؛ chunk مشترک نقشه (~۱.۲MB) در `/home` بارگذاری می‌شود.

## ساختار توکن + نقشه (به‌روزرسانی سوم)
- `GymAccessTokenPage`: کد درشت، شمارش معکوس، cooldown ۴ساعته، polling بی‌صدا، حذف باز شدن خودکار QR؛ باگ: توکن بدون `is_valid` در payload هرگز نشان داده نمی‌شد (اصلاح شد).
- نقشه: sheet کشیدنی + iframe جزئیات، حذف پاپ‌آپ کارت، «موقعیت من»، نقشه تمام‌صفحه با nav شیشه‌ای. فقط استاتیک بررسی شد؛ **رفتار iframe، درگ لمسی و backdrop-filter در مرورگر تأیید نشده**.
- فرض‌های تأییدنشده با بک‌اند: ۵رقمی بودن کد، اعتبار ۱۵دقیقه، شروع cooldown از `used_at`.

## اصلاح‌های این audit
| شدت | مشکل | اصلاح | فایل |
|---|---|---|---|
| بالا | درخواست اعتبار: پاسخ `{token,status}` به‌جای Token استفاده می‌شد (`valid_until`/QR خراب) و cooldown با درخواست جایگزین پنهان می‌شد | استفاده از `.token`؛ خطاهای دامنه‌ای (`TokenRequestError.code`) بازپرتاب می‌شوند؛ نوع Token مشترک؛ QR خالی → نمایش کد | `pages/GymAccessTokenPage.tsx` |
| بالا | ثبت‌نام بدون refresh، مقدار جعلی `fallback_refresh_token` ذخیره می‌کرد | مقدار خالی | `components/RegisterForm.tsx` |
| بالا | race در refresh (۴۰۱های هم‌زمان، ProtectedRoute، AuthContext) و refresh سه‌باره‌ی تکراری | refresh single-flight مشترک؛ توقف روی ۴۰۰/۴۰۱ | `utils/jwt.ts`, `services/apiClient.ts`, `services/api.ts` |
| بالا | `tokenService`/`gymService`/ثبت نظر توکن را خام و فقط از (بخشی از) storage می‌خواندند؛ بدون refresh و بدون پشتیبانی sessionStorage | `getFreshAccessToken()` | `services/tokenService.ts`, `services/gymService.ts`, `pages/GymDetailPage.tsx` |
| متوسط | ثبت نظر ناموفق، نظر را محلی با پیام موفقیت اضافه می‌کرد | toast خطا، بدون افزودن | `pages/GymDetailPage.tsx` |
| متوسط | فایل‌های Leaflet مرده (پکیج‌های نصب‌نشده) → `tsc` می‌شکست | حذف | `components/GymMap/*` |
| متوسط | `circle-radius` با `{stops}` (خطای نوع، deprecated) | عبارت `interpolate` معادل | `components/GymMap/GymMap.tsx` |
| پایین | `authService.ts` مرده/متناقض؛ `.bak` و `hiiiiiiiiiii.txt`؛ تایپ `HeadersInit`؛ توضیح گمراه‌کننده‌ی nginx در `.env.docker.example` | حذف/اصلاح | مربوطه |

همه‌ی اصلاح‌ها **فقط با بررسی استاتیک** تأیید شده‌اند؛ اجرا در مرورگر/بک‌اند انجام نشده.

## مشکلات باقی‌مانده (به ترتیب)
1. **امنیتی/پیکربندی:** `.env` و `.env.example` در git ردیابی می‌شوند و کلید Neshan دارند. حذف از ردیابی تاریخچه را پاک نمی‌کند؛ نیاز به rotate/محدودسازی کلید توسط مالک (انجام نشد).
2. HTTP سه‌لایه و localStorage با ۸ کلید؛ توکن‌ها در معرض XSS.
3. پرداخت: بدون ریدایرکت درگاه؛ نامشخص که خرید واقعی است یا فقط ثبت (Needs Verification با بک‌اند)؛ تخفیف از کلاینت.
4. ~~URL ثبت نظر حدسی~~ — با کد بک‌اند تأیید شد: فقط `/gym/{id}/reviews/`. پاسخ عمومی نظرات `user` ندارد ⇒ فرانت نمی‌داند نظر کدام «مال من» است (ویرایش/حذف بک‌اند آماده، UI ندارد؛ نیاز به `is_mine`).
5. بدون تست، بدون ESLint، بدون CI، بدون error boundary، `tsconfig` غیر strict.
6. کد متصل‌نشده‌ی فراوان (فهرست در FEATURES.md)؛ حذف نشد چون تصمیم محصولی است.
7. Docker: `Dockerfile` از `npm install` استفاده می‌کند (نه `npm ci`)؛ `docker-entrypoint.sh` استفاده نمی‌شود و به upstream/قالب نادرستی اشاره دارد؛ نشانی پیش‌فرض API بدون TLS.
8. وابستگی‌های بی‌مصرف: `express`, `@google/genai`, `dotenv`, `react-multi`, `tsx`, `esbuild`, `@types/express` (تغییر package.json انجام نشد). `@types/react-dom` در devDependencies نیست.
9. دسترسی‌پذیری: `user-scalable=no`؛ پوشش `aria-` ناقص. logout با خطای شبکه سمت سرور باطل نمی‌شود.
10. پس از ورود مجدد، به `state.from` بازگردانده نمی‌شود.

## تست
صفر. جریان‌های اولویت‌دار برای تست: `utils/jwt.ts` (single-flight)، `tokenService.parseError`، `ProtectedRoute`، login/purchase.
