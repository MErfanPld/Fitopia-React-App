# معماری پروژه (به‌روز بعد از audit کامل — 2026-10-31، branch `claude/zen-davinci-vk9ohf`)
مرتبط: [FEATURES.md](FEATURES.md) · [USER_FLOWS.md](USER_FLOWS.md) · [PROJECT_STATUS.md](PROJECT_STATUS.md)

## نقشه‌ی دایرکتوری
```
src/
  App.tsx            روت‌ها، AuthProvider، Gate موبایل، PWA prompts
  main.tsx           mount + ثبت /sw.js (فقط PROD)
  config.ts          API_BASE_URL، apiUrl()، mediaUrl()، تنظیم Neshan
  context/           AuthContext.tsx (تنها Context)
  utils/             jwt.ts (decode/expiry/refresh/storage)، formatting.ts (ارقام فارسی)
  services/          apiClient.ts (axios)، api.ts (fetch wrapper)،
                     gymService, subscriptionService, subscriptionHistoryService, tokenService, sliderService
  hooks/             useGymAPI, useGymAccess, useNearbyGyms, useUserLocation, useHomeSliders,
                     useSubscriptionPlans/History, useUserSubscription, useTokens, usePWA
  pages/             Home, Welcome, Login, Register, AllGyms, GymDetail, GymMap, Profile,
                     Subscriptions, SubscriptionHistory, Payment, Tokens, GymAccessToken, Offline
  components/        UI مشترک + GymMap/ + home/ + subscription/
  types/             gym, slider, sportClasses, subscription, token
  data/              gyms.ts, promo.ts (import نشده → dead؛ فهرست کامل کدهای متصل‌نشده: FEATURES.md)
```
ریشه: `Dockerfile`, `nginx.conf`, `docker-compose.yml`, `vercel.json`, `DEPLOY.md`.

## معماری اپ
- SPA با `BrowserRouter`؛ همه‌ی صفحات `React.lazy` + `Suspense`. `MobileOnlyGate` دسکتاپ را مسدود می‌کند (با override در sessionStorage).
- Routes (`App.tsx`): عمومی: `/welcome /login /register /offline`. محافظت‌شده: `/home /gym/:gymId /gym/all /gym-map /profile /subscriptions /subscriptions/history /subscriptions/payment /gym-access/tokens`. `*` → `/home`.
- **State**: بدون کتابخانه‌ی state/cache. فقط `AuthContext` + state محلی در hookها/صفحات. Data fetching دستی (`useEffect` + `useState`)، بدون cache/dedupe.
- **فرم/اعتبارسنجی**: `react-hook-form` در Login/Register/Profile؛ اعتبارسنجی inline، بدون schema library.
- **استایل**: Tailwind 4 + **Design System رسمی تک‌منبع** در `src/styles/design-tokens.css`. پالت (canvas `#1C1C1F`، surface `#2A2A2F`، surface-raised `#36363C`، border `#44444B`، brand `#FF8A24`، brand-light `#FFB35C`، success `#3DDC84`)، مقیاس تایپ (34/25/23/20/15/13/13/10.5)، اسپیسینگ (14/16/20/24/28/40) و رادیوس (8/10/12/14/16/20/24/pill) با نقش‌های `--fx-radius-control|card|hero|sheet|pill`. `src/index.css` با `@theme inline` کلیدهای تیلویند را به همان متغیرها وصل می‌کند؛ کامپوننت‌ها از `var(--fx-*)` یا یوتیلیتی‌های `.fx-*` استفاده می‌کنند و تغییر برند فقط با ویرایش `--fx-brand` انجام می‌شود. استثناهای عمدی: رنگ برند بانک‌ها در `coaching/BankCard.tsx` و رنگ‌های paint در `GymMap` (MapLibre متغیر CSS نمی‌خواند). RTL از `index.html` (`lang=fa dir=rtl class=dark`).
- **PWA**: `vite-plugin-pwa` (autoUpdate، `injectRegister:false`)؛ `UpdatePrompt`, `OfflineIndicator`, `AddToHomeScreen`, `PWAInstallButton`.
- **نقشه**: Neshan MapLibre در `components/GymMap/`، کلید از `VITE_NESHAN_API_KEY`.

## جریان احراز هویت (verified)
1. `LoginForm` → `POST /accounts/login/` `{username,password,remember_me}` (fetch خام) → `AuthContext.login()` → `persistAuthTokens()`.
2. `RegisterForm` (دو مرحله: `otp/send/` سپس `register/` با `{phone_number,otp_code,gender,full_name?,username?,password?}` → `{tokens,user}`)؛ در صورت وجود token در پاسخ، login خودکار.
3. ذخیره‌سازی: `remember_me` → `localStorage`، وگرنه `sessionStorage`. **چند کلید هم‌زمان** برای یک توکن: `access`, `fitopia_auth_token`, `fitopia_access_token`, `refresh`, `fitopia_refresh_token`, `fitopia_user_name`, `fitopia_user_data`, `fitopia_remember_me`.
4. Refresh: `utils/jwt.ts#tryRefreshAccessToken` (**single-flight**) فقط به `POST /accounts/token/refresh/` `{refresh}` → `{access}` (مسیرهای حدسی حذف شدند). نتیجه‌ی ناموفق دو نوع است: «نامعتبر» (۴۰۰/۴۰۱/۴۰۳/۴۰۴/۴۰۵ → پایان نشست) و «موقتاً در دسترس نیست» (قطع شبکه/۵xx → نشست و توکن‌ها حفظ می‌شوند). `getFreshAccessToken()` توکن معتبر می‌دهد. endpointهای `login|register|otp|password|token` هرگز Bearer نمی‌گیرند و refresh/retry نمی‌شوند؛ فقط ۴۰۱ با `detail`/`code: token_not_valid` refresh می‌شود (۴۰۱ برنامه‌ای مثل `{error}` نه).
5. `apiClient` (axios): request interceptor با `getFreshAccessToken()`؛ response interceptor روی 401 یک‌بار refresh+retry. `api.ts` و `tokenService`/`gymService` هم از همین refresh مشترک استفاده می‌کنند.
6. `AuthContext`: بازیابی نشست در mount، چک انقضا هر 15s + focus/visibility، رویداد `fitopia:auth-expired` → پاک‌سازی + `window.location.replace("/welcome")`.
7. `ProtectedRoute`: روی هر تغییر مسیر توکن را چک و در صورت نیاز refresh می‌کند؛ در غیر این‌صورت `/welcome`.
8. Logout: `POST /accounts/logout/` `{refresh}` سپس پاک‌سازی محلی.

## یکپارچگی با Backend (Django/DRF — از روی فراخوانی‌های کلاینت)
Base: `VITE_API_BASE_URL` (پیش‌فرض `/api`؛ dev از طریق proxy ویت به `VITE_API_PROXY_TARGET`).

| حوزه | Endpoint | محل فراخوانی |
|---|---|---|
| Auth | `POST /accounts/login/ logout/ token/refresh/`؛ OTP: `otp/send/`, `register/` (با `otp_code`), `login/otp/`, `password/forgot/`, `password/reset/` | LoginForm, RegisterForm, ForgotPasswordForm (`services/authApi.ts`), AuthContext, jwt.ts |
| پروفایل | `GET/PUT /accounts/profile/` (PUT = FormData: username, full_name, gender, birth_date, avatar) | ProfilePage |
| باشگاه | `GET /gym/`، `/gym/?access=mine`، `/gym/{id}/`، `/gym/nearby/?lat&lon&radius`، `/gym/search/?q`، `/gym/categories/`، `/gym/sports/` | gymService, useGymAPI, AllGymsPage |
| دسترسی ورزش | `GET /gym/{id}/sports-access/`، `/gym/{id}/sport/{sid}/coaches/`، `.../schedule/` | useGymAccess |
| نظرات | `POST /gym/{id}/reviews/` `{rating, comment}` (۴۰۹ تکراری، ۴۲۹ سقف روزانه) | GymDetailPage:~275 |
| اشتراک | `GET /subscriptions/plans/ my/ history/ my-discount/`، `POST /subscriptions/purchase/` (فقط `{plan_id,use_discount}`؛ بدون تأیید پرداخت در بک‌اند)، `expire/{id}/`، `GET /subscriptions/subscriptions/me/gyms/` | services/hooks، PaymentPage، GymAccessTokenPage |
| توکن ورود | `GET /tokens/my/`، `/tokens/my/active/`، `POST /tokens/request/` | tokenService، TokensPage، GymAccessTokenPage |
| محتوا | `GET /core/home-sliders/` | sliderService |

- **خطاها**: DRF؛ `tokenService.TokenRequestError` کدهای `cooldown | no_tokens | no_subscription | gym_not_in_plan | plan_has_no_gyms` را پارس می‌کند و فیلدهای آرایه‌ای Django (`firstOf`) را normalize می‌کند. `api.ts` خطا را به شکل `{status,message,data}` پرتاب می‌کند.
- **Pagination**: در کلاینت پیاده نشده (لیست‌ها آرایه‌ی ساده فرض شده‌اند) — *نامشخص بودن شکل پاسخ سمت سرور*.
- **اشتراک stacked/تجمیعی**: `useUserSubscription` پاسخ `/subscriptions/my/` را aggregate می‌کند (`isStacked`, `tokens_remaining`).
- قرارداد سمت سرور بررسی نشد (repo بک‌اند خارج از دامنه)؛ جدول بالا فقط *رفتار کلاینت* است.

## مرزهای فیچر
احراز هویت · پروفایل · کشف باشگاه (لیست/نقشه/جزئیات/نظرات) · اشتراک و پرداخت · توکن ورود به باشگاه · داشبورد خانه (slider، آمار، باشگاه‌های اطراف/محبوب). وابستگی بین‌فیچری اصلی: `useUserSubscription` ← Home/Tokens/GymAccessToken.

## بدهی فنی و ریسک‌های معماری
- **سه لایه‌ی HTTP موازی هنوز وجود دارد**: `apiClient` (axios)، `api.ts` (fetch + retry با throw `"TOKEN_REFRESHED"`)، و `fetch` خام (Login/Register/Profile/useGymAPI/GymDetail/AuthContext/tokenService/gymService). منطق refresh اکنون یکی است (`jwt.ts`)، ولی یکسان‌سازی لایه‌ها انجام نشده.
- توکن در `localStorage`/`sessionStorage` (در معرض XSS)؛ ۸ کلید برای ۲ توکن.
- فایل‌های بزرگ: `GymDetailPage.tsx` (740 خط)، `GymAccessTokenPage` (487)، `GymMap` (476)، `BottomNavigation` (429)، `PaymentPage` (406).
- بدون cache/dedupe/abort برای fetch؛ بدون error boundary.

## تغییرات audit (ساختاری)
- حذف `services/authService.ts` (بلااستفاده، endpointهای متفاوت) و فایل‌های Leaflet مرده در `components/GymMap/` (`FocusGym`, `GymInfoPopup`, `GymMarker`, `MapResizeFix`, `RecenterMap`, `popup.css`) که `react-leaflet`/`leaflet` را import می‌کردند ولی در dependencies نیستند و `tsc` را می‌شکستند. نقشه‌ی فعلی فقط Neshan MapLibre است.
- `jwt.ts`: refresh واحد + `getFreshAccessToken`.

## پایداری رابط کاربری
- `components/ErrorBoundary.tsx` دور `AppContent` (reset با تغییر مسیر؛ chunk قدیمی → reload).
- `utils/returnTo.ts`: `rememberReturnTo` (ProtectedRoute، AuthContext هنگام انقضا) / `consumeReturnTo` (LoginForm، RegisterForm) + `isSafeReturnPath` (ضدّ open-redirect؛ همچنین برای `state.from` پرداخت).
- `services/api.ts`: `send()` یکتا؛ ۴۰۱ → refresh مشترک (`jwt.ts`) → یک retry → در شکست `emitAuthExpired()` و `ApiError`.

## نقشه و حالت embed
- `components/GymMap/MapSheet.tsx`: bottom sheet کشیدنی (snap: collapsed/half/full)؛ `GymMap.tsx` دو حالت `list` و `detail` دارد. حالت detail صفحه‌ی `/gym/:id?embed=1` را در iframe نشان می‌دهد.
- `utils/embed.ts#isEmbedded()`: در حالت embed `App` بنرهای PWA/آفلاین را رندر نمی‌کند و `GymDetailPage` نوار پایین و دکمه‌ی بازگشت را پنهان می‌کند.
- `BottomNavigation` پراپ `glass` دارد (فقط پیل موبایل؛ روی `/gym-map`).

## لایه‌ی HTTP (به‌روز)
`services/api.ts#authFetch` تنها مسیر درخواست احراز‌شده‌ی fetch است (توکن تازه، یک refresh+retry فقط روی ۴۰۱ توکنی، خطاهای نشست/شبکه به `ApiError`)؛ `send()` و `tokenService`/`gymService`/`ProfilePage` روی آن سوارند. `fetch` خام فقط برای endpointهای **عمومی عمداً بدون Authorization** مانده: login/register/otp/password، `useGymAPI` (دسته‌ها/ورزش‌ها/لیست)، `GymDetailPage.loadGym`. قرارداد کامل: [INTEGRATION_CONTRACT.md](INTEGRATION_CONTRACT.md).
