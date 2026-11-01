# جریان‌های کاربر (بر اساس کد)

همه‌ی مسیرها از `src/App.tsx`. وضعیت اجرا/بک‌اند تأیید نشده؛ جزئیات فیچرها: [FEATURES.md](FEATURES.md).

## ۱. ورود اول و ناوبری
ورودی: `/` یا هر مسیر ناشناخته → `*` → `/home`. کاربر بدون نشست توسط `ProtectedRoute` به `/welcome` می‌رود. `/welcome` شامل لینک ورود/ثبت‌نام است و اگر کاربر لاگین باشد خودکار به `/home` می‌رود. ناوبری اصلی `BottomNavigation`: خانه، باشگاه‌ها، اعتبار، نقشه، پروفایل. روی دسکتاپ `MobileOnlyGate` اپ را مسدود می‌کند.

## ۲. ثبت‌نام، ورود و فراموشی رمز
```mermaid
flowchart TD
  W["/welcome"] --> L["/login"]
  W --> R["/register"]
  R -->|"POST otp/send {purpose: register}"| R1{شماره آزاد؟}
  R1 -- "۴۰۰ (ثبت‌شده)" --> LK["پیام + لینک ورود"]
  R1 -- بله --> R2["کد ۵رقمی + جنسیت (+ اختیاری: نام، نام کاربری، رمز)"]
  R2 -->|POST register| RS{۲۰۱ tokens?}
  RS -- بله --> H["/home"]
  R2 -. کد اشتباه ×۵ .-> LOCK[قفل؛ کد جدید]
  L -->|تب رمز: POST login| LS{tokens؟}
  LS -- بله --> H
  LS -- خطا --> HINT["پیام + راهنمای ورود با کد"]
  L -->|تب کد: otp/send login ← login/otp| H
  L -->|فراموشی رمز| F["/forgot-password"]
  F -->|"password/forgot (همیشه ۲۰۰)"| F2[کد + رمز جدید]
  F2 -->|password/reset| L
```
قواعد مشترک کد پیامکی: ورودی فقط عدد (فارسی هم)؛ اعتبار از `expires_in` و ارسال مجدد از `resend_after`؛ ۵ تلاش اشتباه ⇒ قفل؛ ۴۲۹ ⇒ «چند دقیقه بعد تلاش کنید». پس از تغییر رمز توکن‌های محلی پاک می‌شوند. فعلاً کد ثابت `11111` است (بک‌اند، بدون پیامک).
مسیر خطا: خطای شبکه → «ارتباط با سرور برقرار نشد».

## ۳. ماندگاری نشست و خروج
`AuthContext` در mount توکن را از storage می‌خواند؛ اگر access منقضی بود با refresh تمدید می‌کند، وگرنه پاک‌سازی. هر ۱۵ثانیه و روی focus انقضا چک می‌شود. خروج (پروفایل): `POST /accounts/logout/` سپس پاک‌سازی محلی. رویداد `fitopia:auth-expired` → پاک‌سازی + reload به `/welcome`.

## ۴. دسترسی به صفحه‌ی محافظت‌شده
```mermaid
flowchart TD
  A[ورود به مسیر محافظت‌شده] --> B{access معتبر؟}
  B -- بله --> OK[نمایش صفحه]
  B -- خیر --> C{refresh موجود؟}
  C -- بله --> D[refresh واحد/single-flight]
  D -- موفق --> OK
  D -- ناموفق --> X["/welcome"]
  C -- خیر --> X
```
گپ: پس از ورود مجدد به `state.from` برنگردانده نمی‌شود.

## ۵. کشف باشگاه
- خانه: جستجو (`HomeSearch`)، دسته‌ها، نقشه‌ی نزدیک (`GET /gym/nearby/` با مجوز موقعیت مرورگر)، محبوب‌ها.
- `/gym/all`: `GET /gym/` (یا `?access=mine`)، جستجو با debounce، فیلتر همه/محبوب/نزدیک؛ خطا → دکمه‌ی تلاش مجدد.
- `/gym-map`: نقشه‌ی تمام‌صفحه‌ی Neshan با منوی پایین شیشه‌ای؛ جستجو (نام/آدرس) و فیلتر «محبوب‌ها» نقشه و لیست را فیلتر می‌کنند. کلیک روی مارکر یا کارت لیست → منوی کشیدنی با صفحه‌ی جزئیات باشگاه در iframe (بدون پاپ‌آپ)؛ دکمه‌ی بازگشت لیست، یا باز کردن صفحه‌ی کامل `/gym/:id`. دکمه‌ی «موقعیت من» مجوز موقعیت را می‌گیرد (رد/مسدود → راهنمای تنظیمات مرورگر؛ نقشه روی تهران تقریبی).
گپ: عدم مجوز موقعیت/نبود کلید نقشه رفتار نمایشی دارد (جزئیات در `useUserLocation` — تأیید اجرایی نشده).

## ۶. جزئیات باشگاه و نظرات
`/gym/:id` → `GET /gym/{id}/`؛ خطا → «تلاش مجدد». ثبت نظر: `POST /gym/{id}/reviews/` سپس `/review/` در صورت شکست. نتیجه‌ها: موفق → نظر به لیست اضافه + toast؛ ۴۰۱ → toast و `fitopia:auth-expired`؛ شکست دیگر → toast خطا (بدون افزودن نظر). گپ: URL درست API تأیید نشده.

## ۷. اشتراک، تخفیف و پرداخت
```mermaid
flowchart TD
  S["/subscriptions"] -->|GET plans, my| P[انتخاب پلن]
  P --> M[ConfirmModal]
  M -->|navigate state.plan| PAY["/subscriptions/payment"]
  PAY -->|GET my-discount| D{استفاده از تخفیف؟}
  D --> B[POST /subscriptions/purchase/]
  B -- موفق --> HI["/subscriptions/history (۱.۸ثانیه)"]
  B -- خطا --> ER[پیام خطا + تلاش مجدد]
  PAY -. بدون state.plan .-> S
```
گپ‌ها: ریدایرکت درگاه و صفحه‌ی نتیجه‌ی پرداخت (بازگشت از بانک) وجود ندارد؛ لغو توسط کاربر فقط بازگشت به صفحه‌ی قبل است.

## ۸. تاریخچه‌ی اشتراک و پروفایل
`/subscriptions/history`: `GET /subscriptions/history/`. `/profile`: `GET/PUT /accounts/profile/` (FormData)؛ پیام موفقیت/خطا زیر فرم؛ تغییر نام نمایشی در `AuthContext` به‌روز می‌شود.

## ۹. درخواست اعتبار و cooldown
```mermaid
flowchart TD
  T["/gym-access/tokens"] -->|GET /subscriptions/my/| A{اشتراک فعال؟}
  A -- خیر/۴۰۴ --> S["کارت: مشاهده پلن‌ها → /subscriptions · بازگشت به خانه"]
  T -. خطای شبکه/سرور .-> U["وضعیت نامشخص: تلاش مجدد (نه بدون اشتراک)"]
  T -. ۴۰۱ .-> X2["نشست منقضی: ورود مجدد"]
  A -- بله --> L[GET tokens/my/active سپس tokens/my]
  L --> Q{توکن فعال دارد؟}
  Q -- بله --> V[نمایش QR/کد + شمارش معکوس]
  Q -- خیر --> RQ[POST /tokens/request/]
  RQ -- موفق --> V
  RQ -- cooldown/no_tokens/no_subscription --> E[پیام خطای دامنه‌ای]
```
نکته‌ی audit: درخواست اعتبار قبلاً پاسخ `{token,status}` را مستقیم به‌عنوان Token استفاده می‌کرد و خطای cooldown را با درخواست جایگزین پنهان می‌کرد؛ اصلاح شد (تأیید فقط استاتیک).

رفتار توکن: کد درشت + شمارش معکوس ۱۵دقیقه؛ reload یا خروج/بازگشت → همان کد از `/tokens/my/active/`؛ تا تأیید باشگاه موجودی ثابت؛ پس از تأیید ۴ ساعت cooldown (شمارش معکوس، دکمه غیرفعال).

## ۱۰. خطا، انقضای نشست و بازیابی
- ۴۰۱ در `apiClient`: یک‌بار refresh و retry؛ در غیر این صورت `fitopia:auth-expired` → `/welcome`.
- `tokenService`/`gymService`: توکن تازه از `getFreshAccessToken()`.
- آفلاین: `OfflineIndicator` و `/offline`. به‌روزرسانی PWA: `UpdatePrompt`.
- گپ: کل اپ error boundary ندارد؛ خطای رندر = صفحه‌ی سفید.
