# فهرست قابلیت‌ها (Feature Inventory)

مبنا: کد منبع در HEAD این شاخه (بعد از audit). «Implemented» یعنی در **کد** پیاده شده؛ رفتار end-to-end با بک‌اند در این محیط **اجرا/تأیید نشده** است (نه build، نه اجرای اپ، نه دسترسی به API). برچسب‌ها: `Implemented` · `Partially Implemented` · `Needs Verification` · `Not Implemented`.

**هدف اپ:** اپلیکیشن موبایل‌محور کاربر برای کشف باشگاه‌های ورزشی، خرید اشتراک و دریافت «اعتبار/توکن ورود» به باشگاه. ماژول‌ها: احراز هویت، کشف باشگاه، اشتراک و پرداخت، اعتبار ورود، پروفایل، PWA.
مسیرها در `src/App.tsx`. جزئیات معماری: [PROJECT_ARCHITECTURE.md](PROJECT_ARCHITECTURE.md) · مسیر کاربر: [USER_FLOWS.md](USER_FLOWS.md).

| # | قابلیت | وضعیت |
|---|---|---|
| 1 | ثبت‌نام دو مرحله‌ای با کد پیامکی | Implemented (Needs Verification با بک‌اند) |
| 2 | ورود (رمز یا کد پیامکی) / خروج / ماندگاری نشست | Implemented (Needs Verification) |
| 3 | محافظت مسیرها و انقضای نشست | Implemented |
| 4 | صفحه‌ی خانه | Implemented |
| 5 | لیست باشگاه‌ها + جستجو + فیلتر | Implemented |
| 6 | نقشه‌ی باشگاه‌ها (Neshan) | Implemented (Needs Verification: نیاز به کلید/نقشه) |
| 7 | جزئیات باشگاه | Implemented |
| 8 | نظرات باشگاه | Partially Implemented / Needs Verification |
| 9 | پلن‌های اشتراک | Implemented |
| 10 | فعال‌سازی اشتراک (رایگان)؛ پرداخت پولی | Partially Implemented — پرداخت واقعی وجود ندارد |
| 11 | تاریخچه‌ی اشتراک | Implemented |
| 12 | اعتبار ورود (توکن) | Implemented (Needs Verification) |
| 13 | پروفایل | Implemented |
| 14 | PWA / آفلاین / نصب | Implemented (Needs Verification) |
| 15 | برنامه‌ی تمرینی، تمرین‌ها، تغذیه، پیگیری پیشرفت | **Not Implemented** |
| 16 | درگاه پرداخت آنلاین (ریدایرکت) | **Not Implemented** در کلاینت |
| 17 | فراموشی رمز عبور (کد پیامکی) | Implemented (Needs Verification) |
| 18 | تست خودکار | **Not Implemented** |

## ۱. ثبت‌نام (سه مرحله: موبایل → کد → تکمیل پروفایل؛ جزئیات در INTEGRATION_CONTRACT §۷)
- مسیر: `/register` · `RegisterPage`, `components/RegisterForm.tsx`, `components/auth/OtpVerifyPanel.tsx`, `services/authApi.ts`.
- مرحله ۱: شماره موبایل ایران (نرمال‌سازی `+98`/ارقام فارسی → `09…`) → `POST /accounts/otp/send/` `{phone_number, purpose:"register"}`. شماره ثبت‌شده = ۴۰۰ → پیام سرور + لینک «ورود به حساب کاربری».
- مرحله ۲: کد ۵رقمی (فقط عدد؛ ارقام فارسی پذیرفته) + جنسیت (اجباری) + نام کامل/نام کاربری/رمز (همه اختیاری؛ رمز ≥ ۸) → `POST /accounts/register/` `{phone_number, otp_code, gender, full_name?, username?, password?}` → ۲۰۱ `{tokens, user}` → ورود خودکار و `/home`. بدون رمز = ورود همیشه با کد پیامکی.
- شمارنده‌ها: اعتبار کد از `expires_in` (۱۲۰ث) و «ارسال مجدد» از `resend_after` (۶۰ث) پاسخ `otp/send/` (پیش‌فرض همین مقادیر اگر نیامد). بعد از ۵ تلاش اشتباه کد در UI قفل می‌شود و کد جدید لازم است.
- خطاها: ۴۲۹ «چند دقیقه بعد تلاش کنید» (+`Retry-After`)؛ ۴۰۰ با `otp_code` «کد نامعتبر یا منقضی شده»؛ ۴۰۰ با `phone_number` پیام سرور.
- محدودیت: در فاز فعلی بک‌اند کد ثابت `11111` است و پیامک ارسال نمی‌شود؛ فرانت چیزی hardcode نکرده. پاسخ‌های واقعی سرور در این محیط تأیید نشد.

## ۲. ورود / خروج / ماندگاری نشست / فراموشی رمز
- مسیر: `/login`, `/welcome`, `/forgot-password` · `LoginForm` (دو تب: «با رمز عبور» / «با کد پیامکی»), `ForgotPasswordForm`, `AuthContext`, `utils/jwt.ts`.
- ورود با رمز: `POST /accounts/login/` (تغییری نکرده؛ ۴۲۹ پیام مخصوص دارد). پس از خطا راهنمای «بدون رمز ثبت‌نام کرده‌اید؟ با کد پیامکی وارد شوید» نمایش داده می‌شود.
- ورود با کد: `POST /accounts/otp/send/` `{purpose:"login"}` → `POST /accounts/login/otp/` `{phone_number, otp_code, remember_me}` → `{tokens, user, is_staff_user}`.
- فراموشی رمز: `POST /accounts/password/forgot/` (همیشه ۲۰۰؛ UI هرگز نمی‌گوید شماره وجود ندارد) → `POST /accounts/password/reset/` `{phone_number, otp_code, new_password, confirm_password}` → پاک‌سازی توکن‌های ذخیره‌شده → `/login` با پیام موفقیت.
- «مرا به خاطر بسپار» → localStorage؛ وگرنه sessionStorage. بازیابی نشست هنگام mount، چک انقضا هر ۱۵ثانیه/focus. خروج: `POST /accounts/logout/`.
- محدودیت: logout با خطای شبکه فقط محلی پاک می‌کند.

## ۳. محافظت مسیرها
`ProtectedRoute` روی هر تغییر مسیر توکن را چک/refresh می‌کند؛ ناموفق → `/welcome` با `state.from` (پس از ورود به `from` بازگردانده **نمی‌شود**؛ مستقیم `/home`).

## ۴. صفحه‌ی خانه
- `/home` · `HomePage`: `Header`(سلام)، `HomeSearch`، `QuickActions`، `PromoSlider`(`GET /core/home-sliders/`)، `CategorySlider`، `NearbyGymsMap`(`GET /gym/nearby/` + موقعیت مرورگر)، `PopularGyms`، `MembershipHero`(اشتراک/اعتبار)، `PWAInstallButton`، `BottomNavigation`.

## ۵. لیست باشگاه‌ها
- `/gym/all` · `AllGymsPage`. `GET /gym/` یا `/gym/?access=mine`. جستجوی محلی با debounce (پارامتر `?q=`)، فیلتر همه / محبوب‌ترین / نزدیک‌ترین.
- بدون pagination سمت کلاینت.

## ۶. نقشه
- `/gym-map` · `GymMapPage`, `components/GymMap/GymMap.tsx`, `GymListView`. Neshan MapLibre (`VITE_NESHAN_API_KEY`)، `useUserLocation`, `useNearbyGyms` (`GET /gym/nearby/`). بدون کلید، نقشه بارگذاری نمی‌شود.
- هدر نقشه: عنوان، جستجوی نام/آدرس (سمت کلاینت روی نتایج نزدیک؛ نرمال‌سازی ی/ک و ارقام)، فیلتر «محبوب‌ها» (`is_popular`)، نمایش تعداد، پاک‌کردن فیلترها. تنها فیلترهای پشتیبانی‌شده‌ی داده‌اند؛ فیلتر قیمت/امتیاز/ورزش وجود ندارد.
- کلیک روی مارکر یا کارت لیست → منوی کشیدنی (bottom sheet: half/full، با درگ، ضربه یا ↑/↓) که **صفحه‌ی جزئیات باشگاه را داخل iframe** (`/gym/:id?embed=1`) نشان می‌دهد؛ هیچ پاپ‌آپ کارت روی نقشه نیست. دکمه‌ی بازگشت به لیست و باز کردن صفحه‌ی کامل. مارکر انتخاب‌شده برجسته و با کیبورد فوکوس‌پذیر است.
- نقشه تا کف صفحه کشیده می‌شود و منوی پایین به‌صورت شیشه‌ای (`BottomNavigation glass`) روی آن می‌افتد. دکمه‌ی متنی «موقعیت من» مجوز موقعیت را درخواست می‌کند (اگر مرورگر مسدود کرده باشد راهنمای فعال‌سازی نشان داده می‌شود). حالت‌ها: بارگذاری/خطای نقشه، بارگذاری/خطا/خالی/بدون‌نتیجه‌ی لیست، بارگذاری iframe.
- محدودیت: «امتیاز» نمایشی همان `popularity_score` است (نه امتیاز کاربران).
- حالت embed (`utils/embed.ts`): در iframe نوار پایین، بنر PWA و دکمه‌ی بازگشت صفحه‌ی جزئیات پنهان می‌شوند؛ انقضای نشست داخل iframe کل اپ را به `/welcome` می‌برد. اجرای واقعی iframe (احراز هویت مشترک storage، ارتفاع) تأیید نشده.

## ۷. جزئیات باشگاه
- `/gym/:gymId` · `GymDetailPage` (۷۴۰ خط). `GET /gym/{id}/`، `/gym/{id}/sports-access/`، `.../sport/{sid}/coaches/`، `.../schedule/` (`useGymAccess`). گالری، ورزش‌ها، مربی‌ها، امکانات، قیمت peak، شبکه‌های اجتماعی، اشتراک‌گذاری.

## ۸. نظرات باشگاه
- نمایش از `reviews` پاسخ جزئیات؛ ثبت با `POST /gym/{id}/reviews/` `{rating 1–5, comment}` (بک‌اند: `IsAuthenticated`؛ مسیر `/review/` وجود ندارد و حذف شد). از `services/api.ts` استفاده می‌کند (refresh/خطای شبکه یکسان). خطای ۴۰۰ پیام فیلد بک‌اند را نشان می‌دهد. وضعیت: Implemented.

## ۹. پلن‌های اشتراک
- `/subscriptions` · `Subscriptions`, `components/subscription/*`. `GET /subscriptions/plans/`, `GET /subscriptions/my/` (`useUserSubscription`، اشتراک stacked).
- **پرداخت آنلاین وجود ندارد.** پلن‌های پولی (`price > 0`) با دکمه‌ی غیرفعال «پرداخت آنلاین به‌زودی» و یادداشت توضیحی نشان داده می‌شوند؛ فقط پلن رایگان (`price === 0`) قابل فعال‌سازی است. نشان‌های ساختگی «پرطرفدار/بهترین ارزش» (که از ایندکس ساخته می‌شد) حذف شد. وضعیت: Partially Implemented.

## ۱۰. فعال‌سازی اشتراک (قبلاً «پرداخت و تخفیف»)
- `/subscriptions/payment` · `PaymentPage`. بک‌اند (`PurchaseSubscriptionView`) فقط `{plan_id, use_discount}` می‌خواند و اشتراک را **فوراً و بدون تأیید پرداخت** می‌سازد؛ درگاه و endpoint تأیید پرداخت وجود ندارد.
- رفتار فرانت: پلن پولی → «پرداخت آنلاین هنوز فعال نشده است» و هیچ درخواستی ارسال نمی‌شود؛ پلن رایگان → `POST {plan_id, use_discount:false}` سپس `GET /subscriptions/my/`؛ فقط اگر بک‌اند اشتراک فعال را تأیید کند «فعال شد» نمایش داده می‌شود، وگرنه «فعال‌سازی تأیید نشد». روش‌های پرداخت ساختگی (کارت/کیف پول/درگاه) و فیلدهای `payment_method`/`discount_amount` حذف شدند. بازگشت به مقصد قبلی (`state.from`) پس از موفقیت.
- وضعیت: Partially Implemented — خرید پولی **Not Implemented** (وابسته به بک‌اند).

## ۱۱. تاریخچه‌ی اشتراک
- `/subscriptions/history` · `SubscriptionHistoryPage`, `useSubscriptionHistory`. `GET /subscriptions/history/`, `/subscriptions/my/`; سرویس expire: `POST /subscriptions/expire/{id}/`.

## ۱۲. اعتبار ورود (توکن)
- `/gym-access/tokens` · `GymAccessTokenPage`، `tokenService`. `GET /subscriptions/my/`, `/subscriptions/subscriptions/me/gyms/`, `/tokens/my/active/`, `/tokens/my/`, `POST /tokens/request/`.
- بدون اشتراک فعال (۴۰۴ یا `is_active` غیرفعال، قاعده‌ی هم‌سان با `useUserSubscription`) → کارت «مشاهده پلن‌ها» (→ `/subscriptions`) و «بازگشت به خانه»؛ UI توکن نمایش داده نمی‌شود. خطای شبکه/سرور = وضعیت **نامشخص** (تلاش مجدد، نه «بدون اشتراک»)؛ ۴۰۱ = «نشست منقضی» با «ورود مجدد». خطاها با `TokenRequestError` (`cooldown`, `no_tokens`, `no_subscription`, ...). نمایش QR یا کد، شمارش معکوس، کپی.
- **ساختار توکن:** دکمه‌ی «دریافت کد اعتبار» → `POST /tokens/request/`؛ کد (`token_code`) درشت نمایش داده می‌شود (فرمت ۵رقمی را بک‌اند تعیین می‌کند؛ کلاینت کد نمی‌سازد). اعتبار هر کد ۱۵ دقیقه (از `seconds_remaining`/`valid_until` سرور) با شمارش معکوس؛ بعد از reload یا برگشت به صفحه از `GET /tokens/my/active/` دوباره نمایش داده می‌شود. تا تأیید باشگاه، تعداد اعتبار در کلاینت تغییر نمی‌کند (فقط مقدار سرور). هر ۱۵ثانیه برای تشخیص تأیید باشگاه به‌صورت بی‌صدا refresh می‌شود؛ پس از تأیید (`used_at`) تا ۴ ساعت دکمه غیرفعال با شمارش معکوس است (قاعده‌ی کلاینت = `used_at + 4h`؛ مرجع نهایی خطای `cooldown` سرور). تنها کارت وسط (کد) کادر دارد؛ خلاصه‌ی اشتراک و بخش‌های پایین بدون کادر هستند.
- کد با ارقام لاتین (نه فارسی) نمایش داده می‌شود. «کپی کد» فوری کپی می‌کند (بدون مودال؛ روی HTTP ساده با fallback `execCommand`). مودال QR بالای نوار پایین (`z-[80]`) است و اگر QR نباشد/لود نشود کد را نشان می‌دهد.
- محدودیت: قاعده‌ی ۴ساعته/۱۵دقیقه‌ای و فرمت ۵رقمی سمت سرور تأیید نشده است.
- محدودیت: `TokensPage` و `TokenCard` به هیچ مسیری وصل نیستند (کد مرده، جایگزین: `GymAccessTokenPage`).

## ۱۳. پروفایل
- `/profile` · `ProfilePage`. `GET/PUT /accounts/profile/` (FormData، آواتار، تاریخ تولد شمسی با `react-multi-date-picker`). خروج از حساب.

## ۱۴. PWA
- `vite-plugin-pwa` (autoUpdate)، `OfflineIndicator`, `OfflinePage`, `UpdatePrompt`, `AddToHomeScreen`, `PWAInstallButton`, `MobileOnlyGate` (دسکتاپ مسدود با override). اجرای واقعی service worker تأیید نشده.

## کامپوننت‌های موجود اما متصل‌نشده (dead / نامشخص)
در هیچ مسیر یا صفحه‌ای استفاده نمی‌شوند: `ProgressCard`, `HealthInsights`, `WorkoutBanner`, `ProgramCard`, `ActivityList`, `TrainersSection`, `GreetingSection`, `NearbyGyms`, `GymListCard`, `SportCoachesModal`, `SportDetailModal`, `TokenCard`, `home/HomeSection`, `home/QuickStats`, `subscription/SubscriptionPage`, `pages/TokensPage`, `data/gyms.ts`, `data/promo.ts`, `types/sportClasses.ts`. بنابراین «پیشرفت/برنامه‌ی تمرینی/آمار» **Not Implemented** است، حتی اگر نام کامپوننت وجود داشته باشد.
