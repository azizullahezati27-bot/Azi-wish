# اتصال امن پخش زندهٔ AZi Wish به LiveKit Cloud

## آنچه اکنون پیاده‌سازی شده است
- کد Edge Functionهای `azi-live-token` و `azi-live-discovery` در مخزن موجود است؛ برای اطمینان از همگام‌بودن نسخهٔ سرور، هر دو را با گردش‌کار GitHub Actions مستقر کنید.
- `azi-live-discovery` اتاق‌های فعال LiveKit را برای کاربران واردشده فهرست می‌کند؛ صفحهٔ Live هر ۱۵ ثانیه فهرست را تازه می‌کند.
- تابع، کاربر را با Supabase Auth اعتبارسنجی می‌کند و توکن LiveKit پنج‌دقیقه‌ای صادر می‌کند.
- نقش میزبان فقط از `app_metadata.live_host` خوانده می‌شود؛ `user_metadata` قابل ویرایش کاربر است و برای مجوزدهی استفاده نمی‌شود.
- میزبان اجازهٔ انتشار صدا/تصویر دارد؛ بیننده فقط اجازهٔ دریافت دارد.
- صفحهٔ `live.html` از LiveKit JS Client نسخهٔ 2.26.2 استفاده می‌کند.
- تا زمانی که Secrets و مجوز میزبان تنظیم نشده‌اند، پخش واقعی قابل استفاده نیست.

## ۱. ساخت پروژه در LiveKit Cloud
1. در https://cloud.livekit.io/ وارد شوید و یک پروژه بسازید.
2. از Project Settings، آدرس WebSocket پروژه (معمولاً با `wss://` شروع می‌شود) را کپی کنید.
3. یک API Key و API Secret برای سرور تولید کنید. Secret فقط همان‌جا نمایش داده می‌شود؛ آن را در GitHub، مرورگر یا چت قرار ندهید.

## ۲. استقرار توابع سرور از GitHub
1. در GitHub مخزن AZi-wish را باز کنید: Settings > Secrets and variables > Actions.
2. یک Repository secret با نام `SUPABASE_ACCESS_TOKEN` بسازید. مقدار آن Personal Access Token حساب Supabase است؛ آن را فقط در GitHub Secrets قرار دهید، نه در کد یا چت.
3. به Actions > Deploy AZi live Edge Functions بروید و Run workflow را اجرا کنید.
4. پس از موفقیت، هر دو تابع `azi-live-token` و `azi-live-discovery` مستقر می‌شوند.

## ۳. ثبت Secrets در Supabase
در صفحهٔ زیر بروید:
https://supabase.com/dashboard/project/vwapnekvffclveogeqkm/functions/secrets

این سه مقدار را ثبت و Save کنید:
- `LIVEKIT_URL` = آدرس WebSocket پروژهٔ LiveKit، مانند `wss://your-project.livekit.cloud`
- `LIVEKIT_API_KEY` = API Key
- `LIVEKIT_API_SECRET` = API Secret

نام‌ها را دقیقاً مطابق بالا بنویسید. Secrets فقط در محیط سرور خوانده می‌شوند و نیازی به انتشار دوبارهٔ تابع پس از ذخیرهٔ آن‌ها نیست.

## ۴. دادن مجوز میزبان به حساب مدیر
در Supabase Dashboard > Authentication > Users، حسابی را که باید میزبان باشد باز کنید و UUID کاربر را کپی کنید. سپس در SQL Editor، فقط پس از جایگزین‌کردن UUID واقعی، این دستور را اجرا کنید:

```sql
update auth.users
set raw_app_meta_data =
  coalesce(raw_app_meta_data, '{}'::jsonb) || '{"live_host": true}'::jsonb
where id = 'REPLACE_WITH_AUTH_USER_UUID';
```

این کار فقط نقش میزبان را به app_metadata اضافه می‌کند و سایر مقادیر موجود را حفظ می‌کند. برای لغو دسترسی:

```sql
update auth.users
set raw_app_meta_data =
  coalesce(raw_app_meta_data, '{}'::jsonb) || '{"live_host": false}'::jsonb
where id = 'REPLACE_WITH_AUTH_USER_UUID';
```

## ۵. آزمایش
1. با حساب میزبان وارد https://azizullahezati27-bot.github.io/Azi-wish/auth.html شوید.
2. صفحهٔ https://azizullahezati27-bot.github.io/Azi-wish/live.html را باز کنید.
3. دکمهٔ «Start live» را یک‌بار بزنید و مجوز دوربین/میکروفون را بدهید.
4. پیوند دعوتی را که صفحه به‌صورت خودکار می‌سازد، به دستگاه دوم بفرستید؛ یا از فهرست «Live now» پخش را باز کنید.
5. بررسی کنید بیننده تصویر/صدا را دریافت می‌کند اما امکان انتشار ندارد.
6. خروج میزبان باید اتصال اتاق را خاتمه دهد.

## محدودیت‌های نسخهٔ اول
- واردکردن Stream Key یا Room Code توسط کاربر حذف شده است؛ اما کلیدهای LiveKit همچنان باید فقط یک‌بار در Secrets سرور ثبت شوند. بدون `LIVEKIT_URL`، `LIVEKIT_API_KEY` و `LIVEKIT_API_SECRET` پخش واقعی ممکن نیست.
- فهرست عمومی پخش‌ها، چت زنده، گزارش/اعتراض، پنل ناظر، ضبط، تحلیل کیفیت، محدودسازی نرخ درخواست و پرداخت سازندگان هنوز پیاده‌سازی نشده‌اند.
- صفحهٔ جدید Live کد اتاق را خودکار می‌سازد؛ میزبان فقط «Start live» را می‌زند و پیوند دعوت را به اشتراک می‌گذارد. بیننده از فهرست Live now یا پیوند دعوت وصل می‌شود و دیگر کد را دستی وارد نمی‌کند.
- برای پخش عمومی به سیاست‌های ایمنی، moderation، گزارش و رسیدگی به اعتراض‌ها پیش از عرضهٔ گسترده نیاز است.
- LiveKit هزینه و محدودیت مصرف بر اساس پلن و استفاده دارد؛ پیش از بازکردن پخش عمومی، مصرف و صورتحساب پروژه را کنترل کنید.

## راه‌اندازی اجباری تماس صوتی و تصویری (TURN)

کد تماس WebRTC در `calls.js` از Edge Function امن `azi-call-ice-config` تنظیمات ICE را دریافت می‌کند. این تابع عضویت کاربر در گفتگوی خصوصی را بررسی می‌کند و اعتبارنامهٔ TURN موقت یک‌ساعته می‌سازد؛ Secret اصلی فقط در Supabase می‌ماند.

1. یک سرویس TURN معتبر سازگار با coturn REST authentication تهیه کنید. سرویس باید TURN روی UDP و TCP و ترجیحاً TURN TLS ارائه کند.
2. در Supabase Dashboard > Project Settings > Edge Functions > Secrets (یا بخش Functions Secrets)، این دو Secret را ثبت کنید:
   - `TURN_URLS`: نشانی‌های واقعی TURN با جداکنندهٔ کاما، مانند `turn:turn.example.com:3478?transport=udp,turn:turn.example.com:3478?transport=tcp,turns:turn.example.com:5349?transport=tcp`.
   - `TURN_SHARED_SECRET`: مقدار Static Auth Secret که سرویس TURN برای HMAC-SHA1 صادر کرده است.
3. در GitHub Actions، گردش‌کار `Deploy AZi live and call Edge Functions` را اجرا کنید. این گردش‌کار اکنون تابع `azi-call-ice-config` را نیز Deploy می‌کند.
4. فایل مهاجرت `supabase/migrations/20261211010000_harden_private_call_signaling.sql` را در Supabase SQL Editor اجرا کنید تا سیاست‌های restrictive کانال تماس فعال شوند.
5. از دو حساب واقعی در دو شبکهٔ متفاوت تماس صوتی و تصویری را آزمایش کنید؛ مجوز میکروفون/دوربین و HTTPS الزامی است.

بدون TURN واقعی و ثبت این دو Secret، تابع عمداً خطای 503 می‌دهد و تماس شروع نمی‌شود. این رفتار از وانمودکردن به اتصال موفق با STUN تنها جلوگیری می‌کند. هیچ سرویس TURN یا اعتبارنامهٔ واقعی در این مخزن ساخته نشده است.
