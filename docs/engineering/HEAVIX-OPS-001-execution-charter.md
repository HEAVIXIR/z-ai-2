# HEAVIX — سند جامع حاکمیت و اجرای مهندسی

- کد مرجع پایدار: **HEAVIX-OPS-001**
- نسخه: 1.0
- تاریخ ثبت: 2026-12-16
- مخزن: HEAVIXIR/z-ai-2
- شاخهٔ مرجع توسعه: integration/preview-readiness-workerd-2026-11-15
- شاخهٔ انتشار: main
- وضعیت: سند اجرایی مرجع

**یادآوری:** عبارت «HEAVIX-OPS-001» در هر گفت‌وگو یا گزارش یعنی این سند باید بازخوانی شود. تصمیم‌های جدید فقط با به‌روزرسانی همین سند معتبرند. سند موازی یا بازگشت به شاخهٔ قدیمی بدون ثبت دلیل ممنوع است.

## 1. اصول غیرقابل‌مذاکره

1. تمام توسعه از شاخهٔ canonical Integration انجام می‌شود؛ Main مبنای توسعهٔ روزمره نیست.
2. چرخهٔ کار: تغییر → تست → Preview → ارزیابی نتیجه → تصمیم. بررسی بدون اقدام و نتیجهٔ قابل‌مشاهده پایان کار نیست.
3. هیچ PR صرفاً به دلیل باز بودن یا سبز بودن ظاهری ادغام نمی‌شود؛ diff، base/head SHA، رفتار، migration و CI بررسی می‌شوند.
4. Fast-forward فقط روش انتقال تاریخچهٔ Git است، نه تضمین سازگاری برنامه.
5. قابلیت‌های تأییدشده حفظ می‌شوند؛ حذف یا بازطراحی فقط با دلیل فنی مستند و تأیید مجدد.
6. هیچ Production deploy، migration دیتابیس زنده یا تغییر Secret بدون مجوز صریح جداگانه انجام نمی‌شود.
7. Build/Preview تکراری بدون تغییر معنی‌دار ممنوع است؛ سهمیهٔ Build باید کنترل شود.

## 2. نقشهٔ شاخه‌ها و منبع حقیقت

| شاخه | نقش | سیاست |
|---|---|---|
| integration/preview-readiness-workerd-2026-11-15 | منبع حقیقت توسعه | تنها مبنای feature/fix branch |
| main | شاخهٔ انتشار پایدار/قدیمی | فقط پس از تثبیت Integration به‌روزرسانی می‌شود |
| feature/fix/docs branches | تغییر محدود و قابل بازبینی | هر PR یک هدف روشن و یک شاخه |
| شاخه‌های قدیمی/divergent | میراث یا منبع patch | ادغام مستقیم ممنوع؛ فقط transplant انتخابی |

### خط مبنای تاریخی در زمان ممیزی

- Main: 2654296cbddd1a65c170b355119e83ee6d46dc22
- Integration: 797e121c5d2e08fe8e4f0c6023deb74409aa83cb
- مقایسهٔ ثبت‌شده: Integration حدود ۲۱۰۰ commit جلوتر و صفر commit عقب‌تر؛ Main از نظر تاریخچه ancestor Integration بود.
- این snapshot تاریخی است؛ قبل از هر همسان‌سازی SHA و graph دوباره خوانده شود.
- Fast-forward candidate فقط وضعیت graph است، نه تأیید runtime یا مجوز انتشار.

## 2.1 تفکیک آگاهانهٔ PWA و نسخه‌های نصب‌شدنی

این بند تصمیم معماری صریح کارفرماست و در تمام مقایسه‌های Integration و Main لازم‌الاجراست.

- شاخهٔ canonical Integration نمایندهٔ محصول وب/PWA است؛ لازم نیست زیرساخت Electron دسکتاپ یا بسته‌بندی Native موبایل را در خود داشته باشد.
- شاخهٔ Main علاوه بر هستهٔ مشترک وب، محل نگهداری/انتشار زیرساخت‌های نسخه‌های نصب‌شدنی است؛ از جمله Electron برای Windows/Desktop و زیرساخت‌های build/package نسخه‌های موبایل.
- وجود commitهای Electron، Windows packaging، installer، auto-update، signing، mobile wrapper، native build یا release pipeline در Main که در Integration وجود ندارند، به‌خودی‌خود عقب‌ماندگی Integration نیست.
- این فایل‌ها/commitها در ممیزی اختلاف شاخه‌ها با برچسب **INTENTIONAL PLATFORM DIVERGENCE** ثبت می‌شوند؛ نباید به Integration کپی، حذف یا merge شوند مگر با تصمیم معماری جدید و تأیید کارفرما.
- هنگام همسان‌سازی Integration → Main، این زیرساخت‌ها در Main حفظ می‌شوند. انتقال کد مشترک باید طوری انجام شود که تنظیمات و ورودی‌های Electron/Mobile را نشکند.
- فهرست دقیق مسیرها و workflowهای platform-specific باید در ممیزی واقعی Main استخراج و به پیوست این سند افزوده شود؛ از روی نام فایل به‌تنهایی حذف یا جابه‌جایی انجام نشود.

## 2.2 چرخهٔ تأیید و همسان‌سازی موازی

- پس از هر PR که در Integration تمام تست‌ها و کنترل‌های لازم را گذراند و ادغام شد، یک **Integration Acceptance Checkpoint** ثبت می‌شود.
- در هر checkpoint، قبل از هر تغییر در Main، گزارش کوتاه شامل PR، commit/SHA، CI، Preview و اختلاف‌های platform-specific تهیه و برای کارفرما ارسال می‌شود.
- همسان‌سازی Main فقط پس از تأیید صریح کارفرما انجام می‌شود؛ تأیید یک PR به‌معنی اجازهٔ خودکار برای تغییر Main نیست.
- پس از ارسال درخواست تأیید همسان‌سازی، توسعهٔ مستقل Integration متوقف نمی‌شود. کار بعدی می‌تواند روی شاخهٔ canonical یا feature branch مبتنی بر Integration ادامه یابد، درحالی‌که همسان‌سازی Main به‌صورت کار موازی و کنترل‌شده پیگیری می‌شود.
- هر تغییری که در Integration پذیرفته شده، باید در صف همسان‌سازی Main ثبت شود تا هیچ موردی فراموش نشود؛ اختلاف‌های عمدی Electron/Mobile از این صف مستثنا هستند.

## 2.3 زمان‌بندی Build و انتشار نسخه‌های نصب‌شدنی

- در چرخهٔ روزمرهٔ Integration، Build ویندوز/Electron یا بسته‌های نصب‌شدنی موبایل اجرا نمی‌شود.
- این Buildها فقط در مرحلهٔ نهایی آماده‌سازی انتشار، پس از تکمیل و پذیرش Integration، آغاز می‌شوند.
- برای اصلاحات عادی، تست‌های مرتبط، CI و Cloudflare Preview کافی است؛ Build/Deploy نسخهٔ نصبی نباید به‌صورت پیش‌فرض به هر commit متصل باشد.
- عدم اجرای Build ویندوز/موبایل در PRهای روزمره، شکست یا نقص CI محسوب نمی‌شود؛ مگر آنکه همان PR مشخصاً زیرساخت آن پلتفرم را تغییر دهد.

## 3. استاندارد تعیین تکلیف PRها

هر PR باز باید در یکی از این گروه‌ها قرار گیرد:

- **A — آمادهٔ ادغام:** تغییر لازم، diff روشن، تست سبز، Preview موفق و بدون regression.
- **B — ناقص ولی ارزشمند:** قابلیت لازم است؛ از شاخهٔ تازهٔ مبتنی بر Integration تکمیل شود.
- **C — تکراری/جذب‌شده:** اثر تغییر در Integration موجود است؛ PR با دلیل مستند بسته شود.
- **D — منسوخ/متعارض/پرریسک:** ادغام مستقیم ممنوع؛ فقط patch مستقل و اثبات‌شده منتقل شود.
- **E — مستندات/طرح:** تا زمان پیاده‌سازی و تست، قابلیت تکمیل‌شده محسوب نمی‌شود.

### گردش کار اجباری

1. فهرست PRهای باز به‌روز و بر اساس حوزه/وابستگی گروه‌بندی شود.
2. برای هر PR، base/head SHA، جلو/عقب بودن، فایل‌های تغییرکرده، diff، تست‌ها و اثر migration خوانده شود.
3. ابتدا بررسی شود تغییر قبلاً در Integration وجود دارد یا نه.
4. تغییر ارزشمند از شاخهٔ قدیمی به شاخهٔ تازه‌ای بر پایهٔ Integration منتقل شود؛ شاخهٔ divergent یکجا merge نشود.
5. تست هدفمند و سپس CI کامل اجرا شود.
6. پس از CI سبز، همان SHA در Cloudflare Preview مستقر و سناریوهای مرتبط اجرا شوند.
7. URL، SHA استقرار، سناریوها، نتیجه و موارد باقی‌مانده ثبت شوند.
8. پس از تأیید، PR ادغام و PR منبع/تکراری با ارجاع به PR جایگزین بسته شود.
9. پس از هر ادغام، CI و Preview شاخهٔ Integration دوباره کنترل شود.

### قاعدهٔ جلوگیری از چرخهٔ بررسی

- برای هر موضوع یک ممیزی اولیه انجام شود و سپس اقدام اصلاحی آغاز شود.
- فقط ریسک regression، امنیت، ناسازگاری داده یا مانع انتشار مجوز توقف می‌دهد.
- یافته‌ای که قبلاً ثبت شده، بدون شواهد جدید دوباره بررسی نمی‌شود.
- هر تست باید PASS، FAIL با علت و اقدام اصلاحی، یا BLOCKED با وابستگی مشخص داشته باشد.
- «در حال بررسی» بدون اقدام بعدی، وضعیت قابل‌قبول گزارش نیست.

## 4. معنی Checkهای قرمز GitHub

رنگ قرمز نوع مشکل را مشخص نمی‌کند؛ نام Job و لاگ همان اجرا مرجع تشخیص است.

| دسته | نمونه | معنی شکست |
|---|---|---|
| Quality / Verify | lint، typecheck، unit/contract tests | خطای کد، نوع، تست یا قرارداد |
| Security | CodeQL، dependency audit، secret scan، auth/RBAC tests | آسیب‌پذیری یا شکست کنترل امنیتی |
| Build | Next.js، Docker، Worker bundle | compilation، حافظه، dependency یا artifact |
| Runtime | Workerd smoke، Cloudflare compatibility، TLS | ناسازگاری محیط اجرا، binding یا TLS |
| Deploy / Preview | deploy workflow، Preview health/smoke | شکست استقرار، مقصد یا سلامت نسخه |
| Operational / Data | migration diagnostics، DB connectivity، transaction audit | migration، دسترسی دیتابیس یا تراکنش |

قواعد:
- شکست Verify مساوی شکست Security یا Deploy نیست.
- Security سبز، صحت رفتار محصول را اثبات نمی‌کند.
- Build سبز به معنی Deploy موفق نیست.
- Deploy سبز به معنی صحت تمام سناریوهای کاربری نیست؛ تست رفتاری Preview لازم است.
- skipped به معنی PASS نیست؛ علت skip باید معلوم شود.
- cancelled نه شکست تست است و نه PASS معتبر؛ باید اجرا دوباره شود.
- هر گزارش باید نام Job، Run ID، SHA، علت واقعی از log و اقدام اصلاحی را ذکر کند.

### نمونهٔ واقعی — 2026-12-16

- Run: 49792454505
- Job: verify، ID 153403246968
- نتیجه: FAIL
- Vitest: ۲۹۷ فایل موفق از ۲۹۸؛ ۳۳۶۲ تست موفق از ۳۳۶۵؛ سه assertion در tests/contract/monthly-listing-quota-enforcement.test.ts شکست خورد.
- شکست‌ها:
  1. تست UI هنوز متن قدیمی سهمیهٔ پلن را انتظار داشت.
  2. تست خطای بارگذاری سهمیه هنوز نام/ساختار قدیمی quotaLoadError را انتظار داشت.
  3. تست انقضای ویژه‌سازی هنوز انتظار داشت شرط featuredSource در handler قدیمی باشد.
- طبقه‌بندی: **Quality / Contract test mismatch**؛ در این لاگ مدرکی برای شکست Security Scan یا Deploy دیده نشد.
- اقدام: تست‌ها با قرارداد و محل مسئولیت فعلی Integration همگام شوند؛ assertion بدون بررسی رفتار واقعی حذف نشود.
- در همان Run، phase-tests، audit-transaction، tls-proof، Workerd runtime smoke و Cloudflare compatibility موفق بودند؛ Docker build هنگام مشاهده هنوز در حال اجرا بود. پس آن Run را نباید Deploy ناموفق گزارش کرد.

نمونهٔ مثبت:
- Run 49792569005 روی commit 37fbc5f0f0e6732cefd6b553d618b63087f3bee4 با نتیجهٔ success تمام شد؛ Verify، Phase Tests، Transaction Audit، TLS، Workerd و Docker Build موفق بودند. این فقط نتیجهٔ همان commit/workflow است.

### به‌روزرسانی ممیزی سهمیه پس از Run اولیه
- Run 49792454505 متعلق به تلاش اولیهٔ transplant بود و سه assertion قدیمی را گزارش کرد؛ بررسی دقیق نشان داد فایل تست قدیمی از شاخهٔ منبع همراه migration وارد شده بود. این انتقال ناخواسته ثبت و اصلاح شد.
- در head بعدی PR #674، Run 49793636800 دیگر فقط یک assertion را شکست داد: تست انتظار CREATE TABLE بدون IF NOT EXISTS داشت، در حالی که migration عمداً idempotent است.
- assertion تست به CREATE TABLE IF NOT EXISTS اصلاح شد؛ commit اصلاحی fd6e3e51fce0f86032b7597d0d39c99f5dae7ce7 است و CI run 49797614453 هنگام ثبت این یادداشت در صف اجرا بود. نتیجهٔ نهایی باید پس از اتمام همین Run به‌روزرسانی شود.

## 5. دروازهٔ اجباری Preview پس از تست

برای هر PR کاربردی:
1. تست هدفمند اجرا شود.
2. CI کامل روی SHA دقیق PR اجرا شود.
3. پس از CI سبز، همان SHA در Cloudflare Preview مستقر شود.
4. URL Preview و SHA استقرار ثبت شود.
5. سناریوی واقعی مرتبط اجرا شود؛ مثلاً ثبت آگهی: ورود، مراحل فرم، دسته/نوع معامله، بارگذاری تصویر، اعتبارسنجی، ثبت، نتیجه و خطاها.
6. smoke test مسیرهای حیاتی نیز اجرا شود.
7. نتیجه با PASS/FAIL/BLOCKED و شواهد ثبت شود.

اگر Preview در دسترس نبود، علت و وابستگی دقیق ثبت شود؛ PASS ادعا نشود. کارهای مستقل می‌توانند ادامه یابند، اما PR مربوطه تا رفع مانع Preview آمادهٔ ادغام نیست.

## 6. دروازهٔ همسان‌سازی Integration → Main

این مرحله فقط پس از تثبیت Integration مجاز است.

### پیش‌نیازها
- PRهای لازم Integration تعیین تکلیف شده باشند.
- CI روی SHA دقیق Integration سبز باشد.
- Preview همان SHA موفق و سناریوهای حیاتی تأیید شده باشند.
- اختلاف Main و Integration فایل‌به‌فایل مرور شود، نه فقط commit count.
- Prisma schema و migrationها، ترتیب اجرا، idempotency، rollback و compatibility بررسی شوند.
- Worker config، bindings، environment variables، Secret names، routes، assets و build/runtime مقایسه شوند.
- امنیت، RBAC، CSRF، auth، رسانه، پرداخت و دسترسی داده مرور شوند.
- API contract و رفتار UI مسیرهای حیاتی با Main ناسازگار نباشند.
- branch protection و required checks بررسی شوند.

### روش انتقال
- graph و merge-base به‌روز خوانده شود.
- اگر Main ancestor Integration است و بررسی محتوایی/رفتاری PASS است، fast-forward روش انتقال تاریخچه است.
- اگر graph diverged است، ادغام خودکار و force push ممنوع؛ اختلاف‌ها کنترل‌شده حل شوند.
- پس از انتقال، CI و Preview/release checks دوباره روی Main اجرا شوند.
- برای یکسان‌سازی SHA از force push یا بازنویسی تاریخچه استفاده نشود.
- Production deploy فقط با مجوز صریح کاربر.

## 7. حذف وابستگی عملیاتی ZAI و معماری AI

تصمیم محصول: ZAI فقط برای طراحی UI بوده و نباید وابستگی عملیاتی هوش مصنوعی HEAVIX باشد. هر SDK، env var یا provider عملیاتی ZAI باید حذف شود؛ مگر اینکه با شواهد ثابت شود ابزار توسعهٔ UI است.

### معماری هدف
- متن، استخراج و ساختاردهی: Cloudflare Workers AI با Llama 3.3 70B، مدل اولیهٔ پیشنهادی.
- تحلیل تصویر: Moondream 3.1 برای آنچه واقعاً در تصویر دیده می‌شود؛ بدون جعل مشخصات نامرئی.
- جست‌وجوی وب/تصویر و اطلاعات کالا: adapter مستقل search/retrieval؛ Llama و Moondream موتور جست‌وجو نیستند.
- ترجمه: pipeline مستقل و provider-agnostic با حفظ برند/مدل، شماره سریال، اعداد، واحدها، قیمت، URL، شناسه و metadata تصویر.
- تولید تصویر/ویدئو: provider مستقل.

### الزامات فنی
- استفاده از binding رسمی Workers AI در Worker، تنظیم Wrangler و Env types؛ کلید در کد یا مرورگر قرار نگیرد.
- Provider router مرکزی و قابل تعویض بماند؛ listing builder، moderation، operational AI و AI Gateway اتصال پراکنده نداشته باشند.
- AI Gateway و RBAC، budgets، audit، logging، timeout و rate limit حفظ شوند.
- retry محدود، timeout، fallback و خطای قابل‌فهم؛ شکست مدل نباید draft یا دادهٔ آگهی را از بین ببرد.
- کیفیت فارسی و latency با سناریوهای واقعی HEAVIX سنجیده شود.
- quota رسمی Cloudflare برقرار است؛ حذف سقف مصنوعی داخلی به معنی نامحدود بودن سهمیهٔ ارائه‌دهنده نیست.
- کلید API فقط در Secret Manager؛ هرگز در چت یا commit قرار نگیرد.

### قابلیت‌های قابل انتقال از Banke Rasane
- provider router و fallback قابل تعویض.
- زنجیرهٔ تحلیل چندمرحله‌ای، retry و fallback به caption عمومی در خروجی خالی مدل تخصصی.
- پردازش تصویر از B2 با محدودیت حجم/تعداد و مدیریت خطای auth/quota/storage.
- جست‌وجو و enrichment چندمنبعی همراه provenance و تفکیک واقعیت تأییدشده از حدس مدل.
- ترجمهٔ قطعه‌ای متن طولانی، واژه‌نامهٔ دامنه‌ای و حفظ متن اصلی در شکست ترجمه.
- تست‌های provider/pipeline و کنترل دسترسی/اندازهٔ درخواست.
- انتقال فقط برای فیلدهای HEAVIX: عنوان/شرح آگهی، مشخصات فنی، برند/مدل، دسته‌بندی، خدمات، مقاله و محتوای بازار؛ منابع اختصاصی پروژهٔ رسانه‌ای Banke Rasane منتقل نشوند.

## 8. نقشهٔ اجرایی و اولویت

### مرحلهٔ 1 — پاکسازی و تکمیل PRها
PRهای باز در گروه‌های A تا E تعیین تکلیف شوند. ابتدا CI/Preview gate، migration، ثبت آگهی/رسانه، quota/payment و performance. پرداخت و migration بدون تست end-to-end و سازگاری داده merge نشوند.

### مرحلهٔ 2 — تثبیت Integration
تمام اصلاحات ضروری در یک خط canonical؛ CI و Preview همان commit. سرعت فرم ثبت آگهی، رسانه، taxonomy/transaction types و مسیرهای عمومی در Preview سنجیده و اصلاح شود.

### مرحلهٔ 3 — همسان‌سازی Main
فقط پس از عبور از دروازهٔ بخش 6؛ اختلاف‌ها و استثناها ثبت شوند.

### مرحلهٔ 4 — AI و حذف ZAI
inventory همهٔ references در source، package، config، scripts، tests، workflows و docs؛ جایگزینی مرکزی با Workers AI Llama/Moondream؛ حذف SDK و envهای بلااستفاده پس از اثبات نبود مصرف‌کننده؛ تست provider، gateway، security، فارسی و Preview.

### مرحلهٔ 5 — جست‌وجو، enrichment و ترجمه
adapterهای retrieval با provenance؛ ترجمهٔ سازگار با فیلدهای HEAVIX؛ تست timeout، fallback، duplicate و عدم از دست رفتن داده؛ مشاهدهٔ جریان‌ها در Preview.

## 9. Snapshot تعیین تکلیف PRها در زمان ثبت سند

این جدول snapshot است؛ قبل از هر اقدام وضعیت GitHub دوباره خوانده شود.

| PR | موضوع | تصمیم/وضعیت ثبت‌شده |
|---|---|---|
| #673 | Cloudflare build heap exhaustion | باز و Draft؛ علت build و CI دقیق باید بررسی شود |
| #668 | پرداخت/سهمیهٔ ویژه‌سازی | باز و Draft؛ شاخهٔ قدیمی با Integration متفاوت؛ Verify سه assertion قدیمی را شکست؛ transplant کورکورانه ممنوع |
| #667 | exact-commit Preview gate | منبع قدیمی؛ نسخهٔ canonical در #675 ساخته شد |
| #675 | exact-commit Preview gate روی Integration | Draft؛ CI run #49792569005 سبز؛ workflow و Preview تأیید شوند، سپس #667 تعیین تکلیف شود |
| #666 | تست رضایت‌نامهٔ ثبت آگهی | Draft؛ تست‌های اولیه ناقص/قدیمی |
| #676 | تست رضایت‌نامه و campaign opt-in روی Integration | Draft؛ CI و Preview باید ثبت شود؛ سپس #666 تعیین تکلیف شود |
| #674 | idempotent quota migration روی Integration | Draft؛ Run #49792454505 در Verify با سه assertion قرارداد قدیمی شکست خورد؛ تست‌ها اصلاح و دوباره اجرا شوند |
| #614 | migration قدیمی quota | منبع قدیمی؛ #674 transplant canonical است؛ پس از تأیید #674، #614 superseded شود |
| #611 | BigInt homepage cache | بسته شد؛ helper و مصرف آن در Integration موجود است |
| #615 | media upload/body limit | بسته شد؛ تغییرات مربوطه در Integration وجود دارد و نسخهٔ فعلی کامل‌تر است |
| #655 | browser acceptance قدیمی | بسته شد؛ مسیر E2E فعلی و data-hydration marker در Integration موجود است |
| #619 | taxonomy edge-cache | باز؛ diff/رفتار با Integration مقایسه شود، نه ادغام کامل شاخهٔ قدیمی |
| #661 | taxonomy dispatch workflow | باز؛ کاربرد و ریسک اجرای seed بررسی شود |
| #671 | wallet design document | Draft؛ طراحی به معنی پیاده‌سازی ledger یا پرداخت واقعی نیست |
| #340 | Preview hardening / dual-DB proof | Draft؛ بررسی شود کدام موارد قبلاً در Integration جذب شده‌اند |

بستن PR به معنی حذف قابلیت نیست. قبل از بستن، وجود تغییر در Integration بررسی و دلیل superseded بودن در کامنت PR ثبت شود. اگر شواهد جدید نشان داد قابلیت مفقود است، همان بخش مستقل روی Integration پیاده شود.

## 10. قالب گزارش اجباری هر گام

- کد سند: HEAVIX-OPS-001
- مرحله/موضوع
- PR و شاخه
- Base SHA / Head SHA
- فایل‌های تغییرکرده
- تست‌ها و نتیجه
- CI Run ID و وضعیت هر Job
- Preview URL و deployed SHA
- سناریوهای رفتاری اجراشده
- ریسک/محدودیت باقی‌مانده
- تصمیم: MERGE / REVISE / CLOSE-SUPERSEDED / BLOCKED
- گام بعدی مشخص

گزارش «همه‌چیز خوب است» یا «CI سبز است» بدون SHA و شواهد کافی نیست.

## 11. تاریخچهٔ سند

| نسخه | تاریخ | تغییر |
|---|---|---|
| 1.0 | 2026-12-16 | تثبیت Integration، قواعد PR و Preview، دروازهٔ Main، تفکیک شکست CI، حذف عملیاتی ZAI و نقشهٔ انتقال AI از Banke Rasane |

**قاعدهٔ نهایی:** هر بار ادامهٔ HEAVIX، ابتدا HEAVIX-OPS-001 و آخرین commit Integration خوانده شود. تصمیم جدید باید در همین سند ثبت شود؛ بازگشت به شاخهٔ قدیمی بدون دلیل مستند ممنوع است.


## 12. اصلاحیهٔ نسخهٔ 1.1 — تفکیک PWA و پلتفرم‌های نصب‌شدنی

- تاریخ: 2026-12-16
- تصمیم: Integration شاخهٔ محصول PWA است؛ Main علاوه بر هستهٔ مشترک، زیرساخت Electron دسکتاپ و بسته‌بندی/Build موبایل را حفظ می‌کند.
- اختلاف‌های Electron/Windows installer/auto-update/signing و mobile native wrapper/build/release در ممیزی با برچسب **INTENTIONAL PLATFORM DIVERGENCE** ثبت می‌شوند و عقب‌ماندگی Integration نیستند.
- Build ویندوز و موبایل فقط در انتهای تکمیل Integration و مرحلهٔ نهایی انتشار اجرا می‌شود؛ برای هر اصلاح عادی لازم نیست.
- پس از هر PR پذیرفته‌شده در Integration، checkpoint و گزارش آماده می‌شود و پیش از همسان‌سازی Main از کارفرما تأیید صریح گرفته می‌شود. توسعهٔ Integration در این فاصله ادامه می‌یابد.
- PRهای تکراری که در این نوبت با دلیل جایگزین شدند: #673 ← #678، #667 ← #675، #614 ← #674. سه PR قدیمی با توضیح superseded بسته شدند؛ تغییرات جایگزین حفظ شدند.
- PR #678 و #674 در CI موفق شدند، اما Preview-specific diagnostics در هر دو Run به‌صورت skipped ثبت شد؛ بنابراین تا زمان مشاهدهٔ Preview و تأیید همان SHA، ادغام آن‌ها مجاز نیست.
- PR #676 تست‌های رضایت‌نامه را به‌روز می‌کند، اما browser E2E jobs در CI مربوطه skipped بودند؛ اجرای واقعی در Preview همچنان شرط پذیرش است.
- PR #619 در مقایسه با Integration قدیمی/ناهمسان است؛ endpoint transaction-types و TransactionTypePicker یکسان‌اند و Integration در NewListingWizard و page مسیرهای جدیدتری دارد. انتقال کامل PR ممنوع؛ فقط patch مستقل و اثبات‌شده در صورت کشف بهبود مفقود قابل انتقال است.


### اصلاحیهٔ 1.1.1 — نتایج تعیین تکلیف شاخه‌ها و PRها

- PR #677 (HEAVIX-OPS-001) با commit ادغام‌شدهٔ `daac5f1e919841f609d18970c6ac108111da7e64` وارد Integration شد؛ اصلاحیه‌های PWA/Electron و چرخهٔ sync نیز در commitهای بعدی سند روی Integration ثبت شدند.
- PR #673 بسته شد؛ patch آن عیناً در PR canonical #678 حفظ شده است.
- PR #667 بسته شد؛ patch آن عیناً در PR canonical #675 حفظ شده است.
- PR #614 بسته شد؛ migration idempotent و تست آن در PR canonical #674 حفظ شده است.
- PR #661 بسته شد؛ نسخهٔ Integration از workflow بذر Preview قابلیت‌های بیشتری (machine taxonomy و dry-run/apply) دارد و PR قدیمی Main نباید جایگزین آن شود.
- PR #435 بسته شد؛ patch مربوط به sidecar محلی قدیمی بود و با معماری فعلی B2 sidecar در Integration قابل‌انتقال نیست.
- PR #508 بسته شد؛ سیاست CSRF فعلی Integration شامل Production canonical origin و کنترل اختصاصی Cloudflare Preview است و از patch قدیمی Main کامل‌تر است.
- PR #678 CI Run `49797920515` موفق؛ PR #674 CI Run `49797624670` موفق؛ هر دو Preview migration diagnostics را skipped داشتند و هنوز مجوز ادغام ندارند.
- PR #675 CI Run `49792581565` موفق، اما Preview deploy/gate واقعی در آن Run اجرا نشده است.
- PR #676 CI Run `49793395947` موفق بود، اما دو browser E2E job برای Sale و Wanted skipped شدند؛ Preview browser acceptance هنوز لازم است.
- PR #619: بخش‌هایی از cache headers و transaction-type cache در Integration موجود است؛ شاخهٔ PR ۱۹ فایل و کد قدیمی‌تر دارد و در NewListingWizard/page با Integration اختلاف دارد. ادغام کلی ممنوع؛ فقط تفاوت مستقل و اثبات‌شده در صورت نیاز منتقل شود.
- PR #668: شاخهٔ ۶۰-commit و ۲۴-file دارای پیاده‌سازی‌های قدیمی‌تر در listing/payment/wizard نسبت به Integration است؛ قابلیت‌های آن باید موردبه‌مورد تطبیق داده شوند. ادغام کلی ممنوع.
- PR #340 یک PR حجیم برای انتقال Integration به Main است؛ فقط پس از درخواست تأیید sync از کارفرما و عبور از دروازهٔ بخش 6 قابل استفاده است. اختلاف‌های Electron/Mobile باید به‌عنوان platform divergence حفظ شوند.

- PR #619 پس از مقایسهٔ فایل‌به‌فایل بسته شد: transaction-types route و picker عیناً در Integration وجود دارند؛ cache headers در taxonomy endpoint موجود است؛ fallback script/workflow و تست‌ها نسخهٔ جدیدتری در Integration دارند و wizard/page در شاخهٔ PR قدیمی‌تر است. ادغام کلی آن خطر regression داشت.
- PR #400 فعلاً در گروه **B — نیازمند transplant انتخابی** باقی می‌ماند: ایدهٔ fail-closed seed guard و حذف compatibility claims بدون مدرک مفید است، اما query به `pg_control_system()` و کنترل database OID باید با مجوزهای واقعی دیتابیس Preview و workflow فعلی تطبیق داده شود؛ ادغام مستقیم شاخهٔ قدیمی ممنوع است.


## 13. دروازهٔ اجباری بررسی تمام کامنت‌ها و Reviewها پیش از ادغام PR

این بخش برای جلوگیری از گم‌شدن تصمیم‌ها و بازخوردهای ثبت‌شده در GitHub الزامی است.

پیش از هر Merge یا Squash merge، مسئول ادغام باید timeline کامل PR را از GitHub دریافت و بررسی کند؛ بررسی فقط توضیحات PR یا آخرین Review کافی نیست.

مواردی که باید خوانده شوند:
1. تمام Issue/Conversation comments از ابتدا تا لحظهٔ تصمیم ادغام.
2. تمام Review submissions شامل APPROVED، CHANGES_REQUESTED و COMMENTED.
3. تمام Inline review comments روی فایل‌ها و خطوط diff، همراه پاسخ‌ها و threadهای resolve/unresolve.
4. اشاره‌ها و درخواست‌های مدیر پروژه/کارفرما، تصمیم‌های معماری، هشدارهای امنیتی، داده‌ای، migration، Preview و انتشار.
5. آخرین وضعیت گفتگو پس از آخرین commit؛ اگر پس از آخرین بررسی کامنت جدیدی ثبت شده باشد، بررسی باید تکرار شود.

قواعد تصمیم:
- هر درخواست تغییر یا blocker حل‌نشده مانع ادغام است.
- هر تصمیم/قید معماری در کامنت‌ها باید با HEAVIX-OPS-001 تطبیق داده شود؛ اگر با سند تعارض دارد، ادغام متوقف و سند/تصمیم روشن شود.
- کامنتی که پاسخ گرفته اما تغییر متناظر در diff یا تست دیده نمی‌شود، حل‌شده فرض نمی‌شود.
- Review قدیمی باید با آخرین head SHA تطبیق داده شود؛ تغییر head می‌تواند نیازمند Review مجدد باشد.
- کامنت‌های ربات/CI نیز برای خطاهای واقعی و هشدارهای تکرارشونده بررسی شوند؛ صرفاً به‌دلیل خودکار بودن نادیده گرفته نشوند.
- قبل از ادغام، در گزارش PR صریحاً ثبت شود: «Conversation comments، inline review comments و review submissions تا زمان بررسی خوانده شدند»؛ تعداد/موارد باز و نتیجهٔ تعیین تکلیف ذکر شود.
- پس از بررسی نهایی و درست پیش از Merge، timeline یک‌بار دیگر refresh شود تا کامنت تازه‌ای جا نمانده باشد.
- اگر ابزار نتواند همهٔ صفحات/threads را بخواند یا وضعیت کامل قابل‌اثبات نباشد، PR در وضعیت BLOCKED می‌ماند؛ ادغام حدسی ممنوع است.

چک‌لیست اجباری پیش از Merge:
- [ ] آخرین base/head SHA تأیید شد.
- [ ] Diff و فایل‌های تغییرکرده بازبینی شدند.
- [ ] تمام Conversation/Issue comments خوانده شدند.
- [ ] تمام inline review comments و پاسخ‌ها خوانده شدند.
- [ ] تمام review submissions و وضعیت approval خوانده شدند.
- [ ] تمام درخواست‌ها و blockerها تعیین تکلیف و با diff/test اثبات شدند.
- [ ] کامنت جدیدی پس از بررسی نهایی ثبت نشده است.
- [ ] CI و Preview روی همان head SHA معتبرند.
- [ ] نتیجه و شواهد در گزارش ادغام ثبت شد.

این کنترل برای همهٔ PRها، حتی PRهای کوچک، مستنداتی، Dependabot و PRهای انتقال Main نیز برقرار است. استثنا فقط با ثبت دلیل و تأیید صریح کارفرما مجاز است.

### یادداشت مرجع برای یادآوری
کد یکتا و پایدار این سند: **HEAVIX-OPS-001**. ارجاع کارفرما به این کد به معنی بازخوانی آخرین نسخهٔ همین فایل در شاخهٔ canonical Integration و ادامهٔ اجرای همین روش است.

## 14. اصلاحیهٔ اجرایی 1.2 — بستن کامل چرخهٔ PRها، Preview فقط با GitHub و سپس Fast-forward نهایی Main

- تاریخ تصمیم: 2026-12-16
- این اصلاحیه بر هر عبارت قبلی سند که با ترتیب جدید تعارض دارد اولویت دارد.
- هیچ ابزار مرورگر پولی، سرویس اتوماسیون پولی، اعتبار خارجی یا شارژ حساب ثالث در پروژه و روند آزمون HEAVIX استفاده نمی‌شود.
- Preview فقط با امکانات خود GitHub انجام می‌شود: GitHub Actions، workflow dispatch/push، job logs، artifacts، deployment/status checks و URLای که workflow رسمی Preview در خروجی ثبت می‌کند. تست تعاملی فقط با Playwright/Chromium موجود در GitHub Actions و علیه Preview انجام شود. اگر workflow یا دسترسی لازم موجود نیست، باید آن را در مخزن اصلاح کرد؛ از ابزار بیرونی پولی جایگزین استفاده نشود.
- Cloudflare فقط میزبان/اجرای Worker و مقصد Preview است؛ برای تشخیص وضعیت، شواهد باید از GitHub Actions و خروجی رسمی workflow ثبت شوند. Buildهای Cloudflare خارج از workflowهای مجاز و سهمیه‌بری غیرضروری انجام نشوند. Production و دیتابیس زنده همچنان خارج از محدوده‌اند.

### ترتیب قطعی کار تا همگام‌سازی Main

**مرحله A — ممیزی کامل تمام PRهای باز**
1. فهرست کامل تمام PRهای باز مخزن HEAVIXIR/z-ai-2 از GitHub دریافت شود؛ جست‌وجو باید صفحه‌بندی شود تا فقط 100 نتیجهٔ اول یا یک snapshot ناقص، «فهرست کامل» تلقی نشود.
2. PRها بر اساس base branch، head branch، وضعیت Draft، زمان، تعداد commit/file، آخرین CI، ارتباط با Integration و تکراری/stacked بودن گروه‌بندی شوند.
3. برای تک‌تک PRها: metadata، diff کامل، فایل‌های تغییرکرده، timeline کامل comments، inline review threads (resolved/unresolved)، review submissions، CI runs/jobs/logs و ارتباط با سایر PRها بررسی شود.
4. هر قابلیت با کد فعلی canonical Integration مقایسه شود؛ وجود قابلیت باید با فایل/تابع/تست مشخص اثبات شود، نه صرفاً توضیح PR.
5. برای هر PR یکی از تصمیم‌های زیر با دلیل ثبت شود:
   - MERGE INTO INTEGRATION: تغییر لازم، غیرتکراری، امن، تست‌شده و مبتنی بر Integration جاری است.
   - SELECTIVE TRANSPLANT: فقط قابلیت مفقود و مفید به یک شاخهٔ تازه از Integration منتقل می‌شود؛ سپس PR منبع پس از اثبات انتقال superseded بسته می‌شود.
   - CLOSE-SUPERSEDED: تمام قابلیت‌ها در Integration وجود دارند یا PR با نسخهٔ canonical جدیدتر جایگزین شده است؛ پیش از بستن، شواهد و لینک PR جایگزین در کامنت ثبت شود.
   - CLOSE-REJECTED: تغییر با معماری/امنیت/نیاز محصول ناسازگار است؛ دلیل فنی و ریسک در کامنت ثبت شود.
   - BLOCKED: اطلاعات، دسترسی، تصمیم مالک یا شواهد لازم ناقص است؛ PR باز می‌ماند و مانع مشخص گزارش می‌شود.
6. هیچ PR مفیدی صرفاً برای کم‌کردن تعداد PRها بسته نشود. ابتدا انتقال/ادغام و تست روی Integration، سپس بستن PR منبع.
7. PRهای بزرگ، قدیمی یا متشکل از چند قابلیت باید به اجزای مستقل شکسته و فقط patchهای موردنیاز منتقل شوند؛ merge کامل branch قدیمی ممنوع است مگر آنکه diff و base/head دقیقاً ثابت کنند بدون regression و مطابق معماری است.

**مرحله B — تثبیت شاخهٔ Integration و صفرکردن PRهای باز مربوط به آن**
1. تمام PRهایی که base آن‌ها شاخهٔ canonical Integration است باید یکی‌یکی تعیین تکلیف شوند.
2. تغییرات لازم به Integration وارد شوند؛ PRهای منبع پس از ادغام یا انتقال اثبات‌شده بسته شوند؛ PRهای تکراری/منسوخ با کامنت مستند بسته شوند.
3. تمام کامنت‌ها و Reviewها طبق بخش 13، پیش از هر merge و تازه‌سازی درست پیش از آن، بررسی شوند.
4. پس از هر merge، CI کامل روی SHA جدید اجرا شود؛ Preview همان SHA از طریق GitHub Actions deploy و تست شود. هر skipped، cancelled، pending یا missing job موفقیت محسوب نمی‌شود.
5. PRهای مسدودشده تا رفع blocker باز می‌مانند؛ مرحلهٔ Main شروع نمی‌شود تا تمام PRهای باز مرتبط با Integration یا تعیین تکلیف و بسته شده باشند یا با دلیل روشن در فهرست blockerهای مالک ثبت شده باشند. هدف نهایی این مرحله صفر PR بازِ حل‌نشده برای Integration است.
6. پس از تثبیت، یک ممیزی نهایی از همهٔ PRهای باز مخزن انجام شود تا PR پنهان/قدیمی/stacked که قابلیت Integration را تغییر می‌دهد جا نماند. PRهای غیرمرتبط با Integration (مثلاً تغییرات اختصاصی Main/Electron/mobile) حذف یا به Integration منتقل نمی‌شوند؛ جداگانه با برچسب platform divergence نگهداری می‌شوند.

**مرحله C — دروازهٔ پذیرش Integration**
- CI روی SHA نهایی Integration سبز و کامل باشد؛ نام هر job و نتیجه ثبت شود.
- تست‌های unit/contract/integration، security، build، Workerd runtime و Playwright/Chromium متناسب با تغییرات اجرا شوند.
- Preview از GitHub Actions روی همان SHA deploy شده و URL و deployed SHA با هم تطبیق داده شوند.
- مسیرهای حیاتی شامل صفحهٔ اصلی، login، /listings, /listings/new، بارگذاری انواع معامله، انتقال Step 1 به Step 2، taxonomy، upload رسانه، جزئیات آگهی، درخواست خرید، خدمات، حساب و پنل مدیریت طبق ماتریس پذیرش تست شوند.
- performance با زمان‌های اندازه‌گیری‌شده از jobهای GitHub و لاگ‌های Preview گزارش شود؛ ادعای «سریع شد» بدون عدد و baseline ممنوع است.
- migration فقط در Preview و با gate، backup/restore proof و تأیید مالک مجاز است؛ صرف CI یا Preview deploy مجوز اجرای migration نیست.
- هیچ Production deploy، Production migration، seed روی دیتابیس زنده یا مصرف سهمیهٔ غیرضروری Cloudflare انجام نشود.

**مرحله D — Fast-forward نهایی Main**
1. Main تا تکمیل مراحل A تا C دست‌نخورده می‌ماند؛ PR مستنداتی #679 که پیش از موعد باز شده بود، بخشی از این ترتیب محسوب نمی‌شود و باید به‌عنوان sync زودهنگام بسته/تعلیق شود.
2. پس از اتمام همهٔ PRهای Integration و پذیرش نهایی، base/head و merge-base با GitHub compare بررسی شود. شرط fast-forward: Main ancestor شاخهٔ Integration باشد و Main هیچ commit اختصاصی جدیدی نداشته باشد که نیازمند حفظ/بازپایه‌گذاری باشد.
3. اگر fast-forward ممکن و امن بود، فقط یک sync نهایی Integration→Main انجام شود؛ نه syncهای پراکنده بعد از هر PR. اگر Main commits جلوتر/موازی داشت، ابتدا اختلاف‌ها بررسی و فقط پس از حل تعارض‌ها و حفظ platform-specific files اقدام شود.
4. در همگام‌سازی، زیرساخت Electron دسکتاپ، Windows installer/signing/auto-update و mobile native/installable infrastructure اختصاصی Main حفظ شود. Integration شاخهٔ PWA باقی می‌ماند؛ نبود این فایل‌ها در Integration regression محسوب نمی‌شود.
5. پیش از هر merge/sync به Main، تمام کامنت‌ها، Reviewها، diff و CI همان PR مطابق بخش 13 بررسی شود. پس از sync، CI مناسب Main اجرا شود؛ بسته‌های Windows/mobile فقط در مرحلهٔ نهایی release و نه برای هر تغییر ساخته شوند.
6. Fast-forward به Main به معنی Production deploy یا migration نیست؛ انتشار Production نیازمند تصمیم/مجوز مستقل مالک است.

### سیاست Preview و هزینه
- ممنوع: TinyFish یا هر مرورگر/اتوماسیون پولی، شارژ wallet، ابزار پولی ثالث یا fallback پولی برای Preview.
- مجاز: GitHub Actions workflowهای موجود، GitHub-hosted runners در سهمیهٔ موجود، artifacts، logs، deployment status و تست‌های Playwright/Chromium موجود.
- اگر GitHub Actions یا GitHub-hosted runner به محدودیت quota/permissions برخورد کرد، گزارش دقیق داده شود و workflow بهینه شود؛ از ابزار پولی جایگزین استفاده نشود.
- سهمیهٔ Cloudflare باید با کنترل روزانه و workflowهای لازم مدیریت شود؛ Build غیرضروری، تکراری یا دستی انجام نشود.
- تمام Preview tests باید به یک SHA دقیق متصل باشند و URL، run ID، artifact/log و نتیجه قابل ممیزی ارائه کنند.

### Snapshot اولیهٔ PRهای باز در شروع اصلاحیه 1.2
در snapshot جست‌وجوی GitHub در 2026-12-16 دست‌کم 100 PR باز دیده شد؛ از جمله #679, #340, #678, #674, #666, #676, #668, #675, #671, #400, #608, #606, #612, #609, #607, #605, #376, #448, #439, #436, #433, #428, #434, #427, #432, #431, #430, #425, #424, #423, #422, #421, #420, #419, #417, #418, #416, #415, #413, #401, #399, #398, #369, #366, #363, #182, #218, #216, #163, #289, #261, #277, #265, #201, #209, #210, #169, #168, #166, #211, #263, #267, #264, #246, #232, #231, #230, #228, #227, #226, #225, #224, #223, #222, #221, #305, #188, #314, #195, #262, #269, #268, #266, #205, #274, #280, #279, #278, #213, #215, #220, #212, #219, #217, #229, #203, #208, #207, #206 و #204.
این فهرست صرفاً snapshot اولیه است و کامل‌بودن آن با صفحه‌بندی باید دوباره ثابت شود. PRها نباید فقط بر اساس شماره یا عنوان bulk-close شوند؛ هرکدام باید با روند مرحله A تعیین تکلیف شوند.

### اصلاح ترتیب‌های قبلی
- عبارت قبلی «پس از هر PR پذیرفته‌شده، برای sync Main اجازه گرفته شود» با این اصلاحیه جایگزین می‌شود: PRها ابتدا به‌صورت کامل در Integration تعیین تکلیف و بسته می‌شوند؛ سپس فقط یک fast-forward نهایی Main انجام می‌شود.
- PR #679 نباید قبل از اتمام Integration به Main ادغام شود. اگر باز است، کامنت تعویق sync ثبت و PR بسته شود؛ نسخهٔ canonical سند در Integration باقی می‌ماند و همراه fast-forward نهایی منتقل خواهد شد.
- در هر گفت‌وگو، ابتدا آخرین سند از Integration و فهرست کامل PRهای باز GitHub خوانده شود. کد مرجع همچنان HEAVIX-OPS-001 است.


## 17. دفتر اقدامات و وضعیت اجرایی — به‌روزرسانی 2026-12-16، 18:59 +0330

### مرجع و کامنت GitHub
- سند مرجع: `docs/engineering/HEAVIX-OPS-001-execution-charter.md`؛ شناسهٔ یادآوری: **HEAVIX-OPS-001**.
- کامنت مرجع روی PR ایجاد سند، #677 ثبت شده است: https://github.com/HEAVIXIR/z-ai-2/pull/677#issuecomment-7771532441 . این کامنت الزام بررسی همهٔ Conversation comments، inline review comments، پاسخ‌ها و review submissions را پیش از Merge و refresh درست پیش از Merge تصریح می‌کند.
- #677 در commit `daac5f1e919841f609d18970c6ac108111da7e64` به Integration ادغام شد.

### آخرین Integration head در زمان ثبت
- `adf53b892b40ae737e509b0b8f0bdf665a3154db`.
- مقایسهٔ تمام PRهای باز باید با این SHA یا head جدیدتر تکرار شود؛ mergeable flag به‌تنهایی کافی نیست.

### اقدامات انجام‌شده در این دور
- PRهای #673، #667، #614، #661، #435، #508، #619، #675، #430، #415، #369، #363 و #366 با کامنت فنی تعیین تکلیف و بسته شدند؛ دلایل و جایگزین‌ها در بخش 16 و کامنت‌های همان PRها ثبت شده‌اند.
- PR #680 روی Integration head جاری ایجاد شد تا exact-SHA CI gate و GitHub-only Preview workflow را یکپارچه کند. head فعلی در 2026-12-16 برابر `4bac64f828924c694c54fe82228f8a13a2122eaf` و CI run `49810212795` موفق است. Legacy archive inventory و Preview read-only paired migration diagnostics skipped هستند؛ هیچ Preview deploy/Browser Acceptance موفقی از این run ادعا نمی‌شود.
- PR #681 اسناد ممیزی مدل کاتالوگ، seed safety و zero-cost rate limiter را تجمیع می‌کند. head `0417ed11e46395eddd3a639c4f27d8ba17f83744` و CI run `49809654400` موفق است؛ دو diagnostic اختیاری skipped هستند. PRهای منبع #401/#399/#398/#422 تا پذیرش #681 باز می‌مانند.
- بررسی نشان داد #674، #678 و #676 نسبت به Integration فعلی stale/diverged هستند؛ CI موفق قدیمی آن‌ها exact-head فعلی را ثابت نمی‌کند.
- به‌جای merge شاخه‌های قدیمی، transplantهای تازه ساخته شدند:
  - #682: مهاجرت idempotent سهمیه و تست قرارداد، head `bb9dfeff35e61d29b90f75b973718b01786300b9`؛ CI در حال اجرا هنگام ثبت این دفتر.
  - #683: تنظیم heap build کلودفلر، head `2bc733218fe40594dcd3b1990d9d51eb325441bb`؛ منتظر CI exact-head.
- #674/#678 تا پاس‌شدن جایگزین‌های جدید باز می‌مانند؛ هیچ DB migration یا Preview deploy انجام نشده است.

### قید قطعی Zero-Cost
- هیچ ابزار مرورگر/اتوماسیون پولی، TinyFish پولی، سرویس پولی جایگزین، شارژ wallet یا API مصرفی ثالث استفاده نمی‌شود.
- Preview فقط با GitHub Actions و GitHub-hosted runnerهای موجود انجام می‌شود. در صورت نبود دسترسی یا سهمیه، وضعیت BLOCKED ثبت می‌شود؛ پرداخت یا دورزدن محدودیت مجاز نیست.
- Cloudflare build/deploy تکراری یا دستی خارج از workflowهای مجاز ممنوع است. Production و دیتابیس زنده خارج از محدوده‌اند.

### صف باز Integration پس از ایجاد #682 و #683
در snapshot جست‌وجوی GitHub در 2026-12-16، 26 PR باز با base=Integration دیده شد:
#680, #681, #418, #417, #432, #606, #678, #674, #676, #668, #671, #608, #612, #605, #376, #448, #439, #424, #423, #422, #416, #401, #399, #398, #682, #683.
این snapshot باید قبل از هر تصمیم Merge/Close دوباره refresh شود. هدف مرحلهٔ A/B صفر PR بازِ حل‌نشده برای Integration است.

### گام‌های بعدی اجباری
1. تکمیل CI دقیق #682 و #683؛ سپس refresh تمام comments/reviews/threads، compare SHA و تصمیم merge/transplant/close. #674 و #678 فقط پس از اثبات جایگزین بسته شوند.
2. #676 را روی Integration head جدید transplant و تست قرارداد را اجرا کن؛ تست مرورگری consent فقط وقتی PASS است که GitHub Actions واقعاً browser job را اجرا کند؛ skipped را PASS نخوان.
3. #680 را تکمیل کن: GitHub Environment و required reviewer را با API رسمی بررسی کن؛ Preview فقط در صورت وجود approval gate مجاز. اگر محیط/مجوز نیست، BLOCKED و بدون Deploy.
4. #681 را پس از CI و بررسی فایل‌های مستنداتی بپذیر؛ سپس #401/#399/#398/#422 با ارجاع به #681 بسته شوند.
5. به‌ترتیب، #668 پرداخت، #671 کیف پول، #376/#416/#424 احراز هویت، #608/#612/#605 عملکرد، #448 کش، #439 مدیریت پلن، #423 proxy docs و #417/#418/#432/#606 workflow/test را بررسی و تعیین تکلیف کن.
6. تمام PRهای باز مخزن را با صفحه‌بندی بررسی کن؛ PRهای base=Main یا platform-specific فقط جداگانه طبقه‌بندی شوند.
7. تا زمانی که همهٔ PRهای Integration تعیین تکلیف نشده‌اند و CI/Preview نهایی پذیرفته نشده، هیچ Fast-forward به Main انجام نشود. پس از تکمیل، فقط یک Fast-forward نهایی با حفظ زیرساخت Electron/Mobile اختصاصی Main انجام شود؛ Production نیازمند مجوز جداگانه است.

### گزارش‌دهی و توقف
هر گام باید خروجی قابل مشاهده داشته باشد: لینک PR/کامنت، commit SHA، Run ID، job status یا دلیل BLOCKED. نمایش عنوان ثابت یا پیام «در حال بررسی» بدون اقدام/شاهد، پیشرفت محسوب نمی‌شود. اگر عملیات به tool response یا approval وابسته است، این وابستگی و آخرین نتیجه باید صریح گزارش شود.


## 18. دفتر ثبت اجرایی — ممیزی و انتقال‌های 2026-12-16

این بخش snapshot اجرایی پس از اصلاحیهٔ 1.2 است و باید پیش از هر merge/close با GitHub تازه‌سازی شود.

### خط مبنا و صف

- Canonical Integration در زمان ثبت این بخش: `adf53b892b40ae737e509b0b8f0bdf665a3154db`.
- Main در زمان ثبت: `2654296cbddd1a65c170b355119e83ee6d46dc22`.
- GitHub Search در این نوبت 97 PR باز در کل مخزن نشان داد؛ 26 PR در snapshot صف Integration شامل #376, #398, #399, #401, #416, #417, #418, #422, #423, #424, #432, #439, #448, #605, #606, #608, #612, #668, #671, #676, #678, #680, #681, #682, #683 و #684 بودند. این شمارش باید در ادامه با جست‌وجوی صفحه‌بندی‌شده کامل شود؛ 97 نتیجه سقف یک صفحهٔ Search است و کامل‌بودن کل مخزن را ثابت نمی‌کند.

### Workflow و PRهای جاری

- #680: CI run `49810212795` روی head `4bac64f828924c694c54fe82228f8a13a2122eaf` موفق بود؛ هنوز Preview deploy و browser acceptance روی همان SHA اثبات نشده است. در این شاخه، canonical deploy workflow به manual-dispatch-only محدود شده و Environment `heavix-preview-deploy` و exact-SHA CI gate حفظ شده‌اند. وضعیت reviewer protection باید توسط خود Workflow به‌صورت fail-closed بررسی شود.
- #681: مستندات کاتالوگ/seed/rate-limit و این دفتر ثبت؛ CI run `49836380252` روی head `f1c7ad596e9b136cbf2ab44b34216a316f84b993` موفق است. Jobهای Legacy archive inventory و Preview read-only paired migration diagnostics به‌صورت skipped مانده‌اند؛ چون PR مستنداتی است، هیچ seed یا migration اجرا نشده است.
- #682: CI run `49836393944` روی head `bb9dfeff35e61d29b90f75b973718b01786300b9` موفق است؛ دو diagnostic اختیاری skipped هستند. migration idempotent است، اما هیچ Preview DB preflight یا migration اجرا نشده؛ ادغام تا فراهم‌شدن شواهد read-only لازم BLOCKED می‌ماند.
- #683: CI run `49836401814` روی head `2bc733218fe40594dcd3b1990d9d51eb325441bb` موفق است؛ دو diagnostic اختیاری skipped هستند. Build proof در GitHub Actions موفق است، اما deploy واقعی Preview هنوز تأیید نشده است.
- #684: انتقال تست‌های consent به Integration جاری. WANTED browser acceptance در runهای `49836991166` و `49837956108` موفق بود. SALE ابتدا در callback navigation و سپس در browser fetch با خطا مواجه شد؛ لاگ دوم نشان داد `TypeError: Failed to fetch`. اصلاح بعدی از Playwright BrowserContext APIRequestContext برای دنبال‌کردن callback استفاده می‌کند؛ head جدید `0115e2e3b6249c16ea428659ab466bc1c403189a` باید دوباره CI و هر دو browser workflow را بگذراند. هیچ پرداخت واقعی اجرا نشده است.
- #685: transplant مستقل PR #432 برای `redact_query_string` در telemetry پایه و Preview؛ head `73987d4f9c873d4c32e30352f5be16353c2e2dd9`، CI در زمان ایجاد در حال اجرا.
- #686: transplant مستقل PR #423 برای مستندسازی trust boundary بین Cloudflare/Caddy و IP؛ head `84cce41cc065e0b9685e355512f204e8a3c3af01`، CI در زمان ایجاد در حال اجرا. وضعیت واقعی firewall/origin همچنان اثبات نشده و هیچ تغییر production مجاز نیست.
- #687: transplant مستقل PR #424 برای رد حساب غیرفعال/ایمیل تأییدنشده در Server Action login؛ head `24970354b220eecfad27c294aa8ece8e715b4962`، CI در زمان ایجاد queued بود. API login از قبل همین guard را داشت؛ Server Action هم‌اکنون هم‌راستا می‌شود.
- #674 به‌عنوان منبع قدیمی سهمیه، پس از transplant به #682 بسته شد. #678 و #676 تا پذیرش جانشین‌های #683 و #684 باز می‌مانند.

### روابط supersession که هنوز مشروط‌اند

- #432 ← #685 (فقط پس از CI و review #685).
- #423 ← #686 (فقط پس از CI و review #686).
- #424 ← #687 (فقط پس از CI و review #687).
- #417 و #418 ← #680، مشروط به پذیرش کامل workflowهای manual-only و exact-SHA Preview.
- #606 ← #680 فقط در صورتی که مرور فایل workflow و artifact ثابت کند Step 2 native fallback در acceptance واقعی همان SHA پوشش داده می‌شود.
- #398، #399، #401 و #422 ← #681؛ بستن منبع فقط پس از ادغام #681.
- #668 و #439 هر دو با پرداخت/اشتراک هم‌پوشانی دارند؛ هیچ transplant موازی از این دو انجام نشود تا مسیر canonical پرداخت و کاتالوگ اشتراک به‌صورت واحد طراحی شود.

### قاعدهٔ ادامه

هیچ‌یک از headهای سبز بالا به‌تنهایی مجوز merge نیستند: exact-SHA Preview و پذیرش رفتاری، و برای migrationها gate داده‌ای، همچنان الزامی است. PRهای مستقل می‌توانند هم‌زمان پیش بروند؛ PRهای هم‌پوشان پرداخت، auth، wizard و deploy باید سریالی و بر پایهٔ یک successor canonical مدیریت شوند. تمام ابزارهای خارجی پولی و هزینهٔ خارج از سهمیه ممنوع‌اند.


## 19. دفتر ثبت اجرایی — وضعیت مالی، PRهای successor و CI registry — 2026-12-17

### خط مبنای تازه
- Canonical Integration base هنگام ایجاد successorهای این دور: `adf53b892b40ae737e509b0b8f0bdf665a3154db`.
- جست‌وجوی تازه برای `base=integration/preview-readiness-workerd-2026-11-15` پس از تعیین تکلیف سه PR قدیمی، تعداد **30 PR باز** برگرداند. فهرست دقیق:
  #376, #398, #399, #401, #416, #422, #423, #424, #432, #439, #448, #605, #608, #612, #668, #671, #676, #678, #681, #682, #683, #684, #685, #686, #687, #688, #689, #690, #691, #692.
- جست‌وجوی کل مخزن به سقف 100 نتیجه رسید؛ این عدد کل PRهای باز را ثابت نمی‌کند. PRهای قدیمی‌تر/شاخه‌های Main باید با جست‌وجوی بازه‌ای جداگانه بررسی شوند.

### ممیزی مالی و تصمیم‌های successor
- #668 پرداخت ویژه/سهمیه، 61 commit عقب و 60 commit جلو بود؛ Merge مستقیم ممنوع. انتقال انتخابی روی HEAD جاری در #689 انجام شد. فرض قدیمی `PENDING_PAYMENT` و payment-create عمومی بدون تطبیق با lifecycle فعلی Integration کپی نشد.
- #439 مدیریت پلن اشتراک، 266 commit عقب بود و چند دامنهٔ مستقل AI/media/entitlement را مخلوط می‌کرد. فقط UI مدیریت کاتالوگ و validation ویژگی‌های typed به #691 منتقل شد. Resolver و enforcement سهمیه/AI عمداً خارج ماند تا رجیستری کلید و نقاط enforcement مستقل طراحی و تست شوند.
- #671 فقط سند طراحی Wallet بود، نه Wallet اجرایی. سند آن به successor مستنداتی #692 منتقل شد. هیچ Wallet Ledger، موجودی قابل برداشت، top-up، settlement یا balance mutation در محصول وجود ندارد.
- #689: پرداخت مستقل اشتراک، ادامه‌دادن intent ویژه‌سازی زرین‌پال، بررسی رسید دستی برای SUBSCRIPTION و FEATURED_LISTING، صف بررسی رسید Admin و تفکیک آمار مالی بر اساس ارز. هیچ DB زنده یا پرداخت واقعی لمس نشده است.
- #691: مدیریت DB-driven پلن‌ها و typed feature metadata؛ این metadata تا اتصال هر کلید به enforcement سمت سرور صرفاً کاتالوگ/نمایش است.
- #692: انتقال صرفاً مستند Wallet؛ بدون schema، migration، UI یا پرداخت.
- #668/#439/#671 تا پذیرش successorهای مربوط باز می‌مانند؛ سپس با کامنت superseded بسته می‌شوند.

### ممیزی پول و محدودیت ادعا
- قیمت مصوب ویژه‌سازی تکی در کد/سند: 100,000 تومان؛ این مبلغ به‌معنی وصول وجه نیست.
- کاتالوگ اشتراک فعلی در مستندات تجاری: PRO ماهانه 500,000 تومان و PREMIUM ماهانه 1,000,000 تومان؛ مبلغ واقعی checkout باید از رکورد فعال SubscriptionPlan و payment snapshot خوانده شود.
- پرداخت آنلاین ویژه‌سازی در Integration مسیر callback دارد، اما intent ساخته‌شده در زمان ساخت Listing می‌توانست بدون providerReference باقی بماند؛ اصلاح resume در #689 انجام شده و هنوز CI/Preview نهایی لازم دارد.
- بررسی رسید دستی ویژه‌سازی قبلاً به‌طور کامل به entitlement متصل نبود؛ #689 آن را با helper مشترک و بررسی receiptUrl/receiptSubmittedAt به تراکنش تأیید وصل می‌کند.
- جمع‌زدن amount با ارزهای مختلف در آمار Admin نامعتبر بود؛ #689 آمار pending/paid را به تفکیک currency برمی‌گرداند.
- موجودی/بدهی/طلب واقعی کاربران از این ممیزی قابل استخراج نیست؛ هیچ دسترسی مجاز به رکوردهای مالی Production انجام نشده و هیچ مبلغی به‌عنوان مانده واقعی گزارش نمی‌شود.

### CI registry blocker و راهکار بدون هزینه
- #688 و #689 روی workflow قدیمی با خطاهای pull از Docker Hub مواجه شدند: PostgreSQL با 429/auth و Bun با 401. این رخداد پیش از تست‌های محصول بود و verdict کد محسوب نمی‌شود.
- #690 مسیر imageهای PostgreSQL و Bun را به public Google registry cache منتقل کرد؛ PR مستقل، بدون secret، registry login، حساب AWS یا ابزار پولی.
- #690 در run اولیه `49903105755` نشان داد PostgreSQL و Bun از mirror بدون Docker Hub pull می‌شوند؛ تنها مانع باقی‌مانده image سوم Caddy بود که در تست و workflow هنوز از Docker Hub pull می‌شد و با 429 شکست خورد. این دو مرجع به `mirror.gcr.io/library/caddy:2-alpine` تغییر یافتند.
- head جدید #690 برابر `e0e3b23e7a085fe3378e39d52c7c38ad7d0e8d03` و run جدید `49904700013` در حال اجراست؛ نتیجه نهایی exact-SHA هنوز ثبت نشده است.
- #691 نیز به‌دلیل workflow قدیمی و Docker Hub در CI شکست خورد؛ پس از پذیرش #690 باید exact-head CI آن مجدداً اجرا شود.
- پس از پذیرش #690، CI دقیق #688 و #689 نیز باید دوباره اجرا شود؛ شکست قبلی آن‌ها را نباید به‌عنوان شکست کد ثبت کرد.

### وضعیت browser/Preview
- #684 در SHA `0115e2e3b6249c16ea428659ab466bc1c403189a`، CI اصلی و browser acceptance مربوط به SALE و WANTED موفق داشت؛ diagnosticهای Legacy archive و Preview paired migration skipped باقی ماندند. طبق قاعدهٔ این سند، skipped برابر PASS نیست؛ PR Draft می‌ماند.
- #680 با merge SHA `420c02505baaadf92e9a2ea0475fa27c7788c93a` در Integration ادغام شد؛ #417، #418 و #606 پس از انتقال کامل workflow/script canonical با کامنت بسته شدند. این merge هیچ Preview deployی اجرا نکرد.
- Push CI روی merge SHA در run `49904415599` شکست خورد: سه job به‌علت Docker Hub pull/Initialize containers و Docker build متوقف شدند؛ Workerd smoke، TLS proof و Cloudflare compatibility موفق بودند. Preview تا رفع این CI blocker اجرا نشده است.
- #680 workflow manual-only است و در connector فعلی ابزار dispatch مستقیم `workflow_dispatch` در دسترس نیست؛ پس از سبزشدن push CI، اجرای Preview نیازمند Run workflow از GitHub Actions و عبور از Environment approval است.
- #682 migration و #683 Docker heap fix تا اجرای gateهای دقیق و شواهد Preview/diagnostics، مجوز Merge یا DB operation ندارند.
- #688 موشن Hero/Holo Cards هنوز دروازهٔ CI/Preview را نگذرانده است؛ هیچ ادعای اجرای نهایی موشن در سایت زنده مجاز نیست.

### تصمیم موازی‌سازی
- #689 (checkout/payment lifecycle)، #690 (CI registry)، #691 (admin plan catalog) و #692 (wallet architecture doc) روی فایل‌های جدا و مرزهای متفاوت ساخته شدند؛ موازی‌سازی فقط در همین محدودهٔ غیرمتداخل انجام شد.
- هر تغییر بعدی در یک فایل مشترک payment/subscription باید سریالی و بر اساس successor پذیرفته‌شده انجام شود.
- هیچ PR در این بخش به Main ادغام نشده؛ هیچ Production deploy، migration، seed، top-up، refund یا تغییر واقعی موجودی انجام نشده است.
