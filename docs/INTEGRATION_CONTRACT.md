# قرارداد فرانت ⇄ بک‌اند، موانع و ترتیب استقرار

مبنا: فرانت `main` + تغییرات commit‌نشده‌ی این مرحله؛ بک‌اند `MErfanPld/Fitopia-API` شاخه‌ی `master` کامیت **`a050c2b`** (کلون محلی، ۲۰۲۶-۱۱-۰۱). «اجرا شده» یعنی در همین محیط اجرا شده؛ **هیچ تأییدی روی production وجود ندارد**.

## ۱. ماتریس قرارداد

| حوزه | فرانت (فایل) | بک‌اند (واقعی در a050c2b) | وضعیت |
|---|---|---|---|
| Refresh | `utils/jwt.ts`: `POST /accounts/token/refresh/` `{refresh}` → `{access}`؛ بدون مسیر جایگزین | `accounts/urls.py` → `TokenRefreshThrottledView` (simplejwt 5.5.1، throttle `auth_refresh` ۱۲۰/ساعت/IP، `ROTATE_REFRESH_TOKENS=False`)؛ ۴۰۱ `{detail, code:"token_not_valid"}` برای نامعتبر/منقضی/blacklist/کاربر غیرفعال | ✅ هماهنگ (در `fd06f46` نبود؛ در `a050c2b` اضافه شد) |
| کلید ذخیره‌ی توکن | access: `access`, `fitopia_auth_token`, `fitopia_access_token`؛ refresh: `refresh`, `fitopia_refresh_token` (همه‌ی کلیدها هم‌زمان نوشته می‌شوند). **`fitopia_refresh` وجود ندارد** | — (بک‌اند ذخیره نمی‌کند) | ⚠️ افزونگی عمدی برای سازگاری با اپ‌های دیگر؛ پاک‌سازی بعد از بررسی آن اپ‌ها |
| ورود با رمز | `POST /accounts/login/` | ۲۰۰ `{tokens:{access,refresh,…}, user, is_staff_user}`؛ رمز غلط ⇒ **۴۰۱ `{error}`**؛ غیرفعال ⇒ ۴۰۳ | ✅ (۴۰۱ برنامه‌ای refresh نمی‌شود) |
| OTP | `otp/send` `{phone_number, purpose}` → `{detail, code_length, expires_in, resend_after}`؛ `register`, `login/otp`, `password/forgot`, `password/reset` | همین؛ خطای کد ⇒ ۴۰۰ `{otp_code}`؛ throttle ⇒ ۴۲۹؛ **بدون SMS واقعی ⇒ ۵۰۳** | ✅ فرانت ۵۰۳ را پیام عمومی نشان می‌دهد |
| endpointهای auth با توکن کهنه | هرگز Bearer نمی‌فرستد | `authentication_classes=[]` روی auth + `OptionalJWTAuthentication` روی لیست/sports-access | ✅ دو لایه |
| خرید اشتراک | فقط پلن `price===0` فعال می‌شود؛ `{plan_id, use_discount:false}` + `Idempotency-Key`؛ موفقیت فقط پس از تأیید `GET /subscriptions/my/` | رایگان ⇒ ۲۰۱ (یک‌بار برای هر کاربر؛ ۴۰۹ `free_plan_already_used`)؛ پولی ⇒ **۵۰۳ `payment_unavailable` بدون ساخت اشتراک**؛ درگاه فقط با `PAYMENT_PROVIDER`+`PROVIDERS` | ✅ پولی غیرفعال؛ ❌ درگاه واقعی وجود ندارد |
| فیلدهای عمومی باشگاه | هیچ وابستگی به `agreed_visit_price`, `off_peak_percent`, `settlement_price_now`, `coaches[].user` | `GymSerializer`: `exclude=(agreed_visit_price, off_peak_percent)`؛ `settlement_price_now` حذف؛ مربی/نظر: `exclude=("user",)` | ✅ |
| نظرات | `POST /gym/{id}/reviews/` `{rating, comment}`؛ ۴۰۰/۴۰۹/۴۲۹ پیام فارسی | احراز هویت لازم، یکتا (gym,user)، ۲۰/روز، `PATCH|DELETE /reviews/{pk}/` فقط مالک | ✅؛ ⚠️ پاسخ عمومی `is_mine` ندارد |
| رسانه‌ی خصوصی | `mediaUrl()` + refresh آواتار با `onError` | URL امضاشده ۱ ساعته `/api/media/private/…?s=` | ✅ آواتار؛ ⚠️ سایر تصاویر عمومی‌اند |
| صفحه‌بندی | درخواست بدون `page` ⇒ آرایه | opt-in `?page=` | ✅ |
| `GET /gym/search/` | حذف شد (نه فراخوانی داشت نه route) | وجود ندارد | ✅ |

## ۲. مغایرت‌های تأییدشده و ریشه
1. **ادعای «refresh در master نیست»** در `fd06f46` درست بود؛ در `a050c2b` رفع شده ⇒ ممیزی قدیمی منسوخ بود.
2. فرانت مسیرهای حدسی refresh و `/gym/{id}/review/` و `/gym/search/` داشت ⇒ حذف شد.
3. فرانت `payment_method`/`discount_amount` می‌فرستاد (بک‌اند نمی‌خواند) و موفقیت را فقط با ۲۰۱ نشان می‌داد ⇒ بازنویسی.
4. ۵۰۰ روی `otp/send` در سرور: `accounts.0001_initial` (جدول `PhoneOTP`) روی دیتابیس اجرا نشده بود (`showmigrations`: `[ ]`). `accounts/0001` در کامیت `a541136` فقط همین مدل را می‌سازد ⇒ **`migrate` معمولی کافی است؛ fake لازم نیست**.
5. لاگ شیء خطای axios هدر `Authorization` را چاپ می‌کرد ⇒ `utils/logError.ts`.

## ۳. migrationها و env لازم (قبل از فعال‌سازی ثبت‌نام)
**Migrationهای اجرانشده روی سرور (حداقل):** `accounts.0001_initial` (PhoneOTP)، `gym.0013_gymreview_user_unique` (ستون nullable + constraint شرطی، غیرمخرب)، `subscriptions.0002_payment_transaction`. `makemigrations --check` ⇒ بدون drift.
**env بک‌اند:** `DJANGO_DEBUG=false`, `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS` (**باید `api.fitopia-app.com` را شامل شود**)، `CORS_ALLOWED_ORIGINS` (**باید `https://my.fitopia-app.com` را شامل شود**؛ پیش‌فرض کد ندارد)، `CSRF_TRUSTED_ORIGINS`، `DJANGO_HTTPS=true` پس از TLS، `SECURE_HSTS_SECONDS` (فقط پس از اطمینان)، `SECURE_SSL_REDIRECT`، `SMS_BACKEND=<تابع ارسال واقعی fn(phone,message)>` (**بدون آن ۵۰۳**)، `PAYMENT_PROVIDER` (خالی = پولی غیرفعال)، `JWT_ACCESS_MINUTES`/`JWT_REFRESH_DAYS`، `THROTTLE_*`، `PRIVATE_MEDIA_URL_TTL`. `OTP_DEV_FIXED_CODE` را در production **ست نکنید** (راه‌اندازی خطا می‌دهد). برای تست قبل از اتصال SMS: `OTP_TEST_PHONES=<شماره‌های آزمایشی>` + `OTP_TEST_CODE=11111` (فقط همان شماره‌ها؛ ادمین/کارمند مشمول نمی‌شوند؛ پس از اتصال SMS حذف شود).
**env فرانت (build-time):** `VITE_API_BASE_URL=https://api.fitopia-app.com/api` (در `.env.local` سرور، نه `.env` ردیابی‌شده)، `VITE_NESHAN_API_KEY`.

## ۴. موانع production
1. درگاه پرداخت واقعی (provider + merchant + تأیید سرور‌به‌سرور) وجود ندارد ⇒ اشتراک پولی غیرفعال.
2. سرویس پیامک واقعی وجود ندارد ⇒ ثبت‌نام/ورود پیامکی/فراموشی رمز ۵۰۳.
3. اجرای migrationها روی سرور و بازسازی nginx با قاعده‌ی 404 برای مسیرهای خصوصی `/media/uploads/(user/avatar|coach|gym/customers)/` (در `docker/nginx.conf` ریپو هست؛ روی سرور تأیید نشده).
4. کران‌ها: `expire_gym_tokens` (هر ۱۰ دقیقه) و `expire_subscriptions` (روزانه) روی سرور تنظیم نشده‌اند.
5. اسرار: `.env` و `.env.example` فرانت در git با کلید Neshan ⇒ rotate/محدودسازی دامنه؛ بک‌اند: کلید TLS محلی mkcert (`localhost+2-key.pem`) در تاریخچه (کامیت `c47a008`، حذف‌شده در `c692ae4`) ⇒ فقط localhost، ولی بازتولید شود. **هیچ credential rotate نشده است.**
6. هدرهای امنیتی `nginx.conf` فرانت (CSP/X-Frame-Options/HSTS) تعریف نشده‌اند.

## ۵. ترتیب استقرار
1. بکاپ دیتابیس → دریافت `a050c2b` (یا جدیدتر) → تنظیم env بالا (بدون `OTP_DEV_FIXED_CODE`) → `python manage.py migrate` → `collectstatic` → restart.
2. nginx بک‌اند: قاعده‌ی رسانه‌ی خصوصی (+ اختیاری `X-Accel-Redirect`) → reload.
3. `curl -X POST https://api.fitopia-app.com/api/accounts/token/refresh/ -d '{"refresh":"x"}'` باید ۴۰۱ `token_not_valid` بدهد (نه ۴۰۴).
4. وصل‌کردن SMS واقعی ⇒ سپس تست `otp/send` (انتظار ۲۰۰ با `expires_in`/`resend_after`).
5. cronها (`docs/HARDENING_AND_DEPLOYMENT.md` بک‌اند).
6. فرانت: `.env.local` با `VITE_API_BASE_URL` → `git pull` → `npm run build` → انتشار `dist/` و پاک‌کردن cache سرویس‌ورکر.
7. فقط پس از اتصال و تست درگاه: فعال‌سازی پرداخت در فرانت (ساخت UI پرداخت جدید مبتنی بر `redirect_url`/`payments/<id>/`؛ الان وجود ندارد).

## ۶. ریسک‌های باقی‌مانده
- `is_mine` در نظرات نیست؛ throttle refresh بر IP است (پشت NAT مشترک).
- رسانه‌ی عمومی (`gyms/*`) برای هر کسی با URL قابل خواندن است (طراحی‌شده).
- `PRIVATE_MEDIA_URL_TTL` یک ساعت؛ صفحه‌ی بازِ بیش از یک ساعت تصاویر خصوصی را قبل از reload از دست می‌دهد (فقط آواتار پروفایل refresh می‌شود).
- fetch خام عمومی (`useGymAPI`, `loadGym`) عمداً Authorization ندارد؛ اگر روزی endpointشان خصوصی شود باید به `authFetch` بروند.
- تاریخ تولد (`react-multi-date-picker`)، رندر واقعی نقشه (تایل‌های Neshan) و service worker با build واقعی تست نشده‌اند.

## ۷. افزوده‌های جدید (ثبت‌نام ۳ مرحله‌ای، پرداخت واقعی، realtime، تاریخچه)
مبنا بک‌اند: `Fitopia-API` master (شامل `full_name` اجباری، `GET /gym/?plan=|access=mine`، پرداخت `expires_at`، اپ `realtime`). هیچ‌یک روی production تأیید نشده است.

| حوزه | فرانت | قرارداد بک‌اند | وضعیت |
|---|---|---|---|
| ثبت‌نام | `/register` (موبایل→کد 5رقمی+شرایط) → `/register/profile` (نام*، جنسیت*، تاریخ تولد، تصویر) | `POST /accounts/register/` همه‌ی `phone_number, otp_code, full_name, gender` را **یک‌جا** می‌گیرد و OTP را همان‌جا تأیید می‌کند (endpoint «فقط تأیید OTP» وجود ندارد). `birth_date` و `avatar` فقط با `PATCH /accounts/profile/` (multipart) | OTP تا مرحله‌ی پروفایل فقط در حافظه می‌ماند (انقضا ≈۲ دقیقه)؛ رفرش در مرحله‌ی پروفایل → شروع از `/register`. پیشنهاد بک‌اند: endpoint تأیید OTP که توکن موقت بدهد |
| کاربر ناقص | `ProtectedRoute` → `/complete-profile` اگر `userData.full_name` خالی باشد | `PATCH /accounts/profile/` | ✅ |
| تاریخ تولد | `utils/birthDate.ts`: picker جلالی ⇄ ISO میلادی (قبلاً رشته‌ی جلالی ارسال می‌شد) | `birth_date` DateField میلادی | ✅ |
| پلن | `/subscriptions/:planId` · `GET /subscriptions/plans/<id>/` · `GET /gym/?plan=<id>` | — | ✅ |
| پرداخت | خرید → `202 {payment_id, redirect_url}` → رفتن به درگاه → `/subscriptions/payment/result?payment_id=` | نتیجه فقط از `GET /subscriptions/payments/<id>/` (`pending|paid|failed|expired`)؛ پارامترهای بازگشت (`status`, …) **نادیده** | ❌ درگاه واقعی/sandbox تست نشده (merchant لازم است). برای کار کردن: `PAYMENT_RESULT_REDIRECT_URL=https://<app>/subscriptions/payment/result` در بک‌اند |
| اعتبار پس از پرداخت | `/gym-access/tokens` با داده‌ی تازه‌ی `GET /subscriptions/my/` | — | ✅ |
| Realtime | `POST /realtime/ticket/` → `wss://<api-host>/ws/user/?ticket=`؛ رویدادها → refetch؛ بدون سوکت، polling ۱۵ثانیه فقط با توکن فعال + refetch هنگام بازگشت به foreground | `docs/REALTIME.md` در API | ❌ روی سرور فعال نیست (daphne/Nginx `/ws/`/Redis) |
| نقشه‌ی فیلترشده | `/gym-map?plan=<id>` و `/gym-map?access=mine` | `GET /gym/?plan=` / `?access=mine` | ✅ |
| رشته‌ها | برنامه‌ی کلاس و جنسیت **هر رشته** از `GET /gym/<id>/sport/<sid>/schedule/` (`gender_restriction: all|male|female`) | `sports-access` فقط `has_access` و `subscription` می‌دهد | «ظرفیت/availability جلسه» و «مربی هر جلسه» در API نیست → نمایش داده نمی‌شود |
| تاریخچه | `/gym-access/history` فقط `status==="used"` | وضعیت‌های بک‌اند: `active|used|expired` (rejected/cancelled وجود ندارد) | ✅ |

## ۸. به‌روزرسانی دوم (ثبت‌نام/پرداخت آزمایشی/اطلاعات رشته)
- **ثبت‌نام:** `POST /accounts/register/` اکنون `birth_date` (میلادی، اجباری) را هم می‌گیرد؛ آواتار با `PATCH /accounts/profile/`. `GET /accounts/profile/` فیلد `profile_complete` دارد؛ `ProtectedRoute` کاربر ناقص را به `/complete-profile` می‌برد. **ثبت‌نام بدون کد پیاده نشد:** معماری فعلی ورود فقط «رمز» (برای حساب‌هایی که قبلاً با OTP ساخته شده‌اند) یا «OTP» دارد؛ حساب بدون تأیید شماره امکان تصاحب شمارهٔ دیگران را می‌دهد و بدون مدل `phone_verified` و محدودیت‌های جدا امن نیست.
- **آواتار هدر:** `ProfileContext` (یک درخواست) → هدر؛ `onError` یک‌بار refetch (URL امضاشده) سپس آیکن.
- **پرداخت آزمایشی:** بک‌اند `PAYMENT_MODE=test` ⇒ خرید پولی ⇒ `202 {is_test:true, redirect_url:"/subscriptions/payment/test?payment_id="}` ⇒ صفحهٔ `/subscriptions/payment/test` فقط `POST /subscriptions/payments/<id>/test-complete/` را صدا می‌زند؛ تصمیم و فعال‌سازی با بک‌اند است. نتیجه همچنان از `GET payments/<id>/`.
- **اطلاعات رشته:** `GET /gym/<id>/sports-access/` ⇒ `credits_per_session`, `credits`, `access_reason`, `gym_plans`؛ CTA به `/subscriptions?gym=<id>` (`GET /subscriptions/plans/?gym=`).
- **مسیریابی نشان:** `utils/neshanLinks.ts` (الگوها از سورس رسمی Neshan-MCP، روی دستگاه تأیید نشده).
