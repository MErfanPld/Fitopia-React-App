# فهرست قابلیت‌ها (Feature Inventory)

مبنا: کد منبع در HEAD این شاخه (بعد از audit). «Implemented» یعنی در **کد** پیاده شده؛ رفتار end-to-end با بک‌اند در این محیط **اجرا/تأیید نشده** است (نه build، نه اجرای اپ، نه دسترسی به API). برچسب‌ها: `Implemented` · `Partially Implemented` · `Needs Verification` · `Not Implemented`.

**هدف اپ:** اپلیکیشن موبایل‌محور کاربر برای کشف باشگاه‌های ورزشی، خرید اشتراک و دریافت «اعتبار/توکن ورود» به باشگاه. ماژول‌ها: احراز هویت، کشف باشگاه، اشتراک و پرداخت، اعتبار ورود، پروفایل، PWA.
مسیرها در `src/App.tsx`. جزئیات معماری: [PROJECT_ARCHITECTURE.md](PROJECT_ARCHITECTURE.md) · مسیر کاربر: [USER_FLOWS.md](USER_FLOWS.md).

| # | قابلیت | وضعیت |
|---|---|---|
| 1 | ثبت‌نام | Implemented (Needs Verification: شکل پاسخ سرور) |
| 2 | ورود / خروج / ماندگاری نشست | Implemented |
| 3 | محافظت مسیرها و انقضای نشست | Implemented |
| 4 | صفحه‌ی خانه | Implemented |
| 5 | لیست باشگاه‌ها + جستجو + فیلتر | Implemented |
| 6 | نقشه‌ی باشگاه‌ها (Neshan) | Implemented (Needs Verification: نیاز به کلید/نقشه) |
| 7 | جزئیات باشگاه | Implemented |
| 8 | نظرات باشگاه | Partially Implemented / Needs Verification |
| 9 | پلن‌های اشتراک | Implemented |
| 10 | پرداخت اشتراک و تخفیف | Partially Implemented / Needs Verification |
| 11 | تاریخچه‌ی اشتراک | Implemented |
| 12 | اعتبار ورود (توکن) | Implemented (Needs Verification) |
| 13 | پروفایل | Implemented |
| 14 | PWA / آفلاین / نصب | Implemented (Needs Verification) |
| 15 | برنامه‌ی تمرینی، تمرین‌ها، تغذیه، پیگیری پیشرفت | **Not Implemented** |
| 16 | درگاه پرداخت آنلاین (ریدایرکت) | **Not Implemented** در کلاینت |
| 17 | بازیابی/تغییر رمز عبور | **Not Implemented** |
| 18 | تست خودکار | **Not Implemented** |

## ۱. ثبت‌نام
- هدف: ساخت حساب با شماره موبایل، نام کاربری، نام کامل، رمز و جنسیت (اجباری).
- مسیر: `/register` · `RegisterPage`, `components/RegisterForm.tsx`, `AuthLayout`.
- API: `POST /accounts/register/`.
- نتیجه: اگر پاسخ توکن بدهد، ورود خودکار و رفتن به `/home` پس از ۲ثانیه؛ وگرنه `/login`. خطاهای فیلدی سرور به فارسی ترجمه می‌شوند.
- محدودیت: اگر پاسخ `refresh` نداشته باشد نشست بدون امکان refresh ساخته می‌شود (پس از انقضای access به `/welcome`). شکل واقعی پاسخ سرور تأیید نشده.

## ۲. ورود / خروج / ماندگاری نشست
- مسیر: `/login`, `/welcome` · `LoginForm`, `AuthContext`, `utils/jwt.ts`.
- API: `POST /accounts/login/` (`remember_me`)، `POST /accounts/logout/`، `POST /accounts/token/refresh/`.
- «مرا به خاطر بسپار» → localStorage؛ وگرنه sessionStorage. بازیابی نشست هنگام mount، چک انقضا هر ۱۵ثانیه/focus.
- محدودیت: logout با خطای شبکه هم فقط محلی پاک می‌کند (refresh سمت سرور ممکن است باطل نشود).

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
- مارکر قابل فوکوس با کیبورد؛ مارکر انتخاب‌شده برجسته؛ پاپ‌آپ با دکمه‌ی «مشاهده باشگاه» → `/gym/:id`. موبایل: پنل پایینی (bottom sheet)، دسکتاپ ≥۱۰۲۴px: پنل کناری. حالت‌ها: بارگذاری نقشه، خطای نقشه، بارگذاری/خطا/خالی/بدون‌نتیجه‌ی لیست، رد مجوز موقعیت (با تلاش مجدد). محتوای پاپ‌آپ escape می‌شود.
- محدودیت: «امتیاز» نمایشی همان `popularity_score` است (نه امتیاز کاربران).

## ۷. جزئیات باشگاه
- `/gym/:gymId` · `GymDetailPage` (۷۴۰ خط). `GET /gym/{id}/`، `/gym/{id}/sports-access/`، `.../sport/{sid}/coaches/`، `.../schedule/` (`useGymAccess`). گالری، ورزش‌ها، مربی‌ها، امکانات، قیمت peak، شبکه‌های اجتماعی، اشتراک‌گذاری.

## ۸. نظرات باشگاه
- نمایش نظرها از `data.reviews`؛ ثبت با `POST /gym/{id}/reviews/` و fallback به `/gym/{id}/review/` (هر دو URL حدسی‌اند → Needs Verification). پس از audit، اگر هر دو ناموفق باشند خطا نمایش داده می‌شود (قبلاً نظر محلی با پیام موفقیت اضافه می‌شد).

## ۹. پلن‌های اشتراک
- `/subscriptions` · `Subscriptions`, `components/subscription/*`. `GET /subscriptions/plans/`، `GET /subscriptions/my/` (`useUserSubscription`، اشتراک stacked). انتخاب پلن → `ConfirmModal` → `/subscriptions/payment` با `state.plan`.

## ۱۰. پرداخت و تخفیف
- `/subscriptions/payment` · `PaymentPage`. `GET /subscriptions/my-discount/`، `POST /subscriptions/purchase/` با `{plan_id, payment_method, use_discount, discount_amount}`؛ سپس هدایت به `/subscriptions/history` پس از ۱.۸ثانیه.
- محدودیت: ورود مستقیم بدون `state.plan` به `/subscriptions` برمی‌گردد. هیچ ریدایرکت به درگاه نیست → مشخص نیست پرداخت واقعی انجام می‌شود. مبلغ تخفیف از کلاینت ارسال می‌شود (اعتبارسنجی با سرور).

## ۱۱. تاریخچه‌ی اشتراک
- `/subscriptions/history` · `SubscriptionHistoryPage`, `useSubscriptionHistory`. `GET /subscriptions/history/`, `/subscriptions/my/`; سرویس expire: `POST /subscriptions/expire/{id}/`.

## ۱۲. اعتبار ورود (توکن)
- `/gym-access/tokens` · `GymAccessTokenPage`، `tokenService`. `GET /subscriptions/my/`, `/subscriptions/subscriptions/me/gyms/`, `/tokens/my/active/`, `/tokens/my/`, `POST /tokens/request/`.
- بدون اشتراک فعال (۴۰۴ یا `is_active` غیرفعال، قاعده‌ی هم‌سان با `useUserSubscription`) → کارت «مشاهده پلن‌ها» (→ `/subscriptions`) و «بازگشت به خانه»؛ UI توکن نمایش داده نمی‌شود. خطای شبکه/سرور = وضعیت **نامشخص** (تلاش مجدد، نه «بدون اشتراک»)؛ ۴۰۱ = «نشست منقضی» با «ورود مجدد». خطاها با `TokenRequestError` (`cooldown`, `no_tokens`, `no_subscription`, ...). نمایش QR یا کد، شمارش معکوس، کپی.
- محدودیت: `TokensPage` و `TokenCard` به هیچ مسیری وصل نیستند (کد مرده، جایگزین: `GymAccessTokenPage`).

## ۱۳. پروفایل
- `/profile` · `ProfilePage`. `GET/PUT /accounts/profile/` (FormData، آواتار، تاریخ تولد شمسی با `react-multi-date-picker`). خروج از حساب.

## ۱۴. PWA
- `vite-plugin-pwa` (autoUpdate)، `OfflineIndicator`, `OfflinePage`, `UpdatePrompt`, `AddToHomeScreen`, `PWAInstallButton`, `MobileOnlyGate` (دسکتاپ مسدود با override). اجرای واقعی service worker تأیید نشده.

## کامپوننت‌های موجود اما متصل‌نشده (dead / نامشخص)
در هیچ مسیر یا صفحه‌ای استفاده نمی‌شوند: `ProgressCard`, `HealthInsights`, `WorkoutBanner`, `ProgramCard`, `ActivityList`, `TrainersSection`, `GreetingSection`, `NearbyGyms`, `GymListCard`, `SportCoachesModal`, `SportDetailModal`, `TokenCard`, `home/HomeSection`, `home/QuickStats`, `subscription/SubscriptionPage`, `pages/TokensPage`, `data/gyms.ts`, `data/promo.ts`, `types/sportClasses.ts`. بنابراین «پیشرفت/برنامه‌ی تمرینی/آمار» **Not Implemented** است، حتی اگر نام کامپوننت وجود داشته باشد.
