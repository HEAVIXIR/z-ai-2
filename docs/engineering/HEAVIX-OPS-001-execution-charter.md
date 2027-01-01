# HEAVIX — سند جامع حاکمیت و اجرای مهندسی

- کد مرجع پایدار: **HEAVIX-OPS-001**
- نسخه: 3.92
- تاریخ ثبت: 2026-12-16 (آخرین به‌روزرسانی اجرایی: 2027-01-01)
- آخرین بازنگری اجرایی: 2027-01-01 (ثبت وضعیت exact Integration HEAD 636b7e11، CI/OpenNext، مرز Backup/Restore و اولویت‌های تکمیل در بخش 16.106)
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

## 1.1 مرز قطعی زیرساخت و محیط‌های اجرا — تأیید مالک، 2026-12-18

این بند اصلاح معماری و مرجع قطعی تمام تصمیم‌های اجرایی بعدی است:

- **GitHub**: مخزن کد، تاریخچه، شاخه‌ها، Pull Requestها، CI و گردش‌کارهای کنترل‌شده.
- **Cloudflare**: زیرساخت اجرای نهایی وب/PWA و Worker، مسیرهای شبکه و Preview/Production؛ مصرف Build باید مطابق سهمیه و با پرهیز از build تکراری کنترل شود.
- **Prisma Postgres**: تنها زیرساخت پایگاه‌دادهٔ مدیریت‌شدهٔ پروژه؛ دیتابیس‌های Preview برای توسعه/تست و دیتابیس‌های Production به‌عنوان مقصد خالی انتشار نهایی.
- **Backblaze B2**: زیرساخت ذخیره‌سازی فایل/رسانه و مقصد آرشیوهای مصوب.
- **Vercel**: صرفاً میزبان موقت Preview در دورهٔ توسعه برای مقایسه/آزمایش و جلوگیری از مصرف بی‌مورد سهمیهٔ Build کلودفلر بوده است؛ زیرساخت Production یا وابستگی عملیاتی نهایی HEAVIX نیست و نباید در معماری نهایی، مسیر انتشار یا runbook عملیاتی به‌عنوان میزبان محصول منظور شود.
- **هیچ زیرساخت عملیاتی دیگری وجود ندارد.** Docker، Compose، Caddy یا PostgreSQL محلی که در فایل‌های تاریخی/CI دیده می‌شوند، به‌خودی‌خود زیرساخت مستقر پروژه نیستند؛ فقط ابزار/آزمایش موقت یا طرح تاریخی‌اند، مگر آنکه مالک در آینده صریحاً تصمیم دیگری ثبت کند.
- بنابراین هر اشارهٔ قدیمی به استقرار روی میزبان دیگر، سرور مستقل، Docker Compose/Caddy production یا انتقال میزبانی به Vercel، تصمیم اجرایی معتبر نیست و نباید مبنای ایجاد سرویس، هزینه یا تغییر معماری قرار گیرد.
- مسیر هدف پس از پذیرش: GitHub → Cloudflare Worker/Pages (مطابق پیکربندی واقعی مخزن) + Prisma Postgres + Backblaze B2. Preview و Production در همان ارائه‌دهندگان اصلی، با منابع و secrets جداگانه مدیریت می‌شوند.
- این اصلاحیه هیچ resource، secret، دیتابیس یا deploy را تغییر نمی‌دهد؛ صرفاً مرز معماری را قطعی و مستند می‌کند.

## 2. نقشهٔ شاخه‌ها و منبع حقیقت

| شاخه | نقش دائمی | مقصد اجرا | سیاست |
|---|---|---|---|
| `main` | شاخهٔ انتشار Production | Cloudflare Production و دامنهٔ اصلی | تنها منبع انتشار عمومی؛ محافظت‌شده، فقط از طریق PR پذیرفته‌شده از Integration |
| `integration/preview-readiness-workerd-2026-11-15` | شاخهٔ دائمی توسعه | Cloudflare Preview و دیتابیس‌های Preview | تنها شاخهٔ توسعهٔ روزمره؛ تغییرات هفتگی/ماهانه در این شاخه تجمیع می‌شوند |
| `feature/*`, `fix/*`, `chore/*` | شاخه‌های کاری کوتاه‌عمر، در صورت نیاز | Preview branch isolation در صورت پشتیبانی | از Integration منشعب، یک هدف مستقل، پس از پذیرش ادغام و سپس حذف فقط با تأیید/رویهٔ نگهداری |
| `audit/*`, `test/*`, `docs/*` قدیمی | شاخه‌های میراثی | بدون مقصد Production | منبع شواهد/patch؛ ادغام کلی ممنوع |

جریان رسمی تغییر و انتشار: `feature/* → integration/preview-readiness-workerd-2026-11-15 → main → Cloudflare Production → دامنهٔ اصلی`. در اصلاحات کوچک، تغییر مستقیم روی Integration فقط وقتی مجاز است که کنترل دسترسی/حفاظت شاخه اجازه دهد و تغییر کوچک، مستقل و exact-SHA-tested باشد. Main هیچ‌گاه شاخهٔ توسعهٔ روزمره نیست.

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
| #667 | exact-commit Preview gate | منبع قدیمی؛ نسخهٔ canonical در #680 ساخته شد |
| #680 | exact-commit Preview gate روی Integration | Draft؛ CI run #49792569005 سبز؛ workflow و Preview تأیید شوند، سپس #667 تعیین تکلیف شود |
| #666 | تست رضایت‌نامهٔ ثبت آگهی | Draft؛ تست‌های اولیه ناقص/قدیمی |
| #676 | تست رضایت‌نامه و campaign opt-in روی Integration | Draft؛ CI و Preview باید ثبت شود؛ سپس #666 تعیین تکلیف شود || #674 | idempotent quota migration روی Integration | Draft؛ Run #49792454505 در Verify با سه assertion قرارداد قدیمی شکست خورد؛ تست‌ها اصلاح و دوباره اجرا شوند || #614 | migration قدیمی quota | منبع قدیمی؛ #674 transplant canonical است؛ پس از تأیید #674، #614 superseded شود |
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
| 3.1 | 2026-12-20 | تکمیل اصلاحات PR #755، export plan مرحله‌ای مطابق migration، replay guard اتمیک، pin هویت خارج از باند، B2 prefix-scoped read-back و Restore آفلاین با migration history دقیق؛ CI و اجرای واقعی backup/restore همچنان دروازهٔ باز دارند |
| 3.2 | 2026-12-20 | تقویت replay guard: یکتایی بر مبنای issuer/repository/workflow/run_id/run_attempt/source SHA، جلوگیری از درخواست مجدد با jti جدید در همان run attempt و نگهداری صرفاً digest مربوط به jti برای audit |
| 3.3 | 2026-12-20 | تکمیل provenance با source-ref/source-digest و repository ID، اتصال exact B2 object به backup/workflow run، الزام PostgreSQL 17 در Restore آفلاین و ثبت وضعیت CI و محدودیت‌های واقعی B2 |
| 3.4 | 2026-12-21 | ثبت CI کامل موفق روی head جاری PR #755، وضعیت واقعی review/B2 validation، و تفکیک روشن کد/تست از Backup و Restore عملیاتی؛ ثبت دروازه‌های مالک برای protected config، B2 read-back و Restore مستقل |
| 3.5 | 2026-12-21 | ممیزی read-only Worker heavix-preview؛ ثبت غیبت system-identifier pin و تنظیمات export؛ تفکیک credentialهای B2 در GitHub Environment از bindingهای Worker؛ حفظ حالت fail-closed |
| 3.6 | 2026-12-21 | اصلاح مرز معماری: Backblaze B2 مقصد قطعی است و R2 پیش‌نیاز نیست؛ ثبت دسترسی read-only واقعی Worker، inventory bindingها و نتایج نهایی CI/B2 workflow روی head دقیق PR #755 |

**قاعدهٔ نهایی:** هر بار ادامهٔ HEAVIX، ابتدا HEAVIX-OPS-001 و آخرین commit Integration خوانده شود. تصمیم جدید باید در همین سند ثبت شود؛ بازگشت به شاخهٔ قدیمی بدون دلیل مستند ممنوع است.


## 12. اصلاحیهٔ نسخهٔ 1.1 — تفکیک PWA و پلتفرم‌های نصب‌شدنی

- تاریخ: 2026-12-16
- تصمیم: Integration شاخهٔ محصول PWA است؛ Main علاوه بر هستهٔ مشترک، زیرساخت Electron دسکتاپ و بسته‌بندی/Build موبایل را حفظ می‌کند.
- اختلاف‌های Electron/Windows installer/auto-update/signing و mobile native wrapper/build/release در ممیزی با برچسب **INTENTIONAL PLATFORM DIVERGENCE** ثبت می‌شوند و عقب‌ماندگی Integration نیستند.
- Build ویندوز و موبایل فقط در انتهای تکمیل Integration و مرحلهٔ نهایی انتشار اجرا می‌شود؛ برای هر اصلاح عادی لازم نیست.
- پس از هر PR پذیرفته‌شده در Integration، checkpoint و گزارش آماده می‌شود و پیش از همسان‌سازی Main از کارفرما تأیید صریح گرفته می‌شود. توسعهٔ Integration در این فاصله ادامه می‌یابد.
- PRهای تکراری که در این نوبت با دلیل جایگزین شدند: #673 ← #678، #667 ← #680، #614 ← #674. سه PR قدیمی با توضیح superseded بسته شدند؛ تغییرات جایگزین حفظ شدند.
- PR #678 و #674 در CI موفق شدند، اما Preview-specific diagnostics در هر دو Run به‌صورت skipped ثبت شد؛ بنابراین تا زمان مشاهدهٔ Preview و تأیید همان SHA، ادغام آن‌ها مجاز نیست.
- PR #676 تست‌های رضایت‌نامه را به‌روز می‌کند، اما browser E2E jobs در CI مربوطه skipped بودند؛ اجرای واقعی در Preview همچنان شرط پذیرش است.
- PR #619 در مقایسه با Integration قدیمی/ناهمسان است؛ endpoint transaction-types و TransactionTypePicker یکسان‌اند و Integration در NewListingWizard و page مسیرهای جدیدتری دارد. انتقال کامل PR ممنوع؛ فقط patch مستقل و اثبات‌شده در صورت کشف بهبود مفقود قابل انتقال است.


### اصلاحیهٔ 1.1.1 — نتایج تعیین تکلیف شاخه‌ها و PRها

- PR #677 (HEAVIX-OPS-001) با commit ادغام‌شدهٔ `daac5f1e919841f609d18970c6ac108111da7e64` وارد Integration شد؛ اصلاحیه‌های PWA/Electron و چرخهٔ sync نیز در commitهای بعدی سند روی Integration ثبت شدند.
- PR #673 بسته شد؛ patch آن عیناً در PR canonical #678 حفظ شده است.
- PR #667 بسته شد؛ patch آن عیناً در PR canonical #680 حفظ شده است.
- PR #614 بسته شد؛ migration idempotent و تست آن در PR canonical #674 حفظ شده است.
- PR #661 بسته شد؛ نسخهٔ Integration از workflow بذر Preview قابلیت‌های بیشتری (machine taxonomy و dry-run/apply) دارد و PR قدیمی Main نباید جایگزین آن شود.
- PR #435 بسته شد؛ patch مربوط به sidecar محلی قدیمی بود و با معماری فعلی B2 sidecar در Integration قابل‌انتقال نیست.
- PR #508 بسته شد؛ سیاست CSRF فعلی Integration شامل Production canonical origin و کنترل اختصاصی Cloudflare Preview است و از patch قدیمی Main کامل‌تر است.
- PR #678 CI Run `49797920515` موفق؛ PR #674 CI Run `49797624670` موفق؛ هر دو Preview migration diagnostics را skipped داشتند و هنوز مجوز ادغام ندارند.
- PR #680 CI Run `49792581565` موفق، اما Preview deploy/gate واقعی در آن Run اجرا نشده است.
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
در snapshot جست‌وجوی GitHub در 2026-12-16 دست‌کم 100 PR باز دیده شد؛ از جمله #679, #340, #678, #674, #666, #676, #668, #680, #671, #400, #608, #606, #612, #609, #607, #605, #376, #448, #439, #436, #433, #428, #434, #427, #432, #431, #430, #425, #424, #423, #422, #421, #420, #419, #417, #418, #416, #415, #413, #401, #399, #398, #369, #366, #363, #182, #218, #216, #163, #289, #261, #277, #265, #201, #209, #210, #169, #168, #166, #211, #263, #267, #264, #246, #232, #231, #230, #228, #227, #226, #225, #224, #223, #222, #221, #305, #188, #314, #195, #262, #269, #268, #266, #205, #274, #280, #279, #278, #213, #215, #220, #212, #219, #217, #229, #203, #208, #207, #206 و #204.
این فهرست صرفاً snapshot اولیه است و کامل‌بودن آن با صفحه‌بندی باید دوباره ثابت شود. PRها نباید فقط بر اساس شماره یا عنوان bulk-close شوند؛ هرکدام باید با روند مرحله A تعیین تکلیف شوند.

### اصلاح ترتیب‌های قبلی
- عبارت قبلی «پس از هر PR پذیرفته‌شده، برای sync Main اجازه گرفته شود» با این اصلاحیه جایگزین می‌شود: PRها ابتدا به‌صورت کامل در Integration تعیین تکلیف و بسته می‌شوند؛ سپس فقط یک fast-forward نهایی Main انجام می‌شود.
- PR #679 نباید قبل از اتمام Integration به Main ادغام شود. اگر باز است، کامنت تعویق sync ثبت و PR بسته شود؛ نسخهٔ canonical سند در Integration باقی می‌ماند و همراه fast-forward نهایی منتقل خواهد شد.
- در هر گفت‌وگو، ابتدا آخرین سند از Integration و فهرست کامل PRهای باز GitHub خوانده شود. کد مرجع همچنان HEAVIX-OPS-001 است.

## 15. دفتر ممیزی PRها — وضعیت اجرایی 2026-12-16

این بخش snapshot پیشرفت ممیزی است؛ وضعیت‌ها باید با GitHub زنده و head SHA جاری دوباره تطبیق داده شوند. بسته‌شدن PR فقط پس از ثبت دلیل و حفظ قابلیت لازم مجاز است.

### PRهای بسته‌شده در این دور
| PR | تصمیم | دلیل و حفظ قابلیت |
|---|---|---|
| #679 | CLOSED — premature Main sync | انتقال مستندات به Main پیش از تکمیل Integration؛ نسخهٔ canonical در Integration می‌ماند و در fast-forward نهایی منتقل می‌شود. |
| #666 | CLOSED — superseded | fixture شامل termsAccepted از قبل در Integration وجود دارد؛ assertions تکمیلی در #676 دنبال می‌شود. |
| #431 | CLOSED — superseded | مبتنی بر page/picker قدیمی؛ معماری فعلی NewListingWizard دادهٔ Step 1 را server-prefetch و taxonomy را جداگانه مدیریت می‌کند. |
| #433 | CLOSED — superseded/security | cache هویت DB در Integration با کلید غیرمحرمانهٔ label + system identifier + database OID، TTL کوتاه و تست‌ها پیاده شده؛ connection string خام در Map key نگهداری نمی‌شود. |
| #413 | CLOSED — superseded | پیکربندی فعلی wrangler.jsonc فاقد CPU override است و تست قرارداد همین رفتار را assert می‌کند. |

### PRهای در حال انتقال/پذیرش
| PR | وضعیت فعلی | اقدام بعدی و مانع |
|---|---|---|
| #680 | ACTIVE — canonical Preview gate | head جاری باید CI را کامل بگذراند؛ پس از approval، workflow Preview دقیقاً همان SHA را deploy می‌کند، health check و Playwright Step 1/2 را اجرا می‌کند و artifact می‌سازد. auto-deploy با هر push غیرفعال است؛ GitHub Environment با required reviewer اجباری است. |
| #432 | SELECTIVE TRANSPLANT در #680 | redact_query_string برای telemetry پایه و Preview و تست قرارداد به شاخهٔ #680 منتقل شده؛ پس از پذیرش #680، این PR superseded بسته شود. |
| #417 | SELECTIVE TRANSPLANT در #680 | push trigger از Integration Preview حذف و environment reviewer check اضافه شده؛ پس از پذیرش #680 بسته شود. |
| #418 | SELECTIVE TRANSPLANT در #680 | canonical deploy محدود به تغییر workflow خودش، exact-SHA CI gate و required reviewer شده؛ پس از پذیرش #680 بسته شود. |
| #606 | SELECTIVE TRANSPLANT در #680 | تست مرورگر Step 1/2 در canonical deploy پس از deploy اجرا می‌شود؛ کوکی session مصنوعی حذف شده؛ workflow جانبی فقط manual dispatch است. پس از پذیرش #680 بسته شود. |
| #667 | SUPERSEDED BY #680 | exact-commit gate قدیمی با نسخهٔ canonical و سخت‌گیرانه‌تر جایگزین شده؛ پس از پذیرش #680 بسته شود. |
| #678 | CI SUCCESS; Preview pending | اصلاح heap/build memory لازم است؛ Preview باید از GitHub workflow روی SHA دقیق اثبات شود. |
| #674 | CI SUCCESS; Preview diagnostics skipped | migration idempotency patch؛ فقط تست disposable/Preview و بدون اجرای live DB migration. |
| #676 | CI SUCCESS; browser jobs skipped | رضایت‌نامهٔ حقوقی و campaign opt-in؛ باید browser acceptance واقعی روی Preview یا تست GitHub Actions معادل اجرا شود. |
| #605 | SELECTIVE CODE-ONLY CANDIDATE | read-only admin GET و تجمیع revalidateTag در bulk action؛ CI exact-head موفق است، Preview runtime cache لازم نیست برای این بخش، اما باید diff و tests دوباره با Integration جاری تطبیق داده شود. |
| #612 | SELECTIVE TRANSPLANT CANDIDATE | بخش listing explorer query/cache/pagination ممکن است مفید باشد؛ بخش NewListingPage آن مبتنی بر معماری قدیمی است و merge کامل ممنوع. shared cache و Cloudflare API lookup نیز بدون ایزولیشن استفاده نشوند. |
| #376 | HIGH-PRIORITY SECURITY TRANSPLANT | Integration فعلاً bcrypt-only است و migration utility فعلی بدون dry-run/CAS guard است؛ PR شامل PBKDF2، login behavior tests و migration safeguards است. فقط فایل‌های لازم به‌صورت انتخابی منتقل شوند؛ migration اجرا نشود و CPU/DB-backed Preview acceptance تا مجوز جداگانه حل‌نشده باقی بماند. |
| #448 | BLOCKED — shared Preview cache | SQL parity و admin cache fixes مستند شده‌اند، اما KV/D1 تنها منابع مشترک Preview هستند و revalidation queue در deployed Worker اثبات نشده؛ هیچ resource جدید/پولی ساخته نشود. کدهای امن و مستقل از cache backend از طریق #605 یا transplant جداگانه حفظ شوند. |
| #439 | SELECTIVE AUDIT | صفحه و API مدیریت subscription در Integration وجود دارند؛ entitlements و اثر تغییرات seller/AI باید جداگانه با مدل فعلی تطبیق داده شوند؛ merge کامل branch ممنوع. |
| #424 | SECURITY CANDIDATE | server action ورود در Integration هنوز باید وضعیت ACTIVE و emailVerified را هم‌سطح API بررسی کند؛ patch و تست رفتار قبل از merge بررسی/منتقل شود. |
| #416 | SECURITY CANDIDATE | محدودیت UTF-8/password hashing باید با تصمیم نهایی #376 و تست‌های password ادغام منطقی شود؛ از دو مسیر موازی جلوگیری شود. |
| #415 | REVIEW REQUIRED / likely reject | Durable Object crypto proof-of-concept نباید بدون ضرورت معماری و اثبات هزینه/سهمیه وارد محصول شود. |
| #608 | SELECTIVE AUDIT | endpoint وضعیت HEAVIX در Integration وجود دارد، اما لیست PRهای hard-coded قدیمی است؛ patch منبع نیز فهرست نیمه‌قدیمی دارد. قبل از انتقال، طرح dynamic و محدودیت GitHub API مشخص شود. |
| #671 | DEFERRED | wallet draft؛ دفترکل پول/پاداش واقعی هنوز آماده نیست. تا تکمیل مدل ledger، ادغام UI/claim ممنوع. |
| #400 | SELECTIVE TRANSPLANT | fail-closed seed guard؛ مجوز pg_control_system() و مسیر seed فعلی باید قبل از انتقال بررسی شود. |
| #340 | FINAL-SYNC ONLY | PR بزرگ Integration→Main ادغام نمی‌شود؛ پس از صفرشدن PRهای Integration و پذیرش نهایی، با fast-forward کنترل‌شده جایگزین و بسته خواهد شد. |

### اولویت اجرای بعدی
1. تکمیل CI دقیق #680؛ بررسی YAML/permission و نتیجهٔ Playwright/Preview workflow؛ رفع خطاهای واقعی و سپس درخواست review/approval لازم.
2. پس از پذیرش #680، بستن PRهای منبع #432، #417، #418، #606 و #667 با کامنت superseded و شواهد.
3. ادغام امن #678 و #674 پس از exact-head review و تست‌های disposable؛ هیچ Preview migration یا Production migration بدون gate.
4. انتقال امنیت احراز هویت از #376 و #424/#416 در یک مسیر واحد؛ اولویت با PBKDF2/legacy bcrypt policy، login server-action parity، reset-code verification و migration dry-run/CAS. هیچ password migration اجرا نشود.
5. انتقال بخش‌های مستقل از #605 و #612 برای بهبود admin cache invalidation و سرعت listing explorer؛ عدم ادغام هر گونه cache backend وابسته به shared KV/D1.
6. تعیین تکلیف باقی PRهای باز Integration با همین روش، ثبت هر تصمیم در این دفتر، و رسیدن به صفر PR بازِ حل‌نشده برای Integration.
7. فقط پس از مرحلهٔ 6 و پذیرش نهایی، fast-forward نهایی به Main با حفظ Electron/Mobile؛ سپس بسته‌شدن PR #340 و PRهای sync تکراری.

یادآوری: هرگونه ابزار مرورگر/اتوماسیون پولی، شارژ wallet، paid add-on یا سرویس خارجی پولی مطلقاً ممنوع است. تمام تست‌های Preview فقط از GitHub Actions و منابع رایگان مجاز اجرا می‌شوند.

### Snapshot دقیق PRهای باز با base=Integration پس از این دور
GitHub در snapshot مورخ 2026-12-16 تعداد 28 PR باز را با base شاخهٔ canonical Integration برگرداند:
#680, #678, #674, #676, #668, #671, #608, #606, #612, #605, #376, #448, #439, #432, #430, #424, #423, #422, #417, #418, #416, #415, #401, #399, #398, #369, #366, #363.
این فهرست، دامنهٔ اصلی مرحلهٔ A و B است. بعد از هر بستن/ادغام، همین query دوباره اجرا شود؛ تعداد و اعضای فهرست باید با GitHub تطبیق داشته باشند. PRهایی که base آن‌ها Main است (از جمله #340) در مسیر نهایی Main بررسی می‌شوند و با PRهای Integration مخلوط نمی‌شوند.


یادداشت rebase: PR #675 به‌دلیل جلو رفتن Integration و mergeable=false با همان تغییرات روی head جدید Integration (`adf53b892b40ae737e509b0b8f0bdf665a3154db`) در PR #680 بازسازی شد. پس از شروع CI دقیق #680، PR #675 به‌عنوان نسخهٔ قدیمی بسته می‌شود.

### سابقهٔ benchmark تاریخی PR #430
PR #430 پس از بازبینی در 2026-12-16 به‌عنوان سند benchmark منسوخ تعیین تکلیف می‌شود؛ داده‌های آن فقط به‌عنوان baseline تاریخی حفظ می‌شوند:
- در نمونه‌های 2026-11-27، GET /api/transaction-types بین 6.9 تا 11.4 ثانیه، GET /api/taxonomy حدود 8.46 ثانیه و GET /api/health حدود 7.16 ثانیه ثبت شده بود.
- Workers Observability برای همان بازه، میانگین 3.37 ثانیه و p95 حدود 6.53 ثانیه برای transaction-types گزارش کرده بود.
- این نمونه‌ها مربوط به SHA و معماری قدیمی‌اند؛ در کد فعلی Step 1 از server-prefetched transaction types استفاده می‌کند و wrangler.jsonc دیگر cpu_ms ندارد. بنابراین اعداد فوق baseline فعلی نیستند و نباید به‌عنوان نتیجهٔ امروز نقل شوند.
- Vercel و Cloudflare در آن بررسی روی SHA یکسان نبودند؛ هیچ نتیجهٔ مقایسه‌ای معتبر بین دو میزبان ثبت نشده است.
- اندازه‌گیری مجدد فقط پس از فعال‌شدن دروازهٔ GitHub Preview، روی exact SHA، با دادهٔ غیرشخصی و بدون cache warming/invalidation روی KV/D1 مشترک انجام شود.

## 16. ممیزی تکمیلی PRها — snapshot پس از بستن شاخه‌های منسوخ (2026-12-16)

### تغییر وضعیت از snapshot بخش 15
- #369 بسته شد: seed هفت نوع معامله، guard و OpenNext proof در Integration فعلی وجود دارد؛ NewListingWizard جدید جایگزین page قدیمی است.- #363 بسته شد: تفکیک SERVICE_REQUEST / SERVICE_OFFER و WANTED در seed و NewListingWizard فعلی موجود است.
- #366 بسته شد: predecessor دارای defect در isPbkdf2Hash بود؛ مسیر امنیتی واحد از #376 ادامه می‌یابد.- #415 بسته شد: Durable Object bcrypt POC خارج از مسیر معماری و ناسازگار با قید Zero-Cost است.
- #430 بسته شد: benchmark فقط تاریخی بود؛ داده‌ها و محدودیت‌های روش‌شناختی در بخش 15 حفظ شد.
- #675 بسته شد و با PR #680 روی Integration head جاری بازسازی شد؛ #680 اکنون ready-for-review است و CI exact-head آن در run 49808543084 موفق بود. دو job اختیاری Archive و Preview migration diagnostics skipped ماندند و موفقیت تلقی نمی‌شوند.
- #681 باز شد تا چهار سند/فایل review-only مربوط به #401، #399، #398 و #422 را در یک PR مستنداتی تجمیع کند؛ CI آن در حال اجراست. پس از پذیرش #681، چهار PR منبع با کامنت superseded بسته شوند.

### فهرست دقیق 24 PR باز با base=Integration پس از این ممیزی
#680, #681, #418, #417, #432, #606, #678, #674, #676, #668, #671, #608, #612, #605, #376, #448, #439, #424, #423, #422, #416, #401, #399, #398.

این query باید پس از هر merge/close مجدداً اجرا شود. هدف همچنان صفر PR بازِ حل‌نشده برای Integration است. PRهای #340 و سایر PRهای base=Main در این شمارش نیستند و تا پایان پذیرش Integration برای fast-forward نهایی نگه داشته می‌شوند.


## 17. دفتر اجرایی — بازبینی و ادامهٔ پروژه، 2026-12-17

### خط مبنای تأییدشده
- شاخهٔ canonical: `integration/preview-readiness-workerd-2026-11-15`.
- ادغام زیرساخت CI در PR #695 با merge SHA `a733acd2226b6b5c389fc9f8f117b61b2e151156` انجام شد. head PR برابر `70b4235b1db8b47f9dcf833698956123380dd46e` بود؛ CI دقیق آن در runهای `49909382313` و `49918393065` موفق شد.
- #695 imageهای CI را به public mirror منتقل کرد و مسیر واقعی Caddy→app را تست کرد؛ docker-compose تولیدی، Production، DB و secrets تغییر نکردند.
- #695 مانع اصلی pull از Docker Hub را برای CI حل کرد. هر run قدیمی که قبل از این merge به‌علت Docker Hub شکست خورده، باید روی successor/current head دوباره اجرا شود؛ نتیجهٔ قدیمی verdict کد نیست.

### Successorهای ساخته‌شده روی HEAD جاری
| موضوع | PR جاری | مبنا/وضعیت هنگام ثبت |
|---|---:|---|
| رضایت قانونی SALE/WANTED | #697 | head `9971b930e2425eb391ea00c0166cbc5c6607b17c`؛ CI و هر دو browser workflow در حال اجرا |
| صفحه‌بندی و سبک‌سازی Explorer | #698 | head `151b266a80efcf1bff9914f8707b7747626ee4cf`؛ پنج assertion قدیمی به‌علت قرارداد قبلی taxonomy اصلاح شد؛ CI جدید در حال اجرا |
| tracker وضعیت PRها | #699 | head `9e3d8c996cf2edc55a0a5bd47e44fefdd358d58b`؛ CI موفق در run `49919156896` پیش از به‌روزرسانی فهرست؛ اجرای exact-head جدید باید تأیید شود |
| lifecycle پرداخت و رسید | #700 | head `42b20c1b21d0d4bbd643d94dbb2dc36452e03976`؛ CI و SALE browser acceptance در حال اجرا؛ تست browser به تعامل واقعی input و بررسی DB اصلاح شد |
| مدیریت کاتالوگ اشتراک | #701 | head `9b6fdc7b374e280509f96ade2923571b326fd39c`؛ CI در حال اجرا |
| محدودیت heap در Cloudflare build | #702 | head `e288ad3771e1a43b2e91ba499d1c645bb016d593`؛ CI در صف |
| idempotency migration سهمیه | #703 | head `ccea3c699489a2428248813dbd5703fe51867279`؛ CI در صف |

- PRهای قدیمی #684، #689، #691، #693، #694، #682 و #683 تا پذیرش successorهای متناظر باز می‌مانند؛ سپس با کامنت دقیق superseded بسته می‌شوند. هیچ branch قدیمی/diverged به‌صورت wholesale merge نمی‌شود.
- #681 نیز به‌دلیل 12 commit عقب‌ماندگی و اختلاف محتوای سند، باید با نسخهٔ ترکیبی مستندات روی Integration جدید جایگزین شود؛ بخش‌های 15 و 16 این سند حفظ شده‌اند و این بخش 17 بر مبنای وضعیت تازه ثبت شده است.

### تصمیمات مالی و قواعد مبلغ
- قیمت ویژه‌سازی تکی: 100,000 تومان.
- PRO: 500,000 تومان در ماه؛ PREMIUM: 1,000,000 تومان در ماه.
- سهمیهٔ مصوب: BASIC دو آگهی عادی/صفر ویژه؛ PRO دو عادی/چهار ویژه؛ PREMIUM چهار عادی/هشت ویژه.
- این مبالغ قیمت کاتالوگ‌اند، نه رسید وصول وجه یا بدهی واقعی کاربران. هیچ رکورد مالی Production خوانده/تغییر داده نشده و هیچ پرداخت، refund، top-up یا balance mutation انجام نشده است.
- #700 lifecycle رسید دستی و پرداخت ویژه‌سازی/اشتراک را به‌صورت تراکنشی تکمیل می‌کند؛ تا CI، browser و Preview دقیق همان SHA موفق نشوند، وصول واقعی یا تکمیل مالی ادعا نشود.
- #701 کاتالوگ DB-driven را اصلاح می‌کند؛ monthlyOrdinaryListings باید حفظ شود و واحد ورودی canonical برابر IRT (تومان) است. هیچ Seed یا migration واقعی اجرا نشده است.
- #692 فقط طراحی Wallet است؛ Ledger، موجودی قابل برداشت، settlement یا کیف پول عملیاتی در محصول وجود ندارد.

### Preview، هزینه و انتشار
- #680 همچنان دروازهٔ GitHub-only Preview است. Deploy آن manual-only است و باید از GitHub Actions با Environment approval اجرا شود؛ در صورت نبود approval/دسترسی، BLOCKED ثبت می‌شود.
- skipped diagnostics به‌هیچ‌وجه PASS نیستند. Preview deploy و browser acceptance باید به SHA دقیق متصل باشند.
- ابزار مرورگر پولی، سرویس پولی، شارژ wallet، paid API و مصرف خارج از سهمیه ممنوع است. فقط GitHub Actions و runnerهای مجاز.
- Production deploy، live DB migration، seed، secret change و Main sync همچنان نیازمند مجوز جداگانه‌اند.

### گام‌های اجرایی بعدی
1. اجرای exact-head CI و browser acceptance برای #697 و #700 را تکمیل و هر شکست را از log واقعی رفع کن.
2. #698 را تا سبزشدن contract/unit tests و تأیید pagination/brand query نگه دار؛ سپس Preview performance را فقط روی exact SHA بسنج.
3. #699 را با لیست PRهای واقعاً باز و اولویت‌دار همگام نگه دار؛ tracker نباید PRهای merged/closed یا successorهای منسوخ را نشان دهد.
4. #701 را از نظر RBAC، validation و حفظ quota/currency تکمیل کن؛ مقادیر DB را بدون مجوز تغییر نده.
5. #702 و #703 را پس از CI دقیق و مرور diff تعیین تکلیف کن؛ migration #703 فقط فایل کد است و اجرای آن مجاز نیست.
6. پس از پذیرش successorها، PRهای منبع قدیمی با دلیل و لینک جایگزین بسته شوند؛ سپس صف کامل Integration دوباره صفحه‌بندی و ممیزی شود.
7. بعد از صفرشدن PRهای حل‌نشدهٔ Integration، exact-SHA CI و Preview نهایی، اختلاف Main/Integration و فایل‌های Electron/Mobile اختصاصی Main بررسی شود. Main sync فقط با تأیید صریح انجام می‌شود.


## 14. الزام نمایش قیمت آگهی به تومان — 2026-12-17

- مبلغ آگهی در فرم ثبت، پنل‌ها، جزئیات و کارت‌های عمومی HEAVIX برای کاربر با واحد **تومان** نمایش داده شود؛ برچسب واحد نباید مبهم یا صرفاً «ت» باشد.
- در ورودی قیمت ثبت آگهی، عدد با ارقام فارسی و جداکنندهٔ سه‌رقمی نمایش داده شود؛ مقدار خام عددی بدون جداکننده در state/payload نگهداری شود تا ذخیره‌سازی و اعتبارسنجی تغییر نکند.
- هم‌زمان با تایپ، زیر ورودی قیمت معادل کامل مبلغ به تومان و حروف فارسی نمایش داده شود؛ نمونه‌ها: ۱٬۰۰۰ ← «هزار تومان»، ۱۰٬۰۰۰ ← «ده هزار تومان».
- کارت‌های آگهی صفحهٔ اصلی، Hero، Listing Explorer و ویجت Listing Grid باید مبلغ کامل را با گروه‌بندی سه‌رقمی و واحد صریح تومان نشان دهند؛ خلاصه‌سازی به «میلیون/میلیارد» یا نمایش کوتاه «ت» برای این سطوح پذیرفته نیست.
- حالت‌های توافقی، تماس بگیرید و مزایده باید مطابق priceType حفظ شوند؛ مبلغ ساختگی یا صفر به‌عنوان قیمت قطعی نمایش داده نشود.
- این الزام UI نباید مبلغ آگهی را در مسیر ثبت/ذخیره به ریال تبدیل کند. تبدیل تومان به ریال فقط در adapter درگاه و دقیقاً یک‌بار انجام می‌شود؛ قرارداد پرداخت در در adapter درگاه و مستقل از لایهٔ نمایش است.
- داده‌های تاریخی با واحد نامشخص نباید خودکار ×۱۰ یا ÷۱۰ شوند. نمایش آن‌ها تا تعیین provenance باید fail-closed بماند.
- پذیرش این قابلیت نیازمند تست واحد/قراردادی برای گروه‌بندی، تبدیل به حروف، انواع priceType و تست مرورگری فرم/کارت روی همان SHA در Preview است.


## 18. اصلاحیهٔ اجرایی 1.4 — معماری موشن Homepage، 2026-12-17

- PR #706 روی Integration جاری، سه کارت Hero را در هر دو renderer کلاسیک و Cinematic با Holo/Glass کنترل‌شده، highlight موضعی pointer، edge sheen و عمق محدود پیاده می‌کند؛ لینک داخلی باید Next Link باشد.
- wrapperهای HomepageSectionFrame Server Component باقی می‌مانند و فقط یک HomepageMotionObserver با یک IntersectionObserver تمام سکشن‌ها را مدیریت می‌کند.
- presetهای rise/soft/clip/depth فقط وقتی animation ذخیره‌شده Admin خالی است اعمال می‌شوند. تنظیمات صریح none/legacy/fade/slide-up/zoom/float اولویت دارند.
- Exclusive Sale تنها wrapper سکشنی است که ثابت می‌ماند؛ ticker برندها و موشن داخلی اجزای فعلی دست‌نخورده‌اند.
- SSR محتوا را پیش از hydration قابل مشاهده نگه می‌دارد؛ نبود IntersectionObserver یا prefers-reduced-motion همهٔ سکشن‌ها را visible می‌کند.
- ساختار، ترتیب، متن، مسیرها، داده‌ها، Header/Footer و منطق Marketplace تغییر نمی‌کنند. هیچ dependency یا سرویس پولی اضافه نمی‌شود.
- دو فایل مرجع تصویری/ویدئویی که مالک قبلاً معرفی کرده بود در فایل‌های قابل‌دسترسی فعلی پیدا نشدند؛ پیاده‌سازی مطابق spec مکتوب است و ادعای تطبیق دقیق با فایل‌های مفقود نمی‌کند. پس از دسترسی مجدد، tuning تصویری انجام می‌شود.
- Gate: CI exact-SHA و Preview همان SHA با GitHub Actions و Environment approval؛ Production ممنوع.

## 19. اصلاحیهٔ اجرایی 1.5 — مهاجرت امن رمز عبور برای Worker، 2026-12-17

- مسیرهای API و Server Action ورود قرارداد مشترک دارند: فقط ACTIVE و emailVerified، verify پیش از session، و compare-and-swap روی passwordHash/status/emailVerified برای جلوگیری از overwrite هم‌زمان reset/suspension.
- هش جدید با WebCrypto PBKDF2-HMAC-SHA256 و 600,000 iterations؛ verification بدون bcrypt در Cloudflare Preview با متغیر صریح HEAVIX_AUTH_ALLOW_LEGACY_BCRYPT=false.
- اسکریپت inventory فقط read-only است و باید پیش از هر تصمیم دربارهٔ مهاجرت اجرا شود؛ نتیجه تعداد/فرمت hashها را بدون افشای خود hash یا شناسهٔ کاربر ثبت می‌کند.
- اسکریپت migration فقط Preview را می‌پذیرد؛ هر اجرا (حتی DRY RUN) باید host، database name، OID و PostgreSQL system identifier دقیق را پیش از خواندن User rows تطبیق دهد. --apply علاوه بر این‌ها به backup قابل بازیابی، backup reference و HEAVIX_PASSWORD_MIGRATION_APPROVED=YES نیاز دارد. Production از این اسکریپت صراحتاً خارج است.
- اسکریپت migration هیچ‌گاه supported bcrypt را به‌عنوان plaintext بازنویسی نمی‌کند؛ حساب‌های bcrypt نیازمند reset password یا مسیر legacy جداگانه با approval هستند. فرمت‌های hash ناشناخته fail-closed می‌شوند.
- Preview را تا زمانی که inventory نشان دهد حساب‌های موجود با فرمت قابل‌پشتیبانی هستند یا migration/reset امن تأیید شده است، روی نسخه‌ای که legacy bcrypt را رد می‌کند deploy نکنید؛ در غیر این صورت کاربران قدیمی ممکن است نتوانند وارد شوند.
- Cloudflare Free CPU ceiling باید با تست واقعی Worker/Preview روی exact SHA سنجیده شود؛ تست Node یا Workerd محلی به‌تنهایی اثبات سقف CPU Cloudflare نیست. تا اثبات runtime، Preview deployment BLOCKED است.
- هیچ inventory یا migration روی DB زنده، password reset واقعی، تغییر session/credential یا Production action در این مرحله انجام نشده است.

## 20. اصلاحیهٔ اجرایی 1.6 — تعیین تکلیف پرداخت و اشتراک، 2026-12-17

- مبلغ one-off ویژه‌سازی آگهی 100,000 تومان ثابت است؛ مالکیت listing و وضعیت مجاز قبل از ایجاد Payment کنترل می‌شود.
- قیمت، ارز و دورهٔ Subscription فقط از SubscriptionPlan سمت سرور خوانده و در Payment snapshot می‌شوند؛ UI حق تعیین مبلغ ندارد.
- مسیر MANUAL برای SUBSCRIPTION و FEATURED_LISTING رسید را در Media با visibility=PRIVATE و entityType=PaymentReceipt ذخیره می‌کند؛ خواندن فقط از media read gate و permission=payment.read انجام می‌شود.
- تأیید/رد رسید فقط از endpoint اختصاصی و با reviewer/reason/audit مجاز است. تغییر Payment.status به PAID و فعال‌سازی entitlement باید در یک تراکنش و فقط پس از APPROVE رخ دهد.
- Payment یک immutable audit record است؛ Universal Admin Action، generic PATCH و endpoint قدیمی status-only verification غیرفعال‌اند. bulk financial actions خاموش می‌مانند.
- Refund تا زمان وجود evidence واقعی انتقال وجه و مسیر مستقل reconciliation غیرفعال است.
- Wallet PR #671 صرفاً spec است؛ wallet ledger، reward ledger، balance mutation و settlement عملیاتی وجود ندارد. هیچ‌گاه از آن به‌عنوان قابلیت تکمیل‌شده یاد نشود.
- هیچ پرداخت واقعی، تغییر موجودی، refund، seed، migration، DB write، Preview یا Production deploy در این مرحله انجام نشده است. رسیدهای تست فقط روی DB/storage ایزوله CI/Preview مجازند.
- Gate: CI exact-SHA + browser acceptance + Preview read-only/isolated acceptance؛ اجرای migration یا هر عملیات پولی واقعی نیازمند مجوز جداگانهٔ مالک است.


## 21. اصلاحیهٔ اجرایی — موشن حرفه‌ای Homepage، 2026-12-17

- دامنهٔ مجاز: ارتقای موشن سه کارت Hero و موشن ورود/تعامل سکشن‌های Homepage؛ بدون تغییر ساختار، متن، ترتیب، مسیرها، داده‌ها، Header، Footer یا منطق Marketplace.
- سه کارت Hero از زبان بصری Holo/Glass صنعتی استفاده می‌کنند: انعکاس کنترل‌شده، edge highlight، عمق ظریف و تعامل Hover/Focus؛ بدون Glow اغراق‌آمیز یا حرکت دائمی سنگین.
- سکشن‌ها presetهای Reveal متفاوت و غیرتکراری دارند؛ تنظیمات صریح Admin برای none/legacy و موشن‌های ذخیره‌شده اولویت دارند.
- prefers-reduced-motion، fallback در نبود IntersectionObserver، SSR و نمایش محتوا پیش از hydration الزامی‌اند.
- ticker برندها و FadeSlideUp فروش ویژه به‌عنوان موشن‌های موجود حفظ می‌شوند؛ هویت سکشن ثابت مورد اشارهٔ مالک هنوز با قطعیت مشخص نشده است.
- دو مرجع تصویری/ویدئویی معرفی‌شده در فایل‌های قابل‌دسترسی این ممیزی نبودند؛ implementation مطابق spec مکتوب است و ادعای تطبیق دقیق با فایل‌های مفقود نمی‌کند.
- هیچ وابستگی پولی، سرویس بیرونی یا کتابخانهٔ جدید اضافه نشده است.
- Gate: CI کامل روی SHA دقیق و Preview همان SHA از مسیر GitHub Actions. هیچ Production deploy، migration یا تغییر دادهٔ زنده مجاز نیست.



## 22. اصلاحیهٔ اجرایی 1.7 — سیاست تک‌شاخه‌ای اولیه، superseded در 2026-12-18

این بند تاریخچهٔ تصمیم 2026-12-17 را حفظ می‌کند، اما از زمان تصویب §28 دیگر سیاست جاری نیست. ممنوعیت قبلی branch/PR جدید برای جلوگیری از پراکندگی موقت بود؛ این ممنوعیت اکنون با مدل دوشاخه‌ای دائمی و شاخه‌های کاری کوتاه‌عمر جایگزین شده است.

- شاخهٔ توسعهٔ دائمی `integration/preview-readiness-workerd-2026-11-15` است.
- شاخهٔ انتشار دائمی `main` است.
- PRهای موجود و تاریخچهٔ آن‌ها طبق provenance حفظ می‌شوند؛ هیچ شاخه‌ای صرفاً به‌دلیل قدیمی‌بودن حذف یا ادغام نمی‌شود.
- از این پس شاخهٔ کاری کوتاه‌عمر فقط برای یک تغییر مستقل و در صورت نیاز ساخته می‌شود؛ هرگز از Main منشعب نمی‌شود و پس از پذیرش/بسته‌شدن، طبق سیاست نگهداری مخزن تعیین تکلیف می‌شود.
- حفاظت Main دور زده نمی‌شود. Integration نیز باید پیش از تثبیت مدل جدید، از نظر required checks و مجوز نوشتن بازبینی و در صورت امکان محافظت شود.
- هر تغییر باید روی exact SHA تست شود؛ Preview فقط در نقاط معنی‌دار پذیرش اجرا می‌شود تا سهمیهٔ Build Cloudflare حفظ شود.
- هیچ Production deploy، live migration/seed، تغییر Secret یا پرداخت واقعی بدون مجوز و runbook جداگانه انجام نمی‌شود.

## 23. دفتر تطبیق PRها و منشأ تغییرات — 2026-12-17

### بستهٔ تلفیقی جاری
- PR #720 روی base دقیق Integration یعنی `36f874c8cc494dc5be8b1b7848f50239720318de` ساخته شده و head اولیهٔ آن `fb9f2333bc1fe336a2d23c202a7e8f693afcdac9` است.
- بسته شامل 78 مسیر یکتا است و تمام مسیرهای تغییرکردهٔ هشت PR منبع #706، #707، #708، #709، #710، #711، #713 و #719 را پوشش می‌دهد.
- CI، Cloudflare build proof و SALE browser acceptance روی SHA اولیهٔ بسته PASS شدند. Preview canonical و paired read-only diagnostics هنوز اجرا نشده‌اند؛ skipped معادل PASS نیست.
- PRهای منبع فوق به‌عنوان `SUPERSEDED / CLOSED — NOT MERGED` بسته شده‌اند. شاخه‌های منبع حذف نشده‌اند و در صورت شکست بستهٔ تلفیقی قابل بازیابی‌اند.
- PR #718 با 13 فایل تغییرکرده و 24 commit، `closed / not merged` است؛ تمام 13 مسیر آن در #711 و سپس #720 حضور دارند. PR #716 نیز جداگانه Merge نشده؛ اصلاحات fail-closed آن در مسیر #711 و بستهٔ #720 آمده‌اند.
- #712 عمداً از #720 خارج است و در 2026-12-17 به‌صورت `CLOSED / NOT MERGED — SOURCE ONLY` تعیین تکلیف شد؛ CI و browser acceptance آن سبز بود، اما inventory فقط‌خواندنی password hash و اندازه‌گیری login CPU/session روی Cloudflare Preview هنوز اجرا نشده‌اند. بنابراین کد PBKDF2 وارد Integration نشده و branch منبع فقط برای provenance نگهداری می‌شود.

### PRهای قدیمی تعیین تکلیف‌شده — CLOSED / NOT MERGED / source-only
- #605: 9 فایل admin cache/action/export؛ 8 مسیر مستقل از #720 و تداخل در `src/lib/admin/action-engine.ts`. فقط پس از تطبیق روی Integration و تست رفتار cache قابل انتقال است.
- #668: 24 فایل payment/quota قدیمی؛ شاخه با Integration متعارض است و CI قدیمی شکست داشته. مسیرهای آن نباید wholesale منتقل شوند؛ رفتار quota و featured purchase باید با قرارداد فعلی Integration و lifecycle اتمیک #711/#720 تطبیق داده شود.
- #612: بخشی از pagination/header cache در #709/#720 جایگزین شده؛ فایل‌های native Step-2 fallback و page-filter باقی‌مانده فقط پس از تست مستقل قابل بررسی‌اند.
- #439: مدیریت SubscriptionPlan در #710/#720 جایگزین شده؛ seller dashboard/CRM و AI gateway/agent و entitlements خارج از بسته‌اند و باید جداگانه از نظر RBAC، قرارداد API و وابستگی ZAI ممیزی شوند.
- #376: بستهٔ قدیمی 53 فایلی و divergent؛ بخش auth آن در #712 به‌صورت انتخابی بازسازی شده است. seed، taxonomy، geospatial و workflowهای قدیمی به‌صورت wholesale وارد Integration نشوند؛ فقط نیازهای اثبات‌شده و سازگار جداگانه بررسی شوند.
- #416: بستهٔ قدیمی bcrypt/auth به‌صورت انتخابی در #712 پوشش داده شده؛ PR بسته‌شده و Merge نشده است.

- در پایان این ممیزی، PRهای #605، #668، #612، #439، #376 و #712 نیز با توضیح source-only بسته شدند؛ هیچ‌کدام Merge نشده‌اند و branchهایشان حذف نشده است. PR #720 تنها PR باز روی base canonical Integration است. تمام residualها در همین بخش ثبت شده‌اند تا پس از پذیرش #720 مستقیماً روی Integration و بدون ایجاد branch/PR جدید بررسی شوند.

- بسته‌شدن هر PR source-only به معنی Merge یا حذف محتوای branch نیست. وضعیت قابلیت فقط وقتی `ACCEPTED IN INTEGRATION` است که commit آن در Integration و تست/Preview لازم ثبت شده باشد.


## 24. اصلاحیهٔ اجرایی 1.8 — تطبیق تجربهٔ Banke Rasane با HEAVIX، 2026-12-17

### 24.1 اصل انتقال تجربه
- پاسخ مشاوره‌ای تیم Banke Rasane در تاریخ 2026-12-17 به‌عنوان منبع طراحی بررسی شد؛ انتقال مستقیم کد، مسیرها، دیتامدل رسانه‌ای یا وابستگی‌های آن پروژه مجاز نیست.
- الگوهای قابل اقتباس عبارت‌اند از: Adapter مستقل برای هر منبع، استخراج ساختاریافته، provenance در سطح فیلد، کنترل SSRF، deduplication مبتنی بر index/hash، جداسازی Providerها، صف پردازش فایل‌های حجیم و guardrailهای صریح برای AI.
- مدل داده و واژگان HEAVIX باید صنعتی باقی بماند؛ هیچ وابستگی به IMDb، OMDb، Wikipedia/TVmaze یا مفاهیم برنامه/نمایش وارد دامنهٔ ماشین‌آلات نشود.

### 24.2 Source Adapter و استخراج لینک
- ورودی فقط URLهای HTTP/HTTPS معتبر است. URL، hostname، IP حاصل از DNS، تمام redirectها و مقصد نهایی باید قبل از اتصال اعتبارسنجی شوند؛ loopback، private، link-local، multicast، reserved و metadata endpointها مسدود باشند. DNS rebinding، redirect به IP داخلی، پورت/پروتکل غیرمجاز و URLهای دارای credential رد شوند.
- محدودیت‌های connect/read timeout، حداکثر redirect، اندازهٔ پاسخ، content-type و تعداد subrequest اجباری است. محتوای PDF/HTML بزرگ یا چندصفحه‌ای باید به Job غیرهمزمان محدود و قابل پایش تبدیل شود؛ درخواست HTTP کاربر نباید تا پایان پردازش سنگین باز بماند.
- Adapterهای مستقل برای وب‌سایت رسمی سازنده، کاتالوگ PDF، دیتاشیت، آگهی فروش و پایگاه دادهٔ صنعتی طراحی شوند. رعایت robots.txt، شرایط استفاده و مجوز منبع الزامی است؛ CAPTCHA، احراز هویت، paywall یا کنترل ضدبات دور زده نشود.
- خروجی همهٔ Adapterها به یک قرارداد canonical HEAVIX تبدیل شود؛ مقدار خام منبع حفظ شود و نرمال‌سازی/تبدیل واحد مقدار اصلی را از بین نبرد.
- برای هر مقدار استخراج‌شده، provenance فیلدی ثبت شود: source URL، نوع منبع، adapter/version، زمان دریافت، مقدار خام، مقدار canonical، وضعیت اعتبارسنجی، evidence/snippet محدود و شناسهٔ Job. نبود داده باید null بماند؛ منبع فروشنده نباید به‌عنوان مشخصات رسمی سازنده برچسب بخورد.
- تطبیق Brand/Model با canonical catalog و aliasها انجام شود؛ شباهت عنوان به‌تنهایی مجوز ادغام دو موجودیت نیست. جست‌وجوی تکراری باید با normalized key، index و unique constraint مناسب مقیاس PostgreSQL انجام شود، نه full-table scan. برای فایل/تصویر تکراری، SHA-256 پس از دریافت امن و محدودشده ثبت شود.

### 24.3 قرارداد استخراج متنی Llama
- مدل متنی فقط از طریق AI Gateway و Policy/Quota/Budget/RBAC موجود فراخوانی شود؛ endpoint موازی یا دور زدن AI policy ایجاد نشود.
- وظیفهٔ استخراج باید JSON مطابق schema نسخه‌دار تولید کند؛ حداقل فیلدهای دامنه شامل brand، model، series، machine_category، manufacture_year، engine_power، operating_weight، dimensions، fuel_type، condition و source_evidence است. فیلدهای فاقد شواهد null هستند؛ مدل حق حدس‌زدن مشخصات فنی را ندارد.
- نام برند/مدل ابتدا از متن منبع استخراج و سپس با Global Industrial Brand/Model Catalog تطبیق داده شود. تبدیل واحدها باید صریح، آزمون‌پذیر و همراه با مقدار/واحد اصلی باشد.
- شناسه‌های پیشنهادی Banke Rasane یعنی `@cf/meta/llama-3.3-70b-instruct-fp8-fast` و `@cf/moondream/moondream3.1-9B-A2B` صرفاً candidate برای ارزیابی‌اند؛ فعال‌سازی آن‌ها منوط به تأیید موجودبودن مدل در حساب/Binding، سازگاری runtime، آزمون کیفیت فارسی، اندازه‌گیری latency/CPU و کنترل سهمیهٔ واقعی است. رایگان یا نامحدود بودن فرض نشود و هیچ Provider پولی بدون تأیید مالک فعال نشود.

### 24.4 تحلیل تصویر با Moondream یا Provider جایگزین
- خروجی بینایی برای هر ویژگی یکی از سه وضعیت را مشخص کند: observed (مستقیماً قابل مشاهده)، inferred (استنباط محدود همراه دلیل)، unknown (غیرقابل تشخیص).
- هر ویژگی تصویری باید evidence و confidence خام مدل را نگه دارد؛ confidence بدون کالیبراسیون و آزمون مستقل، احتمال واقعی صحت تلقی نشود.
- از تصویر به‌تنهایی مدل دقیق، سال تولید، توان موتور، ساعات کارکرد یا مشخصات پنهان تعیین نشود. کنترل اندازه، نوع، تعداد و حجم تصاویر پیش از ارسال الزامی است.
- مسیر تصویر از مسیر متن مستقل باشد؛ شکست Provider تصویر نباید با fallback متنی به‌عنوان تحلیل بینایی موفق گزارش شود.

### 24.5 Provider Orchestration، Cache و خطا
- Provider Registry باید capability، مدل، ورودی/خروجی، محدودیت اندازه، timeout، هزینه/سهمیه، احراز هویت و وضعیت دسترسی را ثبت کند. مسیرهای Text، Vision/OCR، Search و Translation سیاست fallback مستقل داشته باشند.
- Retry فقط برای خطاهای گذرا و rate limit با backoff محدود مجاز است؛ خطای auth، ورودی نامعتبر، schema mismatch قطعی و policy denial نباید retry بی‌هدف شوند.
- Cache key باید hash محتوای نرمال‌شده + provider/model version + prompt/schema version را دربرگیرد. لاگ‌ها باید علت شکست، provider، مدت و مصرف را بدون ثبت دادهٔ حساس یا محتوای کامل خصوصی نگه دارند.
- در صورت fallback یا کاهش کیفیت (مثلاً caption به‌جای vision extraction)، UI و audit باید صریحاً سطح قابلیت واقعی را نشان دهند.

### 24.6 ترجمهٔ تخصصی
- ترجمه از ZAI جدا و از طریق Provider قابل‌تعویض انجام شود؛ هیچ وابستگی runtime/API به ZAI پذیرفته نیست.
- پیش از ترجمه، برند، مدل، شماره سریال، کد قطعه، اعداد، واحدها و اصطلاحات محافظت‌شده با placeholder نگهداری و پس از ترجمه بازیابی و اعتبارسنجی شوند.
- متن بلند به قطعات محدود و قابل بازترکیب تقسیم شود. واژه‌نامهٔ فنی HEAVIX مستقل باشد؛ برند/مدل/واحدها بی‌دلیل ترجمه یا تغییر نکنند. ترجمهٔ ماشینی باید قابل بازبینی و cache باشد و کیفیت فارسی/انگلیسی با نمونه‌های صنعتی سنجیده شود.
- Google Translate یا هر Provider خارجی، رایگان/بدون کلید/قابل دسترس از ایران فرض نشود؛ Provider باید بر اساس دسترسی، هزینه و سیاست مالک انتخاب شود.

### 24.7 Definition of Done و ترتیب اجرا
- ابتدا audit کد موجود برای جلوگیری از ساخت AI Gateway، extractor، translation pipeline، media hash یا job system موازی انجام شود؛ ماژول موجود تکمیل شود.
- Gateهای تحویل: SSRF/security tests، adapter contract tests، schema validation و no-hallucination tests، unit normalization tests، duplicate/index tests، image-size tests، provider timeout/retry/quota tests، translation placeholder round-trip tests، RBAC/audit tests و مرورگر Preview روی exact SHA.
- قابلیت‌های سنگین با Job و وضعیت‌های queued/running/succeeded/failed/cancelled اجرا شوند؛ retry و idempotency کلید مستقل داشته باشند.
- اولویت اجرا: (1) تثبیت ثبت آگهی/رسانه و Preview، (2) استخراج لینک و provenance، (3) Llama structured extraction، (4) Vision، (5) ترجمهٔ تخصصی. AI نباید مانع یا پیش‌نیاز ثبت دستی آگهی باشد.
- این اصلاحیه تصمیم معماری و معیار پذیرش است، نه ادعای پیاده‌سازی. هیچ API پولی، quota افزایش‌یافته، migration، seed، DB write، Worker/Production deploy یا تغییر Secret را مجاز نمی‌کند.
- مطابق بخش 22، توسعهٔ بعدی پس از تعیین تکلیف PR #720 مستقیماً روی شاخهٔ canonical Integration انجام می‌شود؛ branch یا PR جدید ساخته نشود.


## 25. اصلاحیهٔ اجرایی 1.9 — ممیزی جاری PRها، پرداخت‌ها و دروازهٔ همسان‌سازی شاخه‌ها — 2026-12-18

این اصلاحیه بر snapshotهای قدیمی بخش‌های 9، 15، 16، 17 و 23 مقدم است. تاریخچه حذف یا بازنویسی نشده؛ اعداد و وضعیت‌های قبلی فقط به‌عنوان شواهد تاریخی حفظ می‌شوند.

### 25.1 خط مبنای زندهٔ Git در زمان ممیزی

| مورد | مقدار |
|---|---|
| مخزن | `HEAVIXIR/z-ai-2` |
| شاخهٔ توسعهٔ canonical | `integration/preview-readiness-workerd-2026-11-15` |
| Integration HEAD | `4db9d9ffb1f7df8c854bc868c4e200239612a1e5` |
| Main HEAD | `c5d66b5ddfde493c556224448f63ece2028692f1` |
| Merge-base | `2654296cbddd1a65c170b355119e83ee6d46dc22` |
| وضعیت graph | `diverged` |
| Integration نسبت به Main | 2140 commit جلوتر |
| Main نسبت به Integration | 5 commit جلوتر |

- نتیجهٔ قطعی: Main دیگر ancestor مستقیم Integration نیست؛ fast-forward مستقیم در وضعیت فعلی ممکن نیست.
- هیچ merge، force-push، reset یا تغییر شاخه‌ای برای رفع این وضعیت مجاز نیست.
- پنج commit اختصاصی Main باید جداگانه با فهرست commit و diff بررسی شوند؛ سپس فقط تغییرات لازم و سازگار، با حفظ فایل‌های Electron/Desktop/Mobile اختصاصی Main، در طرح sync نهایی تعیین تکلیف شوند.
- عدد 2140/5 فقط وضعیت graph در زمان این snapshot است؛ قبل از sync باید refs و compare دوباره خوانده شوند.

### 25.2 Snapshot کامل PRهای باز

- در پاسخ GitHub API با `state=open&per_page=100&page=1` تعداد 47 PR باز برگردانده شد؛ تعداد نتایج کمتر از 100 بود، بنابراین همین صفحه کل نتایج بازِ قابل مشاهده در آن لحظه را پوشش می‌داد.
- از این تعداد، 16 PR مقصدشان شاخهٔ canonical Integration است: #720 و #724 تا #738.
- PRهای باز با base غیر از Integration نباید به‌صورت خودکار به Integration منتقل یا بسته شوند. آن‌ها باید بر اساس مقصد، منشأ، قابلیت یکتا و تداخلشان تعیین تکلیف شوند.
- ایجاد branch/PR جدید همچنان طبق بخش 22 ممنوع است. PRهای موجود این snapshot به معنی مجوز ساخت PR/branch جدید یا bulk merge نیستند.

| PR | موضوع | وضعیت/تصمیم اولیه در 2026-12-18 |
|---:|---|---|
| #720 | بستهٔ تلفیقی قدیمی readiness | OPEN؛ base قدیمی‌تر از Integration جاری؛ منبع تاریخی #725، نه مقصد ادغام مستقیم |
| #724 | Preview seed guard و حذف writeهای استنباطی | DRAFT؛ CI و بررسی diff دقیق لازم؛ هیچ seed اجرا نشده |
| #725 | بازاعمال بستهٔ #720 روی Integration جاری | DRAFT؛ کاندید اصلی بستهٔ تلفیقی؛ دو gate محافظت‌شده هنوز SKIPPED |
| #726 | انتقال امن Secretهای Preview | DRAFT؛ بررسی workflow، permission و provenance لازم |
| #727 | ویجت‌های محتوای عمومی PageBuilder | DRAFT؛ با #737 هم‌پوشانی احتمالی؛ فقط یکی پس از مقایسهٔ diff/تست پذیرفته شود |
| #728 | پایهٔ آرشیو B2 fail-closed | DRAFT؛ با #738 هم‌پوشانی احتمالی؛ backup certification یا اجرای restore ادعا نشود |
| #729 | خروجی خوانای تست‌های Store audit/atomicity | DRAFT؛ تغییر CI/test reporting؛ اثر واقعی بر test coverage بررسی شود |
| #730 | ایمنی پرداخت Store و پرداخت‌های هم‌زمان | DRAFT؛ P1 مالی/تراکنشی؛ هنوز merge یا اجرا نشده |
| #731 | Playwright browser smoke responsive | DRAFT؛ باید روی مسیرهای واقعی و exact SHA اجرا شود |
| #732 | APIهای reserve/release انبار | DRAFT؛ RBAC، transaction و idempotency بررسی شود |
| #733 | ایمنی ویرایش technical attributes و category transitions | DRAFT؛ با #734/#735 در یک حوزه؛ تطبیق و جلوگیری از seed تکراری لازم |
| #734 | seed افزایشی و غیرمخرب attributes | DRAFT؛ با #733/#735 هم‌پوشانی دارد؛ اجرای seed ممنوع تا gate مستقل |
| #735 | کاتالوگ attributes دستگاه‌محور | DRAFT؛ با #733/#734 هم‌پوشانی دارد؛ فقط یک قرارداد canonical |
| #736 | SEO sitemap و public supply routes | DRAFT؛ route/indexing و privacy tests لازم |
| #737 | ویجت‌های عمومی PageBuilder | DRAFT؛ هم‌پوشانی با #727؛ duplicate merge ممنوع |
| #738 | پایهٔ آرشیو B2 فقط برای Preview | DRAFT؛ هم‌پوشانی با #728؛ duplicate merge ممنوع |
**ترتیب تعیین تکلیف PRهای Integration:**
1. #725 به‌عنوان بستهٔ اصلی readiness، اما فقط پس از تکمیل gateهای دیتابیس/Preview و مرور همهٔ گفتگوها.2. #730 به‌عنوان ریسک مالی و رقابت بین کانال‌های پرداخت Store؛ پس از تست‌های تراکنشی و review مستقل.
3. #724 به‌عنوان ایمنی seed؛ بدون اجرای seed.
4. #726 و #731 برای زنجیرهٔ امن Preview و اثبات مرورگر.
5. جفت‌های هم‌پوشان #727/#737 و #728/#738 و مجموعهٔ #733/#734/#735 با مقایسهٔ فایل/رفتار و انتخاب یک راه‌حل canonical.
6. #729، #732 و #736 پس از اثبات تست/قرارداد و عدم regression.
7. #720 پس از انتقال اثبات‌شدهٔ تمام deltaهای لازم به #725 و ثبت disposition، به‌عنوان source-only بسته شود؛ قبل از آن بسته نشود.

### 25.3 وضعیت واقعی CI و Preview برای PR #725

- PR: https://github.com/HEAVIXIR/z-ai-2/pull/725
- Base SHA: `4db9d9ffb1f7df8c854bc868c4e200239612a1e5`
- Head SHA: `dbe0597d43e58ae6f98bf63e139081ebb8776ff8`
- Exact-head workflow run: `50257126254`؛ Cloudflare build run: `50257126342`؛ browser E2E run: `50257126271`.
- PASS: verify، phase-tests، audit-transaction، tls-proof، docker-build-proof، Workerd runtime smoke، Cloudflare compatibility، Cloudflare build و SALE listing browser E2E.
- SKIPPED (نه PASS): paired Preview read-only migration diagnostics و legacy archive inventory.
- Commit status در زمان ممیزی `pending` گزارش شد؛ هرچند check-runهای اصلی بالا success هستند، وضعیت کلی باید قبل از promotion مجدداً refresh شود.
- PR #725 همچنان OPEN / DRAFT / UNMERGED است. هیچ Preview deploy، DB action یا merge در این ممیزی انجام نشد.

### 25.4 دروازه‌های دیتابیس و پرداخت که مانع promotion هستند

1. Migration `20261208190000_monthly_listing_quotas_and_featured_expiry` باید از نظر checksum، سابقهٔ ثبت در App و Store Preview، idempotency و schema parity به‌صورت read-only بررسی شود.
2. Migration `20261217220000_payment_pending_intent_uniqueness` دارای partial unique indexهایی است که در صورت وجود pending intent تکراری باید fail شوند؛ قبل از هر deploy فقط query تشخیصی read-only و گزارش شمارش/کلیدهای لازم اجرا شود.
3. paired Preview diagnostics باید App/Store identity، database OID، PostgreSQL system identifier، migration history و schema diff را برای همان مقصد Preview ثابت کند.
4. legacy archive inventory باید فقط خواندنی اجرا شود؛ SKIPPED به‌معنی نبود archive یا PASS نیست.
5. هیچ migration، seed، DB write، backup/restore عملیاتی، Production deploy یا تغییر Secret در این مرحله مجاز نشده است.
6. برای #730، رفتار charge فقط به اندازهٔ ماندهٔ سفارش پس از پرداخت‌های APPROVED مجاز است؛ دو کانال gateway/manual نباید هم‌زمان pending باشند؛ قفل تراکنشی per-order، callback idempotent و عدم بازگشایی سفارش CANCELLED/REFUNDED الزامی است. refund فقط با evidence و workflow مستقل مجاز خواهد بود.
7. تست‌های #730 باید ثابت کنند capture دیرهنگام پس از cancellation/refund سفارش بسته را reopen نمی‌کند و برای reconciliation علامت‌گذاری می‌شود؛ هیچ refund یا settlement واقعی انجام نشود.

### 25.5 دفتر مالی — تفکیک قیمت، وضعیت قابلیت و پول واقعی

**قیمت‌های کاتالوگی ثبت‌شده در تصمیم مالک:**
- ویژه‌سازی تکی آگهی: 100,000 تومان.
- PRO: ماهانه 500,000 تومان.
- PREMIUM: ماهانه 1,000,000 تومان.
- سهمیهٔ ثبت‌شده: BASIC دو آگهی عادی/صفر ویژه؛ PRO دو عادی/چهار ویژه؛ PREMIUM چهار عادی/هشت ویژه.
- واحد canonical ورودی/نمایش محصول تومان (IRT) است؛ تبدیل به ریال فقط در adapter درگاه و دقیقاً یک‌بار انجام می‌شود.

**وضعیت قابلیت‌ها:**
- در candidate #725، مسیر اشتراک با `SUBSCRIPTION_CHECKOUT_ENABLED` به‌صورت fail-closed خاموش است؛ UI نیز باید همین وضعیت سرور را نمایش دهد. تا زمانی که gate روشن نشده و مسیر billing به‌طور کامل پذیرش نشده، فروش اشتراک فعال تلقی نمی‌شود.
- مسیر one-off ویژه‌سازی و رسید دستی از اشتراک جداست؛ وجود کد/قیمت به معنی وصول وجه یا فعال‌بودن Production نیست.
- refund تا زمان evidence واقعی انتقال وجه و reconciliation مستقل خاموش می‌ماند.
- Wallet/credit ledger، balance mutation، settlement و برداشت عملیاتی در این snapshot تأیید نشده‌اند؛ سند طراحی کیف پول معادل کیف پول فعال نیست.
- PR #730 مربوط به Store payment lifecycle و race conditionهاست؛ Draft است و هنوز به Integration ادغام نشده.
- PRهای #221 تا #227 و #223/#230/#231 روی baseهای دیگر (عمدتاً Main) قرار دارند؛ نباید wholesale merge شوند. قابلیت‌های مفقود باید با کد فعلی Integration مقایسه و به شکل انتخابی و تست‌شده تعیین تکلیف شوند.
- PR #274 روی Main گیت refund و subscription را مستند می‌کند؛ آخرین وضعیت آن به‌تنهایی اثبات نمی‌کند تمام این کنترل‌ها روی Integration موجودند. مسیر refund و subscription باید با #725 و #730 تطبیق رفتاری داده شود.

**محدودیت شواهد مالی واقعی:**
- در این ممیزی هیچ جدول Payment، تراکنش بانکی/درگاه، رسید واقعی، بدهی کاربر، refund، wallet یا balance از دیتابیس Production خوانده نشده است.
- بنابراین مبلغ پول‌های واقعاً وصول‌شده، معوق، قابل‌استرداد یا بدهکار در این سند قابل تعیین نیست. قیمت‌های کاتالوگ را نباید به‌عنوان بدهی یا وصول وجه گزارش کرد.
- تعیین ماندهٔ واقعی فقط با گزارش read-only و مجاز از منبع مالی معتبر، تطبیق provider reference، Payment status، سفارش/اشتراک مرتبط و audit trail امکان‌پذیر است؛ هر write/settlement/refund نیازمند مجوز جداگانهٔ مالک است.

### 25.6 گیت نهایی Integration → Main

- وضعیت graph در این snapshot `diverged` است و Main پنج commit اختصاصی جلوتر دارد؛ بنابراین fast-forward مستقیم ممنوع/غیرممکن است.
- قبل از sync باید پنج commit Main و همهٔ فایل‌های تغییرکردهٔ آن‌ها استخراج و در سه گروه طبقه‌بندی شوند: (الف) قابلیت مشترک لازم برای Integration، (ب) زیرساخت اختصاصی Electron/Desktop/Mobile که باید در Main حفظ شود، (ج) تغییر منسوخ/متعارض که نیازمند تصمیم مالک است.
- سپس PRهای باز Integration تعیین تکلیف شوند؛ فقط پس از merge مجازِ موارد پذیرفته‌شده، CI کامل، Preview exact-SHA، browser acceptance، migration/schema parity و مرور مالی/امنیتی می‌توان طرح sync را آماده کرد.
- روش نهایی sync ممکن است نیازمند merge کنترل‌شده یا بازپایه‌گذاری انتخابی باشد؛ fast-forward فقط اگر graph و بررسی محتوا در آن زمان واقعاً اجازه دهند.
- هیچ merge به Main، force-push، Production deploy، live migration یا تغییر دادهٔ مالی با این اصلاحیه مجاز نشده است.

### 25.7 قواعد ثبت دائمی تصمیم‌ها و اجرای گام بعد

- هر اقدام از این پس باید در همین فایل با تاریخ، هدف، شاخه، base/head SHA، PR، فایل/تست، Run ID، نتیجهٔ PASS/FAIL/BLOCKED/SKIPPED، ریسک، مجوز و گام بعد ثبت شود.
- «بررسی شد» بدون مسیر/commit/log قابل‌ردیابی پذیرفته نیست.
- تصمیم معماری/مالی جدید باید قبل از اجرا ثبت شود؛ تصمیم شفاهی/گفت‌وگویی تا زمانی که به این فایل افزوده نشده، معیار تغییر رفتار محصول نیست.
- هرجا داده یا دسترسی لازم موجود نیست، وضعیت BLOCKED و مالک اقدام مشخص شود؛ حدس یا ادعای تکمیل ممنوع.
- اولویت بعدی: تکمیل gateهای #725، تعیین تکلیف #730 و سپس PRهای باقیماندهٔ Integration؛ پس از آن ممیزی پنج commit اختصاصی Main و آماده‌سازی sync نهایی.
- این اصلاحیه فقط مستندسازی و تعیین دروازه است؛ هیچ merge، deploy، migration، seed، payment، refund، balance mutation یا DB read/write انجام نداده است.


### 25.8 یافتهٔ اجرایی تکمیلی — شکست CI پرداخت Store و اثر به‌روزرسانی همین سند

- PR #730، head `aeef9da56d46e62c575ba03539d734164bc3d7c1`، workflow run `50263532853` در 2026-12-18 با conclusion=FAILURE خاتمه یافت.
- Jobهای موفق: `tls-proof`، `phase-tests`، `audit-transaction`، `Cloudflare compatibility (report-only)` و `Workerd runtime smoke (no database)`.
- Jobهای ناموفق:
  - `verify` در step شمارهٔ 9: `Typecheck Worker-specific Prisma clients`.
  - `docker-build-proof` در step شمارهٔ 6: `Build Docker image`.
- paired Preview migration diagnostics و legacy archive inventory هر دو SKIPPED هستند؛ این وضعیت نه PASS است و نه FAIL.
- PR #730 هیچ Review یا inline comment ثبت‌شده‌ای در snapshot این ممیزی نداشت. این به معنی تأیید فنی نیست؛ PR همچنان Draft و unmerged است.
- متن خطای کامل stepها از API قابل‌دسترسی این ممیزی دریافت نشد؛ بنابراین علت ریشه‌ای حدس زده نمی‌شود. اقدام بعدی باید log کامل همان دو step را از صفحهٔ run دریافت کند، علت را ثبت کند، اصلاح محدود انجام دهد و exact-head CI را دوباره اجرا کند.
- این شکست مانع پذیرش #730 است. هیچ پرداخت، callback واقعی، refund، migration یا Preview DB action اجرا نشده است.

### 25.9 وضعیت سند و محدودیت پذیرش پس از این اصلاحیه

- سند از نسخهٔ 1.0 به 1.9 ارتقا یافت و اصلاحیه‌های 25.1 تا 25.8 روی شاخهٔ موجود PR #725 ثبت شد.
- Commit ثبت اصلاحیهٔ اولیه: `5b9419d632cd436bd6737fade189a51c9a98dc8b`; blob سند: `b5c35ddacc823d3dbdc1de12f48d90b057d9c96d`.
- این commit head شاخهٔ PR #725 را تغییر داده است؛ در نتیجه CI قبلی PR #725 که روی `dbe0597...` اجرا شده، به‌تنهایی اعتبار exact-head برای head جدید ندارد. CI کامل باید روی head جدید اجرا و نتیجه ثبت شود.
- این نسخه روی شاخهٔ PR #725 است و هنوز روی canonical Integration یا Main قرار ندارد. این تفاوت باید تا زمان پذیرش/ادغام مجاز صریحاً حفظ شود.
- هیچ PR یا branch تازه‌ای ایجاد نشده؛ Main و Integration دست‌نخورده‌اند.


### 25.10 ریشه‌یابی و اصلاح محدود PR #730 — 2026-12-18

- لاگ کامل jobهای ناموفق run `50263532853` دریافت شد؛ سه خطای TypeScript همگی از ارسال `intent.actorType` به `enqueueAuditOutbox` ناشی می‌شدند. نوع conditional در شیء intent به `string` widen شده بود، درحالی‌که `LogAuditParams.actorType` از نوع `AuditActorType` است.
- اصلاح محدود روی همان branch موجود PR #730 انجام شد: در مقدار بازگشتی intent، دو literal نوع actor با `as const` نگه داشته شدند تا نوع نهایی `"ADMIN" | "USER"` باقی بماند. هیچ مسیر مالی یا منطق تراکنش تغییر نکرد.
- فایل: `src/app/api/store/payments/gateway/request/route.ts`
- Commit اصلاحی: `cb33cb48d8f05dec4c4a03bad5d6000f38891afc`
- HEAD فعلی PR #730 پس از اصلاح: `cb33cb48d8f05dec4c4a03bad5d6000f38891afc`.
- این اصلاح علت سه خطای typecheck را هدف می‌گیرد؛ هنوز نتیجهٔ CI روی commit جدید دریافت نشده است. بنابراین وضعیت #730 همچنان BLOCKED تا exact-head CI و Store integration tests سبز شوند.
- پیام `FATAL: prisma/preview-schema.prisma not found` در همان log پس از گزارش معتبر بودن schema و موفقیت `prisma db push` چاپ شده بود؛ شکست نهایی job با سه خطای TypeScript مشخص شد. این پیام فعلاً علت شکست Build محسوب نمی‌شود و نباید بدون بررسی مستقل به‌عنوان ریشهٔ خطا گزارش شود.
- هیچ پرداخت واقعی، callback درگاه، refund، migration یا DB mutation اجرا نشده است.


### 25.11 وضعیت اجرایی به‌روزشدهٔ شش‌مرحله‌ای — 2026-12-18

این بخش snapshot قبلی را با نتایج تازه جایگزین می‌کند؛ تاریخچهٔ قبلی برای audit حفظ شده است.

**مرحلهٔ 1 — تکمیل gateهای PR #725**
- PR #725 در SHA فعلی `1e553834ef8b6eb8c565cde14319241fe842baeb` همچنان OPEN / DRAFT / UNMERGED است.
- CI run `50270323123`: verify، phase-tests، audit-transaction، tls-proof، Docker build proof و Workerd smoke همگی PASS.
- Cloudflare build run `50270323176`: PASS.
- SALE browser acceptance run `50270323230`: PASS.
- دو gate همچنان SKIPPED: paired Preview read-only migration diagnostics و legacy archive inventory.
- هیچ‌یک از SKIPPEDها به‌عنوان PASS تفسیر نمی‌شود. به علت نبود امکان اجرای workflow محافظت‌شدهٔ manual از این اتصال، PR #725 هنوز قابل promotion نیست.
- هیچ Preview deploy یا DB operation انجام نشد.

**مرحلهٔ 2 — تعیین تکلیف Store payments در PR #730**
- پس از اصلاح actorType، CI run `50270263354` روی SHA `cb33cb48d8f05dec4c4a03bad5d6000f38891afc`، TypeScript و Docker را PASS کرد؛ اما verify به علت یک تست امنیتی شکست خورد.
- نتیجهٔ دقیق: 99 test files passed و 1 failed؛ 1405 tests passed و 1 failed.
- شکست: `tests/security/step-12.89-store-gateway-behavioral.test.ts`، تست مثبت «owner, valid order»؛ انتظار HTTP 200 بود اما mock در پاسخ نهایی 409 تولید می‌کرد.
- علت تست: route جدید ابتدا intent را رزرو می‌کند، سپس بعد از پاسخ provider با `payment.updateMany` آن را نهایی و با `payment.findUnique` دوباره می‌خواند؛ mock موفقیت update و رکورد نهایی را شبیه‌سازی نکرده بود.
- تست با تنظیم صریح `updateMany.count=1` و read-back payment نهایی به‌روزرسانی شد.
- Commit تست: `33b4be5af3b3c24aaf7940bf3c5a1ae5f619dd9c`.
- HEAD فعلی PR #730 باید از API دوباره refresh شود؛ تا زمانی که exact-head CI برای این commit PASS نشده، PR BLOCKED باقی می‌ماند. هیچ رفتار تراکنشی Production تغییر نکرده است.
- دو gate Preview و archive در #730 نیز SKIPPED باقی ماندند.

**مرحلهٔ 3 — PRهای Integration و حذف هم‌پوشانی**
- تمام PRهای #724 تا #738 در snapshot قبلی باز و Draft بودند؛ وضعیت جدید هرکدام باید پیش از merge مجدداً خوانده شود.
- هم‌پوشانی‌های نیازمند انتخاب یک implementation canonical: #727/#737 (PageBuilder)، #728/#738 (B2 archive)، #733/#734/#735 (device attributes).
- هیچ bulk merge مجاز نیست. برای هر گروه باید file-level diff، تست‌های رفتاری و provenance بررسی شود و فقط یک مسیر canonical پذیرفته شود.
- #726 تنها یک workflow انتقال چهار secret به محیط Preview دارد و باید به‌عنوان capability جداگانه با محدودیت‌های امنیتی خودش بررسی شود.

**مرحلهٔ 4 — ممیزی اختلاف Main**
- Git refs در زمان ممیزی: Main `c5d66b5ddfde493c556224448f63ece2028692f1` و Integration `4db9d9ffb1f7df8c854bc868c4e200239612a1e5`.
- merge-base: `2654296cbddd1a65c170b355119e83ee6d46dc22`; graph: diverged؛ Main پنج commit جلوتر و Integration دو هزار و یکصد و چهل commit جلوتر.
- پنج commit Main-only:
  1. `b38cd082c8474aaea167bc38952ec61c5a5a404e` — معرفی canonical Preview workflow روی default branch.
  2. `f08beb8a298308836a4ff461ffad412babb794f9` — تکمیل همان تغییر از PR #721.
  3. `0fb7b5db2aeec58d18d680359b7eb6e7d95707c6` — ایجاد secret-transfer workflow.
  4. `0692b986fbd8f0aa05f3d5ac6b72e9fb630cf9ac` — اجرای secret transfer از Main.
  5. `c5d66b5ddfde493c556224448f63ece2028692f1` — merge PR #723.
- diff فایل در Main-only delta دو workflow است: `.github/workflows/heavix-canonical-preview-deploy.yml` و `.github/workflows/heavix-transfer-preview-secrets.yml`.
- PR #726 روی Integration workflow دوم را با شرط اجرای فقط روی `refs/heads/main`، تأیید متنی صریح، محیط `preview-backup`، encryption با SealedBox و verify نام secretها حفظ می‌کند. PR #726 در snapshot فعلی OPEN/DRAFT/UNMERGED است.
- workflow canonical Preview روی Main نسخهٔ قدیمی‌تر است؛ طبق یادداشت PR #725 نباید کورکورانه روی Integration کپی شود، چون Integration نسخهٔ محافظت‌شده‌تر و کامل‌تر دارد. قبل از sync باید محتوا و نام/trigger هر دو workflow از هر دو شاخه مقایسه شود.
- تا تعیین تکلیف #726 و بررسی workflow canonical، هیچ merge مستقیم Main → Integration یا Integration → Main انجام نشود.

### 25.12 ممیزی پول‌های باز — قرارداد داده و SQLهای فقط‌خواندنی

**محدوده و محدودیت دسترسی**
- مدل پرداخت Main در `prisma/schema.prisma` است؛ فیلدهای کلیدی: `Payment.amount` (BigInt)، `currency`، `type`، `status`، `gateway`، `providerReference`، `trackingCode`، `paidAt`، `listingId`، `planCode`، `createdAt` و `updatedAt`.
- مدل پرداخت Store در `prisma/store/schema.prisma` است؛ فیلدهای کلیدی: `Payment.amountIrr`، `amountUsd`، `method`، `status`، `gateway`، `authority`، `refId`، `referenceCode`، `reviewedAt`، `orderId` و `createdAt`.
- دو منبع داده جدا هستند؛ جمع آن‌ها در یک عدد بدون تبدیل واحد و reconciliation ممنوع است.
- در این اجرای GitHub، دسترسی read-only به ledgerهای Preview و Production برقرار نبود و هیچ ردیف مالی زنده از آن‌ها خوانده نشد. Production طبق توضیح صریح مالک پروژه از زمان ایجاد تاکنون خالی و استفاده‌نشده بوده و صرفاً به‌عنوان مقصد دیتابیس نسخهٔ نهایی پس از اتمام توسعهٔ Preview در نظر گرفته شده است؛ بنابراین خالی بودن Production وضعیت مورد انتظار است، نه ماندهٔ مالی یا نقص عملیاتی. هیچ رقم وصول، طلب، refund یا بدهی از Production نباید استنباط شود. قیمت plan یا تعداد رکوردهای کد، پول وصول‌شده محسوب نمی‌شود.

**تعریف وضعیت مالی**
- Main: `PENDING` و `AUTHORIZED` تعهد/درخواست باز هستند و وصول قطعی نیستند؛ `PAID` وصول ثبت‌شده؛ `FAILED` و `CANCELLED` وصول نیستند؛ `REFUNDED` باید جداگانه به‌عنوان خروج وجه reconciliation شود.
- Store: `PENDING` فیش یا intent باز است، نه وصول قطعی؛ `APPROVED` پرداخت تأییدشده؛ `REJECTED` وصول نیست؛ `REFUNDED` بازپرداخت ثبت‌شده. Gateway و manual باید جدا گزارش شوند.
- ماندهٔ سفارش Store برای هر سفارش = `max(totalIrr - SUM(APPROVED.amountIrr), 0)`. پرداخت‌های PENDING جداگانه نمایش داده شوند و از وصول‌شده کسر نشوند. هر مبلغ تأییدشدهٔ اضافه، پرداخت بدون سفارش، duplicate provider reference یا capture دیرهنگام بعد از cancellation/refund نیازمند reconciliation دستی است.
- مبلغ‌های Main با currency و واحد واقعی همان منبع گزارش شوند. تا زمانی که واحد ذخیره‌سازی در مسیر ایجاد پرداخت و قرارداد درگاه برای هر `type` اثبات نشده، تبدیل IRR/IRT انجام نشود.

**SQLهای پیشنهادی برای DBA/اپراتور مجاز — فقط SELECT، بدون تغییر داده**

Main DB:
```sql
SELECT "currency", "type", "status", COALESCE("gateway",'(none)') AS gateway,
       COUNT(*) AS payment_count, SUM("amount") AS amount_sum,
       MIN("createdAt") AS oldest_created, MAX("updatedAt") AS latest_updated
FROM "Payment"
GROUP BY "currency", "type", "status", COALESCE("gateway",'(none)')
ORDER BY "currency", "type", "status", gateway;
```

Main DB — ردیف‌های باز و قابل reconciliation:
```sql
SELECT "id", "userId", "subscriptionId", "orderId", "listingId",
       "amount", "currency", "type", "status", "gateway",
       "providerReference", "trackingCode", "paidAt", "createdAt", "updatedAt"
FROM "Payment"
WHERE "status" IN ('PENDING','AUTHORIZED','REFUNDED')
ORDER BY "createdAt" ASC;
```

Store DB:
```sql
SELECT "status", "method", COALESCE("gateway",'(none)') AS gateway,
       COUNT(*) AS payment_count,
       ROUND(SUM("amountIrr")::numeric,0) AS amount_irr,
       ROUND(SUM("amountUsd")::numeric,2) AS amount_usd,
       MIN("createdAt") AS oldest_created, MAX("updatedAt") AS latest_updated
FROM "Payment"
GROUP BY "status", "method", COALESCE("gateway",'(none)')
ORDER BY "status", "method", gateway;
```

Store DB — ماندهٔ سفارش‌ها و پرداخت‌های در انتظار:
```sql
SELECT o."id", o."orderNumber", o."status" AS order_status,
       o."paymentStatus", o."totalIrr", o."totalUsd",
       ROUND(COALESCE(SUM(p."amountIrr") FILTER (WHERE p."status"='APPROVED'),0)::numeric,0) AS approved_irr,
       ROUND(COALESCE(SUM(p."amountUsd") FILTER (WHERE p."status"='APPROVED'),0)::numeric,2) AS approved_usd,
       GREATEST(o."totalIrr" - COALESCE(SUM(p."amountIrr") FILTER (WHERE p."status"='APPROVED'),0),0) AS remaining_irr,
       GREATEST(o."totalUsd" - COALESCE(SUM(p."amountUsd") FILTER (WHERE p."status"='APPROVED'),0),0) AS remaining_usd,
       ROUND(COALESCE(SUM(p."amountIrr") FILTER (WHERE p."status"='PENDING'),0)::numeric,0) AS pending_irr,
       ROUND(COALESCE(SUM(p."amountUsd") FILTER (WHERE p."status"='PENDING'),0)::numeric,2) AS pending_usd,
       COUNT(p."id") FILTER (WHERE p."status"='PENDING') AS pending_count
FROM "Order" o
LEFT JOIN "Payment" p ON p."orderId"=o."id"
GROUP BY o."id", o."orderNumber", o."status", o."paymentStatus", o."totalIrr", o."totalUsd", o."createdAt"
HAVING COALESCE(SUM(p."amountIrr") FILTER (WHERE p."status"='PENDING'),0)>0
    OR COALESCE(SUM(p."amountUsd") FILTER (WHERE p."status"='PENDING'),0)>0
    OR GREATEST(o."totalIrr" - COALESCE(SUM(p."amountIrr") FILTER (WHERE p."status"='APPROVED'),0),0)>0
    OR GREATEST(o."totalUsd" - COALESCE(SUM(p."amountUsd") FILTER (WHERE p."status"='APPROVED'),0),0)>0
ORDER BY o."createdAt" ASC;
```

- اجرای این queryها فقط روی اتصال read-only به مقصدی که OID و database identity آن تأیید شده مجاز است. Preview و Production نباید با هم اشتباه شوند.
- خروجی باید با provider dashboard/bank statement، provider reference، رسید دستی، سفارش/اشتراک و audit trail تطبیق داده شود. مبلغ pending تا زمان confirmation provider یا تأیید معتبر رسید، وصول‌شده محسوب نمی‌شود.
- پس از reconciliation، ledger نهایی باید جداگانه شامل gross collected، pending intent، manual receipt awaiting review، outstanding customer balance، refund paid، duplicate/orphan و net reconciled باشد؛ ارز/واحد و تاریخ cutoff اجباری است.
- هیچ UPDATE/DELETE/INSERT، refund، settlement یا اصلاح balance با این اصلاحیه مجاز نشده است.

### 25.13 تصمیم جاری برای همسان‌سازی Main و Integration

- هدف نهایی مالک: پس از آماده‌شدن Integration، Main با آن همسان و سپس توسعهٔ روزمره روی Main ادامه یابد.
- برای جلوگیری از از دست رفتن زیرساخت، ابتدا Main-only workflowها تعیین تکلیف می‌شوند؛ #726 مسیر secret transfer را روی Integration حفظ می‌کند، workflow قدیمی canonical Preview باید با نسخهٔ Integration تطبیق داده شود.
- پس از پذیرش PRهای لازم روی Integration، دو مسیر ممکن است: (الف) merge کنترل‌شدهٔ Main به Integration و سپس Integration به Main؛ یا (ب) sync انتخابی با حفظ workflowهای اختصاصی Main. انتخاب نهایی فقط بعد از بررسی diff دقیق و branch protection انجام می‌شود.
- چون graph diverged است، fast-forward مستقیم اکنون ممکن نیست. از force-push، reset، overwrite Main و merge انبوه استفاده نشود.
- Main فقط وقتی مقصد توسعهٔ روزمره می‌شود که Integration و Main از نظر tree، migrations، workflows، env contract، build، smoke/browser acceptance و payment reconciliation همسان شده باشند و یک merge commit ثبت‌شده این رابطه را اثبات کند.
- این اصلاحیه هیچ merge/deploy/migration/DB write/payment/refund انجام نداده است.

### 25.14 ثبت اقدام و نیازمندی دسترسی

- اصلاح test double روی شاخهٔ PR #730 انجام شد؛ commit `33b4be5af3b3c24aaf7940bf3c5a1ae5f619dd9c`. هنوز exact-head workflow result برای این SHA در GitHub مشاهده نشده است.
- PR #730 همچنان تا تأیید تست جدید BLOCKED است.
- برای اجرای gate محافظت‌شدهٔ paired Preview diagnostics و archive inventory، workflow باید از محیط GitHub Actions با `workflow_dispatch` و تأیید مجاز اجرا شود. اتصال فعلی GitHub در این جلسه فقط خواندن منابع و ثبت تغییرات فایل/کامنت را در اختیار گذاشت؛ endpoint اجرای workflow در دسترس نبود.
- **یادداشت supersession در نسخهٔ 2.3:** این دو bullet یک snapshot تاریخی از 2026-12-18 هستند و نباید به‌عنوان درخواست اتصال مالی به Production تفسیر شوند. ممیزی تاریخی §26.3 نشان می‌دهد Production مقصد خالی انتشار نهایی است؛ بنابراین این بلوکه‌بودن فقط به اثبات مبالغ احتمالی در ledger عملیاتی/Preview و تطبیق با درگاه مربوط می‌شود، نه به Production و نه به ادامهٔ توسعه.
- تا وقتی ledger عملیاتی واقعی و صورت‌حساب درگاه به‌صورت read-only در دسترس نباشند، مبالغ جاری قابل اعلام نیستند؛ عددسازی یا استفاده از قیمت کاتالوگ به‌عنوان مانده ممنوع است.


## 26. اصلاحیهٔ اجرایی 2.1 — وضعیت زندهٔ CI، PRهای مالی و کشف منبع دادهٔ Production — 2026-12-18

این بخش وضعیت‌های قبلی را به‌روزرسانی می‌کند؛ snapshotهای پیشین برای تاریخچه باقی می‌مانند.

### 26.1 وضعیت دقیق PRها پس از اقدامات این نوبت

| PR | وضعیت فعلی | نتیجه/تصمیم |
|---:|---|---|
| #725 | OPEN / Ready for review | head `74de2d77cd2efb326386e152b83ff3832b0597ff`; CI run `50273237187` PASS، Cloudflare build `50273237219` PASS، browser acceptance `50273237237` PASS؛ paired Preview diagnostics و archive inventory SKIPPED و هنوز blocker هستند. |
| #730 | OPEN / Ready for review | head `33b4be5af3b3c24aaf7940bf3c5a1ae5f619dd9c`; run `50271667460` تمام jobهای اجرایی PASS؛ paired Preview diagnostics و archive inventory SKIPPED. بررسی انسانی و بازپایه‌گذاری پس از #725 لازم است. || #726 | OPEN / Ready for review | head `430948b9933be6682b3bcfe81b1b68a594a668ea`; تنها capability انتقال secretهای Preview؛ blob فایل workflow دقیقاً با Main برابر است. هیچ secret خوانده یا منتقل نشده است. |
| #727 | OPEN / Draft | دو assertion تست contract با پیاده‌سازی هماهنگ شدند؛ head `6cd68e450659155ebe25e06ee11ff390e602336e`; CI run `50273482066` در زمان ثبت این اصلاحیه هنوز در حال اجراست. |
| #737 | OPEN / Draft | پیاده‌سازی هم‌پوشان PageBuilder؛ lint/verify قبلی شکست داشت. تا PASS شدن #727 و مقایسهٔ نهایی، باز بماند. |
| #728 | OPEN / Draft | تنها candidate آرشیو B2؛ inventory/restore proof هنوز SKIPPED است. || #738 | CLOSED / duplicate | پس از اثبات یکسانی blob هر چهار فایل تغییرکرده با #728 و نبود فایل/محتوای یکتا بسته شد؛ شاخه حذف نشد. #728 مرجع واحد باقی است. |
| #340 | OPEN / Draft | مسیر موجود Integration→Main؛ هنوز `mergeable_state=dirty` و غیرقابل‌ادغام. |

- تعداد PRهای باز مخزن پس از بستن #738: 46؛ تعداد مقصد Integration: 15، مقصد Main: 27، و 4 مورد با baseهای دیگر.
- هیچ PR یا branch جدیدی ایجاد نشده و هیچ PR دارای Migration/پرداخت merge نشده است.

### 26.2 پذیرش PR #725 و تغییر workflow برای Main cutover

- روی head `74de2d77cd2efb326386e152b83ff3832b0597ff` همهٔ jobهای اجرایی CI PASS شدند: verify، phase-tests، audit-transaction، TLS، Docker build/connectivity، Workerd smoke و Cloudflare compatibility.
- Cloudflare build و SALE browser acceptance نیز روی همان SHA موفق شدند.
- دو gate مستقل همچنان SKIPPED هستند؛ بنابراین این PR هنوز مجوز merge ندارد.
- workflow محافظت‌شدهٔ `.github/workflows/heavix-canonical-preview-deploy.yml` اکنون از repository variable به نام `HEAVIX_CANONICAL_BRANCH` استفاده می‌کند. مقدار پیش‌فرض `integration/preview-readiness-workerd-2026-11-15` است و فقط دو مقدار مجاز Integration یا `main` هستند.
- در cutover نهایی، پس از همسان‌سازی و تأیید مالک، مقدار repository variable باید به `main` تغییر کند. در آن حالت workflow فقط از Main اجرا می‌شود و PR باید base=main داشته باشد؛ exact-head، environment reviewer، Preview-only و read-only migration diagnostics همچنان اجباری می‌مانند.
- این تغییر مانع تبدیل Main به شاخهٔ توسعهٔ اصلی در حالی می‌شود که Preview gate هنوز Integration را hard-code کرده باشد.
- workflow جدید روی PR #725 است؛ workflow موجود روی Integration تا زمان merge #725 نسخهٔ قبلی را اجرا می‌کند. اجرای manual Preview برای PR #725 باید از Integration و با شمارهٔ PR 725 انجام شود و تأیید environment محافظت‌شده لازم دارد.

### 26.3 بازسازی تاریخی هدف Production از GitHub و تصمیم معماری قطعی

**نتیجهٔ اجرایی:** Production App و Production Store مقصدهای مستقل انتشار نهایی هستند؛ محیط توسعه/آزمون فعال، Preview است. خالی بودن Production با هدف ثبت‌شدهٔ معماری سازگار است و نباید مانع توسعه یا موضوع reconciliation مالی تلقی شود.

#### شواهد تاریخی به ترتیب زمانی

1. **2026-09-20 تا 2026-09-24 — ADR-001 و مرجع معماری**
   - فایل `docs/ADR-001-database-strategy.md` در commit `500aa1faf26c156b3e1d02d6a7fe398421302b8c` وارد مخزن شد. ADR، PostgreSQL را پایگاه Production و SQLite را پایگاه Local/Preview تعریف می‌کند.
   - بخش Cutover Log با تاریخ 2026-09-22 می‌گوید provider دو schema به PostgreSQL تغییر کرده و برای Main و Store دو URL جدا (`DATABASE_URL` و `STORE_DATABASE_URL`) در نظر گرفته شده است. همان متن صریحاً می‌گوید اسکریپت انتقال داده از SQLite نوشته/بازبینی شده اما در sandbox به‌دلیل نبود دسترسی شبکه به PostgreSQL واقعی، end-to-end اجرا نشده است. بنابراین عبارت «cutover executed» در آن ADR اثبات نمی‌کند که دیتابیس Production میزبانی‌شده واقعاً پر یا به دامنهٔ اصلی متصل شده باشد؛ این عبارت دست‌کم تغییر schema/provider و آماده‌سازی مسیر انتقال را توصیف می‌کند.
   - `docs/HEAVIX-CORRECTED-REFERENCE-V1.1.md` در همان commit، PostgreSQL را برای Production و SQLite را فقط برای Local/Preview مقرر می‌کند.

2. **2026-09-25/26 — چک‌لیست آمادگی Production**
   - `docs/PRODUCTION-READINESS-CHECKLIST.md` با تاریخ سند 2026-09-25 در commit `7cae5c12b195e8ac6c7d9118c550c63fbc27f420` اضافه شد. در آن «PostgreSQL runtime روی 5432»، «119 جدول Main + 21 جدول Store» و seedهای 238 دسته و 197 برند تیک خورده‌اند.
   - این چک‌لیست نام host، شناسهٔ سرویس، محیط Preview/Production یا مقصد دامنهٔ اصلی را ثبت نمی‌کند؛ اشارهٔ آن به استخراج `pgsrc/*.deb` نیز با یک runtime محلی/sandbox سازگار است. پس این مدرک، وجود کار با PostgreSQL و دادهٔ seed در یک محیط اجرایی آن زمان را نشان می‌دهد، اما به‌تنهایی اثبات نمی‌کند که دیتابیس‌های مقصد Production که مالک اکنون توصیف کرده همان دیتابیس‌ها بوده‌اند یا در آن‌ها داده نوشته شده است.

3. **2026-10-10 — PR #33، روشن‌ترین سند استقرار جداگانه**
   - PR #33 با عنوان `deployment infrastructure — Dockerfile, health check, backup/restore, env example` در 2026-10-10 ادغام شد؛ merge commit: `266996ded87a1300325660822d7303e07302668a`.
   - فایل `docker-compose.prod.yml` با عنوان صریح «Production Docker Compose» یک app، دو سرویس مستقل PostgreSQL برای Main و Store و Caddy را تعریف می‌کند؛ پیش‌نیازها `.env.production` و domain متصل به host هستند. داده‌های PostgreSQL روی دو named volume مستقل نگهداری می‌شوند.
   - متن PR صریحاً می‌گوید Preview و Production باید با Docker Compose environmentهای جدا باشند. همچنین CI deploy، Preview environment، E2E، load test، monitoring و rollback test را در فهرست کارهای انجام‌نشده قرار می‌دهد.
   - در compose تولیدی هیچ فرمان `prisma migrate deploy` یا seed وجود ندارد و هیچ داده‌ای از Preview کپی نمی‌شود. بنابراین فایل، زیرساخت مقصد جداگانه را تعریف می‌کند؛ صرف وجود فایل، به معنی اجرای آن یا ایجاد schema/data در دیتابیس‌های میزبانی‌شده نیست. volume تازهٔ PostgreSQL ابتدا خالی است و schema فقط با migration مجاز ایجاد می‌شود.

4. **2026-10-03 legacy build script — شاهد مستقیم دربارهٔ دیتابیس خالی، با محدودیت مهم**
   - در آرشیو قدیمی پروژه که برای ممیزی read-only در 2026-11-03 استخراج شد، فایل [`database-runtime-build.sh`](https://github.com/dellk00k/z/blob/legacy/extracted-archives/extracted/.zscripts/.zscripts/database-runtime-build.sh) وجود دارد.
   - متن اسکریپت می‌گوید اگر `db/custom.db` وجود نداشته باشد، «پایگاه دادهٔ خالی Production» در build artifact مقداردهی اولیه می‌شود؛ اگر فایل Preview وجود داشته باشد، همان فایل ابتدا به build artifact کپی می‌شود و سپس دستور `db:push` اجرا می‌شود.
   - این قوی‌ترین شاهد صریح پیدا‌شده در تاریخچه دربارهٔ امکان شروع Production از دیتابیس خالی است؛ اما **اسکریپت legacy و مشروط** است و نشان می‌دهد در آن پیاده‌سازی مسیر کپی Preview هم وجود داشته است. آن را نباید به‌عنوان دستور cutover فعلی اجرا کرد. ممیزی Issue #80 در 2026-10-25 بعداً همین مسیر را با schema/provider PostgreSQL ناسازگار تشخیص داد و خواستار جداسازی واقعی Preview SQLite از Main/Store PostgreSQL شد. این اسکریپت اکنون فقط شاهد تاریخی است، نه روش مصوب انتقال.

5. **2026-10-25/26 — تثبیت migrationها**
   - PR #84 و PR #87 تاریخچه‌های مستقل PostgreSQL برای Main و Store، fresh deploy و baseline-adoption را در دیتابیس‌های disposable/CI اثبات کردند. توضیحات PR #84 صریحاً «No staging/production/backfill» را ثبت می‌کند. این شواهد صحت مسیر ساخت schema را تقویت می‌کنند، نه اینکه Production واقعی قبلاً استفاده شده باشد.
   - Release Readiness مورخ 2026-10-26 نیز تصمیم را `NO-GO / PENDING` اعلام می‌کند و CI را از مجوز یا اثبات عملیات Production جدا می‌داند.

6. **جست‌وجوی ارجاع به resourceهای ابری**
   - جست‌وجوی کد GitHub برای نام‌های دقیق `heavix-production` و `heavix-store-production` هیچ نتیجه‌ای در فایل‌های مخزن نداد. بنابراین تاریخ دقیق ساخت resourceهای ابری، provider و شناسهٔ آن‌ها از Git history قابل اثبات نیست؛ این اطلاعات احتمالاً در پنل provider/پیکربندی امن خارج از Git ثبت شده‌اند. هیچ Secret یا connection string خوانده یا منتشر نشده است.

#### جمع‌بندی و قواعد اجرایی

- توضیح مالک پروژه در 2026-12-18 مبنی بر اینکه Production App/Store هم‌زمان با Preview ایجاد شده‌اند، تاکنون استفاده نشده‌اند و برای انتقال نسخهٔ نهایی روی دامنهٔ اصلی نگه داشته شده‌اند، با معماری جداگانهٔ ثبت‌شده در PR #33 و نبود deploy/migration/seed مجاز سازگار است.
- اسناد قدیمیِ PostgreSQL runtime و seed را پنهان یا حذف نمی‌کنیم؛ دامنهٔ آن‌ها مبهم است و نمی‌توان آن‌ها را به دیتابیس‌های مقصد Production نسبت داد. برای اثبات استفادهٔ تاریخی از resourceهای ابری باید audit log همان provider بررسی شود؛ تا آن زمان ادعای مالک مبنای عملیاتی است و اسناد GitHub آن را از نظر معماری تأیید می‌کنند، اما timestamp ساخت resource را ثابت نمی‌کنند.
- **Production یک مقصد release است، نه ledger فعال.** هیچ reconciliation مالی، query مالی یا اتصال read-only به Production خالی لازم نیست و این مورد blocker توسعه نیست.
- هیچ دادهٔ Preview به Production منتقل نمی‌شود. پس از پذیرش نهایی Preview، روی دیتابیس‌های خالی Production فقط migrationهای reviewed و seedهای ضروریِ صریحاً تأییدشده اجرا می‌شوند؛ backup/restore، هویت مقصد، rollback، مجوز انتشار و smoke test باید در runbook cutover ثبت شوند.
- اگر حسابرسی مالی جاری لازم باشد، آن را جداگانه روی ledger فعال Preview و گزارش درگاه/بانک، با تفکیک App/Store و currency انجام می‌دهیم. از Production خالی هیچ مبلغی استنباط نمی‌شود.

**منابع تاریخی:** [Legacy runtime-build script (read-only archive)](https://github.com/dellk00k/z/blob/legacy/extracted-archives/extracted/.zscripts/.zscripts/database-runtime-build.sh) · [ADR-001 و تاریخچهٔ آن](https://github.com/HEAVIXIR/z-ai-2/blob/500aa1faf26c156b3e1d02d6a7fe398421302b8c/docs/ADR-001-database-strategy.md) · [Corrected Reference V1.1](https://github.com/HEAVIXIR/z-ai-2/blob/500aa1faf26c156b3e1d02d6a7fe398421302b8c/docs/HEAVIX-CORRECTED-REFERENCE-V1.1.md) · [Production Readiness Checklist](https://github.com/HEAVIXIR/z-ai-2/blob/7cae5c12b195e8ac6c7d9118c550c63fbc27f420/docs/PRODUCTION-READINESS-CHECKLIST.md) · [PR #33](https://github.com/HEAVIXIR/z-ai-2/pull/33) · [Production Compose در merge commit](https://github.com/HEAVIXIR/z-ai-2/blob/266996ded87a1300325660822d7303e07302668a/docker-compose.prod.yml) · [PR #84](https://github.com/HEAVIXIR/z-ai-2/pull/84) · [Release Readiness 2026-10-26](https://github.com/HEAVIXIR/z-ai-2/blob/1b27a4bdf4de465263cf4095614320a87e917b60/docs/RELEASE-READINESS-2026-10-26.md).

### 26.4 وضعیت مالی در کد candidate و تکمیل SQL reconciliation

- در candidate Integration مربوط به #725، `SUBSCRIPTION_CHECKOUT_ENABLED=false` است؛ endpoint ایجاد subscription payment به‌صورت fail-closed پاسخ disabled می‌دهد. Refund نیز در verify/admin routes غیرفعال است تا workflow مبتنی بر evidence و reconciliation تصویب شود.
- این وضعیت فقط کد candidate است و به‌معنی اثبات وضعیت deploy فعلی Main نیست.
- PR #730 پس از اصلاح test double، exact-head CI را کامل PASS کرد و Ready for review شد؛ هیچ gateway call واقعی، capture، refund یا Store DB write انجام نشده است.
- SQLهای 25.12 برای Store اکنون هر دو واحد `amountIrr` و `amountUsd` را گزارش می‌کنند. ماندهٔ هر سفارش نیز در هر دو واحد جدا محاسبه می‌شود؛ هرگز USD و IRR/IRT با هم جمع نشوند.
- برای Main Orderها، ماندهٔ باز باید با `priceSnapshot` و `currencySnapshot` و فقط Paymentهای `type='ORDER_PAYMENT'` و `status='PAID'` محاسبه شود. Paymentهای `PENDING/AUTHORIZED` در ستون جداگانه بمانند و وصول قطعی محسوب نشوند.
- هر query مالی فقط SELECT باشد، روی مقصد با identity تأییدشده اجرا شود، cutoff زمانی و واحد پول ثبت شود و با provider/bank statement تطبیق داده شود. هیچ status update، refund، settlement یا balance mutation مجاز نشده است.

### 26.5 مسیر نهایی همسان‌سازی و انتقال توسعه به Main

1. PR #725 پس از اجرای manual paired Preview migration diagnostics روی exact head و تکمیل archive inventory، با review انسانی و merge method مجاز وارد Integration شود.
2. PR #730 پس از review، تست‌های پرداخت و reconciliation، روی Integration جدید بازپایه‌گذاری و exact-head CI مجدداً اجرا شود؛ سپس PRهای قدیمی Main مربوط به payments فقط پس از اثبات انتقال قابلیت disposition شوند.
3. PR #726 پس از #725 روی Integration جدید بازپایه‌گذاری می‌شود. برای حفظ تاریخچهٔ Main بدون force-push، از همین شاخهٔ موجود می‌توان merge commitهای fast-forward-safe ساخت که parentهای آن‌ها Integration جدید و Main باشند و tree نهایی، Integration hardened Preview workflow به‌علاوهٔ secret-transfer workflow یکسان با Main را حفظ کند. Merge نهایی #726 باید با روش `merge` باشد، نه squash/rebase، تا ancestry Main حفظ شود. این عملیات هنوز انجام نشده است.
4. پس از ورود Main به ancestry شاخهٔ Integration، PR #340 باید از حالت dirty خارج شود. diff نهایی باید نسخهٔ سخت‌گیرانه‌تر Integration از canonical Preview workflow و secret-transfer workflow حفظ‌شده را نشان دهد.
5. PR #340 با merge commit (نه squash/rebase) به Main منتقل شود؛ سپس tree SHA دو شاخه باید برابر باشد. Main به شاخهٔ اصلی توسعه تبدیل و Integration برای جلوگیری از drift freeze شود.
6. در همان cutover، repository variable `HEAVIX_CANONICAL_BRANCH=main` تنظیم و یک Preview dispatch روی Main با PR آزمایشی exact-head اجرا شود. پس از PASS، توسعهٔ روزمره فقط روی Main ادامه یابد.

- این طرح از PR/branch جدید و force-push استفاده نمی‌کند؛ هیچ‌یک از mergeهای فوق هنوز انجام نشده است.
- وضعیت نهایی این اصلاحیه: Production به‌عنوان مقصد خالی انتشار نهایی مستند و از مسیر مالی جاری خارج شد. gateهای manual Preview/archive و reviewهای انسانی PRها همچنان باز هستند؛ اجرای cutover و migration روی Production تا مجوز جداگانه ممنوع است.


### 26.6 آخرین snapshot اجرای همین سند — 2026-12-18

- این اصلاحیه روی شاخهٔ PR #725 ثبت می‌شود؛ commit این اصلاحیه head را تغییر می‌دهد، بنابراین نتیجهٔ CI مربوط به head قبلی فقط سابقه است و CI exact-head باید مجدداً PASS شود.
- PR #725 قبل از این اصلاحیه روی head `2655b9c51b43e65facf0287c70f1ff6fb1d1d215` بود: Cloudflare build run `50274808846` و browser acceptance run `50274808810` PASS؛ CI run `50274814654` در حال اجرا بود (Lint و Docker build). paired Preview diagnostics و archive inventory SKIPPED.
- PR #727 پس از port کردن تست‌های public/admin data-source و unknown-envelope، به head `22a11c228aa0c13a0182e5a7af28de7c242450ba` رسید؛ run `50275087324` در زمان snapshot PENDING بود. head قبلی `6cd68e450659155ebe25e06ee11ff390e602336e` در run `50273482066` PASS شد. تا PASS شدن head جدید، #737 باز می‌ماند.
- PR #730 روی head `33b4be5af3b3c24aaf7940bf3c5a1ae5f619dd9c` در run `50271667460` تمام jobهای اجرایی را PASS کرده و Ready for review است؛ review انسانی هنوز ثبت نشده.
- PR #726 Ready for review است؛ review انسانی هنوز ثبت نشده. هیچ secret خوانده یا منتقل نشده.
- PR #738 به‌عنوان duplicate دقیق #728 بسته شده؛ #728 همچنان Draft و فاقد archive/restore certification است.
- بررسی workspace متصل‌شده در Prisma فقط همان workspace را توصیف می‌کند و وجود/عدم وجود تمام resourceهای خارج از آن را ثابت نمی‌کند. جست‌وجوی مخزن نیز نام دقیق resourceهای Production را پیدا نکرد؛ تاریخ ساخت و provider واقعی آن‌ها خارج از Git ثبت شده است.
- اصلاح مهم نسبت به snapshot قبلی: Production طبق شواهد تاریخی و توضیح مالک، مقصد خالی انتشار نهایی است؛ بنابراین اتصال read-only و reconciliation مالی Production دیگر gate یا blocker نیست. اگر نیاز به حسابرسی مبلغ جاری باشد، آن کار فقط روی ledgerهای فعال Preview و صورت‌حساب درگاه/بانک انجام می‌شود؛ هیچ مبلغی از دیتابیس مقصد Production استنتاج نمی‌شود.
- آخرین سند یگانه همچنان همین مسیر است: `docs/engineering/HEAVIX-OPS-001-execution-charter.md`. PR #725 head جدید، محل فعلی نسخهٔ 2.2 است؛ پس از پذیرش #725 این فایل به Integration و سپس از طریق PR #340 به Main منتقل خواهد شد.


### 26.7 snapshot اجرایی پس از ممیزی تاریخی Production — 2026-12-18

- نسخهٔ این سند 2.3 است. commit `fc154db83006a9a5a0c19ab53f5f5b59c0a1538e` شواهد اسکریپت legacy را به سند افزود؛ اصلاحیه‌های بعدی در همین شاخه ادامه یافته‌اند.
- **Production:** شواهد ADR-001، PR #33 و legacy runtime-build script در §26.3 ثبت شدند. Production مقصد خالی انتشار نهایی باقی می‌ماند؛ هیچ read-only financial reconciliation، seed، migration، deploy یا انتقال Preview data به Production انجام نشده و لازم هم نیست تا cutover مصوب.
- **PR #725:** head فعلی `fc154db83006a9a5a0c19ab53f5f5b59c0a1538e` است. مقایسه با code head تأییدشدهٔ `74de2d77cd2efb326386e152b83ff3832b0597ff` نشان می‌دهد تنها فایل تغییرکرده `docs/engineering/HEAVIX-OPS-001-execution-charter.md` است؛ هیچ کد اجرایی عوض نشده است. CI run `50273237187` روی code head مذکور تمام jobهای اجرایی را PASS کرده؛ paired Preview migration diagnostics و legacy archive inventory همچنان SKIPPED/manual هستند. PR آمادهٔ review انسانی است و ادغام نشده.
- **PR #727:** exact-head `22a11c228aa0c13a0182e5a7af28de7c242450ba` در run `50275087324` تمام jobهای اجرایی (verify، phase-tests، audit-transaction، TLS، Cloudflare compatibility، Workerd smoke و Docker build) را PASS کرد. دو gate عمومی Preview/archive به‌صورت SKIPPED باقی ماندند. PR از Draft خارج و Ready for Review شد؛ review انسانی هنوز ثبت نشده.
- **PR #737:** پس از تأیید اینکه 9 فایل آن در #727 حضور دارند و تست‌های منحصربه‌فرد public/admin و response-envelope به #727 منتقل شده‌اند، به‌عنوان superseded بسته شد. branch حفظ شده و هیچ کدی merge یا حذف نشد.
- **PR #730:** Ready for Review؛ run `50271667460` تمام jobهای اجرایی را PASS کرده است. پس از ادغام #725 باید روی Integration جدید rebase و exact-head CI مجدداً اجرا شود.
- **PR #726:** Ready for Review؛ برای حفظ ancestry Main در طرح همگام‌سازی نگه داشته شده است. هنوز نباید قبل از #725 و بازبینی انسانی ادغام شود.
- **PR #728:** همچنان Draft؛ archive/restore certification هنوز انجام نشده و نباید merge شود.
- **PR #340:** همچنان dirty و غیرقابل merge؛ همگام‌سازی Main فقط پس از تکمیل توالی #725، #730 و #726 انجام می‌شود.
- در این snapshot هیچ PR ادغام نشده، هیچ branch ref تغییر نکرده، هیچ deployment، database migration، seed، production write یا secret transfer اجرا نشده است.


### 26.8 تکمیل ممیزی و اصلاح دامنهٔ بلوکهٔ مالی — 2026-12-18

- بررسی تکمیلی سند نشان داد بند تاریخی §25.14 دربارهٔ نیاز به اتصال read-only به Main/Store ممکن است با مقصد Production اشتباه گرفته شود. در این نسخه تصریح شد که آن بند فقط به مبالغ احتمالی ledger عملیاتی/Preview مربوط است و هیچ الزام اتصال یا reconciliation برای Production خالی ایجاد نمی‌کند.
- وضعیت PR #727 پس از اجرای run `50275087324` به Ready for Review تغییر کرد؛ همهٔ jobهای اجرایی PASS شدند. PR #737 پس از تأیید هم‌پوشانی کامل و انتقال assertionهای یکتا به #727، بدون merge و با حفظ branch بسته شد.
- آخرین تغییرات این مرحله فقط مستندات OPS-001 و وضعیت PRها بوده‌اند؛ runtime code، دیتابیس‌ها، migrationها، seedها، secretها و محیط Production تغییر نکرده‌اند.


## 27. اجرای موازی و ممیزی واقعی زیرساخت — 2026-12-18

این snapshot روی شاخهٔ canonical Integration ثبت می‌شود. منبع آن دادهٔ زندهٔ فقط‌خواندنی GitHub، Cloudflare و Prisma و وضعیت واقعی workflowهاست؛ هیچ Secret value، دادهٔ مالی، ردیف کاربر یا محتوای DB خوانده نشده است.

### 27.1 شاخه‌ها و کنترل تغییر

- HEAD شاخهٔ canonical Integration در زمان ممیزی: `4db9d9ffb1f7df8c854bc868c4e200239612a1e5`.
- HEAD شاخهٔ Main: `c5d66b5ddfde493c556224448f63ece2028692f1`.
- GitHub API گزارش می‌کند Main محافظت‌شده است و checkهای اجباری آن `verify`، `audit-transaction`، `phase-tests`، `docker-build-proof` و `tls-proof` هستند. Integration در حال حاضر branch protection فعال ندارد.
- سیاست جاری §28 دو شاخهٔ دائمی `main` (انتشار) و `integration/preview-readiness-workerd-2026-11-15` (توسعه) است؛ شاخه‌های کاری کوتاه‌عمر برای تغییرات مستقل مجازند. PRهای موجود فقط تا تعیین تکلیف باقی می‌مانند؛ این snapshot مجوز merge آن‌ها نیست.
- هیچ branch ref، Main، secret یا workflow تغییر نکرده است.

### 27.2 وضعیت دقیق PRها و آزمون‌ها

| PR | HEAD | شواهد exact-head | وضعیت بازدارنده |
|---|---|---|---|
| #725 | `18c83d48aab7ab2020fb3ed67220230cd54a5f23` | CI `50280371818`، browser `50280325171` و Cloudflare build proof `50280325054` موفق | دو gate دستی Preview diagnostics و archive inventory در CI برابر SKIPPED؛ review انسانی ثبت نشده |
| #730 | `33b4be5af3b3c24aaf7940bf3c5a1ae5f619dd9c` | CI `50272824625` و `50271667460` موفق | review انسانی ثبت نشده؛ پس از هر تغییر base باید روی Integration جدید دوباره validate شود |
| #726 | `430948b9933be6682b3bcfe81b1b68a594a668ea` | CI `50272141470` و `50186168807` موفق | review انسانی و تأیید گردش secret-transfer ثبت نشده؛ هیچ secret منتقل نشده |
| #727 | `22a11c228aa0c13a0182e5a7af28de7c242450ba` | CI `50278118033` و `50275087324` موفق | review انسانی ثبت نشده |
| #728 | `75055aeb7bc85157a429434548ebefc6f1c091c6` | بستهٔ آرشیو فقط static foundation است | Draft؛ inventory/restore certification، retention/cost cap و key custody اثبات نشده |
| #340 | Integration head `4db9d9ffb1f7df8c854bc868c4e200239612a1e5` به Main | همسان‌سازی نهایی اجرا نشده | Draft و dirty؛ mergeable=false؛ تا تکمیل توالی و تأیید صریح مالک متوقف |

- در چهار PR #725، #730، #726 و #727 هیچ review submission یا inline review thread ثبت نشده است؛ درخواست reviewer به‌تنهایی review یا approval محسوب نمی‌شود.
- در PR #725 تمام jobهای اجرایی اصلی PASS هستند، اما دو job «Preview read-only paired migration diagnostics» و «Legacy archive inventory (read-only)» SKIPPED هستند. skipped به‌هیچ‌وجه PASS نیست.
- browser acceptance فعلی، تست Chromium با دیتابیس disposable است؛ این مدرک به‌تنهایی deploy و پذیرش مرورگری روی Cloudflare Preview واقعی را اثبات نمی‌کند.
- ابزار متصل GitHub در این نشست workflow_dispatch یا تأیید Environment محافظت‌شده را در اختیار نمی‌گذارد؛ بنابراین این دو gate را اجراشده اعلام نمی‌کنیم و از مسیر جایگزین برای دور زدن approval استفاده نمی‌کنیم.

### 27.3 Cloudflare — وضعیت Worker مستقر

- فهرست API حساب متصل فقط یک Worker با نام `heavix-preview` نشان داد؛ آخرین تغییر تنظیمات ثبت‌شده 2026-12-16 است.
- تنظیمات آن صریحاً `HEAVIX_ENV=preview` و `HEAVIX_PREVIEW_ORIGIN=https://heavix-preview.heavixir.workers.dev` را نشان می‌دهد. بنابراین Worker مشاهده‌شده Preview است؛ از این snapshot وجود Worker Production یا deploy نهایی نتیجه‌گیری نمی‌شود.
- bindingهای نام‌محور `DATABASE_URL` و `STORE_DATABASE_URL`، دو OID محرمانهٔ Preview، B2 bucket برابر `heavix-dev-assets`، KV cache و D1 tag cache در تنظیمات وجود دارند. فقط نام/نوع bindingها خوانده شد؛ هیچ secret value یا محتوای DB دریافت نشد.
- آخرین deploymentهای فهرست‌شده برای Worker مربوط به 2026-12-16 هستند؛ آخرین نسخهٔ 100% traffic همان deployment ثبت‌شده است. این snapshot build یا deploy جدیدی انجام نداده است.
- فهرست Zoneهای قابل‌مشاهده در حساب متصل خالی بود؛ این موضوع فقط دامنهٔ دید همین اتصال را نشان می‌دهد و به‌تنهایی عدم وجود zone در حساب دیگر را ثابت نمی‌کند.
- Cloudflare build proof در PRها روی GitHub Actions انجام شده و deploy به Cloudflare محسوب نمی‌شود. هیچ Build یا Deploy جدید Cloudflare برای صرفه‌جویی در سهمیه اجرا نشد.

### 27.4 Prisma — تفکیک منابع Preview و Production

- Workspace پنج پروژه نشان می‌دهد: `heavix-app-preview`، `heavix-store-preview`، `heavix-production`، `heavix-web-preview` و `heavix-listing-preview-free`.
- فهرست دیتابیس‌های قابل‌مشاهده چهار مورد را برگرداند: `heavix-production`، `heavix-app-preview`، `heavix-store-preview` و `heavix-listing-preview-free`. وضعیت هر چهار مورد در فهرست provider برابر `ready` و region برابر Frankfurt بود.
- پروژهٔ `heavix-production` یک branch با نام `main` و role برابر production دارد؛ topology گزارش‌شده برای آن خالی است، هیچ app متصل در این topology برنگشت و `writtenAt=null` است.
- پروژهٔ `heavix-store-preview` نیز branch با نام `main` و role برابر production دارد؛ resource قابل‌مشاهدهٔ آن همچنان با نام `heavix-store-preview` فهرست شده است. این branch از نظر Prisma نقش production دارد، اما نام پروژه با نقش واقعی آن ناسازگار است و نباید صرفاً از روی نام آن نتیجه‌گیری کرد.
- پروژهٔ `heavix-app-preview` نیز branch `main` با role برابر production و branch متناظر با Integration با role برابر preview دارد؛ این پروژه در کنار پروژهٔ مستقل `heavix-production` وجود دارد و نقش branch `main` آن به‌تنهایی تعیین نمی‌کند کدام resource باید به Cloudflare Production متصل شود.
- بنابراین دو مقصد منطقی Production باید مستقل بمانند (App و Store)، اما اتصال نهایی هرکدام به Worker/دامنه فقط پس از تطبیق resource ID، branch ID، migration history و تنظیمات نام‌محور bindingها در runbook cutover مجاز است. **هیچ‌یک از وضعیت `ready`، نقش `production` یا نام پروژه به‌تنهایی خالی‌بودن/استفاده‌نشدن DB را اثبات نمی‌کند.**
- در پیگیری اجرایی 2026-12-18، فقط دو query تجمیعی و کاملاً read-only روی منابع Preview اجرا شد؛ هیچ business row، مقدار مالی، PII یا محتوای رکورد خوانده نشد و هیچ write/schema change/migration/seed/backup/connection-string mutation انجام نشد. نتایج:
  - App Preview: پروژهٔ `heavix-app-preview` (`proj_ixevv7dtzykr8qbj3xdxpcbq`)، resource `heavix-app-preview` (`db_ew8d6duermpt125paxaqorr9`)، `current_database()=postgres`، 133 جدول کاربری، 16 migration ثبت‌شده؛ هر 16 مورد finished و بدون rollback/incomplete؛ آخرین `finished_at=2026-12-15T13:36:25Z`.
  - Store Preview: پروژهٔ `heavix-store-preview` (`proj_ai0qym0x93siv4oeo11bkmuy`)، resource `heavix-store-preview` (`db_cmtgxfrfwxw5mi77020tcnc3`)، `current_database()=postgres`، 37 جدول کاربری، 3 migration ثبت‌شده؛ هر 3 مورد finished و بدون rollback/incomplete؛ آخرین `finished_at=2026-11-17T09:18:41Z`.
  - این شمارش‌ها فقط وضعیت دو resource مشخص Preview را نشان می‌دهند؛ به‌تنهایی برابری schema با Git، کامل‌بودن داده، سلامت رفتار runtime یا وضعیت Production را اثبات نمی‌کنند. Production در این مرحله query نشده و دست‌نخورده مانده است.
  - App project دارای branch دقیق canonical Integration با role=preview است؛ Store project هنوز branch متناظر canonical Integration ندارد و فقط `main` با role=production و دو preview branch آزمایشی دارد. بنابراین Store Preview هنوز از نظر branch topology با App Preview هم‌تراز نیست.
  - هیچ bucket در فهرست Object Store متصل به workspace Prisma دیده نشد؛ این فقط نبود bucket در Prisma Object Store را ثابت می‌کند و دربارهٔ Backblaze B2 نتیجه‌ای نمی‌دهد.

### 27.5 اقدام بعدی با ترتیب و وابستگی روشن

1. از طریق GitHub Actions، paired Preview diagnostics و archive inventory را برای exact head مربوط به #725 اجرا کنید و Environment approval لازم را از reviewer مجاز دریافت کنید؛ هر دو باید نتیجهٔ واقعی و artifact قابل‌ممیزی داشته باشند.
2. review انسانی diff و تاریخچهٔ کامل #725 را ثبت کنید. تا آن زمان merge انجام نشود.
3. پس از پذیرش #725، #730 را روی Integration جدید بازپایه‌گذاری/تطبیق دهید و exact-head CI را دوباره اجرا کنید؛ سپس review و پذیرش آن.
4. #726 را فقط پس از تثبیت Integration جدید و بازبینی مستقل workflow/permissions/environment نگه دارید؛ انتقال secret صرفاً در زمان لازم و با approval جداگانه.
5. #727 را پس از review و تست رفتاری PageBuilder تعیین تکلیف کنید؛ #728 تا اثبات معماری export امن Prisma، retention محدود، key custody و restore واقعی B2 در Draft باقی بماند.
6. بعد از پذیرش بستهٔ Integration، اختلاف Main/Integration و فایل‌های اختصاصی Electron/Mobile Main طبق §2.1 ممیزی شود. همسان‌سازی Main فقط با تأیید صریح مالک انجام شود.
7. پیش از cutover، هویت قطعی App Production و Store Production در Prisma باید با شناسهٔ resource/branch، migration history و Cloudflare bindings تطبیق داده شود؛ Store project فعلی نام `heavix-store-preview` دارد اما branch `main` آن role=production است و نباید resource جدید موازی بدون رفع این ابهام ساخته شود.
8. Cloudflare deploy نهایی، تغییر domain/route، migration/seed Production، انتقال داده، secret rotation و فعال‌سازی پرداخت واقعی خارج از این مرحله‌اند و هرکدام به مجوز و runbook جداگانه نیاز دارند.

**نتیجهٔ این مرحله:** وضعیت شاخه‌ها، PRها، Worker مستقر و منابع Prisma با شواهد زنده ثبت شد؛ هیچ تغییر runtime یا داده‌ای انجام نشد. مانع بعدی مشخص، اجرای دو gate محافظت‌شدهٔ #725 و دریافت reviewهای انسانی است.


## 28. اصلاحیهٔ معماری 2.5 — دو شاخهٔ دائمی و جداسازی App/Store Production — 2026-12-18

این اصلاحیه با درخواست مالک تصویب شده و بندهای متعارض §1، §2، §3، §22 و snapshotهای قدیمی را از این تاریخ supersede می‌کند. مسیر یگانهٔ سند همچنان همین فایل است.

### 28.1 قرارداد قطعی Git و انتشار

**دو شاخهٔ دائمی و فقط دو شاخهٔ دائمی داریم:**

1. `main` — شاخهٔ انتشار رسمی Production. دامنهٔ اصلی فقط از commit پذیرفته‌شدهٔ این شاخه به‌روزرسانی می‌شود. هیچ توسعهٔ روزمره، آزمایش یا hotfix بدون PR و کنترل لازم مستقیماً روی آن انجام نمی‌شود.
2. `integration/preview-readiness-workerd-2026-11-15` — شاخهٔ دائمی توسعه. تمام توسعهٔ هفتگی/ماهانه و اصلاحات بعد از انتشار از این شاخه ادامه می‌یابد. مقصد آن Cloudflare Preview و منابع Preview در Prisma است.

چرخهٔ انتشار: `feature/* → integration/preview-readiness-workerd-2026-11-15 → main → Cloudflare Production → دامنهٔ اصلی`.

- Feature/Fix/Chore branchها کوتاه‌عمرند و در صورت نیاز برای جداسازی کار موازی ساخته می‌شوند؛ branch دائمی سوم ایجاد نمی‌شود.
- پس از ادغام تغییر در Integration، تست exact-SHA، CI و پذیرش Preview، یک Release Candidate مشخص می‌شود و فقط همان تغییرات پذیرفته‌شده از Integration به Main منتقل می‌شوند.
- Main باید branch protection، required checks، review انسانی و منع force-push داشته باشد. Integration نیز باید حداقل required CI checks و منع force-push داشته باشد؛ تنظیم حفاظت فعلی Integration در ممیزی 2026-12-18 فعال نبود و این یک اقدام پیکربندی باز است.
- Cloudflare Production باید فقط از `main` deploy شود و دامنهٔ اصلی به deployment موفق همان شاخه متصل باشد. Cloudflare Preview فقط از شاخهٔ دائمی Integration و/یا branchهای کاری موردنیاز، با URL غیرعمومی/Preview استفاده می‌کند.
- در ممیزی فعلی فقط Worker با نام `heavix-preview` دیده شد و Production Worker/domain mapping در حساب Cloudflare متصل اثبات نشد. بنابراین این قرارداد مقصد نهایی است، نه ادعای وجود deploy Production حاضر.
- هر تغییر در مسیر deployment، custom domain، route یا production secret به تأیید و runbook جداگانه نیاز دارد. تغییر شاخه به‌تنهایی نباید دامنهٔ اصلی را جابه‌جا کند.

### 28.2 قرارداد دیتابیس‌های مستقل

HEAVIX دو bounded context عملیاتی دارد و در Production باید دو دیتابیس مستقل داشته باشد:

| دامنه | Production DB | Preview DB | مسئولیت |
|---|---|---|---|
| Marketplace / App | App Production در Prisma | App Preview | کاربران، هویت، آگهی‌ها، taxonomy، اشتراک و کیف‌پول/تراکنش‌های Marketplace |
| Store | Store Production در Prisma | Store Preview | کاتالوگ فروشگاه، موجودی، سبد، سفارش و پرداخت‌های Store |

- جداسازی App و Store الزامی است؛ ادغام کد یا یکسان‌بودن دامنهٔ وب به معنی ادغام دیتابیس، migration history، credentials یا چرخهٔ پشتیبان‌گیری نیست.
- نام‌های env در runtime باید صریح و مستقل باشند: `DATABASE_URL` برای App و `STORE_DATABASE_URL` برای Store. هر دو در Preview به منابع Preview و در Production به منابع Production متناظر متصل می‌شوند.
- migrationهای App و Store جداگانه، با ترتیب و rollback plan مستقل اجرا می‌شوند. هیچ migration یا seed از Preview به Production کپی/اجرا نمی‌شود؛ Production از migrationهای نسخه‌بندی‌شدهٔ کد و seedهای مصوب ساخته/تکمیل می‌شود.
- پرداخت‌های Store و Marketplace در دیتابیس و ledger مربوط به خود باقی می‌مانند؛ واحدهای IRR/IRT/USD و تراکنش‌ها بین دو سیستم بدون قرارداد مالی صریح تجمیع نمی‌شوند.

### 28.3 تطبیق وضعیت واقعی Prisma در ممیزی 2026-12-18

- پروژهٔ `heavix-production` دارای branch `main` با role=production و database resource با همین نام است؛ این resource نامزد اصلی App Production در این معماری است، اما پیش از اتصال نهایی باید ID و migration history آن با binding واقعی Worker تطبیق داده شود.
- پروژهٔ `heavix-store-preview` دارای branch `main` با role=production است و دو branch preview دیگر دارد. بنابراین یک مقصد production-role برای Store در ساختار موجود وجود دارد؛ اما نام پروژه/DB آن هنوز `heavix-store-preview` است. این مقصد را به‌عنوان **Store Production candidate** نگه می‌داریم و پروژه/DB موازی تازه نمی‌سازیم تا هویت آن از روی ID و migration history قطعی شود.
- پروژهٔ `heavix-app-preview` دارای branch دقیق Integration با role=preview و branch `main` با role=production است. این مورد Preview integration فعلی را میزبانی می‌کند؛ branch `main` آن به دلیل نام/نقش provider به‌تنهایی جایگزین resource مستقل `heavix-production` نمی‌شود.
- پروژهٔ `heavix-production` و branchهای production-role در پروژه‌های preview هیچ‌کدام در topology گزارش‌شده app متصل یا graph ثبت‌شده نداشتند؛ `writtenAt=null` و graph خالی است. این یعنی topology گزارش نشده، نه اینکه DB قطعاً خالی باشد.
- در پروژهٔ Store، branch متناظر با نام Integration وجود ندارد؛ فقط `main` production و دو branch preview با نام‌های آزمایشی دیده شدند. این یک ناهماهنگی بین چرخهٔ Preview App و Store است. قبل از استفادهٔ عملیاتی از Store Preview باید branch متناظر Integration و DB وابسته به آن از طریق workflow/Console مصوب ایجاد و با migrationهای Store آماده شود.
- ایجاد پروژه یا دیتابیس جدید، rename منابع، ایجاد branch خالی، اتصال endpoint، تغییر connection string، migration، seed، query داده یا انتقال داده در این مرحله انجام نشده است.

### 28.4 Gateهای لازم پیش از فعال‌سازی Production

1. تأیید قطعی mapping شناسهٔ App Production resource/branch به `DATABASE_URL` محیط Production.
2. تأیید قطعی mapping شناسهٔ Store Production candidate به `STORE_DATABASE_URL` محیط Production.
3. ثبت branch/DB متناظر Integration برای Store Preview؛ ابتدا تشخیص اینکه آیا Prisma branch auto-provisioning در این پروژه DB ایجاد می‌کند یا نیازمند مرحلهٔ جداگانهٔ ایجاد/اتصال DB است.
4. بررسی فقط‌خواندنی migration status/history روی هر چهار مقصد (App Preview، Store Preview، App Production، Store Production) با credentialهای مجاز و بدون افشای secret؛ Production فقط با دسترسی read-only.
5. اطمینان از اینکه Cloudflare Preview و Production دو مجموعه binding و secret مستقل دارند و هیچ Preview URL یا credential در محیط Production مصرف نمی‌شود.
6. اجرای migrationهای Production فقط پس از release approval، backup/PITR تأییدشده، rollback plan و پنجرهٔ نگهداری مصوب.
7. تأیید health/smoke و دامنهٔ اصلی پس از deploy از `main`؛ تغییر DNS/route یا promotion بدون پذیرش نهایی ممنوع.

**تصمیم نهایی:** دو شاخهٔ دائمی `main` و Integration موجود؛ دو دیتابیس مستقل Production برای App و Store؛ دو دیتابیس مستقل Preview برای App و Store. هیچ زیرساخت یا پروژهٔ دیتابیس موازی جدیدی صرفاً برای اصلاح نام‌گذاری ایجاد نمی‌شود. ابهام resource identity و ناهماهنگی Store Preview باید پیش از cutover با شواهد حل شود.


## 16. تصریح وضعیت پایلوت و نبود سابقهٔ پرداخت — 2026-12-18

اظهار قطعی مالک پروژه:
- HEAVIX تا این تاریخ صرفاً پایلوت/محیط آزمایشی بوده است.
- هیچ پرداخت واقعی در پروژه انجام نشده است.
- هیچ پرداخت آزمایشی نیز در پروژه انجام نشده است.
- هیچ سابقهٔ تراکنش، تسویه، بدهی، بازپرداخت یا درآمد واقعی/آزمایشی نباید برای این پروژه فرض یا گزارش شود، مگر آنکه مالک در آینده صریحاً خلاف آن را اعلام کند.

الزامات اجرایی ناشی از این تصریح:1. وجود مدل، جدول، endpoint، gateway adapter یا رکوردهای وضعیت پرداخت در کد/دیتابیس به‌تنهایی به معنی انجام پرداخت نیست.
2. داده‌های تستی احتمالی، fixtureها، seedها یا رکوردهای مصنوعی نباید به‌عنوان پرداخت انجام‌شده یا سابقهٔ مالی تفسیر شوند.
3. تمام آزمون‌های آیندهٔ پرداخت باید با gateway mock/sandbox کاملاً ایزوله و داده‌های مصنوعی انجام شوند؛ هیچ capture، settlement، refund یا انتقال وجه واقعی مجاز نیست.
4. هر گزارش مالی/ممیزی باید صریحاً وضعیت را «بدون سابقهٔ پرداخت طبق اظهار مالک» ثبت کند و میان قابلیت نرم‌افزاری پرداخت و پرداخت انجام‌شده تمایز بگذارد.
5. این تصریح، نیاز به بررسی فنی schema، migration، idempotency و رفتار fail-closed را حذف نمی‌کند؛ اما هرگونه ادعای تطبیق مالی با تراکنش واقعی را منتفی می‌سازد.6. این بند در تفسیر بخش‌های قبلی سند و PRهای مرتبط با Payment اولویت دارد.


## 17. مرز رسمی پایلوت و آغاز عملیات مالی واقعی — 2026-12-18

تصمیم و تصریح مالک پروژه:
- تمام فعالیت HEAVIX تا پیش از راه‌اندازی رسمی روی دامنهٔ اصلی، پایلوت/آزمایشی بوده است.
- در دورهٔ پایلوت نه پرداخت واقعی و نه حتی پرداخت آزمایشی انجام نشده است؛ هیچ سابقهٔ واقعی فاکتور، تراکنش، تسویه، بازپرداخت، درآمد یا بدهی وجود ندارد.
- **نقطهٔ شروع عملیات واقعی تجاری، راه‌اندازی رسمی نسخهٔ Main روی دامنهٔ اصلی پس از عبور از دروازهٔ انتشار و تأیید مالک است.** صرف merge شدن کد به شاخهٔ Main یا یک deploy فنیِ آزمایشی، به‌تنهایی به معنی آغاز دریافت وجه نیست.
- از آن نقطه به بعد سامانه باید به‌صورت واقعی و قابل حسابرسی عملیات کند: سفارش، پرداخت از درگاه Production، صدور فاکتور، رسید، اشتراک/تمدید، لغو و بازپرداخت، تسویه، گزارش‌های مالی و سوابق حسابرسی.

### الزامات اجباری پیش از فعال‌سازی عملیات واقعی
1. **درگاه پرداخت:** حساب پذیرندگی و کلیدهای Production متعلق به مالک، callback/return امن، اعتبارسنجی سمت سرور، idempotency، کنترل مبلغ/ارز، جلوگیری از replay و ثبت قابل پیگیری شناسه‌های مرجع درگاه؛ هیچ کلید Production در Preview یا CI قرار نگیرد.
2. **دفتر مالی:** مدل ledger تغییرناپذیر و دوبل‌طرفه یا طراحی حسابداری مصوب، ثبت رویدادهای مالی با مرجع یکتا، تفکیک ارزها و واحدها؛ هرگز IRR، IRT و USD با هم جمع نشوند. وضعیت پرداخت به‌تنهایی جای ثبت سند مالی را نمی‌گیرد.
3. **فاکتور:** شماره یکتای غیرقابل تکرار، توالی امن، تاریخ و منطقهٔ زمانی مشخص، مشخصات فروشنده/خریدار، شرح کالا/خدمت، تعداد، مبلغ پایه، تخفیف، مالیات/عوارض طبق مقررات محل فعالیت، مبلغ نهایی، واحد پول، وضعیت پرداخت، ارجاع به سفارش و سند اصلاح/ابطال. فاکتور صادرشده نباید بی‌ردپا ویرایش یا حذف شود؛ اصلاح از مسیر سند اصلاحی/ابطالی انجام شود.
4. **چرخهٔ سفارش و پرداخت:** تفکیک سفارش، تلاش پرداخت، تراکنش تأییدشده، فاکتور، refund و settlement؛ گذارهای وضعیت محدود و معتبر، webhook امضاشده، پردازش تکرارپذیر و reconciliation دوره‌ای با گزارش درگاه و حساب بانکی.
5. **بازپرداخت و اختلاف:** سیاست روشن برای refund/partial refund، جلوگیری از بازپرداخت بیش از مبلغ وصول‌شده، ثبت دلیل و عامل، و فرایند رسیدگی به dispute/chargeback در صورت پشتیبانی درگاه.
6. **امنیت و حریم خصوصی:** عدم ذخیرهٔ اطلاعات کارت؛ استفاده از میزبانی امن درگاه/توکن‌سازی، کنترل دسترسی مبتنی بر نقش، ثبت audit log، رمزنگاری secrets و داده‌های حساس، محدودیت دسترسی پشتیبانی و سیاست نگهداری داده.
7. **آزمون و پذیرش:** تمام مسیرها ابتدا با mock و sandbox و دادهٔ مصنوعی آزموده شوند؛ سپس آزمون Production فقط پس از فعال‌سازی مجاز و با مجوز مستقل مالک و روش کم‌ریسک درگاه انجام شود. هیچ‌یک از این تست‌های آینده سابقهٔ مالی دورهٔ پایلوت تلقی نمی‌شوند.
8. **قانون و مالیات:** حوزهٔ قضایی، شخصیت/مشخصات حقوقی فروشنده، مقررات مالیات و الزامات صورتحساب الکترونیکی باید توسط مالک/مشاور واجد صلاحیت تعیین و در پیاده‌سازی پیکربندی شود؛ نرخ یا الزام قانونی حدس زده نشود.
9. **پایداری و بازیابی:** backup و restore آزمایش‌شده، مانیتورینگ خطا و callback، هشدار تراکنش‌های معلق، تطبیق مالی، و runbook رخدادهای مالی پیش از بازکردن دریافت وجه آماده باشند.
10. **مجوز نهایی:** فعال‌سازی کلیدهای درگاه Production، تغییر مسیر دامنهٔ اصلی به نسخهٔ Production، migration نهایی و بازکردن دریافت وجه، مراحل مستقل و نیازمند تأیید صریح مالک هستند.

### اصل عدم اختلاط محیط‌ها
- Preview و CI: فقط mock/sandbox، دادهٔ مصنوعی و منابع جداگانه؛ هیچ کلید، webhook یا ledger Production.
- Main قبل از cutover: کد آمادهٔ انتشار است ولی دریافت وجه خاموش می‌ماند.
- Production پس از cutover مصوب: عملیات واقعی مطابق الزامات بالا.
- هیچ دادهٔ ساختگی Preview به‌عنوان تراکنش، فاکتور یا سابقهٔ مالی Production منتقل نشود.


---

## الحاقیهٔ مالی — تثبیت تصمیم مالک دربارهٔ دو روش پرداخت و اولویت مبالغ باز (2026-12-18)

### تصمیم محصول؛ بدون بازطراحی مجدد روش‌های پرداخت
مالک پروژه تأیید کرد که مکانیزم پایهٔ پرداخت HEAVIX در محصول بر دو روش بنا شده و باید همین معماری حفظ شود:
1. **کارت‌به‌کارت:** با شماره کارت مقصد و نام صاحب کارت که مدیر در پنل تنظیمات ثبت می‌کند؛ کاربر این روش را انتخاب می‌کند، رسید/اطلاعات انتقال را می‌فرستد و پرداخت از مسیر بررسی مدیریتی تعیین تکلیف می‌شود.
2. **زرین‌پال:** با ثبت شناسهٔ پذیرنده (Merchant ID) در پنل مدیر؛ شناسه در پایگاه داده به‌صورت رمزنگاری‌شده نگهداری می‌شود و پس از ذخیره و فعال‌سازی، کاربر می‌تواند زرین‌پال را انتخاب کند.
3. انتخاب روش پرداخت در سمت کاربر انجام می‌شود. افزودن درگاه‌ها/روش‌های جدید در آینده باید از همین مرز توسعه‌پذیر عبور کند، نه با بازنویسی دو روش موجود.

این تصمیم به معنی وجود سابقهٔ تراکنش یا تأیید وصول وجه نیست. «مکانیزم آماده/فعال» از «پرداخت ثبت‌شده و تسویه‌شده» جداست؛ تصریح بخش‌های 16 و 17 دربارهٔ نبود سابقهٔ واقعی یا آزمایشی در دورهٔ پایلوت همچنان معتبر است.

### قرارداد فنی تنظیم زرین‌پال
- فیلد فعلی پنل مدیر **Merchant ID / شناسه پذیرنده** است و اعتبارسنجی کد آن UUID است؛ نباید آن را با هر رشته یا رمز دلخواهی به‌عنوان API Key اشتباه گرفت.
- با ثبت شناسهٔ معتبر، سرور آن را با AES-GCM رمزنگاری و `zarinpalEnabled` را فعال می‌کند؛ مقدار محرمانه پس از ذخیره دوباره به UI بازگردانده نمی‌شود.
- متغیر محیطی `PAYMENT_CONFIG_ENCRYPTION_KEY` باید در همان محیطی که شناسه در آن ذخیره/مصرف می‌شود، به‌صورت Secret و با طول حداقل 32 کاراکتر تنظیم باشد. این Secret یا Merchant ID نباید در چت، لاگ، Preview عمومی یا CI افشا شود.
- API قابلیت‌های عمومی فقط وضعیت available بودن روش‌ها را می‌دهد و نباید شماره کارت یا شناسهٔ درگاه را افشا کند.

### Snapshot فقط‌خواندنی Preview در 2026-12-18
- App Preview: کارت‌به‌کارت فعال و شماره کارت/نام دارنده موجود بود؛ زرین‌پال خاموش بود و شناسهٔ رمزنگاری‌شده ثبت نشده بود.
- App Preview: جدول Payment و Order و Deal و PremiumSubscription خالی بود؛ رویداد Audit مرتبط با Payment نیز صفر بود.
- Store Preview: جدول‌های Payment، Order، PurchaseOrder، Return، WalletTransaction و AuditOutbox خالی بودند؛ Customer نیز صفر بود و ماندهٔ کیف پول صفر بود.
- این Snapshot فقط محیط‌های Preview را پوشش می‌دهد و هیچ نتیجه‌ای دربارهٔ Production نمی‌دهد. Store Preview هنوز نباید به‌عنوان منبعی برای استنباط سابقهٔ مالی دامنهٔ اصلی استفاده شود.

### اولویت P0 — تعیین تکلیف همهٔ مبالغ باز
پیش از هر توسعهٔ مالی دیگر، یک گزارش read-only و تفکیک‌شده از App Production و Store Production تهیه شود. دامنهٔ بررسی:
- پرداخت‌های PENDING / AUTHORIZED / FAILED یا دارای callback/receipt ناقص؛
- رسیدهای کارت‌به‌کارت ثبت‌شده و در انتظار بررسی؛
- سفارش‌های UNPAID / PARTIAL و اختلاف مبلغ سفارش با مجموع پرداخت‌های تأییدشده؛
- درخواست‌ها/تلاش‌های درگاه با authority یا provider reference بدون وضعیت نهایی؛
- مبالغ قابل پرداخت به تأمین‌کننده در PurchaseOrderهای باز؛
- برگشت وجه، مرجوعی، اختلاف و هر پرداخت/تسویهٔ نامنطبق؛
- Dealهای تأییدشده یا تکمیل‌شده‌ای که تعهد مالی مرتبط دارند، بدون فرض اینکه قیمت توافق‌شده مساوی وجه وصول‌شده است.

خروجی باید برای هر قلم شامل منبع/شناسهٔ داخلی، مبلغ و واحد، وضعیت، روش، تاریخ، مرجع درگاه/بانک در صورت وجود، طرف‌های معامله به‌صورت کنترل‌شده، علت بازماندن، اقدام پیشنهادی و مدرک لازم باشد. مبالغ IRR، IRT و USD هرگز با هم جمع نشوند. وضعیت‌ها خودکار تغییر نکنند؛ تعیین وصول/رد/بازپرداخت فقط با مدرک و مجوز مربوط انجام شود.

### مجوز و مرز ایمنی
- بررسی Production در این مرحله فقط پس از تأیید صریح مالک برای **خواندن فقط‌خواندنی** انجام می‌شود؛ هیچ UPDATE/INSERT/DELETE، تأیید یا رد پرداخت، refund، capture، migration، seed، deploy یا انتقال داده در این ممیزی مجاز نیست.
- اگر هیچ رکوردی در Production وجود نداشته باشد، نتیجه باید «صفر مبالغ باز ثبت‌شده در سامانه» باشد؛ نه اینکه از آن، نبود تعهدات خارج از سامانه یا انتقال‌های بانکی مستقیم استنباط شود.
- PR #730 برای محاسبهٔ ماندهٔ واقعی سفارش و جلوگیری از هم‌زمانی دو کانال پرداخت/ثبت رسید، یک اصلاح تکمیلی در همین مکانیزم موجود است؛ این کار بازطراحی روش پرداخت نیست.
- پیش از ادغام PR #725 باید اختلاف وضعیت `SUBSCRIPTION_CHECKOUT_ENABLED` بین Integration فعلی و شاخهٔ candidate آن تعیین تکلیف شود؛ این اختلاف نباید ناخواسته مسیر اشتراک را خاموش یا روشن کند.


### اصلاحیهٔ ممیزی — ابهام در اتصال DB به Branch (2026-12-18)
بازبینی متادیتای Prisma نشان داد نام پروژه به‌تنهایی برای تشخیص Preview/Production کافی نیست:
- پروژهٔ `heavix-app-preview` هم شاخهٔ Integration با role=preview دارد و هم شاخهٔ `main` با role=production.
- پروژهٔ `heavix-store-preview` شاخهٔ `main` با role=production و دو شاخهٔ Preview آزمایشی دارد؛ شاخهٔ canonical متناظر Integration در فهرست نیست.
- فهرست دیتابیس‌های Workspace شناسهٔ پروژه و DB را نشان می‌دهد، اما اتصال دقیق DB ID به Branch ID را در خروجی فعلی مشخص نمی‌کند.
- بنابراین شمارش صفر رکوردی که با DB IDهای `db_ew8d6duermpt125paxaqorr9` و `db_cmtgxfrfwxw5mi77020tcnc3` انجام شد، فعلاً **به‌عنوان مدرک قطعی Preview یا اثبات صفر بودن مبالغ باز Production پذیرفته نمی‌شود**. این‌ها صرفاً خروجی SELECT روی دو شناسهٔ موجودند و تا تأیید binding به محیط مشخص، در گزارش نهایی مالی استفاده نمی‌شوند.
- هیچ دستور نوشتنی اجرا نشد و هیچ داده‌ای تغییر نکرد.
- کاندیدهای Production ثبت‌شده در این سند عبارت‌اند از App: `heavix-production/main` و Store: `heavix-store-preview/main`؛ اما قبل از هر query مالی، مالک باید این mapping و DB ID متناظر را صریحاً تأیید کند. پروژهٔ `heavix-app-preview/main` نیز به‌دلیل role=production از دامنهٔ بررسی خارج نمی‌شود مگر آنکه mapping نهایی آن مشخص شود.



## 29. Controlled Integration and PR disposition log — 2026-12-19

This section records the completed 2026-12-19 consolidation work. It is an execution record, not a declaration that Main or Production has been released.

### 29.1 PR #741 — legacy evidence and governance consolidation

- PR: https://github.com/HEAVIXIR/z-ai-2/pull/741
- Target: `integration/preview-readiness-workerd-2026-11-15`
- Result: merged by squash into Integration.
- Merge commit: `684075d1c6d3dabc6141f6977d12e0826b205045`
- Change set: 47 files (40 legacy evidence/package files, 6 governance/architecture documents, and one narrowly scoped ESLint ignore adjustment).
- CI run `50461048881`: Verify, Phase Tests, Transaction Audit, TLS Proof, Docker Build Proof, Cloudflare Compatibility and Workerd Runtime Smoke all succeeded.
- The manual Preview paired-migration diagnostics and Legacy archive inventory jobs were skipped. They are not recorded as passed.
- The PR was documentation/evidence/governance consolidation; it did not perform a database migration/seed/write, Production deployment, DNS change, Worker change, secret change or Backblaze operation.

### 29.2 Source PR disposition after #741

The following source PRs were closed as superseded, with an explanatory comment linking the consolidated Integration result:

| PR | Disposition | Integration result |
|---|---|---|
| #175 | Closed, not merged | All 41 changed paths were included in #741's consolidated 47-file change set |
| #177 | Closed, not merged | Manager audit/governance findings retained in consolidated docs |
| #178 | Closed, not merged | Legacy adaptation decisions retained in consolidated evidence/governance docs |
| #202 | Closed, not merged | Owner Control Plane contract retained |
| #204 | Closed, not merged | Capability completion/Admin control plan retained |
| #206 | Closed, not merged | Growth/monetization/role-experience architecture retained |
| #207 | Closed, not merged | Reputation/loyalty/industry-network architecture retained |

These PRs were intentionally not merged to `main`; their accepted content was consolidated into Integration through #741. PR #208 was handled separately in §29.8 and is closed without merge.

### 29.3 PR #733 — listing attribute safety and B2 image mutations

- PR: https://github.com/HEAVIXIR/z-ai-2/pull/733
- Target: canonical Integration.
- Result: merged by squash.
- Merge commit: `9a9452dbea910ca2cf53298b35cf0bdcea64dcf1`
- Source Head reviewed: `62fd0068634fa51a3aac787397fb37f52acf433a`
- Change set: 15 files.
- Exact-head CI run `50262679729` and browser acceptance run `50262679803`: all required jobs succeeded (Verify, Phase Tests, Transaction Audit, TLS, Docker Build, Cloudflare Compatibility, Workerd Runtime Smoke, and SALE listing browser acceptance).
- Two manual gates (Preview paired-migration diagnostics and Legacy archive inventory) were skipped; they are not treated as PASS.
- Preserved behavior: category/model/type-aware listing attribute validation; explicit-null clearing; category/model transition safety; retention of inherited/shared attributes; transactional ListingImage add/remove/primary/reorder operations; ownership rechecks; ten-image final-count enforcement; B2 staged upload/finalization retry behavior.
- Explicitly excluded from the merge: legacy local-filesystem upload/media routes and legacy media-service replacement. The canonical private Backblaze B2 staging architecture remains authoritative.
- No database seed, migration, Preview/Production database write, deployment or Main merge was performed.
- An explanatory final disposition comment was posted to #733.

### 29.4 PR #735 — guarded device-specific attribute catalog

- PR: https://github.com/HEAVIXIR/z-ai-2/pull/735
- Target: canonical Integration.
- Result: **merged by squash** after exact-head CI success.
- Reviewed source Head: `65ed7016632b9f67a93ec223e8687014253fd861`.
- Merge commit: `6c92ae8ab9b15525a01bdcf38182182498a5a3ea`.
- Exact-head CI run: `50463021022`; Verify, Docker Build Proof, Phase Tests, Transaction Audit, TLS Proof, Workerd runtime smoke and Cloudflare compatibility all completed successfully.
- The manual Preview paired-migration diagnostics and Legacy archive inventory jobs were skipped; they are not treated as PASS. The earlier exact-head run `50462750912` was cancelled and is not the acceptance run.
- Review correction: the category-name fallback originally searched taxonomy levels `[2, 3, 1]`, risking specialized device fields being attached to broad level-1 categories. It now searches only levels 2 and 3; a regression assertion was added.
- Safety contract retained: dry-run by default; exact App Preview environment/target/database identity guard; complete category resolution before writes; fail-closed on missing taxonomy coverage; additive-only creation of missing definitions/options/links; no overwrites or deletes; one transaction for explicit apply.
- **Code merge only:** no database dry-run, `--apply`, seed, migration, or database write was executed. No Preview/Production deployment or Main change was performed.
- A final disposition comment was posted to #735. Any future seed execution requires the protected App Preview identity checks, review of complete read-only inventory, and separate explicit owner approval for `--apply`.

### 29.5 PR #734 and legacy PR #436 — closed without merge

- PR #734 was closed as superseded (not merged) on 2026-12-19. It was not selected because #735 has the stronger all-category pre-resolution/fail-closed behavior and a single transaction for apply. A disposition comment was posted.
- PR #436 was closed without merge on 2026-12-19. It targeted the old `main` base and was heavily divergent from current Integration (155 commits ahead and 2,148 commits behind at the 2026-12-19 comparison). It includes legacy local-filesystem media routes that conflict with the current private B2 media contract; the full PR was therefore not safe to merge.
- The compatible technical attribute editing/image-mutation capability was adapted through #733; the device-specific catalog was selectively preserved and merged through #735. A disposition comment was posted to #436.
- No content from #436 is authorized for direct merge to Main or for execution against any database.

### 29.6 Release and data-safety boundary

All work in this log targets Integration only. `main` remains the release branch. No Production deployment, Production database migration/seed/write, DNS change, secret rotation, Worker configuration change or Backblaze storage mutation was performed. A code merge into Integration does not authorize Production cutover or financial operations.

### 29.7 Final roll-up — Integration PR dispositions for this work batch (2026-12-19)

| PR | Final state | Record / reason |
|---|---|---|
| #741 | Merged to Integration | Squash merge `684075d1c6d3dabc6141f6977d12e0826b205045`; 47-file legacy evidence/governance consolidation; required CI gates passed; manual Preview diagnostics and archive inventory skipped. |
| #175, #177, #178, #202, #204, #206, #207 | Closed, not merged | Superseded/source material consolidated through #741; comments link to the Integration consolidation. |
| #733 | Merged to Integration | Squash merge `9a9452dbea910ca2cf53298b35cf0bdcea64dcf1`; listing attribute/category-model safety and transactional private-B2 image mutations; exact-head CI and browser acceptance passed. |
| #735 | Merged to Integration | Squash merge `6c92ae8ab9b15525a01bdcf38182182498a5a3ea`; guarded device-specific attribute catalog; exact-head run `50463021022` passed all required gates. |
| #734 | Closed, not merged | Superseded by the stronger fail-closed, pre-resolved, transactional implementation in #735. |
| #436 | Closed, not merged | Legacy PR targets old Main and contains incompatible local-filesystem media architecture; compatible capabilities were selectively adapted through #733 and #735. |
| #727 | Merged to Integration | Squash merge `7e8964941b2f144c494b15d0f2f077ecaa34e68c`; safe public PageBuilder widgets/data sources, allowlisted brand route, fail-closed permissions and cached opt-in HOME override; exact-head CI `50321613427` passed executable gates. |
| #195 | Closed, not merged | Historical Main-based source (23 ahead / 2,177 behind Integration); its useful widget/data-source capabilities were selectively adapted through #727. No unique capability lost; final comment posted. |
| #729 | Merged to Integration | Squash merge `b057dc551aea6f47d4da3a8873f14a4d0fa2ae02`; added human-readable Vitest reporter while preserving JSON report and fail-closed checks; exact-head CI `50187581552` passed executable gates. |
| #731 | Merged to Integration | Squash merge `769a4566124b3cbde1b4ef5527f5e93cff341fd9`; added read-only Chromium browser smoke suite and CI artifacts; exact-head CI `50334047687` passed executable gates. |
| #208 | Closed, not merged | Exact document blob already exists in canonical Integration; PR was based on Main and its branch was 1 commit ahead / 2,175 behind Integration. Closed as superseded to avoid bypassing the Integration→acceptance→explicit Main release gate. |

| #340 | Kept OPEN/DRAFT as Integration→Main release vehicle | Head is identical to canonical Integration at review; base is Main. Not a feature PR to merge into Integration. Release remains blocked pending full acceptance and explicit owner approval. |
| #726 | Merged to Integration | Regular merge commit `49b4b82805433555e4a35e00024d5ddab64bcfe3`; audited Main-only/manual sealed-box Preview secret-transfer workflow; exact-head CI `50272141470` passed. Workflow was not dispatched and no secret values were accessed or transferred. |
| #728 | Merged to Integration | Squash merge `831ad26047b55f80c1fbad99dd501e715a2cd24e`; fail-closed B2 archive workflow and Prisma export decision; exact-head CI `50262332754` passed; archive workflow static validation `50262332621` passed while DB/archive jobs were skipped. |
| #188 | Closed, not merged | Old Main-based B2 archive source (60 ahead / 2,180 behind Integration); superseded by Integration-adapted #728. No database or B2 archive dispatch. |
| #740 | Merged to Integration | Squash merge `b46005f0d40ec4160a1e4c8935fe6bd6effde67a`; corrected read-only legacy archive scanner and regression tests; CI `50312663024` including inventory job succeeded; artifact `17234490361`. |
**Batch outcome:** #741, #733, #735, #727, #729, #731, #726, #728 and #740 were merged into canonical Integration. Source/legacy PRs including #195 and #188 were closed without merge after their useful content was preserved or verified superseded. #340 remains the open Draft Integration→Main release vehicle. No PR in this batch was merged to `main`. These code/documentation merges do not authorize deployment, production migration, seed execution, archive dispatch, secret transfer, or financial operations.

### 29.8 PR #208 — Android/iOS roadmap and Preview configuration observation

- PR: https://github.com/HEAVIXIR/z-ai-2/pull/208
- Result: **closed without merge** on 2026-12-19; a final disposition comment was posted.
- The PR contained one documentation file: `docs/product/mobile-app-roadmap-and-preview-config.md` (79 additions, no deletions).
- Exact content verification: the PR head and canonical Integration have the same Git blob SHA, `eedbc88fa0ac056b116e35edc0923105f7441a43`. The Android/iOS roadmap, responsive-web-first sequencing, MVP/later capabilities, zero-infrastructure-budget guardrails, and Cloudflare Preview observation are already preserved in Integration. No transplant or second copy was needed.
- The Preview configuration section remains an **operator-reported, unverified observation**. The existence of secret names does not prove their target databases; secret values were not accessed or exposed. Its own verification requirements remain in force.
- The PR targeted `main`, not canonical Integration. Its branch comparison against Integration was 1 commit ahead and 2,175 commits behind (merge base `d86e3fa715d27b95477ed09eda60b2bfba8daaa6`). Merging it to Main would bypass the documented Integration acceptance and explicit release approval gates while adding no missing file content.
- Disposition: close as already consolidated/superseded; do not merge, retarget, or rebase. The source branch remains intact.
- No deployment, Worker/configuration change, secret access/rotation, database connection/write, migration, seed, DNS change, or Main modification was performed.


### 29.9 PRs #727, #195, #729 and #731 — PageBuilder and browser/CI follow-through (2026-12-19)

#### PR #727 — merged
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/727
- Target: canonical Integration; source head `4c46290935e086e8888ea1799752623b4c1d6305`.
- Initial comparison against Integration: 22 commits ahead / 10 behind. GitHub reported the PR mergeable; no unresolved file conflict remained at merge time.
- Result: merged by squash; merge commit `7e8964941b2f144c494b15d0f2f077ecaa34e68c`.
- Exact-head CI run `50321613427`: Verify, Phase Tests, Transaction Audit, TLS Proof, Docker Build Proof, Cloudflare Compatibility and Workerd Runtime Smoke succeeded. Manual Preview paired-migration diagnostics and Legacy archive inventory were skipped.
- Preserved BrandGrid/ServiceGrid, public collection-envelope normalization, public/admin data-source separation, supported featured-listing query, empty-collection behavior, fail-closed permission checks and a narrow allowlisted active-brand public endpoint.
- `src/app/page.tsx` receives only a cached, explicit opt-in published HOME AdminPage override. The current Integration homepage and its cached composition remain the fallback; no wholesale homepage replacement was merged.
- PR body was corrected before merge to accurately disclose the limited homepage-file change. Final comment: https://github.com/HEAVIXIR/z-ai-2/pull/727#issuecomment-7863767618.

#### PR #195 — closed without merge
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/195
- Result: closed without merge on 2026-12-19; final comment: https://github.com/HEAVIXIR/z-ai-2/pull/195#issuecomment-7863764987.
- The branch targets old `main` and compared 23 commits ahead / 2,177 behind canonical Integration. Wholesale merge/rebase would import obsolete homepage history and was not safe.
- Its unique useful PageBuilder capabilities were accounted for in #727. The old PR's homepage composition was not copied because Integration already has its own cached listings, brands, services, knowledge and CTA sections. The public brand path was implemented through a narrow allowlisted endpoint while keeping the admin taxonomy route protected.
- Disposition: historical source closed as superseded; no unique capability was discarded. Branch history was not deleted or rewritten.

#### PR #729 — merged
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/729
- Target: canonical Integration; source head `dad0870ebfc8da0e3d5547cdfe2b5664d0878ed8`.
- Initial comparison: 1 commit ahead / 17 behind. The only changed path was `.github/workflows/ci.yml`; the change was a single reporter flag and did not overlap the Playwright job insertion in #731.
- Result: merged by squash; merge commit `b057dc551aea6f47d4da3a8873f14a4d0fa2ae02`.
- Exact-head CI run `50187581552`: all executable required jobs succeeded; manual Preview paired-migration diagnostics and Legacy archive inventory were skipped.
- The Store/Outbox gate keeps its JSON report and fail-closed exit/test-count behavior while also emitting readable default reporter output. Final comment: https://github.com/HEAVIXIR/z-ai-2/pull/729#issuecomment-7863767919.

#### PR #731 — merged
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/731
- Target: canonical Integration; source head `5d980af9b2d492ea2fd03da73a62930518c921ed`.
- Initial comparison: 13 commits ahead / 17 behind. The workflow-file overlap with #729 was reviewed; the reporter line and Playwright additions were non-overlapping. GitHub reported the PR mergeable after the base update.
- Result: merged by squash; merge commit `769a4566124b3cbde1b4ef5527f5e93cff341fd9`.
- Exact-head CI run `50334047687`: Verify, Phase Tests, Transaction Audit, TLS Proof, Docker Build Proof, Cloudflare Compatibility and Workerd Runtime Smoke succeeded. Manual Preview paired-migration diagnostics and Legacy archive inventory were skipped.
- Added read-only Playwright Chromium smoke coverage at 320px, 768px and 1280px for public RTL route rendering, horizontal overflow, keyboard navigation, form accessibility, Store public read APIs and anonymous admin/API rejection. CI uploads browser diagnostics.
- This is a production-build browser smoke suite inside CI; it does not establish deployed Preview acceptance or visual screenshot review. Those remain separate acceptance gates. Final comment: https://github.com/HEAVIXIR/z-ai-2/pull/731#issuecomment-7863768325.

#### Scope and safety
- All three selected implementation PRs (#727, #729, #731) were merged only into canonical Integration. #195 was closed without merge.
- No merge was made to `main`; no Cloudflare Preview/Production deployment, Worker/secret/DNS change, database connection/write, migration, seed, Store DB mutation or payment action was performed.
- Manual Preview paired-migration diagnostics and Legacy archive inventory remained skipped in the cited CI runs; they are not counted as passed.


### 29.10 PRs #340, #726, #728, #188 and #740 — operational workflows and legacy inventory (2026-12-19)

#### PR #340 — retained as the release vehicle; not merged or closed
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/340
- Result: **OPEN / DRAFT retained intentionally**.
- Its head is the canonical Integration branch ref itself and advances with that branch; comparison against Integration is therefore identical (0 ahead, 0 behind, no changed files). GitHub currently reports the PR as not mergeable against `main` and it remains Draft.
- Its base is `main`; the large PR diff is the accumulated Integration release delta. It is not a feature PR targeting Integration.
- It remains the single Integration→Main review/validation vehicle. The Main-base PR is currently reported non-mergeable; no conflict auto-resolution or forced sync was attempted. Do not merge until the Main comparison is reconciled, capability inventory, exact-head CI, Preview acceptance, build/runtime artifact proof, data/migration gates and explicit owner release approval all pass.
- A final disposition comment was posted. No retarget, merge, close, deployment, migration, seed, database write, secret transfer, DNS or Worker change was performed.

#### PR #726 — merged; secret transfer workflow preserved but not executed
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/726
- Target: canonical Integration; exact source head `430948b9933be6682b3bcfe81b1b68a594a668ea`.- Initial comparison: 1 commit ahead / 21 behind. One new workflow file only: `.github/workflows/heavix-transfer-preview-secrets.yml`.
- Result: merged with a regular merge commit (not squash) to preserve audited branch ancestry; merge commit `49b4b82805433555e4a35e00024d5ddab64bcfe3`.
- Exact-head CI run `50272141470`: Verify, Phase Tests, Transaction Audit, TLS Proof, Docker Build Proof, Cloudflare Compatibility and Workerd Runtime Smoke succeeded. Manual Preview paired-migration diagnostics and Legacy archive inventory were skipped.
- Security review: workflow is manual-only, runs only on `main`, requires the exact explicit confirmation phrase, uses protected `preview-backup` environment, encrypts four source values with the target environment's GitHub sealed-box public key and verifies only destination secret names. It never reads back or prints values.
- **Code preservation only:** workflow was not dispatched; no secret values were accessed, transferred, changed or printed. No database, deployment, DNS or Worker operation was performed. Final comment posted.
#### PR #728 — merged; B2 archive remains blocked
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/728
- Target: canonical Integration; exact source head `75055aeb7bc85157a429434548ebefc6f1c091c6`.
- Initial comparison: 5 commits ahead / 21 behind; four added paths: B2 archive workflow and three operational/security decision documents.
- Result: merged by squash; merge commit `831ad26047b55f80c1fbad99dd501e715a2cd24e`.
- Exact-head CI run `50262332754`: Verify, Phase Tests, Transaction Audit, TLS Proof, Docker Build Proof, Cloudflare Compatibility and Workerd Runtime Smoke succeeded.
- Archive static-validation run `50262332621`: YAML/Bash and runtime dispatch-gate tests succeeded; actual database/archive jobs were skipped.
- Workflow is manual-dispatch-only and restricted to canonical Integration. `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` remains hard-coded; current Prisma Postgres full-access credentials are not acceptable for the direct `pg_dump` design. The architecture decision explicitly rejects that approach and does not approve an alternate export architecture.
- Corrected the canonical B2 runbook to remove the misleading implication that ordinary Prisma connection strings can provide a read-only role. The archive is not authorized to connect, dump, restore or upload. No B2 dispatch, DB connection, secret change, migration, seed, deployment or Production operation occurred. Final comment posted.

#### PR #188 — closed without merge
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/188
- Result: closed without merge; final comment posted.
- Its Main-based branch was 60 commits ahead / 2,180 behind canonical Integration. Its four-file B2 archive foundation was superseded by the Integration-adapted, branch-restricted and fail-closed implementation in #728.
- No wholesale merge/rebase; no database/archive dispatch, B2 object write, secret change, deployment or Main change.

#### PR #740 — merged; corrected legacy inventory evidence recorded
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/740
- Target: canonical Integration; exact source head `ca4e75af0d26ad186ad06d6f8cf834260ad7a175`.
- Initial comparison: 3 commits ahead / 16 behind. Changed paths: CI workflow test invocation, legacy inventory report, scanner and scanner regression tests.
- Result: merged by squash; merge commit `b46005f0d40ec4160a1e4c8935fe6bd6effde67a`.
- Exact-head CI run `50312663024`: required CI gates succeeded and the Legacy archive inventory job also succeeded; its scanner regression tests ran before scanning. Preview paired-migration diagnostics were skipped.
- Inventory artifact ID `17234490361`: 13/13 valid archives; 2,751 entries; 1,715 files; 1,652 text files scanned; 17 credential-pattern matches (values redacted), 13 sensitive-path candidates, 4 nested-archive candidates; zero unsafe paths and zero symlinks.
- Scanner now flags database files wherever located and detects nested archives. It reads bounded metadata/text only and never extracts or executes archive contents.
- The report was updated with run `50312663024` and artifact `17234490361`. Findings remain quarantined for owner review; no import or execution is approved. No DB, credentials, Production resource or deployment was accessed. Final comment posted.

#### Scope and safety
- #726, #728 and #740 merged only to canonical Integration. #188 closed without merge. #340 remains OPEN/DRAFT as the Main release vehicle.
- No merge to `main`; no secret transfer, B2 archive dispatch/upload, DB connection/dump/restore, migration, seed, Production action, DNS or Worker change was performed.
- The archive architecture remains blocked until a genuine least-privilege export design, durable DB identity proof, bounded retention/key-custody controls and restore rehearsal are independently reviewed and approved.


### 29.11 PRs #724 and #732 — seed safety and warehouse reservation APIs (2026-12-19)

#### Canonical Integration / PR #340 reaffirmation
- Reaffirmed in PR #340 conversation that `integration/preview-readiness-workerd-2026-11-15` is the sole canonical Integration baseline and capability-consolidation destination.
- PR #340 remains **OPEN / DRAFT**, based on `main` and headed by the canonical Integration branch. It is the sole Integration→Main release/validation vehicle and must remain open until all other PRs are resolved. It must not be merged, closed, retargeted, or used to sync Main ahead of the remaining PR inventory closure and release gates.
- No Main merge, deployment, database operation, migration, seed, DNS, secret, or Cloudflare Worker change was authorized by this reaffirmation.

#### PR #724 — merged by squash into Integration
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/724
- Source head: `bcefb46ac299b89fbb49d04e86de6a196e260b1f`; merge commit: `a6b83bcf1cee7b19612dd62e926fa442117eb774`.
- Pre-merge compare against Integration: 8 commits ahead / 31 behind; six changed paths, all limited to catalog seed safety and tests. The divergent branch was not merged wholesale.
- Exact source-head CI run [50179366274](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50179366274): Verify, Phase Tests, Transaction Audit, TLS Proof, Docker Build Proof, Cloudflare Compatibility and Workerd Runtime Smoke succeeded. Preview paired-migration diagnostics and Legacy archive inventory were skipped.
- Consolidated a fail-closed Preview seed guard requiring `--apply`, exact `HEAVIX_ENV=preview`, per-script explicit approval and exact App Preview database identity. Removed inferred Listing→Product assignment, unsupported verification assertions, inferred compatibility/FITS writes and first-user ADMIN assignment.
- No seed, migration, database query/write, Preview/Production deployment, secret change or Main change was performed. The guard is code-only; it does not authorize executing seeds.
- Final disposition comment posted in PR conversation.

#### PR #732 — merged by squash into Integration
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/732
- Source head: `51914bdb3b577169a1840a65673472f43688fa09`; merge commit / resulting Integration head at merge: `670d97e6fa9f8373aa78a810fdd0a66c025b0636`.
- Pre-merge compare against Integration: 3 commits ahead / 31 behind; three changed paths, limited to reserve/release route handlers and route security tests. GitHub confirmed mergeability before merge.
- Exact source-head CI run [50189659082](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50189659082): Verify, Phase Tests, Transaction Audit, TLS Proof, Docker Build Proof, Cloudflare Compatibility and Workerd Runtime Smoke succeeded. Preview paired-migration diagnostics and Legacy archive inventory were skipped.
- Added authenticated, `inventory.manage`-protected, CSRF-checked, bounded/allowlisted warehouse reservation and release endpoints delegating to Integration's existing warehouse-aware inventory service and transaction/locking model. No legacy service replacement or schema change.
- No inventory mutation, database query/write, migration, seed, Preview/Production deployment, secret change or Main change was performed. Final disposition comment posted in PR conversation.

#### Post-merge validation status and scope
- At the time of this record, Integration head is `670d97e6fa9f8373aa78a810fdd0a66c025b0636`. The push-triggered CI run [50467542559](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50467542559) and OpenNext runtime integration proof [50467542555](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50467542555) were pending when checked; do not mark post-merge validation complete until both results are inspected.
- PR #340 remains OPEN / DRAFT. No Main merge, Preview/Production deployment, Cloudflare build, database operation, migration, seed, inventory mutation, secret or DNS change was performed.


### 29.12 PRs #209, #210, #221 and #222 — final dispositions; #720/#725 fast-forward clarification (2026-12-19)

#### Canonical Integration workflow monitoring
- Canonical Integration before this documentation update: `91e72cbd8e7c72870d951f5b879e943e709d8ec8`.
- Push CI run [50467585651](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50467585651): Verify, Phase Tests, Transaction Audit, TLS Proof, Docker Build Proof, Cloudflare Compatibility and Workerd runtime smoke all **SUCCESS**.
- OpenNext real-route smoke [50467585611](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50467585611): **SUCCESS** (no DB credentials).
- Preview read-only paired-migration diagnostics and Legacy archive inventory: **SKIPPED**, not PASS. These skipped gates remain open.
- The above results apply to SHA `91e72cbd...`; the present OPS-001 documentation commit advances Integration and must receive its own exact-head workflows before it is treated as validated.

#### PR #209 — closed without merge; stale documentation candidate
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/209
- Exact source-head CI [42481962289](https://github.com/HEAVIXIR/z-ai-2/actions/runs/42481962289): executable required jobs succeeded; Legacy archive inventory was skipped.
- Source branch comparison: 18 commits ahead / 2,193 behind canonical Integration; two documentation paths only.
- The PR's November 6–10 infrastructure snapshot and Preview secret-destination runbook are historical. The current Integration OPS-001 charter already records the canonical infrastructure boundary: GitHub, Cloudflare, Prisma Postgres and Backblaze B2; Vercel is only a peripheral Preview convenience. The old runbook's resource/runtime observations are not copied as current evidence. Encrypted Cloudflare Worker secret destinations remain unproven.
- Final comment posted; PR closed without merge. A current operator runbook, if still required, must be rewritten on canonical Integration using freshly verified facts.
- No secret values were accessed or changed; no database, Worker, DNS, migration, seed, deployment or Production operation occurred.

#### PR #210 — closed without merge; security requirement retained for redesign
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/210
- Exact source-head CI [42204557268](https://github.com/HEAVIXIR/z-ai-2/actions/runs/42204557268): executable jobs succeeded; Preview-only Prisma Workerd proof and Legacy archive inventory were skipped. OpenNext real-route smoke [42204557102](https://github.com/HEAVIXIR/z-ai-2/actions/runs/42204557102) succeeded. These are candidate-code tests, not deployed Preview protection.
- The nine-file patch changes Worker entrypoint/configuration and introduces two Preview-only secrets. The design uses a shared password and stateless HMAC session; a copied session remains valid until its eight-hour expiry; no durable/distributed rate limiter is implemented. Stable Preview cutover, atomic secret provisioning and historical version URL treatment were not proven.
- The source branch is substantially divergent from canonical Integration (261 commits ahead / 2,193 behind); no wholesale merge or config/entrypoint replacement is acceptable.
- Final comment posted; PR closed without merge. This does not waive the security requirement: any future Preview gate must be a new Integration-based implementation with brute-force controls, revocable sessions, host/origin validation, RSC/API/assets acceptance, atomic Preview secret provisioning, and verified stable-alias/historical-version cutover.
- No Worker upload/deploy, Preview setting change, secret operation, DNS change, database access or Production action occurred.

#### PR #221 — closed without merge; user-lifecycle atomicity already present
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/221
- Exact source-head CI [42287786250](https://github.com/HEAVIXIR/z-ai-2/actions/runs/42287786250): executable required jobs succeeded; Legacy archive inventory was skipped.
- Source branch comparison: 10 commits ahead / 2,193 behind canonical Integration.
- Canonical Integration already performs admin user creation (User + canonical UserRole + AuditLog), update (row lock + fresh before-state + update + audit), and deletion + audit in transactions. The current R45 contract test includes user PATCH/DELETE atomic-audit assertions. The source branch's older snapshot is not copied.
- Final comment posted; PR closed as superseded, without merge/cherry-pick. No user, role, session, database or Production state changed.

#### PR #222 — closed without merge; superseded by immutable payment-ledger boundary
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/222
- Exact source-head CI [42288478480](https://github.com/HEAVIXIR/z-ai-2/actions/runs/42288478480): executable required jobs succeeded; Legacy archive inventory was skipped.
- Source branch comparison: 10 commits ahead / 2,193 behind canonical Integration. Its R45 contract-test file overlaps PR #221's test path; neither historical file snapshot is copied.
- Canonical Integration has a stricter payment contract: bounded/validated manual payment creation and AuditLog share one transaction; trackingCode-only metadata update and audit share one transaction; generic PATCH cannot mutate financial status/type/gateway/paidAt; DELETE is rejected because ledger rows are immutable; subscription payment activation is not performed through the manual admin endpoint. Current payment resource and request-boundary contract tests enforce the ledger boundary.
- PR #222 would reintroduce mutable financial fields and hard deletion; its source implementation is not transferred. Final comment posted; PR closed as superseded, without merge. No payment, refund, settlement, database or Production mutation occurred.

#### Shared-file conflict resolution
- PRs #221 and #222 both modify `tests/contract/r45-canonical-auth-contract.test.ts`. The current Integration version is authoritative; no branch snapshot was copied over it. User lifecycle assertions are already present, while payment behavior is governed by the current immutable-ledger and request-boundary contracts.
- No cherry-pick or wholesale merge was required for #209, #210, #221 or #222.

#### PR #720, PR #725 and PR #340 — fast-forward roles
- PR #720: https://github.com/HEAVIXIR/z-ai-2/pull/720 — **CLOSED / NOT MERGED** on 2026-12-18. It was an eight-PR Integration consolidation candidate for combined CI/SALE browser acceptance and Preview gates; it was not itself the final Integration→Main fast-forward.
- PR #725: https://github.com/HEAVIXIR/z-ai-2/pull/725 — remains **OPEN / UNMERGED** as the Integration-targeted reconciliation candidate for #720 capabilities. It is not the Main fast-forward vehicle. Against canonical Integration SHA `91e72cbd...`, candidate head `7c7f5a25cab74e8d787f208a3cef52de4c0f165c` is 174 commits ahead / 27 behind and diverged; GitHub reports it non-mergeable.
- PR #725 latest candidate CI [50456807285](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50456807285): **FAILURE** at Verify; Phase Tests, Transaction Audit, TLS Proof, Docker Build Proof, Cloudflare Compatibility and Workerd smoke succeeded. SALE browser E2E [50456737929](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50456737929) and Cloudflare build proof [50456737927](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50456737927) succeeded. B2 Archive run [50456737938](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50456737938) passed YAML/Bash validation only; Preview identity/readiness and actual archive jobs were skipped. Preview migration diagnostics and legacy archive inventory in the candidate CI were also skipped.
- PR #725 must remain open and unmerged pending exact-head repair/revalidation, reconciliation of the 27-commit behind delta, Preview data/migration gates, B2 readiness and final capability inventory. It must not be described as a fast-forward or release approval.
- PR #340 remains **OPEN / DRAFT**, base `main`, head canonical Integration. It remains the sole Integration→Main release/validation vehicle and must stay open until all other PRs have documented dispositions and every release gate passes. It is not to be merged, closed, retargeted or used to sync Main prematurely.

#### Safety boundary
- No Production deployment, Preview deployment, Worker upload, DNS change, secret transfer/rotation, database query/write, migration, seed, B2 archive/restore, payment, refund or settlement was performed as part of these dispositions.

### §29.13 — PRs #226–#289 disposition, capability reconciliation and exact-head workflow audit (2026-12-19)

Canonical review base: `integration/preview-readiness-workerd-2026-11-15`, before this record at commit `1017c287c7b583889195815b71e7e85dca8dd548`. All PRs below were compared against this current Integration snapshot, not judged from their historical Main-based diff alone. Every source branch was substantially stale (2,194 commits behind for #226–#232 and #263–#274; #289 was 43 commits ahead / 2,194 behind when compared to Integration). CI success on an old source SHA is evidence for that isolated snapshot only; it is not evidence that the branch can be merged safely.

#### Closed without merge — superseded by canonical Integration or an active Integration successor

- **#226** — https://github.com/HEAVIXIR/z-ai-2/pull/226 — CLOSED / NOT MERGED. Exact-head CI `42291025005` succeeded; Legacy archive inventory skipped. The older verify handler is superseded by Integration's CSRF-protected, PENDING-only, conditional-update payment verification, transactional audit, evidence-gated refunds, and server-validated subscription plan/term snapshots. The old branch's subscription activation semantics must not replace the canonical snapshot checks.
- **#227** — https://github.com/HEAVIXIR/z-ai-2/pull/227 — CLOSED / NOT MERGED. Exact-head CI `42290619706` succeeded; Legacy archive inventory skipped. The old client-amount Payment-row creator is not compatible with current server-priced checkout, idempotency, CSRF, configured gateway and billing-readiness controls. No part of the old endpoint was copied.
- **#230** — https://github.com/HEAVIXIR/z-ai-2/pull/230 — CLOSED / NOT MERGED. Exact-head CI `42295457610` succeeded; Legacy archive inventory skipped. Current Integration already has authenticated ownership, CSRF, bounded parsing, pending-payment cap, overpayment guard, session-derived identity, last-four-only card handling, Serializable transaction and Store AuditOutbox. The remaining cross-channel serialization is being handled on Integration by #730.
- **#231** — https://github.com/HEAVIXIR/z-ai-2/pull/231 — CLOSED / NOT MERGED. Exact-head CI `42298919328` succeeded; Legacy archive inventory skipped. The selected gateway safety requirements (remaining-balance charging, manual/gateway mutual exclusion, per-order locking, idempotent callbacks, and late-capture reconciliation without reopening a closed order) have a current Integration successor in #730. The legacy callback/request handlers were not copied wholesale.
- **#232** — https://github.com/HEAVIXIR/z-ai-2/pull/232 — CLOSED / NOT MERGED. Exact-head CI `42300490360` succeeded; Legacy archive inventory skipped. Current Integration intentionally disables Part-only legacy movement creation and uses warehouse-scoped CAS across Part/InventoryBalance plus transactional AuditOutbox for inventory adjustment/reservation/release. Reintroducing the old Part-only movement route could bypass warehouse invariants.
- **#265** — https://github.com/HEAVIXIR/z-ai-2/pull/265 — CLOSED / NOT MERGED. Exact-head CI `42361869342` succeeded; Legacy archive inventory skipped. Its unique buyer-PII redaction is already present in Integration: the AI sales-agent prompt projection contains lead type and seller-owned listing title, not viewerPhone or free-text Lead.note. Existing AI preflight/quota/budget and timeout controls remain.
- **#274** — https://github.com/HEAVIXIR/z-ai-2/pull/274 — CLOSED / NOT MERGED. Exact-head CI `42404767752` succeeded; Legacy archive inventory skipped. Its critical financial safeguards are already present in Integration: trackingCode-only generic Payment PATCH with audited transaction; financial status/type/gateway/paidAt mutation rejected; Payment DELETE rejected as immutable ledger; status-only refund action removed pending evidence; manual subscription payment disabled until server-derived plan/currency/term snapshots; and transactional verification. Current regression tests include `payment-refund-evidence-gate`, `payment-admin-patch-state-boundary`, and `payment-manual-create-atomicity`. Merging the 29-file, 82-commit historical patch could reintroduce unsafe financial mutation paths.

All seven closures above have evidence-based top-level PR comments. None was merged; no database, payment, refund, settlement, Production, Worker, secret, DNS or deployment operation was performed.

#### Kept OPEN / DRAFT — unique assets require a fresh Integration-based follow-up

- **#263** — https://github.com/HEAVIXIR/z-ai-2/pull/263 — OPEN / DRAFT. Exact-head CI `42362874892` succeeded; Legacy archive inventory skipped. The product specification `docs/product/PAID-LISTING-PROMOTION-MVP.md` is absent from Integration and is a unique documentation asset. Keep pending owner review of canonical currency (IRT/IRR), server-owned price snapshots, dedicated promotion ledger, expiry/ranking/cache, and explicit pricing/launch approval. Example package prices in the proposal are pilot hypotheses, not live prices or authorization to activate a purchase flow.
- **#267** — https://github.com/HEAVIXIR/z-ai-2/pull/267 — OPEN / DRAFT. Exact-head CI `42371184387` succeeded; Legacy archive inventory skipped. The current Integration compare-summary route still lacks this PR's dedicated `COMPARE_SUMMARY` policy, complete-payload size preflight, cost accounting and one-hour cache. This is a genuine missing capability. Do not merge the old 11-commit Main-based branch; rebase/port onto Integration and retest ownership, deny-by-default policy, budget reservation ordering, cache behavior and cost logging.
- **#289** — https://github.com/HEAVIXIR/z-ai-2/pull/289 — OPEN / DRAFT. Exact-head CI `42484172988` succeeded; reported Chromium suite: 32 passed, 10 intentional skips; Legacy archive inventory skipped. Integration already has Playwright browser configuration/smoke coverage and warehouse-aware procurement receiving. The old PR's Part-only inventory mutation and legacy `receivePurchaseOrderItem(itemId, qty)` contract conflict with current warehouse-aware receiving (`warehouseId`, procurement/PO identity, Part-first lock and InventoryBalance). Its PO receive-vs-receive and receive-vs-cancel concurrency scenarios are unique test assets and must be rewritten against the current warehouse-aware API before merge. Repeated browser smoke tests are not to be copied.

All three retained PRs have explicit top-level comments explaining their disposition and required next work. They remain open because their unique assets have not yet been transferred and validated; they are not release approvals.

#### Successor / release workflow status

- **#730** remains the Integration-based successor for #230/#231 cross-channel Store payment safety. It is separate from the closed legacy PRs and still requires its own exact-head checks and review before merge.
- **#340** remains OPEN / DRAFT, base `main`, and the sole Integration→Main release vehicle. It must not be merged while #263, #267 and #289 remain unresolved.
- Exact-head workflows for the pre-record Integration/PR #340 head `1017c287c7b583889195815b71e7e85dca8dd548` completed successfully: CI run `50469857156` (Verify, Phase Tests, Transaction Audit, TLS Proof, Docker Build Proof, Cloudflare Compatibility and Workerd runtime smoke all succeeded) and OpenNext real-route smoke `50469857140` succeeded. Preview read-only paired-migration diagnostics and Legacy archive inventory were SKIPPED, not PASS. This is CI/runtime-smoke evidence only, not a deployed Preview acceptance or Production release.
- The OPS-001 update itself advances Integration and therefore requires a new exact-head CI and OpenNext smoke run before this document commit is considered validated.

#### Conflict-resolution rule

No historical branch snapshot was merged wholesale. Current Integration remains authoritative for payment lifecycle, immutable financial ledger, AI sales-agent PII projection, warehouse-aware inventory and procurement. The only items retained for fresh follow-up are the missing paid-promotion specification (#263), comparison AI cost policy/cache (#267), and warehouse-aware PO concurrency tests (#289). #730 is the current successor for Store payment-channel concurrency and late-capture handling.

#### Safety boundary

No Production DB operation, live payment/gateway request, refund, settlement, migration, seed, Preview/Production deployment, Worker upload, DNS change, secret read/write, Backblaze operation or inventory mutation occurred during this review.

### §29.14 — Final capability disposition for PRs #263, #267 and #289 (2026-12-19)

Review base: canonical Integration branch `integration/preview-readiness-workerd-2026-11-15`. All three source branches were diverged from current Integration; their historical CI success is not a merge-safety signal. Exact-source CI: #263 `42362874892` SUCCESS; #267 `42371184387` SUCCESS; #289 `42484172988` SUCCESS (32 Chromium browser tests passed, 10 intentional skips). The historical #289 workflow did not prove that the branch's Store PostgreSQL tests ran on current Integration.

#### PR #263 — proposal preserved on Integration; source PR closed without merge

- Source PR: https://github.com/HEAVIXIR/z-ai-2/pull/263 — CLOSED / NOT MERGED.
- Unique deliverable: 229-line one-off paid listing promotion product/engineering proposal. Preserved at `docs/product/PAID-LISTING-PROMOTION-MVP.md` on Integration, commit `bfa2a002d99b86c4c02d0f7bb5016c1db7bf98a6`.
- The document is explicitly marked as a historical draft. Current payment routes, currency unit, featured-credit redemption, schemas, gateways and ranking surfaces must be revalidated before implementation. Package prices remain illustrative only. No package, schema, payment flow, price or ranking behavior was activated.
- Final PR comment posted; source branch closed without merge because the only unique asset is now preserved on canonical Integration.

#### PR #267 — closed without merge; AI policy patch not applicable to current deterministic summary

- Source PR: https://github.com/HEAVIXIR/z-ai-2/pull/267 — CLOSED / NOT MERGED.
- Current `src/lib/compare-engine.ts` deliberately uses deterministic local fallback summaries; hosted/paid model calls are disabled pending an explicitly approved, verified-free provider. Current endpoint already enforces authentication, owner/admin authorization, archived-session rejection, a dedicated request rate limit and private no-store response. Current `preflightAIRequest` validates input length before quota/budget side effects.
- Applying the PR's `COMPARE_SUMMARY` model cost reservation and AIGatewayLog accounting would report model spend for a model invocation that does not happen. The PR's generic input-before-budget ordering is already implemented in the current policy engine. Revisit provider-specific policy/cost instrumentation only if a real provider is explicitly enabled, with accurate metering and failure/refund semantics.
- Final PR comment posted; closed without merge and no code/tests copied. No AI provider or budget was enabled or charged.

#### PR #289 — unique PO concurrency safeguards ported to current warehouse-aware implementation

- Source PR: https://github.com/HEAVIXIR/z-ai-2/pull/289 — remains OPEN pending exact-head validation; no wholesale merge.
- The useful capability is not its old Part-only inventory implementation or repeated browser smoke. It is serializing PurchaseOrder lifecycle transitions and testing receive-vs-receive / receive-vs-cancel races.
- Ported to Integration using the existing warehouse-aware service and transactional AuditOutbox:
  - `src/lib/store-procurement-service.ts`: submit, approve, receive and cancel now lock the parent PurchaseOrder row with `SELECT ... FOR UPDATE` inside the existing Serializable transaction. Receiving first resolves the immutable PO parent ID, locks the PO, then reloads the item before state validation and mutations. Existing Part-first then InventoryBalance lock order, CAS, warehouse identity, and in-transaction AuditOutbox writes are retained.
  - `tests/integration/store-inventory-return-atomicity.test.ts`: added PostgreSQL behavioral tests for competing partial receives (no over-receive) and receive-versus-cancel (exactly one terminal outcome; no partial inventory, balance or ledger writes).
  - `tests/phase-store-2c-contracts.test.ts`: added static contract assertions that all four lifecycle methods take the parent-row lock within their transaction.
- Commits: service lock `deac26b231c6048b740f515d887a0ac9bb0e1ad4`; PostgreSQL race tests `db2ef885ef2c70319127b99f87b3c3a5cd9a530c`; static contract tests `88ad68174dcd5bcb9f19676ddd3371eba21a2fc0`.
- The old PR implementation is not transferred: it used legacy Part-only inventory movements, a two-argument receive API, and audit writes after commit. These conflict with current warehouse-scoped balances, procurement/PO-bound receive parameters and transactional AuditOutbox. The PR's browser smoke coverage is already substantially represented by current Playwright smoke coverage.
- Final disposition will be CLOSED / NOT MERGED only after exact-head Integration CI proves the new Store PostgreSQL behavioral tests and static contract tests. Until then keep #289 open/Draft as a tracking record; do not merge its stale source branch.

#### Exact-head validation and release gate

- Integration changes for this review are committed on the canonical branch. The current head before this OPS-001 record is `bfa2a002d99b86c4c02d0f7bb5016c1db7bf98a6`; CI run `50471572069` and OpenNext runtime proof `50471572070` were queued/pending at the time of this record. Do not mark the new PO locking tests validated until the exact-head CI run completes and the Store/Outbox PostgreSQL behavioral gate reports zero skips/failures.
- #340 remains OPEN / DRAFT, base `main`, and the only Integration→Main release vehicle. No Main merge, deployment, migration, Preview/Production DB operation, payment, AI provider activation, secret or DNS change was performed.


### §29.15 — Final disposition of PRs #289, #737, #739, #736 and #216 (2026-12-19)

Review destination: canonical Integration branch `integration/preview-readiness-workerd-2026-11-15`. This section supersedes earlier pending-status statements for #289 and the earlier open/superseded tracking text for #737/#216.

#### PR #289 — CLOSED / NOT MERGED; adapted PO concurrency work validated on Integration

- Final source PR: https://github.com/HEAVIXIR/z-ai-2/pull/289 — CLOSED without merge. Final disposition comment: https://github.com/HEAVIXIR/z-ai-2/pull/289#issuecomment-7864890280.
- The useful parent PurchaseOrder row-lock serialization and receive-vs-receive / receive-vs-cancel race coverage were ported to the warehouse-aware Integration implementation:
  - Service lock commit: `deac26b231c6048b740f515d887a0ac9bb0e1ad4`.
  - PostgreSQL concurrency tests: `db2ef885ef2c70319127b99f87b3c3a5cd9a530c`.
  - Lifecycle contract tests: `88ad68174dcd5bcb9f19676ddd3371eba21a2fc0`.
- Canonical Integration exact-head validation at `16f2d87c4bb4fe6aa855f9fc95c4628eefdc8aa2): CI `50471638197` SUCCESS and OpenNext real-route smoke `50471638152` SUCCESS. The Verify job ran the Store + Outbox PostgreSQL behavioral gate, manual PostgreSQL invariants, integration tests, contract/unit tests, browser smoke, production build and all other executable blocking checks successfully. The Store/Outbox gate and the new PostgreSQL integration tests were not skipped. Preview paired-migration diagnostics and Legacy archive inventory were skipped by design.
- The historical source branch was not merged because its Part-only stock and legacy receive contract conflict with current warehouse-scoped balances, procurement-bound receiving and transactional AuditOutbox.

#### PR #737 — already CLOSED / NOT MERGED; superseded by #727

- https://github.com/HEAVIXIR/z-ai-2/pull/737 — CLOSED without merge; final disposition comment: https://github.com/HEAVIXIR/z-ai-2/pull/737#issuecomment-7837937856.
- Its unique public/admin PageBuilder data-source and response-envelope assertions were ported into #727 using the newer dedicated public taxonomy endpoint. #727's exact-head CI `50275087324` succeeded. The #737 feature set is therefore retained on Integration with no loss; its stale branch remains unmerged.

#### PR #739 — MERGED into Integration

- https://github.com/HEAVIXIR/z-ai-2/pull/739 — SQUASH MERGED; merge commit `bce7bb076c1abd24b93fdf904295685e81e6f59b`. Review comment: https://github.com/HEAVIXIR/z-ai-2/pull/739#issuecomment-7864892891.
- The narrowly scoped ZarinPal guard now permits live merchant credential reads/decryption only when both `NODE_ENV=production` and `HEAVIX_ENV=production`; Preview, CI, local and staging stay mock-only even if live credentials are configured. Explicit IRR/IRT request and verification semantics are retained.
- Exact source-head CI `50321644043` succeeded for verify, phase-tests, audit-transaction, Workerd smoke, TLS and Docker proofs. The two protected read-only diagnostics were skipped by design. Tests use mocked provider calls; no live ZarinPal request was made.
- Merge does not authorize a Production payment, credential change or deployment. Production must explicitly carry the `HEAVIX_ENV=production` identity or the gateway will fail closed/mock rather than use live credentials.

#### PR #736 — MERGED into Integration

- https://github.com/HEAVIXIR/z-ai-2/pull/736 — SQUASH MERGED; merge commit `033632761a71989040fd428e69ef90d2a480b2b6`. Review comment: posted before merge on the PR conversation.
- Both sitemap implementations now filter published listings using canonical `SUPPLY_LISTING_TYPES`; company sitemap eligibility also requires published supply inventory. The current Integration ProductModel useful-content rule, active-brand filter, Preview empty sitemap and SEO overrides remain authoritative.
- Added `docs/seo/SEO-CANONICAL-INDEXING-POLICY.md` documenting canonical routes, supply-only sitemap eligibility, private-page noindex, Preview crawler isolation and the non-equivalence of noindex and authorization.
- Exact source-head CI `50261709136` succeeded for verify, phase-tests, audit-transaction, Workerd smoke, TLS and Docker proofs. Protected Preview migration diagnostics and Legacy archive inventory were skipped by design.
- The merge was selective; no wholesale #216 routes or Preview robots changes were adopted.

#### PR #216 — CLOSED / NOT MERGED; capability set reconciled

- https://github.com/HEAVIXIR/z-ai-2/pull/216 — CLOSED without merge; final disposition comment: https://github.com/HEAVIXIR/z-ai-2/pull/216#issuecomment-7864904377.
- The source branch was 145 commits ahead / 2,201 behind canonical Integration and mixed SEO changes with an old Cloudflare/OpenNext recovery stack. No wholesale merge was safe.
- Canonical article redirects, brand-scoped model routes, ambiguity-safe legacy model handling, Company/ProductModel SEO control-plane support, JSON-LD safeguards, private-page noindex and Preview crawler isolation already exist in Integration. Current Integration's Preview-wide deny-all robots policy and useful-content/active-brand/supply-only sitemap filters are intentionally stronger than the historical branch.
- The one useful missing policy artifact and the remaining sitemap parity issue were isolated and transferred through #736. The old `docs/deployment/CLOUDFLARE-PREVIEW-RECOVERY.md` was not copied because it records a superseded Workers Builds control-plane experiment and conflicts with later OPS-001 decisions (Workers Builds disconnected; Preview/Production deployment gates remain fail-closed).
- No old route, homepage, robots policy, OpenNext configuration or deployment setting from #216 was replayed.

#### Combined Integration validation and release boundary

- After #739 and #736 merges, Integration head is `033632761a71989040fd428e69ef90d2a480b2b6`. Exact-head CI `50472700425` was queued and OpenNext runtime proof `50472700477` was in progress when this section was written. These must be rechecked before claiming the combined post-merge head passed.
- PR #340 remains OPEN / DRAFT, base `main`, head canonical Integration. It remains the sole Integration→Main release vehicle and must not be merged until the entire PR inventory, final exact-head CI, Preview acceptance and all release gates are complete.
- No Production deployment, Preview deployment, Worker upload, DNS change, secret read/write, database migration/seed, payment, refund, settlement, B2 operation or Production DB operation was performed by these dispositions.


### §29.16 — Final disposition of PRs #223, #224, #225, #400 and #730 (2026-12-19)

Review destination: canonical Integration branch `integration/preview-readiness-workerd-2026-11-15`. All five requested source PRs are now closed. Their safe, unique capabilities are either already present in Integration or were selectively transferred through #742/#743. No historical source branch was wholesale merged.

#### PR #223 — CLOSED / NOT MERGED
- https://github.com/HEAVIXIR/z-ai-2/pull/223 — closed without merge; final comment: https://github.com/HEAVIXIR/z-ai-2/pull/223#issuecomment-7865231805.
- Current admin payment review already uses one Store transaction and transactional AuditOutbox writes, bounded request parsing, and one-way PENDING review decisions.
- The PR's generic status-only `APPROVED → REFUNDED` transition was deliberately rejected. A payment status patch is not evidence that money was returned and must not imply a completed refund.
- The remaining cross-channel admin-review serialization requirement was selectively ported in #742. No refund workflow or money movement was created.

#### PR #224 — CLOSED / NOT MERGED; superseded by current Integration
- https://github.com/HEAVIXIR/z-ai-2/pull/224 — closed without merge; final comment: https://github.com/HEAVIXIR/z-ai-2/pull/224#issuecomment-7865059082.
- The canonical `/api/admin/subscriptions` route already validates auth/permission/CSRF and bounded allowlisted input, then performs entitlement upsert and ADMIN audit snapshot in one transaction. Audit failure rolls back the entitlement mutation.
- No unique safe implementation delta remained to transplant. No entitlement was granted and no database was written.

#### PR #225 — CLOSED / NOT MERGED; superseded by current subscription-plan implementation

- https://github.com/HEAVIXIR/z-ai-2/pull/225 — closed without merge; final comment: https://github.com/HEAVIXIR/z-ai-2/pull/225#issuecomment-7865059413.
- Integration already has the SubscriptionPlan create/update/delete API, strict shared parser, bounded body size, allowlisted fields, safe integer/BigInt money parsing, CSRF/permission gates, and transactional before/after audit snapshots.
- DELETE checks subscriber usage and deletes + audits inside a Serializable transaction; PATCH prevents changing a plan code while subscriptions still reference it.
- Existing contract coverage: `tests/contract/subscription-plan-atomic-audit.test.ts`. No unique safe code delta remained. No plan or entitlement was changed.

#### PR #400 — CLOSED / NOT MERGED; safe capabilities transferred via #724 and #743

- https://github.com/HEAVIXIR/z-ai-2/pull/400 — closed without merge; final comment: https://github.com/HEAVIXIR/z-ai-2/pull/400#issuecomment-7865168321.
- The fail-closed Preview seed guard and removal of inferred Listing→Product, compatibility/FITS and ADMIN-role writes were selectively merged earlier through #724: `a6b83bcf1cee7b19612dd62e926fa442117eb774`.
- The remaining read-only catalog audit and compatibility review evidence were selectively transferred by #743, squash merge `f3de526a962920b1f4e24b362c7abc2162cb35ee`.
- #743 preserves the exact-Preview-identity-gated read-only listing/product candidate audit, compatibility evidence registry, review-only policy and tests. The audit requires `--confirm-preview-readonly`, `HEAVIX_ENV=preview` and exact Preview database identity. It only reads and reports candidates; it does not link listings/products.
- Compatibility claims remain `UNVERIFIED_REVIEW_REQUIRED`, `executable=false`, with no OEM evidence reference, revision, applicability or reviewer. The model registry review file already exists in Integration. No seed or audit script was run.
- Exact-head CI #743 run `50473836100` passed verify/security, phase/unit/E2E, PostgreSQL migration and backup/restore proofs, Production build, Chromium browser smoke, real-server HTTP integration, TLS, Docker/Caddy, Workerd and phase tests. Protected Preview paired-migration diagnostics and Legacy archive inventory were skipped by design.

#### PR #730 — CLOSED / NOT MERGED; cross-channel safety transferred via #742

- https://github.com/HEAVIXIR/z-ai-2/pull/730 — closed without merge; final comment: https://github.com/HEAVIXIR/z-ai-2/pull/730#issuecomment-7865232229.
- The historical branch was 19 commits ahead / 37 behind Integration and was not safe for wholesale merge.
- Its unique payment lifecycle requirements were selectively ported to #742, squash merge `b4ca60a2fbb42c7b4e8370e99d47022488481330`.
- Integration now uses one parameterized PostgreSQL advisory transaction lock across manual receipt submission, gateway intent reservation/finalization, verified callbacks and admin review. Gateway requests charge only the remaining balance after approved payments; pending manual and gateway channels block one another; gateway-owned payment rows cannot be manually settled; provider network calls remain outside DB transactions.
- Verified late provider captures are recorded for manual reconciliation without reopening cancelled/refunded orders. Conditional updates and Store AuditOutbox writes remain transactional.
- The current #739 Production-only ZarinPal credential boundary remains authoritative. No real provider call, payment, refund or settlement was performed.
- Exact-head CI #742 run `50474429532` on `9a0504c89fb7f28e5da4411a9001a969103a4913` passed verify/security, payment-concurrency integration, Store/Outbox PostgreSQL gate, manual SQL invariants, backup/restore, migration proofs, Production build, responsive Chromium browser smoke, real-server HTTP integration, TLS, Docker/Caddy, Workerd and phase tests. Protected Preview paired-migration diagnostics and Legacy archive inventory were skipped by design.

#### Combined Integration head and release boundary

- After #743 and #742 merges, canonical Integration head is `b4ca60a2fbb42c7b4e8370e99d47022488481330`.
- Exact-head CI `50475092667` and OpenNext runtime proof `50475092697` were queued/in progress when this OPS-001 update began. Recheck both against the final OPS-001 commit before claiming the combined final head passed.
- PR #340 remains OPEN / DRAFT, base `main`, and the only Integration→Main release vehicle. Do not merge #340 until the complete PR inventory, final exact-head CI/OpenNext, Preview acceptance and all release gates are complete.
- No Preview/Production deployment, Worker upload, DNS or secret change, database migration/seed, database write, payment, refund, settlement or B2 operation was performed by these dispositions.


### §29.17 — PR #725 reconciliation and final disposition (2026-12-19)

Canonical destination remains integration/preview-readiness-workerd-2026-11-15, the single Integration development branch carried by PR #340. PR #725 has been reconciled selectively and is to be CLOSED / NOT MERGED; no wholesale merge is permitted.

#### PR #725 — CLOSED / NOT MERGED

- Source PR: https://github.com/HEAVIXIR/z-ai-2/pull/725. Source head: 7c7f5a25cab74e8d787f208a3cef52de4c0f165c.
- Against the current canonical Integration branch, the source branch is 174 commits ahead / 70 behind, diverged, and GitHub reports mergeable: false. It is not a safe fast-forward or merge candidate.
- Exact source-head CI run 50456807285 failed only the verify → All contract + unit tests gate: 3,474 passed, 2 failed, 21 skipped. The failures were stale source/test contracts: (1) the checkout contract expected an obsolete route-expression/order; (2) the taxonomy seed test expected the old uppercase DRY RUN text. TLS proof, audit transaction, phase tests, Docker proof, Workerd smoke and Cloudflare compatibility passed; protected Preview migration diagnostics and Legacy archive inventory were skipped by design.
- Safe, unique capabilities were selectively ported into the canonical Integration branch. The historical branch itself was not merged.

#### Safe capabilities transferred into Integration

- Payment currency boundary: new subscription plans and payment-ledger rows are canonical Toman (IRT); only active IRT plans are exposed by the public plan page/API and accepted by checkout. toGatewayRialAmount converts IRT to IRR exactly once at the Zarinpal adapter boundary for both request and verification. Unsafe post-conversion integer amounts fail closed.
- Production release gate: subscription checkout is disabled in Production unless HEAVIX_SUBSCRIPTION_CHECKOUT_PRODUCTION=true is explicitly set. Preview/local/staging remain mock-only for Zarinpal. New gateway/manual subscription checkout is gated; a previously-created pending gateway payment may settle only after exact active-plan, amount and IRT snapshot checks.
- Payment integrity: online payment intent creation and its AuditLog event are committed atomically; the provider network request remains outside the DB transaction. Manual subscription checkout supports account-level purchases without requiring a listing. Manual receipt approval revalidates the active plan, exact amount and IRT currency, then uses a conditional update bound to the receipt snapshot. Manual settlement is also blocked while the Production release gate is disabled.
- Account flow: added /account/subscription, the dashboard navigation entry and a server-owned checkout-gate response for the account UI. Public /plans and /api/subscription-plans no longer relabel legacy IRR rows as Toman.
- Taxonomy performance: the header-only catalog tree is now read through a shared tagged cache; the header scope avoids transaction/service/industry queries. Existing listing taxonomy, image-mutation and public brand capabilities already in Integration were retained rather than replayed.
- Device taxonomy seed: exact active CATALOG matches now resolve at levels 2, 3 or 1; the existing all-or-nothing coverage check, explicit --apply, Preview identity gate and transactional writes remain fail-closed.
- Added/updated unit, contract and safety coverage for gateway conversion, atomic payment audit, account-level manual checkout, Production gate, exact IRT callback/receipt validation, public plan filtering, cached header taxonomy and device-category fallback.

#### Deliberately not transferred

- The duplicate candidate admin payment page/review component was not copied: the existing Integration /admin/subscriptions PaymentsAdminClient and admin payment APIs already provide the required review path.
- The candidate core-infrastructure.md was not copied because it states the historical Main branch is the source of truth, contradicting the current Integration-as-development-baseline decision. The candidate client-IP/Caddy origin note was not copied as an active architecture rule because it describes a legacy Docker/Caddy origin path, not the current Cloudflare Workers runtime; it did not establish live origin reachability.
- No Compare Summary budget/usage metering was copied: the current comparison summary is deterministic/local and does not make a hosted model call; recording a model charge or AI usage event without a real provider call would be false accounting.
- Existing newer Integration documentation and implementations for SEO, B2 archive, listing-image mutations, Preview seed protections and payment lifecycle were preserved. No legacy route, schema, seed, refund or settlement behavior was reintroduced.

#### Billing decision and release boundary

- Updated docs/operations/SUBSCRIPTION-BILLING-DECISION-REGISTER-2026-11-19.md: D1 is recorded as owner-approved on 2026-12-17 — ledger/admin/public unit is Toman (IRT), gateway unit is Rial (IRR) with ×10 conversion only at the provider boundary. Historical Payment-row interpretation remains PENDING; D2–D5 and historical-row reconciliation remain release blockers.
- Production subscription checkout remains disabled unless the explicit release flag is set after the separate launch decision. No real provider request, payment, refund or settlement was performed. No database write, migration, seed, deployment, Worker upload, DNS or secret change was performed.

#### Exact Integration validation

- Code/test head before this OPS-001 entry: 2100ab8a95d4b866b4277c07b05c7fc4e49d4ba5.
- Exact-head CI 50477668920: SUCCESS. Contract + unit suite: 311 test files, 3,436 tests passed; the real-server HTTP integration suite: 4/4 passed. Verify, audit-transaction, phase tests, Workerd runtime smoke, TLS proof, Docker/Caddy proof, PostgreSQL migration proofs, Production build and responsive Chromium browser smoke all passed.
- OpenNext real-route smoke 50477668916: SUCCESS.
- HEAVIX SALE listing browser acceptance 50477668924: SUCCESS.
- Protected Preview read-only paired-migration diagnostics and Legacy archive inventory were SKIPPED by design; these results do not claim Preview migration or archive execution.

#### PR #340 remains the sole release vehicle

- PR #340 remains OPEN / DRAFT, base main, head integration/preview-readiness-workerd-2026-11-15. It is the only permitted Integration→Main carrier after #725 is closed.
- The Integration branch is the single source of truth for ongoing development and consolidation. Do not merge #340 to Main until the owner issues the next instruction and all separate release/Preview gates are satisfied.
- No Production deployment, Main merge, database migration/seed, payment-provider call, refund, settlement, DNS change or secret change is authorized by this reconciliation.


### §29.18 — Main ↔ Integration reconciliation and release preparation (2026-12-19)

#### Objective and branch contract
- Owner reaffirmed that `integration/preview-readiness-workerd-2026-11-15` is the sole ongoing development/consolidation branch; `main` is the release branch.
- The intended release outcome is exact tree equality between Main and Integration after PR #340 is merged. Future work continues on Integration; each approved Integration PR is to be promoted to Main through the release process without leaving Main behind.
- This section supersedes earlier §29.17 wording that said not to merge #340 pending a later owner instruction; the owner has now explicitly authorized Main reconciliation and merge.

#### Initial ancestry comparison
- Before reconciliation, Main head: `c5d66b5ddfde493c556224448f63ece2028692f1`.
- Before reconciliation, Integration head: `ff358271fafe706c839bedc7a7f71d9eb6ca7413`.
- Common merge base: `2654296cbddd1a65c170b355119e83ee6d46dc22`.
- GitHub compare reported Integration 2,218 commits ahead and 5 commits behind Main; histories were diverged and PR #340 reported non-mergeable.
- The Integration-side comparison was enumerated through GitHub compare pagination: 2,218 commits, 9 pages (8 × 250 and final page 218), spanning 2026-11-10 through 2026-12-19. PR #340 exposed 1,215 changed paths: 591 under `src/`, 376 under `tests/`, 118 under `docs/`, 58 under `prisma/`, 24 under `.github/`, and the remaining project/build/configuration files. The compare API's per-response file listing is capped; the paginated PR changed-filename endpoint supplied the full 1,215-path inventory.

#### All five Main-only commits reviewed
1. `b38cd082c8474aaea167bc38952ec61c5a5a404e` — `ci: expose protected canonical Preview workflow on default branch`.
2. `f08beb8a298308836a4ff461ffad412babb794f9` — `ci: expose protected canonical Preview workflow on default branch (#721)`.
3. `0fb7b5db2aeec58d18d680359b7eb6e7d95707c6` — `Create heavix-transfer-preview-secrets.yml`.
4. `0692b986fbd8f0aa05f3d5ac6b72e9fb630cf9ac` — `fix(ci): run protected secret transfer from main`.
5. `c5d66b5ddfde493c556224448f63ece2028692f1` — merge of PR #723, `ci: add protected Preview secret transfer workflow`.

#### Main-only path and semantic review
- The five Main-only commits touched exactly two workflow paths; no application, Prisma schema/migration, seed, test, or business-domain file was unique to Main.
- `.github/workflows/heavix-transfer-preview-secrets.yml`: current Main and Integration contents are byte-identical; both have blob SHA `3156d216c86a264fe25b726297808dd2fa01eb59`. This capability was already carried into Integration (PR #726).
- `.github/workflows/heavix-canonical-preview-deploy.yml`: Main held the older 323-line blob `06081ca3a1295e41597c24a373cec400a4a46fe0`; Integration held the newer 348-line blob `d6aacf5f7a587f0fa390080d3ed62bfad86b2be8`. Integration's version retains the protected Preview environment gate and exact-head CI checks, removes the unreliable draft-status block for manually approved Preview validation, disables cache on the PR metadata lookup, validates the Integration delta deterministically, and refuses deployment when application changes are mixed into a workflow-only allowance. The older Main copy was intentionally not allowed to overwrite these safeguards.
- Therefore, the five Main-only commits contained no unique functional change that needed replay into Integration: the secret-transfer file is identical, and the Preview deploy workflow on Integration is the newer authoritative implementation.

#### Ancestry reconciliation commit
- Created a two-parent Git merge commit `6dc4c0a2593cf793c293c4799cda57705e591db3` with parents in order: prior Integration `ff358271fafe706c839bedc7a7f71d9eb6ca7413`, then prior Main `c5d66b5ddfde493c556224448f63ece2028692f1`.
- The merge commit deliberately reuses the exact prior Integration tree `f0bf156fec208ebeee4d4e29f8a2ea621e27b076`; no file content was changed by the ancestry reconciliation. Main is now an ancestor of Integration.
- The Integration ref was advanced with a non-force, expected-SHA guarded update from `ff358271fafe706c839bedc7a7f71d9eb6ca7413` to `6dc4c0a2593cf793c293c4799cda57705e591db3`.
- Post-reconciliation compare: Integration 2,219 commits ahead, 0 behind; merge base equals Main head `c5d66b5ddfde493c556224448f63ece2028692f1`. PR #340 is now reported mergeable=true, still open and draft at this checkpoint.
- The two branch-protection endpoints were not readable through the connected GitHub integration (HTTP 403); repository metadata confirms admin/push permission, merge commits enabled, and default branch `main`.

#### Validation and next release gate
- Prior exact Integration tree `ff358271fafe706c839bedc7a7f71d9eb6ca7413` passed CI `50478437869` and OpenNext `50478437874`; 3,436 contract/unit tests and real-server HTTP 4/4 passed. These checks validate the same tree reused by the ancestry merge commit, but the new merge commit itself still requires its own exact-head workflow run.
- Push after ancestry reconciliation triggered CI run `50480073986`; OpenNext run `50480073954` was cancelled during workflow supersession. Do not treat either as final release evidence until the final documentation commit's exact-head CI and OpenNext runs pass.
- Next: append this reconciliation record, validate the resulting final Integration SHA, convert PR #340 from draft only after final gates pass, merge #340 to Main using a merge commit, then advance the Integration ref to that resulting merge commit (fast-forward, expected-SHA guarded) so both branch refs point to the exact same SHA and tree.
- After merge, verify both refs resolve to one identical SHA, compare Main↔Integration reports `ahead_by=0` and `behind_by=0`, confirm PR #340 merged, and record the merge SHA and exact workflow run IDs here. Future approved Integration changes must be promoted to Main promptly through reviewed PRs; do not make independent application changes directly on Main.
- No Production deployment, database migration/seed/write, provider payment/refund/settlement, DNS change or secret mutation was performed as part of this source-control reconciliation.


### §29.19 — Protected Main merge gate and PR #340 approval requirement (2026-12-19)

- After §29.18 reconciliation, PR #340 was marked Ready for Review. GitHub reports `mergeable=true`; Main is an ancestor of Integration and the PR head at this checkpoint was `89e75401015a9b9bdd4683691beac8e3a944cf03`.
- Exact-head push CI `50480124243` passed. The subsequent PR-event CI run `50480924238` also completed successfully: verify, phase-tests, audit-transaction, TLS proof, Docker/Caddy proof, Workerd smoke and Cloudflare compatibility all passed. Preview read-only paired-migration diagnostics and Legacy archive inventory were skipped by design.
- Exact-head OpenNext real-route smoke `50480128763` passed. B2 archive workflow `50480128738` passed YAML/embedded-Bash validation; its protected Preview identity/readiness and archive execution steps were skipped by design. No database archive or migration execution is claimed.
- An explicit merge attempt through GitHub's PR merge endpoint was refused with HTTP 405 because Main branch protection requires at least one approving review from a reviewer with write access, and at that time all five required PR status checks were queued. The PR-event checks subsequently completed successfully.
- PR #340 had no submitted reviews. The PR author/owner cannot approve their own PR. The connected secondary account `ariamjir` has only read permission; the connected `Mekanixir` identity has no collaborator permission. Therefore no available non-author write-access reviewer can be used to satisfy the rule.
- No branch-protection bypass, direct Main ref update, force push, or unreviewed merge was attempted. Main remains at `c5d66b5ddfde493c556224448f63ece2028692f1`; Integration remains the canonical development branch and already contains Main as an ancestor.
- Current release gate: one approving review from another collaborator with write access. After approval, merge PR #340 using a merge commit, then fast-forward Integration to that merge commit using expected-SHA protection. Verify both refs resolve to the exact same SHA, compare both directions for `ahead_by=0` and `behind_by=0`, and record final merge/check evidence.
- Because this OPS-001 entry itself advances Integration, the new document head requires its own exact-head PR CI and OpenNext validation before the protected merge. No Production deployment, database migration/seed/write, provider payment/refund/settlement, DNS or secret mutation was performed.


### §29.20 — PR #340 Preview migration gate corrections (2026-12-19)

- Corrected `.github/workflows/app-preview-product-model-attributes-migration.yml` on the canonical Integration branch. The App schema precondition now uses `concat_ws('|', ...)` with 16 separate non-NULL boolean predicates and an explicit field-count assertion; this removes the missing-delimiter failure mode.
- Removed the unsafe assumption that the complete App migration directory inventory equals seven. The workflow now declares exact App (7) and Store (3) migration allowlists, verifies every allowlisted `migration.sql` exists, and reports the full repository inventory separately.
- During the guarded Preview apply step, every migration directory outside the allowlist is moved to a runner-temporary quarantine. Prisma `migrate deploy` runs only while the exact allowlisted directories are visible. An EXIT trap restores quarantined directories on success or failure; Production credentials and deployment paths remain excluded.
- The allowlist is anchored to the workflow's exact pre-migration and post-migration history fingerprints: App's four reviewed baseline entries plus three explicitly reviewed pending entries; Store's two baseline entries plus the one reviewed pending entry. The count was not simply changed from 7 to 22.
- Local disposable-shell simulation passed: a fixture with 22 App migration directories exposed exactly the seven allowlisted directories to the deploy phase, quarantined the other 15, and restored all 22 afterward; Store's three allowlisted directories remained intact. The workflow itself was not dispatched, and no Preview or Production database was accessed or changed.
- Code commits on Integration: `608c766c86047803fd9dc8df21464ea8a8b9f3c7`, `c3dbc94f060d0ad5bfadaf6a3fa75c608bb20906`, `662674e04305690237b11551a8575408101067a0`, and `a7c21e51c278936bbfd8fb8f375ea34e37b363a2`.
- The final Integration head after this OPS-001 update requires fresh exact-head CI and OpenNext checks. No CI success is claimed here. PR #340 remains open and unmerged; the independent reviewer's REQUEST_CHANGES disposition remains in force until the reviewer rechecks the final head.
- No migration, seed, backup, restore, database write, Production deployment, Main update, DNS change, or secret mutation was performed.


### §29.21 — PR #340 migration-review remediation and exact-head workflow verification (2026-12-19)

- Re-read the independent review by `dellk00k` (review ID `6423291431`, submitted as `REQUEST_CHANGES`) and both blocking inline comments (`4987641278`, `4987641287`). The review targeted the earlier head `c8ae0477a613ca4a8030b9511f9c5f3869ef420e`.
- Both reported code defects were corrected on the canonical Integration branch: the App schema query now emits 16 independent pipe-delimited predicates and validates the field count; the migration runner enforces explicit App(7)/Store(3) allowlists by quarantining every non-allowlisted directory during Prisma deploy and restoring the directories with an EXIT trap. The allowlist is not a blanket 22-migration expansion.
- The first CI attempt after the workflow changes exposed one stale contract-test expectation, not a workflow/runtime failure: `tests/contract/paired-preview-migration-governance.test.ts` still expected the old success string. Updated that single assertion to match the explicit new message, preserving the underlying schema and migration safeguards. Test-only commit: `27ad10ae6d0f44b8ae7c9b366d3aeaaaf9747889`.
- Exact-head verification on `27ad10ae6d0f44b8ae7c9b366d3aeaaaf9747889` completed:
  - Push CI `50485446435`: SUCCESS. Verify, phase tests, transaction audit, TLS proof, Docker build proof, Cloudflare compatibility report and Workerd runtime smoke all succeeded.
  - PR-event CI `50485453090`: SUCCESS; the same seven substantive jobs succeeded.
  - OpenNext real-route smoke `50485453061`: SUCCESS.
  - B2 Archive workflow `50485453068`: YAML and embedded Bash validation succeeded; protected Preview identity/archive jobs were SKIPPED. This is not evidence of an actual database backup/archive.
- Both CI runs skipped `Preview read-only paired migration diagnostics` and `Legacy archive inventory (read-only)`. These are explicitly SKIPPED, not PASS. The paired Preview migration workflow was not dispatched; no Preview/Production database, migration, seed, backup, or restore was executed.
- PR #340 remains OPEN, unmerged, and GitHub reports mergeable=true at the verified head. The independent review's REQUEST_CHANGES disposition remains active until the independent reviewer re-reviews the corrected head and submits a new approval. No self-approval, review-state manipulation, branch-protection bypass, or Main merge was attempted.
- No Preview/Production deployment, database write, migration, seed, actual archive/restore, payment, DNS, secret, or Worker change was performed.


### §29.22 — Integration head 951be348: bounded logical-export fixture proof and canonical Preview dispatch (2026-12-19)

**Exact source state**
- Canonical Integration branch: `integration/preview-readiness-workerd-2026-11-15`.
- Exact head: `951be3480915d3ab1634f4463ad3f97d147801c4` (commit: `feat(ops): prove bounded Prisma logical export and gate Preview dispatch`).
- PR #340 remains OPEN, DRAFT, unmerged; GitHub reports `mergeable=true`. Current PR head equals this SHA. Main remains `c5d66b5ddfde493c556224448f63ece2028692f1`; no Main ref update was made.
- PR #340 currently reports 1,219 changed files. This is still a risk-focused validation record, not an exhaustive line-by-line approval of every application/payment/Store/auth/data path.

**Exact-head CI and runtime evidence**
- PR-event CI run [50493901714](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50493901714): SUCCESS. The seven substantive jobs succeeded: `verify`, `phase-tests`, `audit-transaction`, `tls-proof`, `docker-build-proof`, `Workerd runtime smoke (no database)`, and `Cloudflare compatibility (report-only)`.
- The same CI run explicitly SKIPPED `Preview read-only paired migration diagnostics` and `Legacy archive inventory (read-only)`. SKIPPED is not PASS.
- OpenNext run [50493901698](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50493901698): SUCCESS; this is a no-DB-credentials runtime proof and does not establish Preview database or live deployment acceptance.
- B2 Archive run [50493901711](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50493901711): static YAML/Bash and synthetic age/checksum validation succeeded. The protected `Require Preview identity, archive readiness, and encryption implementation` and `Verify and archive databases and Git history` jobs were SKIPPED. This is not a real archive run, B2 read-back, or restore.
- The CI verify job executed `scripts/backup/prisma-logical-export-proof.ts` against four disposable local PostgreSQL 17 databases. Its bounded fixture scope is App `Brand` and Store `CarModel` only, with Prisma Client 6.19.3, explicit field allowlists, bounded keyset pagination, RepeatableRead per database, AES-256-GCM, SHA-256/tamper rejection, and row-for-row restore comparison into empty disposable targets. It is not a full database backup, not a B2 archive, and not a database-enforced least-privilege credential proof. The source Prisma credentials remain full-access; no Preview or Production database was contacted by this fixture proof.

**Canonical Preview deployment gate**
- Manual canonical Preview deployment run [50494124171](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50494124171), run #11, is bound to this exact SHA and PR #340.
- Live run state at this checkpoint: `waiting`; its only job `deploy-preview-only` is waiting for the protected GitHub Environment `heavix-preview-deploy`.
- The dispatch actor is `dellk00k`. The protected environment approval must be supplied by an authorized required reviewer; the connected GitHub actions available to this workflow cannot approve its own pending environment gate. No Worker deployment has started or been claimed at this checkpoint.
- After environment approval, the workflow must still finish successfully and the deployed Preview must pass the recorded critical user journeys. A queued/waiting deployment is not deployment acceptance.

**Review and release governance**
- The earlier `CHANGES_REQUESTED` review remains in review history. The latest independent review currently recorded is `COMMENTED` against the older SHA `6b9b81a39abd737f6862453dad117bc8ed51a370`; no `APPROVED` review for `951be3480915d3ab1634f4463ad3f97d147801c4` is recorded.
- The two original inline migration-workflow threads are resolved/outdated. Their resolution does not approve the current head.
- The full B2 archive workflow remains fail-closed: `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` because Prisma credentials remain full-access. Do not flip the gate, add secrets, or run the protected archive job as a workaround.
- No Release Change, approval, merge, Main update, Production deploy, Preview migration/seed, database write, DNS change, or secret mutation is authorized or recorded by this checkpoint.
- Next action: an authorized owner/reviewer approves the pending `heavix-preview-deploy` environment gate; then inspect the exact run's complete result and perform critical browser/user-journey acceptance on the deployed SHA. Separately, design and independently review a genuine least-privilege/full-archive path before enabling B2 archive. Request an independent review of exact head `951be3480915d3ab1634f4463ad3f97d147801c4` only after those evidences are available.


### §29.23 — Post-documentation head reconciliation and stale Preview dispatch (2026-12-19)

This entry supersedes the "current-head" wording in §29.22 where later documentation commits changed the Integration ref.

- §29.22 recorded the verified operational state at source head `951be3480915d3ab1634f4463ad3f97d147801c4`.
- The two documentation commits are:
  - `39b5976c6099fb846e3210efde79d82f2b52c542` — OPS-001 §29.22 evidence record.
  - `69a2595f2134649b09e0d370f774564baed86924` — Prisma logical-export decision update.
- After those commits, PR #340's exact head was `69a2595f2134649b09e0d370f774564baed86924`. Exact-head CI [50495105995](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50495105995) and OpenNext [50495106003](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50495106003) were IN_PROGRESS when checked. B2 Archive PR/static run [50495106115](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50495106115) completed SUCCESS for static YAML/Bash/cryptographic checks only; its protected database-identity and archive jobs were SKIPPED.
- Canonical Preview deployment run [50494124171](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50494124171), run #11, is pinned to the older `951be348...` SHA and was still WAITING for `heavix-preview-deploy`. Because the PR head advanced to `69a2595...`, this run is stale and MUST NOT be approved or treated as deployment evidence. Its exact-head guard will reject it after approval.
- The next Preview run must be newly dispatched against the final Integration head after all documentation commits and exact-head CI have completed. The connected GitHub action set available for this execution can inspect runs and write repository files/comments, but does not expose a workflow-dispatch or protected-environment approval operation; no dispatch or approval is claimed here.
- The current head's independent review is still pending. The prior `CHANGES_REQUESTED` review remains in history; the later `COMMENTED` review targets `6b9b81a...`, not the current documentation-updated head. Do not mark the PR approved or convert it out of Draft.
- No Release Change, merge, Main ref update, Worker deployment, Preview/Production database migration/seed/write, B2 archive, DNS change, or secret mutation was performed.
- **Finalization rule:** treat the commit created by this §29.23 update as a new documentation-bearing Integration head. Re-read PR #340's `head_sha`, wait for its own PR CI and OpenNext runs, then dispatch a fresh protected Preview-only run for that exact SHA. Do not reuse any earlier run ID as proof for the new head.

§29.24 — Read-only Run #5 ledger verification, real App Preview drift, and pending migration-gate re-baseline (2026-12-20)

Trigger and authority. The owner approved the single-file diagnostic fix (commit 8ca3f207f4635b3ca78ded9b1c2cb89080c36d3d, .github/scripts/preview-schema-reconciliation.sql only, +6/−0) and the protected read-only Reconciliation Run #5 in environment heavix-preview-deploy, under the four standing boundaries: (1) only the heavix-preview-deploy protected environment; (2) SQL execution pinned to default_transaction_read_only=on with PGSSLMODE=verify-full; (3) no migration, db push, seed, DDL/DML, deploy or secret change; (4) a diagnostic failure is a report, not a repair authorization. The owner's standing directive for this phase was to act exactly on the senior-manager plan: register the real Run #5 result in this section and reconcile the migration-gate preconditions with the verified Ledger, with no database or Production change of any kind.

Run #5 — verified facts.

Workflow "HEAVIX Preview Read-only Reconciliation", run 50532981777, job "Read-only App + Store Preview reconciliation": completed / failure (2026-12-19T20:05:33Z → 20:06:46Z UTC). Per the workflow's documented by-design contract, conclusion=failure in the presence of real drift is the reconciliation report itself, not an operational fault.
The read-only boundary held: both database identities (name, OID, PostgreSQL system identifier) matched, and zero database writes occurred.
The mediaAssetIds existence guard from 8ca3f207 worked as intended: the report ran to completion and recorded the missing column as a schema difference instead of aborting. The Run #4 failure mode is closed.

Verified head CI on 8ca3f207. Push CI 50532981841 and PR CI 50532986433: all seven substantive jobs SUCCESS (verify, phase-tests, audit-transaction, tls-proof, docker-build-proof, Workerd runtime smoke, Cloudflare compatibility). OpenNext PR run 50532986396 SUCCESS; the superseded OpenNext push run 50532981786 was CANCELLED and is not evidence. B2 run 50532986400 passed static YAML/Bash validation only; both protected jobs were SKIPPED — not backup evidence. The two CI diagnostic jobs ("Preview read-only paired migration diagnostics", "Legacy archive inventory (read-only)") were SKIPPED by event condition; Run #5 is their designated coverage. No workflow_dispatch Preview deploy run has been found for this head; Cloudflare deployment, browser acceptance, critical-path scenarios and a real backup/restore remain unproven for this head. No independent APPROVED review exists for this head; the earlier CHANGES_REQUESTED review was dismissed by later pushes, and subsequent comments do not count as approval.

Run #5 — Ledger and drift record (read-only evidence; zero writes).

App Preview: 16 recorded successful migrations (0 unfinished, 0 rolled back) through 20261208190000_monthly_listing_quotas_and_featured_expiry. The repository carries 22 App migration directories, so exactly six are unrecorded: 20261210120000_add_listing_quota_runtime_schema, 20261210193000_sell7_b2_upload_grants, 20261212120000_add_homepage_layout_settings, 20261212130000_add_private_auction_invitations, 20261215120000_marketplace_manual_and_configurable_zarinpal, 20261215150000_listing_campaign_and_terms_consent. Run #5 newly confirmed 20261210120000_add_listing_quota_runtime_schema among the unrecorded.
App Preview structural drift vs. the repository schema: missing tables AuctionInvite, HomepageLayoutSettings, SellIn7DaysUploadGrant; missing expected Auction columns (sealedBids, sellerDecision, visibility); missing SellIn7DaysApplication.mediaAssetIds; further missing expected indexes and foreign keys; a default-value difference on BuyRequestAttributeValue.updatedAt.
Store Preview: 3 of 3 repository migrations recorded (0001_init_store_baseline, 0002_add_audit_outbox, 0003_purchase_order_submitter); no difference reported.
Positive quota runtime data reported by the same read-only run: ListingQuotaUsage 9 rows; Featured rows 4; zero current-month ordinary listings without a usage row; zero duplicate usage per listing; 8 legacy ADMIN-sourced featured rows; zero NONE-sourced featured rows; plan quota values BASIC 2/0, PREMIUM 4/8, PRO 2/4 (ordinary monthly / featured credits). These indicators do not resolve the structural drift.

Migration-gate incompatibility (blocking finding). The current migration-gate workflows pin preconditions that predate the verified Ledger:

app-preview-product-model-attributes-migration.yml expects an App pre-history of exactly 4 migrations, a Store pre-history of exactly 2, a Store submittedBy-absent precondition, and an App post-apply history of 7 — all superseded: App is at 16, and Store is at 3 with 0003_purchase_order_submitter recorded and submittedBy present. Its seven-entry App allowlist and quarantine design remain valid; the six unrecorded migrations are outside it by intent.
app-preview-single-migration.yml expects exactly 14 applied App migrations, 16 repository migrations and exactly two pending (20261207130000_sell7_dynamic_attributes_listing_link, 20261208190000_monthly_listing_quotas_and_featured_expiry) — both now recorded, so its reviewed scope is exhausted. It must NOT be re-pointed at the six unrecorded migrations: it applies prisma migrate deploy without an allowlist quarantine and would apply all six in a single dispatch.
Governance consequence: neither workflow may be dispatched against the current databases until its preconditions are re-baselined to the verified Ledger. No currently existing workflow is an authorized apply path for the six unrecorded December 2026 App migrations. The existing app-preview-sequential-single-migration.yml only recognizes six older targets through 20261120150000_buy_request_images; it does not recognize any of the six pending migrations listed above. The existing app-preview-single-migration.yml covers only the already-recorded 20261207130000 and 20261208190000 pair and must remain fail-closed. Therefore all six unrecorded migrations remain quarantined with no dispatch/apply path until a dedicated per-migration gate is designed, reviewed independently, and explicitly authorized by the owner; it must pin each migration's source SHA, exact pre/post Ledger and schema, and verified encrypted App-only backup/restore before any separate protected approval.

Re-baseline attempt and connector permission blocker (recorded transparently). A same-commit re-baseline was prepared for both gate workflows plus the synchronized contract test tests/contract/paired-preview-migration-governance.test.ts (expectation strings updated to the verified Ledger, Store predicate flipped to submittedBy present, App schema preconditions switched to the recorded post-state, fail-closed refusal guards inserted before any apply step, and the sequential gate named as the only future apply path). The repository refused every write over the current GitHub connection: the multi-file tree push returned 403 "Resource not accessible by integration", and the workflow-path update returned 403 "refusing to allow a GitHub App to create or update workflow … without workflows permission". No partial change landed: both workflows and the contract test remain byte-identical to 8ca3f207. Required unblock, at the owner's choice: grant the connector Workflows: write (and confirm Contents: write) so the prepared re-baseline can be committed and validated by its own contract tests, or apply the prepared changes manually from the specification recorded in the PR #340 report comment of 2026-12-20. Separately, this charter file is too large for a byte-exact full-file rewrite through the current API connection; this section was therefore delivered as an append-ready record to avoid any transcription-risk full-file commit, keeping the document history free of byte-drift commits. The re-baseline content contains expectation strings, precondition predicates and refusal guards only — no new apply scope, no execution.

Consequences for the release path. PR #340 remains OPEN / DRAFT / unmerged. Merging remains blocked by: the App Preview structural drift (six unrecorded migrations and the missing structures listed above); this pending gate re-baseline; unproven Preview deployment, browser acceptance and backup/restore on the final SHA; and the missing independent APPROVED review on the final head. This section authorizes no migration, seed, database write, deployment, secret change or Main merge; a diagnostic failure is not a repair authorization. The commit that appends this section becomes a new documentation-bearing Integration head and requires its own exact-head PR CI and OpenNext validation before any further protected action; no CI result for that new head is claimed at record time.


§29.25 — Correction: exact Run #5 App migration Ledger membership and gate disposition (2026-12-20)
Authority and scope. This section supersedes only the App migration membership, pending-migration list, and single-migration workflow interpretation recorded in §29.24. It does not change the Run #5 conclusion, the zero-write boundary, the reported App schema drift, or the Store Ledger result. The correction is based on the actual Run #5 job log and the canonical Integration migration-directory listing, not on timestamp inference.

Evidence pins.
- Read-only Reconciliation Run #5: run 50532981777, job 155923504293, checked-out source SHA 8ca3f207f4635b3ca78ded9b1c2cb89080c36d3d.
- The job log lists 16 successful App Ledger rows and explicitly emits six "NOT RECORDED AS APPLIED" lines.
- The canonical Integration App migration directory listing at base head 7d8887e3000aff6c5ed28a240544851b8178f788 contains 22 migration directories. The two later-dated migrations below are present in that directory and are also present in the successful App Ledger output.
- Store Ledger: three successful entries, matching the three Store migration directories.
Correct App Preview Ledger — 16 successful entries, sorted by migration name:
1. 20261025081255_init_postgresql_baseline
2. 20261025193000_add_auditlog_idempotency_key
3. 20261112160000_add_selectable_hero_templates
4. 20261114150000_product_model_attributes
5. 20261116120000_industrial_marketplace_identity_core
6. 20261116130000_company_invitations
7. 20261118152000_link_listing_service_rfq
8. 20261119160000_wanted_structural_storage
9. 20261119190000_first_party_geospatial_foundation
10. 20261120113000_location_source_codes
11. 20261120130000_category_attribute_active_policy
12. 20261120150000_buy_request_images
13. 20261122203000_listing_model_name
14. 20261123120000_buy_request_model_name
15. 20261215120000_marketplace_manual_and_configurable_zarinpal
16. 20261215150000_listing_campaign_and_terms_consent

Correct App Preview pending set — exactly six repository migrations not recorded as applied:
1. 20261207130000_sell7_dynamic_attributes_listing_link
2. 20261208190000_monthly_listing_quotas_and_featured_expiry
3. 20261210120000_add_listing_quota_runtime_schema
4. 20261210193000_sell7_b2_upload_grants
5. 20261212120000_add_homepage_layout_settings
6. 20261212130000_add_private_auction_invitations

Store Preview Ledger — all three recorded successfully:
- 0001_init_store_baseline
- 0002_add_audit_outbox
- 0003_purchase_order_submitter

Explicit correction to §29.24.
- The statement that the 16 successful App records run through 20261208190000_monthly_listing_quotas_and_featured_expiry is incorrect: that migration is one of the six NOT RECORDED entries.
- The statement that 20261215120000_marketplace_manual_and_configurable_zarinpal and 20261215150000_listing_campaign_and_terms_consent are pending is incorrect: both appear among the 16 successful Ledger records.
- The correct pending set is the six-entry list above. The total counts (16 successful App records, 22 repository App directories, six unrecorded App migrations, and three successful Store records) remain correct.

Migration-gate decision and correction.
- app-preview-product-model-attributes-migration.yml retains its existing seven-App / three-Store allowlists; all ten entries are already recorded, and the six pending App migrations remain outside the App allowlist. Its history baseline is now pinned to the exact 16-entry App Ledger and three-entry Store Ledger. The Store submittedBy predicate now asserts presence. A separate App post-state SQL file and disposable PostgreSQL fixture test the 16 recorded-state predicates. A fail-closed refusal step is placed immediately after checkout, before backup evidence, credentials, or database access. No pending migration was added to any allowlist.
- app-preview-single-migration.yml is not an authorized route for the six pending migrations. Its two intended targets (20261207130000 and 20261208190000) are both still unrecorded. The workflow first runs prisma migrate resolve --applied for the first target and then prisma migrate deploy without an allowlist quarantine. Simply relaxing its stale inventory checks could allow the deploy step to act on the other five pending migrations. It now refuses immediately after checkout, before credentials, backup, migrate resolve, or migrate deploy.
- app-preview-sequential-single-migration.yml recognizes only six older targets through 20261120150000_buy_request_images; it does not recognize any of the six pending December migrations. No currently existing workflow is an authorized apply path for these six. A dedicated one-migration-at-a-time gate must be designed, independently reviewed, and explicitly authorized before any future apply.
- The earlier proposed Migration Gate specification is rejected wherever it lists the wrong 16-entry App Ledger or routes these six pending migrations to the existing sequential workflow. Do not copy its incorrect migration list or its apply-path statement.

Implementation record — commit 403820782171b203f9ccaca1b8950753a2d16c70 (parent 7d8887e3000aff6c5ed28a240544851b8178f788).
- Six files changed atomically: the paired migration workflow, the legacy single-migration workflow, the paired governance contract test, the disposable PostgreSQL pre/post-state test script, and the new App post-state SQL plus fixture.
- The historical pre-apply SQL and fixture remain unchanged.
- The paired workflow's refusal is before backup verification, credentials, and database access. The single workflow's refusal is before credentials, backup, migrate resolve, and migrate deploy.
- The push-triggered single-migration workflow run 50542116114 was SKIPPED at its job gate; no migration workflow_dispatch was issued.
- No database connection, migration, migrate resolve, db push, seed, DDL/DML, backup, deployment, secret change, Production action, Main update, or merge was performed by this implementation.

Exact-head validation on 403820782171b203f9ccaca1b8950753a2d16c70 at record time:
- Push CI run 50542116165 and PR CI run 50542123270 were still in progress; phase-tests, audit-transaction, TLS proof, Workerd no-database smoke, and Cloudflare compatibility report-only had succeeded. Docker build and verify were still running.
- OpenNext PR run 50542123291 was still in progress.
- B2 Archive run 50542123309 passed workflow YAML / embedded Bash static validation only; its protected Preview identity and real archive jobs were SKIPPED. This is not backup/restore evidence.
- The Preview read-only paired diagnostics and Legacy archive inventory jobs in both CI runs were SKIPPED and are not passes.

Release status. PR #340 remains OPEN / DRAFT / unmerged. This gate reconciliation does not authorize Preview deployment, backup/restore execution, migration, independent-review substitution, Ready-for-Review conversion, Main synchronization, or merge. Those remain separate OPS-001 gates and approvals.


## 14.3 — Paired Preview Backup / Restore Gate — Run #50629818034 — 2026-12-20

**نتیجه: PASS برای پشتیبان‌گیری جفتی و اثبات بازیابی دو دیتابیس Preview؛ این نتیجه مجوز Migration یا انتشار Production نیست.**

- مخزن: `HEAVIXIR/z-ai-2`
- شاخه: `integration/preview-readiness-workerd-2026-11-15`
- SHA اجرا: `c1c32353f7c944ed2e291db54bcdc8134e1b5a28`
- Workflow: `HEAVIX Preview paired encrypted B2 backup`
- Run: [#50629818034](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50629818034), شمارهٔ اجرا 49، رویداد `workflow_dispatch`
- زمان اجرا: 2026-12-20 13:14:11Z تا 13:16:57Z (حدود ۲ دقیقه و ۴۶ ثانیه)
- Job: `paired-backup`، نتیجهٔ نهایی `success`.

### شواهد گام‌به‌گام

تمام مراحل عملیاتی 1 تا 12 موفق شدند: راه‌اندازی job و container، checkout دقیق commit، کنترل branch/SHA و تأیید صریح Preview، نصب Age و AWS CLI، اعتبارسنجی مقادیر محافظت‌شده، بررسی هویت Preview/TLS/read-only session mode، dump هر دو دیتابیس، رمزگذاری و ساخت manifest، بارگذاری encrypted objects در Backblaze B2 و read-back، بررسی checksum، رمزگشایی و restore هر دو دیتابیس در PostgreSQL موقت، کنترل ماندگاری شواهد restore و بارگذاری evidence.

Artifact ثبت‌شده در GitHub Actions:
- نام: `heavix-preview-paired-backup-evidence`
- شناسه: `17367706352`
- حجم: 481 بایت
- زمان ایجاد: 2026-12-20T13:16:53Z
- وضعیت: موجود و منقضی‌نشده در زمان بررسی.

**محدودیت شواهد:** فهرست Artifact و metadata آن تأیید شد؛ محتوای ZIP به‌صورت مستقل دانلود/بازبینی نشده است. بنابراین در این سند هیچ تعداد ردیف، نام object، اندازهٔ dump یا جزئیات manifest که از محتوای Artifact قابل اثبات باشد ادعا نمی‌شود.

### مراحل عمداً اجرا‌نشده

مراحل 13 تا 19 با وضعیت `skipped` پایان یافتند: setup ابزار Bun، RBAC seed، upload شواهد RBAC، migrationهای `Listing.modelName` و `BuyRequest.modelName`، upload شواهد migration و seed کاتالوگ جهانی برندها و upload شواهد آن. این مراحل PASS محسوب نمی‌شوند و هیچ ادعایی مبنی بر اجرای migration یا seed از این Run وجود ندارد.

### اثر و محدودهٔ ایمنی

- اثبات موفق این Run فقط مربوط به دو دیتابیس **Preview** و چرخهٔ backup → encrypted B2 upload/read-back → decrypt/checksum → restore آزمایشی در PostgreSQL موقت است.
- این Run اثبات backup/restore دیتابیس‌های Production نیست.
- این Run به‌تنهایی مجوز اجرای migration، seed، نوشتن در دیتابیس Preview/Production، تغییر Secret، تغییر DNS، deploy عمومی یا ادغام PR به Main نیست.
- هیچ‌یک از مراحل اختیاری migration/seed اجرا نشدند؛ هیچ تغییر Production در این Run گزارش نشده است.

### تصمیم و گام‌های بعدی

1. این Run به‌عنوان **Paired Preview Backup & Disposable Restore Gate = PASS** ثبت می‌شود.
2. artifact و run log برای نگهداری شواهد حفظ شوند؛ در صورت نیاز به ممیزی محتوا، ZIP با مسیر امن و بدون افشای secrets دریافت و manifest بررسی شود.
3. طبق ترتیب اجرایی checkpoint مورخ 2026-12-20، کار فعال بعدی همچنان تکمیل و تثبیت **Replacement One-Migration Migration Gate** و تست‌های قراردادی executable آن است؛ سپس CI/OpenNext روی SHA نهایی، بازبینی مستقل و دروازهٔ Preview انجام شود.
4. اجرای migrationهای Preview فقط پس از اثبات TLS verify-full، session read-only برای تشخیص، مجوز جداگانهٔ عملیات نوشتن، backup تازه و تأیید مستقل مجاز است؛ هر migration جداگانه و با توقف پس از هر مورد.
5. PR #340 همچنان مسیر انتقال Integration به Main است و این Run به‌تنهایی آن را آمادهٔ ادغام نمی‌کند.

منبع شواهد: [GitHub Actions Run #50629818034](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50629818034) و [Artifact metadata](https://api.github.com/repos/HEAVIXIR/z-ai-2/actions/artifacts/17367706352).


## 14.4 — Migration Gate v2 follow-up review — 2026-12-20

### Clarification: paired backup does not satisfy the stricter App-only gate contract

Run #50629818034 is valid evidence for the paired App Preview + Store Preview backup/restore path. It is **not** accepted as the backup prerequisite for Migration Gate v2 in PR #744. The latter requires a separate workflow named `HEAVIX App Preview encrypted backup`, App-only scope, an exact-source-SHA B2 ciphertext object, read-back, and an offline-signed disposable PostgreSQL 17 restore attestation. The paired run's artifact is named `heavix-preview-paired-backup-evidence`, not `heavix-app-preview-b2-restore-attestation`; the two contracts must not be conflated.

### PR #744 CI failure — exact root cause and patch

- PR: [#744](https://github.com/HEAVIXIR/z-ai-2/pull/744), base canonical Integration.
- Failing CI run: [#50613361357](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50613361357), exact head before correction `d4a58b92a3d3bce086d6e96706678ce113a6da9b`.
- Job `verify`: 3,449 tests passed, one failed in `tests/contract/app-preview-migration-gate-v2-workflow.test.ts`.
- Exact failure: assertion expected a local YAML `name: Restore encrypted App Preview archive into disposable PostgreSQL 17` step, but the gate is designed to verify that this is a named job in the separate backup workflow via the GitHub Actions API. The assertion was corrected to check the exact remote job-name predicate.
- Additional deterministic configuration defect found by source review: the workflow pins the actual PostgreSQL database name as `postgres`, but the shell runner required `heavix-app-preview`. The runner now checks `postgres`; provider/project name, database OID and PostgreSQL system identifier remain independently pinned, preserving target identity.

Corrective commits on PR #744:
- `2ac847a38f84b1b5d3b49fc341231e654e5c42e4` — fix the remote restore-job contract assertion and add a DB-name consistency assertion.
- `7ea7a1fedd68d92dfd64537f9d25096301f70e18` — align the runner database-name check with the workflow's `postgres` setting.

Exact-head CI triggered for `7ea7a1fedd68d92dfd64537f9d25096301f70e18`:
- Run [#50630691715](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630691715) — in progress at the time of this update; no PASS claim until completion.
- Run [#50630689778](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630689778) — in progress at the time of this update.
- Preview diagnostics and legacy archive inventory in those runs are `skipped`, not PASS.

### Current active blockers

1. The dedicated App-only encrypted B2 backup workflow and signed restore attestation are still not implemented. Paired Run #50629818034 cannot be substituted.
2. The exact-head CI for PR #744 must finish green; the previous failure was a single test assertion, but the corrected head is not yet validated.
3. The shell runner now aligns the database-name pin, but the workflow/runner contract still requires a full exact-head review before any dispatch.
4. No migration or database write is authorized or performed by these code changes. PR #744 remains draft/open until backup implementation, tests, permissions, independent review and Preview gate are complete.

Next order: finish the PR #744 contract corrections and exact-head CI; implement the separate App-only B2 backup/restore evidence workflow using least-privilege export and keys; then validate the migration gate's fail-closed negative cases. Only after independent review and a separate explicit authorization may one Preview migration operation be dispatched at a time.


### Inventory cross-check — 2026-12-20

A read-only GitHub contents check on canonical Integration found 27 workflow files. The relevant existing files include `prisma-preview-backup-to-b2.yml` (paired App + Store workflow) and migration diagnostics/legacy migration workflows; there is no dedicated `HEAVIX App Preview encrypted backup` workflow in the Integration workflow directory. This independently confirms the App-only backup prerequisite in PR #744 is still missing.

The PR #744 source branch migration inventory contains exactly 22 migration **directories** (the API listing contains 24 entries including the non-directory `README.md` and `migration_lock.toml`); this matches the validator's expected 22-folder inventory. This is a source-tree inventory check only, not a live database ledger check.

At this checkpoint, corrected PR #744 head `7ea7a1fedd68d92dfd64537f9d25096301f70e18` CI Run #50630691715 remained `in_progress`; no green result is asserted.


## 14.5 — Age cryptographic mode correction and Integration fix — 2026-12-20

### Forensic finding from Run #50629818034 logs

The paired Preview backup job did complete successfully, including keypair match, encryption, B2 read-back, decrypt and disposable restore. However, the job log proves it installed Ubuntu 26.04's unpinned package `age 1.2.1-1build1` from the `resolute` repository. The log shows `AGE_KEYPAIR_MATCH` passed, but the workflow never checked the recipient prefix or asserted a PQ self-test.

Official Age release notes state native PQ recipient support starts at v1.3.0; v1.4.0 defaults to post-quantum keys. Therefore Run #50629818034 is a successful encrypted backup/restore proof, **but it is not evidence of post-quantum encryption**. Since the installed v1.2.1 client lacks native PQ support, the run's configured keypair must be treated as legacy/non-PQ for this execution unless a separately installed compatible plugin is proven (none is installed by this workflow). Do not label this backup PQ-protected. The exact secret prefix was not read or exposed.

### Corrective PR #747

A one-file corrective PR was created against canonical Integration:
- PR: [#747 — pin Age v1.4.0 and enforce PQ encryption](https://github.com/HEAVIXIR/z-ai-2/pull/747)
- Base: `integration/preview-readiness-workerd-2026-11-15`
- Head SHA: `021fad5bdcc7fa037970aa18cb0c16d34e00a17d`
- Changed file: `.github/workflows/prisma-preview-backup-to-b2.yml` only.
- It downloads the official Age v1.4.0 Linux amd64 release, verifies the published SHA-256, asserts both binary versions, generates a disposable PQ key, asserts the `age1pq1` recipient prefix, encrypts/decrypts a self-test payload and compares exact bytes.
- All existing backup, B2, restore and optional-operation logic remains unchanged.
- No workflow was dispatched; no database, secret, migration, seed, deploy or Production action was performed by this PR.

The earlier PR #746 change was merged only into the legacy security branch, not canonical Integration. PR #747 is the required port to the active development branch. It must pass exact-head CI and review before merge. After merge, a fresh paired Preview backup must be rerun to establish PQ encryption evidence; the older Run #50629818034 remains a valid legacy encrypted restore proof, not a PQ proof.

Official release evidence: [Age v1.4.0 / v1.3.0 release notes](https://github.com/FiloSottile/age/releases).


### PR #747 — enforce configured PQ keypair, not only PQ-capable binaries

A second review found that a PQ-capable Age binary and a disposable PQ self-test alone would still permit a legacy configured recipient. PR #747 was strengthened to fail closed unless the **actual protected environment values** are PQ:
- `AGE_RECIPIENT` must begin with `age1pq1`.
- The supplied identity file must contain an `AGE-SECRET-KEY-PQ-1` identity.
- The derived recipient must still exactly match `AGE_RECIPIENT`.
- A new contract test `tests/contract/prisma-preview-backup-pq-workflow.test.ts` asserts the official v1.4.0 checksum/version, disposable PQ self-test, and configured recipient/identity prefixes.

Latest PR #747 head after these additions: `105d53205a9ccc5d2eae0ddf1c32ecf1d9611be3`. CI runs [#50630956128](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630956128) (pull_request) and [#50630952547](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630952547) (push) were pending at the time of this update. No backup was rerun and no database operation was dispatched.


### Key rotation and historical backup recovery constraint

Because Run #50629818034 used Age v1.2.1, its encrypted B2 objects must be treated as encrypted to the legacy keypair configured for that run. Before replacing `AGE_IDENTITY` / `AGE_RECIPIENT` with the PQ pair in the protected `preview-backup` environment, retain the old identity in secure offline custody for recovery of historical paired backups. Never paste either identity into chat or commit it. The PQ-enforcing workflow is expected to reject the old keypair; after secret rotation, rerun a fresh paired backup and independently verify that the artifact was created with the PQ recipient. No secret rotation has been performed by this assistant.


## 14.6 — CI recheck and PR #744 contract-test correction — 2026-12-20

### PR #747 exact-head CI

Both CI executions for PR #747 head `105d53205a9ccc5d2eae0ddf1c32ecf1d9611be3` have now completed successfully:
- [Pull-request CI #50630956128](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630956128): success.
- [Push CI #50630952547](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630952547): success.

This validates the code/test change for pinned Age v1.4.0, checksum verification, native PQ self-test, and fail-closed validation of the configured PQ recipient and identity prefixes. It does **not** prove that the protected environment currently contains PQ credentials, because CI does not read or expose those production-like secrets; nor does it prove a real backup has been rerun. No secret rotation or backup dispatch has occurred.

### PR #744 exact-head CI failure diagnosis and correction

The exact-head run [#50630691715](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630691715) completed with one failing contract assertion: 3,449 tests passed and 1 failed. The failure was in `tests/contract/app-preview-migration-gate-v2-workflow.test.ts`: the test incorrectly expected the restore job label `Restore encrypted App Preview archive into disposable PostgreSQL 17` to appear as a local job/step in the migration-gate YAML. That label belongs to the separate backup workflow, and the gate correctly checks it remotely through the GitHub Actions API predicate `.name == "Restore encrypted App Preview archive into disposable PostgreSQL 17"`.

The stale local-YAML assertion was removed and replaced with an explanatory comment; the remote Actions API predicate remains required. Patch commit on PR #744 branch: `0c685feb0a421a35ea3102a0bf347fabc8c67ed8`. A new exact-head CI run must complete before this PR can be evaluated again. Other major jobs in the failed run (TLS proof, phase tests, Workerd smoke, Docker build, and the rest of the verify job) passed; only the contract/unit test step failed.

### Safety and remaining blockers

PR #744 remains Draft and must not be dispatched or merged until the dedicated App-only encrypted B2 backup workflow, signed disposable-restore attestation, correct protected environment prerequisites, independent review, and green exact-head CI all exist. Paired App+Store backup Run #50629818034 is not a substitute. No Preview migration, database write, seed, secret change, Worker deployment, or Production action was performed.


## 14.7 — PR #747 merged to canonical Integration — 2026-12-20

PR [#747](https://github.com/HEAVIXIR/z-ai-2/pull/747) was squash-merged after both exact-head CI workflows passed:
- Pull-request CI [#50630956128](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630956128): success.
- Push CI [#50630952547](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630952547): success.
- Merge commit: `0f828d3396976f00460063883563c9e4cb1f56aa`.

The canonical Integration paired Preview backup workflow now pins official Age v1.4.0 with SHA-256 verification, checks both binary versions, runs a disposable native-PQ encrypt/decrypt self-test, and rejects non-PQ configured recipient/identity prefixes before protected Preview operations. This is code merged only; no backup workflow was dispatched and no secret values were read or changed.

### Required owner-side key custody before next backup

Preserve the legacy Age identity used for historical Run #50629818034 encrypted B2 objects in secure offline custody. Only after that recovery copy is safely retained should the protected `preview-backup` environment's `AGE_IDENTITY` and `AGE_RECIPIENT` be replaced with a matching PQ keypair. Never paste key material into ChatGPT or commit it. The next paired backup is expected to fail closed until the protected secrets are a valid matching PQ pair. After owner-side rotation, run a fresh paired Preview backup and inspect the job log/artifact evidence for Age v1.4.0 and PQ recipient enforcement.

PR #744 remains Draft. Its latest patch commit `0c685feb0a421a35ea3102a0bf347fabc8c67ed8` is under exact-head CI Run [#50632051946](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50632051946), still in progress at the time of this update. The dedicated App-only B2 backup workflow and signed restore attestation remain unimplemented; no migration is authorized or dispatched.


## 14.8 — PR #744 exact-head CI completed — 2026-12-20

The corrected PR #744 head `0c685feb0a421a35ea3102a0bf347fabc8c67ed8` completed Actions Run [#50632051946](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50632051946). All seven substantive jobs passed: audit-transaction, docker-build-proof, tls-proof, verify, Cloudflare compatibility (report-only), phase-tests, and Workerd runtime smoke. The two Preview/legacy archive diagnostic jobs were intentionally `skipped`; they are not PASS evidence and no live migration/backup was performed.

The stale remote-job local-YAML assertion fix is validated by this exact-head CI. PR #744 remains Draft/open and must not be dispatched or merged until the dedicated App-only B2 backup workflow, real signed offline restore attestation, and independent review are complete. The successful CI run is a code/contract validation only.

### Review checkpoint before implementing App-only backup

The current Migration Gate v2 verifies a backup run by exact workflow name, source SHA, branch, event, successful read-back/restore job names, signed manifest/attestation, six-hour freshness and B2 ciphertext SHA. The backup implementation is still absent. The protected migration job is separate from the backup-verification job and is scoped to `MAIN_PREVIEW_DATABASE_URL` only. No Store or Production credentials are supplied. Do not treat the typed `owner_authorization` input as authorization; protected environment reviewers remain authoritative.

No Preview migration, database write, seed, secret rotation, deploy, or Production action occurred in Run #50632051946.


## 14.9 — Offline attestation transport review and required workflow permission — 2026-12-20

A security review of the now-green PR #744 gate found an implementation/design mismatch that must be corrected before any migration dispatch: the design requires the Age private identity and minisign signing key to remain offline, but the current gate downloads a GitHub Actions artifact and requires an in-workflow job named `Restore encrypted App Preview archive into disposable PostgreSQL 17`. A genuinely offline restore cannot produce that in-workflow job or artifact without moving the private key online.

The corrected transport contract is recorded in PR #744's `docs/ops/APP-PREVIEW-B2-BACKUP-RESTORE-LEAST-PRIVILEGE.md` (commit `11ec9cf865e4b2884e68372e03f172de8bf07632`): keep manifest, signed offline restore attestation, and minisign signature under immutable B2 prefix `heavix-migration-backups/app-preview/runs/<backup_run_id>/`; upload the attestation pair from the offline operator using a separate prefix-scoped write-only B2 key; let Migration Gate retrieve them using its existing B2 read-only key. The backup Actions run should prove exact-SHA export/upload and B2 ciphertext read-back, not claim an offline restore job ran inside GitHub.
An initial workflow-file write attempt was rejected by the connector. A subsequent write to `.github/workflows/app-preview-migration-gate-v2.yml` on the PR #744 branch succeeded, as did the paired contract-test and operations-document updates. The connected primary HEAVIXIR account reports repository `admin` permission. Therefore the earlier suspected `Workflows: write` blocker is no longer current; no owner-side permission change is required based on the successful write. The workflow now reads the manifest and offline-signed restore attestation from the run-scoped B2 prefix and no longer expects a GitHub Actions restore artifact/job. This change remains under exact-head CI and does not authorize dispatch or migration.

PR #744 remains Draft/open. Its seven substantive CI jobs passed in Run #50632051946, but the B2 offline-attestation transport mismatch and absent App-only backup workflow remain blockers. No database migration or write was performed.

## 14.10 — Workflow evidence reconciliation and offline-gate correction — 2026-12-20

### Paired Preview backup Run #50629818034 — exact conclusion
The paired App + Store Preview backup job completed successfully:
- Both database dumps were created and encrypted.
- Encrypted objects were uploaded to B2 and read back.
- Decryption/checksum validation succeeded.
- Both archives restored into disposable PostgreSQL 17 databases.
- Restore smoke check reported 130 Main/App tables and 36 Store tables.
- Artifact: `heavix-preview-paired-backup-evidence`.

However, its own log shows Ubuntu package `age 1.2.1-1build1` was installed. That release predates native Age PQ support. The run is therefore **PASS for legacy paired encrypted backup + disposable restore only**, not PQ protection and not the App-only signed-offline-restore contract. Optional RBAC seed, App Preview migrations and global brand seed steps were all `skipped`; no live migration or seed is inferred.

### PQ implementation and latest B2 workflow check

- PR [#747](https://github.com/HEAVIXIR/z-ai-2/pull/747) was merged to canonical Integration at `0f828d3396976f00460063883563c9e4cb1f56aa`.
- The paired backup workflow now pins Age v1.4.0, verifies its release checksum, runs a disposable native-PQ encrypt/decrypt self-test, and rejects non-PQ configured recipient/identity prefixes.
- Exact-head CI for PR #747 passed: [#50630956128](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630956128) and [#50630952547](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50630952547).
- No fresh paired backup after owner-controlled secret rotation has been confirmed. Secret values remain unread and unchanged by the assistant. Preserve the old identity offline before any owner-side rotation.
- B2 Archive workflow run [#50633384665](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50633384665) passed YAML/Bash validation, Age v1.3.2 static encryption/decryption/tamper tests and synthetic manifest/checksum checks. The Preview identity/archive-readiness and actual database/Git-history archive jobs were `skipped`; this is not a real archive or backup.

### PR #744 — corrected offline attestation transport

PR [#744](https://github.com/HEAVIXIR/z-ai-2/pull/744) remains Draft/open and unmerged. Its workflow and contract-test changes are on branch `fix/app-preview-migration-gate-v2-2026-12-20`:
- Workflow implementation commit: `f45c48473fbefbe8eeab7f05c5e607dc4a18b497`.
- Initial contract-test update: `116ab1dd4622acf27dfe807b2167750b48ddb7ee`.
- Initial offline transport implementation: `19a109f94634b0e75b24376aef71f7d5b656135b`.
- Final contract correction/current PR head: `1f264698751453f09548f967ac0f874cd985c24a`.

The intended gate retrieves `manifest.json`, `restore-attestation.json`, and the minisign signature from `heavix-migration-backups/app-preview/runs/<backup_run_id>/` using the protected B2 read-only key. It checks exact source SHA, App Preview identity, signature, manifest hash, migration/operation binding, backup object hash/length, freshness and B2 ciphertext read-back. The gate no longer relies on a GitHub Actions restore artifact; Age and minisign private keys remain offline.

The two failed exact-head runs and their test-only root cause are recorded in §14.11. The final exact-head push and pull-request reruns on commit `1f264698...` passed. PR #744 is still Draft because the real App-only backup, independent offline restore, and remaining hard gates are not complete.

### Remaining App-only backup implementation gap

The canonical Integration branch now contains the complete App + Store schema inventory and its contract test. This branch proposes the App-only typed allowlist and a full disposable PostgreSQL 17 export/restore proof. The allowlist is not connected to a live export endpoint, and the proof is not a B2 backup or Age PQ recovery.

Required next order:
1. Review and merge this Integration-targeted manifest/proof change only after its exact-head CI is green.
2. Implement the internal App Preview-only export endpoint with a complete schema allowlist, bounded RepeatableRead/keyset paging, strict authorization, source-SHA/database identity binding, and a least-privilege read-only access path. Do not pass an unrestricted Prisma credential into the backup job.
3. Implement the dedicated App-only encrypted B2 workflow using the pinned Age PQ v1.4.0 binary, a validated PQ recipient, and only the B2 write-only key; verify exact-SHA B2 ciphertext read-back.
4. Perform restore outside GitHub Actions into a disposable PostgreSQL 17 instance using the offline identity; verify row counts, digests, constraints, indexes and migration ledger; sign the attestation offline and upload it with a separate prefix-scoped write-only key.
5. Execute the still-skipped read-only paired Preview diagnostics and legacy archive inventory. Only after these and the independent restore are verified may PR #744's gate be considered for approval.

No App Preview migration, seed, live database write, secret rotation, Worker deployment, Production action, or Main update was performed in these workflow checks.


## §14.11 — App Preview migration-gate CI failures and correction — 2026-12-20

Two runs on PR #744's original head `19a109f94634b0e75b24376aef71f7d5b656135b` failed:
- [#50634364614](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50634364614) — push.
- [#50634368062](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50634368062) — pull_request.

Both failures were the same stale contract-test assertion, not a backup, database, migration, B2 transfer, or restore failure. The test expected the obsolete job label `Verify fresh encrypted App-only B2 backup and independent restore`; the workflow actually declared `Verify fresh encrypted App-only B2 backup and offline restore attestation`. The final PR #744 correction at `1f264698751453f09548f967ac0f874cd985c24a` aligned the job-label assertion and the nested restore-attestation field path. Intermediate runs #50635746540 and #50635752590 on commit `7a1534c8...` were cancelled by the subsequent commit and are not failed runs.

Exact-head reruns passed:
- [#50636276192](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50636276192) — push, SUCCESS; 313 test files / 3,450 tests passed.
- [#50636284356](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50636284356) — pull_request, SUCCESS; 314 test files / 3,453 tests passed.

The PR #744 branch remains Draft/open and unmerged. These results validate its workflow contract tests only; they do not prove a real backup or independent offline restore.

## §14.12 — App + Store logical-export schema inventory — 2026-12-20

The inventory and contract test were merged to Integration through PR #752. Source schema inventory:
- App: 132 Prisma models; schema source is pinned by the inventory document.
- Store: 34 Prisma models; schema source is pinned separately.
- Contract test: `tests/contract/app-store-logical-export-inventory.test.ts` checks exact model and scalar-field coverage against both schemas.
- Relational scan: 156 explicit App FK relations and 34 Store FK relations; no cross-model dependency cycles were detected. App self-references are `Brand.parentBrandId` and `Category.parentId`; Store has `Category.parentId`. App `Setting` uses `key` rather than the standard `id` primary key and is excluded from the proposed App export.
- CI [#50639327282](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50639327282) completed successfully for all executed jobs; the two read-only diagnostics remained Skipped.

This is schema-only inventory and contract evidence. It does not inspect or export live customer rows and does not by itself prove a restore.

## §14.13 — Proposed typed App Preview logical-export manifest — 2026-12-20

The proposed static manifest in `src/lib/backup/app-preview-export-manifest.ts` covers 123 App models. It explicitly excludes 9 whole models and 5 sensitive payment/merchant fields. `User.passwordHash` remains included as restricted recovery data and must only exist inside the authenticated, encrypted backup path.

Each allowed field records Prisma type, scalar-list status, required status, and `@updatedAt` status. The manifest also records a deterministic FK-safe import order and the optional self-reference fields. The contract test compares these values against `prisma/schema.prisma` and rejects missing/extra models or fields, invalid exclusions, dependency-order errors, and self-reference drift.

The manifest is static and proposed. It is not wired to an App Preview export endpoint and is not an authorization boundary by itself.

## §14.14 — Full disposable App export/restore proof — 2026-12-20

The full manifest proof completed successfully in [CI run #50639474823](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50639474823), validation head `a0d71c529180a818ab61144de7e3e3e615447c7a`. All executed jobs passed; the read-only paired Preview diagnostics and legacy archive inventory remained Skipped.

The proof traversed all 123 manifest models through a findMany-only source facade, used RepeatableRead and deterministic ID keyset pagination, serialized Prisma scalar types, performed an in-memory AES-256-GCM authenticated round-trip and tamper rejection, restored into a local disposable PostgreSQL 17 target, and compared the restored rows against the source snapshot. It exercised restricted password-hash retention, payment-field exclusions, BigInt/DateTime serialization, Brand/Category self-reference restoration, and exact `@updatedAt` timestamp preservation in the second pass. Typecheck, Lint, security tests, integration/contract/unit tests, E2E, migration proofs, build and browser smoke steps passed.

This is a disposable CI logical-export proof only. It does not use Age PQ, upload to B2, access Preview/Production rows, or prove an independent offline restore with the owner's private identity.

## §14.15 — Remaining hard gates before backup approval

1. Implement and review the authenticated App Preview-only export endpoint and its least-privilege read-only database access.
2. Run the dedicated App-only Age PQ v1.4.0 + B2 backup workflow, including exact source identity/SHA checks and ciphertext read-back.
3. Restore independently, outside GitHub Actions, into disposable PostgreSQL 17 using the offline PQ identity; verify schema, row counts, constraints, indexes and migration ledger; produce and sign the offline attestation.
4. Complete the two currently skipped read-only diagnostic jobs and reconcile the legacy archive inventory.
5. Keep all migration, seed, secret, Worker deployment, Main and Production actions blocked until the above evidence is independently reviewed and separately authorized.

## §14.16 — Paired Preview B2 run evidence and compatibility boundary — 2026-12-20

The separate paired workflow `.github/workflows/prisma-preview-backup-to-b2.yml` completed [run #50629818034 (run 49)](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50629818034) successfully on commit `c1c32353f7c944ed2e291db54bcdc8134e1b5a28`. It is important to record what this success proves and what it does not:

- It connected to App Preview and Store Preview, created paired `pg_dump` archives, encrypted and uploaded `main.dump.age`, `store.dump.age`, `manifest.txt.age`, and `ENCRYPTED_SHA256SUMS` to the `preview/paired/...` B2 prefix, then read the ciphertext back and checked hashes.
- It decrypted on the GitHub Actions runner using the `AGE_IDENTITY` secret and restored into disposable PostgreSQL 17 containers. The reported restore smoke counts were Main: 130 tables; Store: 36 tables.
- Optional RBAC seed, additive Preview migrations, and global brand-catalog seed steps were skipped. No Production operation or Worker deployment occurred.
- At that immutable run commit, Age was installed using unpinned `apt-get install age awscli`; the run did not log or attest the exact Age version. Therefore it is not evidence that the PQ identity format was processed by a pinned PQ-capable binary.
- The run log explicitly states that Prisma database credentials remain full-access; read-only behavior was set at the session level, not enforced by a dedicated database role. The runner also received the private `AGE_IDENTITY` secret, so decryption was not offline.

This run proves a paired encrypted B2 upload/read-back and an in-run disposable restore. It does **not** prove offline-key custody, a database-enforced read-only credential, an App-only export, or an independent offline restore. It must not be used to approve the App-only recovery gate.

Two separate workflow contracts must not be conflated:
1. `.github/workflows/b2-archive.yml` is the archive foundation described by the encryption and Prisma access-model decisions. Its `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` code-level gate remains fail-closed; it uses a public Age recipient and keeps the private identity offline.
2. `.github/workflows/prisma-preview-backup-to-b2.yml` is the paired Preview workflow described above. Its current source pins Age v1.4.0, but it still passes `AGE_IDENTITY` to Actions and uses full-access database URLs. The successful run #49 used an earlier unpinned install.

PR #744's App-only migration gate expects a different workflow contract: workflow name `HEAVIX App Preview encrypted backup`, B2 prefix `heavix-migration-backups/app-preview/runs/<backup_run_id>/`, and `manifest.json`, `restore-attestation.json`, plus a minisign signature. No dedicated App-only backup workflow with that contract exists on Integration yet. The paired `preview/paired/...` objects and in-run restore from run #49 do not satisfy it.

Until the dedicated App-only endpoint/workflow and offline restore attestation exist, do not treat the paired workflow as canonical recovery evidence. Keep the `b2-archive.yml` hard gate closed and do not dispatch the paired workflow for migration approval.


## 16. دفتر اجرای جاری — 2026-12-20 (نسخهٔ 2.7)

این بخش ادامهٔ مستقیم دفتر اجرایی است و بر snapshotهای تاریخی قبلی اولویت دارد. تمام وضعیت‌ها باید پیش از اقدام بعدی با GitHub زنده تطبیق داده شوند.

### 16.1 اصل حاکم بر ادامهٔ کار
- تمام کارهای توسعه، اصلاح، مستندسازی و هماهنگی در راستای هدف محصولی HEAVIX و سیاست‌های همین سند انجام می‌شوند؛ هیچ شاخهٔ موازی یا مسیر عملیاتی خارج از Integration ایجاد نمی‌شود مگر ضرورت فنی مستند.
- **هر تصمیم مهم باید هم‌زمان در دو محل ثبت شود:** (الف) کامنت Conversation در PR/Issue مرتبط GitHub، (ب) همین سند OPS-001 در بخش تاریخچه/دفتر اجرا. اگر هنوز PR مرتبطی وجود ندارد، ابتدا Issue قابل‌ردیابی ساخته شود.
- هیچ گام صرفاً با گزارش چت بسته نمی‌شود؛ SHA، فایل/کامنت، Run ID، وضعیت job و شواهد لازم ثبت شوند.
- کارهای مستقل را می‌توان موازی اجرا کرد، اما هر write روی یک فایل/شاخه باید ترتیبی باشد؛ هیچ دو عملیات نوشتنی هم‌زمان روی یک فایل انجام نشود.
- اجرای عملیات حساس دیتابیس، Secret، B2، Preview deploy و Production همچنان تابع Gateها و مجوزهای جداگانهٔ همین سند است.

### 16.2 وضعیت واقعی CI پس از ادغام PR #756
- PR #756 با موضوع Migration Gate v2 ادغام شده است؛ commit ادغام‌شده/Integration head گزارش‌شده در ممیزی: `63a42350b56cd497fc71217263424f3c5a3a289e`.
- Run اصلی: [50666643402](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50666643402).
- Jobهای موفق: `verify`، `docker-build-proof`، `Workerd runtime smoke (no database)`، `phase-tests`، `audit-transaction`، `tls-proof` و `Cloudflare compatibility (report-only)`.
- در `verify` مراحل disposable PostgreSQL، Prisma generation/typecheck، encrypted export/restore rehearsal، lint، تست‌های قراردادی/واحد، E2E smoke، migration proof روی دیتابیس‌های disposable و Production build موفق گزارش شدند.
- دو Job باقیمانده **SKIPPED** بودند: `Preview read-only paired migration diagnostics` و `Legacy archive inventory (read-only)`. این دو PASS نیستند و این Run پذیرش کامل Preview یا بستن همهٔ Gateهای Integration را ثابت نمی‌کند.
- Run مستقل OpenNext: [50666643471](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50666643471)، Job `OpenNext real-route smoke (no DB credentials)` موفق شد.
- این شواهد صرفاً CI و تست‌های ایزوله را اثبات می‌کنند؛ به‌معنی اجرای Migration/Seed روی Preview واقعی، Preview deploy، یا Production readiness نیستند.

### 16.3 PR #755 — App Preview OIDC export / backup
- وضعیت snapshot در 2026-12-20: باز، غیر Draft، mergeable؛ base branch همان Integration canonical؛ head branch `feature/app-preview-export-endpoint-final-2026-12-20`.
- Base SHA ثبت‌شده در PR: `f784374db48bd189d4e95a6ca17cd9f8dc772c35`; Head SHA: `85f6eb26e9dc872c3550e032e504c8623dcc4514`. Base از Integration پس از ادغام #756 قدیمی‌تر است؛ PR باید با Integration جاری همگام و سپس CI کامل روی head جدید اجرا شود.
- کامنت بازبینی امنیتی در Conversation ثبت شد: [comment 7892655608](https://github.com/HEAVIXIR/z-ai-2/pull/755#issuecomment-7892655608).
- موانع ثبت‌شده و حل‌نشده:
  1. Replay prevention پایدار و اتمیک برای OIDC؛ جلوگیری صرف از run_attempt مجدد کافی نیست. Cloudflare KV به‌تنهایی تضمین atomic compare-and-set لازم را نمی‌دهد.
  2. اثبات مجوز واقعی App Preview role برای `pg_control_system()` بدون اعطای دسترسی گسترده؛ راهکار جایگزین محدود و قابل اثبات ترجیح دارد.
  3. deadline و cancellation واقعی برای قطع اتصال کلاینت و خاتمهٔ تراکنش RepeatableRead/stream؛ تست cancellation و timeout لازم است.
  4. بازبینی دوبارهٔ diff، conversation، inline threads، reviews و CI روی base/head جدید؛ ادغام صرفاً با CI سبز مجاز نیست.
- موانع enablement جدا از merge نیز پابرجاست: Worker bindings/flags و GitHub environments محافظت‌شده، offline restore مستقل و signed minisign attestation باید طبق چک‌لیست PR اثبات شوند.
- **تا بسته‌شدن این Gateها endpoint غیرفعال می‌ماند.** هیچ dispatch، live export، B2 upload، secret transfer/change، Worker deploy، migration، seed، Store DB یا Production operation مجاز/انجام‌شده نیست.

### 16.4 اقدام‌های بعدی با ترتیب و امکان موازی‌سازی
1. همگام‌سازی PR #755 با Integration جاری؛ بازبینی همهٔ کامنت‌ها و Reviewها پیش از هر merge، سپس اجرای تست‌های هدفمند و CI روی SHA دقیق جدید.
2. طراحی و اثبات replay guard اتمیک با backend واقعاً موجود در معماری مصوب؛ پیش از انتخاب Durable Object یا هر resource جدید، وجود resource، سهمیه و هزینه بررسی شود. resource یا هزینهٔ جدید بدون مجوز ساخته نشود.
3. بررسی دقیق privilege مربوط به `pg_control_system()` با روش read-only و مستند؛ در صورت عدم امکان، طراحی identity pin جایگزین بدون افزایش privilege.
4. تکمیل cancellation/deadline و تست‌های قطع کلاینت، timeout، concurrency و cleanup.
5. تکمیل و اجرای Gateهای Preview read-only و Legacy archive inventory از GitHub Actions، بدون اجرای migration/seed واقعی و بدون مصرف Build غیرضروری Cloudflare.
6. هم‌زمان با کارهای مستقل بالا، ادامهٔ ممیزی کاربرمحور HEAVIX طبق مسیر بخش 14: ثبت آگهی، transaction types، media upload، search/listing و performance؛ هر نقص باید با route/component/test و زمان اندازه‌گیری‌شده ثبت و در Integration اصلاح شود.
7. پس از هر تغییر پذیرفته‌شده، این دفتر و کامنت PR/Issue به‌روزرسانی شوند. Main و Production دست‌نخورده می‌مانند تا Gate نهایی و مجوز مستقل مالک.

### 16.5 ثبت تغییر نسخه
| نسخه | تاریخ | تغییر |
|---|---|---|
| 2.7 | 2026-12-20 | افزودن قاعدهٔ ثبت دوگانهٔ کامنت+سند، ثبت نتایج واقعی CI پس از #756، تفکیک PASS از SKIPPED، ثبت blockers و مسیر اقدام PR #755، و برنامهٔ موازی‌سازی کنترل‌شده. |
| 2.8 | 2026-12-20 | ثبت موجودی Cloudflare و محدودیت replay guard، ایجاد Issue #757 برای حذف عملیاتی ZAI، و ثبت mergeable=false برای PR #755. |
| 2.9 | 2026-12-20 | ثبت شواهد مستقیم مصرف ZAI در ai-provider-router.ts، package.json و Wrangler؛ جلوگیری از حذف زودهنگام SDK/env پیش از مهاجرت تمام مصرف‌کننده‌ها. |
| 3.0 | 2026-12-20 | ثبت همگام‌سازی PR #755 با Integration، replay guard اتمیک بر پایهٔ AuditLog.idempotencyKey، cancellation/deadline، ابزار مستقل Restore آفلاین و تفکیک شواهد CI از اجرای واقعی B2/Restore. |


### 16.6 بررسی تکمیلی منابع replay guard و انطباق AI — 2026-12-20
- موجودی Cloudflare از طریق API حساب متصل بررسی شد: تعداد Durable Object Namespaceهای قابل مشاهده **صفر** است. بنابراین ادعای وجود Durable Object آماده برای replay guard مجاز نیست.
- پیکربندی canonical `wrangler.jsonc` شامل `NEXT_TAG_CACHE_D1` با نام `heavix-preview-next-tags` و شناسهٔ `182f2792-e75e-499e-80dc-194eb9dd9b54` است. این binding طبق کامنت و نام‌گذاری پیکربندی، cache مربوط به Next.js tag revalidation است؛ **نباید به‌عنوان دیتابیس امنیتی/دفتر idempotency برای OIDC استفاده شود** یا دادهٔ cache و امنیتی در آن مخلوط شوند.
- در نتیجه، در وضعیت فعلی هیچ backend اتمیک و اختصاصیِ اثبات‌شده‌ای برای replay guard در پیکربندی موجود شناسایی نشد. راه‌حل باید یا با resource موجودی که ماهیت و تضمین اتمیک آن مستقلاً اثبات شود انجام گیرد، یا پس از بررسی سهمیه/هزینه و تأیید مالک resource اختصاصی فراهم شود. تا آن زمان endpoint باید disabled بماند؛ KV cache به‌تنهایی راه‌حل قابل‌قبول نیست.
- در همان فایل canonical `wrangler.jsonc` هنوز `AI_PROVIDER: "zai"` و `ZAI_MODEL` در vars و previews.vars وجود دارد. این با تصمیم بخش 7 سند مبنی بر حذف وابستگی عملیاتی ZAI تعارض اجرایی دارد. این یافته فعلاً **GAP ثبت‌شده** است، نه مجوز حذف کورکورانه؛ باید تمام مصرف‌کننده‌های runtime، package، env، workflow و تست‌ها inventory شوند و سپس Provider Router به Workers AI طبق معماری مصوب منتقل شود.
- این دو یافته باید در مسیر اجرایی بعدی به‌ترتیب امنیت replay guard برای PR #755 و پاکسازی ZAI/Workers AI در Integration پیگیری شوند. هیچ Cloudflare resource جدید، Secret یا binding تغییر نکرده است.


### 16.7 پیگیری اجرایی یافتهٔ ZAI و ثبت کامنت‌های مرتبط
- برای GAP تأییدشدهٔ `AI_PROVIDER=zai` در پیکربندی canonical، Issue اجرایی #757 ساخته شد: https://github.com/HEAVIXIR/z-ai-2/issues/757. این Issue مسیر inventory، انتقال به Workers AI، تست فارسی و حذف امن SDK/env را با معیار پذیرش مشخص می‌کند.
- ممیزی فایل‌های `src/lib/ai-provider-router.ts` و `package.json` مصرف مستقیم `z-ai-web-dev-sdk`، default provider برابر `zai`، متغیرهای `ZAI_API_KEY/ZAI_MODEL` و تابع `getZAISDK()` را نیز تأیید کرد؛ شواهد و منع حذف جزیره‌ای SDK در [کامنت Issue #757 به شناسهٔ 7892804416](https://github.com/HEAVIXIR/z-ai-2/issues/757#issuecomment-7892804416) ثبت شد.
- برای PR #755، یافتهٔ عدم وجود Durable Object Namespace و ممنوعیت استفاده از D1 cache به‌عنوان ledger امنیتی در Conversation ثبت شد: [comment 7892795112](https://github.com/HEAVIXIR/z-ai-2/pull/755#issuecomment-7892795112). کامنت بازبینی اولیه نیز در [comment 7892655608](https://github.com/HEAVIXIR/z-ai-2/pull/755#issuecomment-7892655608) باقی است.
- این ثبت‌ها مکمل کامنت و سند هستند؛ هیچ‌کدام به‌تنهایی به معنی رفع blocker یا تأیید merge نیستند.
- تازه‌ترین وضعیت `mergeable=false` و Base SHA قدیمی PR #755 نیز در [کامنت 7892800258](https://github.com/HEAVIXIR/z-ai-2/pull/755#issuecomment-7892800258) ثبت شد؛ تا rebase/sync و CI روی head جدید، Merge ممنوع است.


### 16.8 اجرای محدود دو اولویت مصوب — PR #755 و Backup/Restore — 2026-12-20

> این بند snapshot آغاز کار است؛ وضعیت و شواهد جدیدتر در §16.9 ثبت شده و در صورت تعارض، §16.9 مرجع جاری است.

**محدودهٔ مجاز این مرحله فقط دو مورد است:** همگام‌سازی/رفع اشکالات PR #755 و تکمیل امنیت Backup و Restore مستقل. سایر کارهای پروژه تا نظر بعدی مالک متوقف می‌مانند.

#### PR #755 — وضعیت همگام‌سازی و اصلاحات
- شاخهٔ PR با Merge Commit واقعی `3cd79da7bb176841919e67a3db0f49f00bab053b` به Integration با SHA `77b546483dc9e948ba2d9785e1a6afacf0166b27` متصل شد.
- GitHub comparison در آخرین بررسی `behind_by=0` گزارش کرد؛ head فعلی PR `6644fa8ada54ad3fab03a22f62b008d4c73cd510` است و وضعیت mergeability برابر clean/true گزارش شد.
- Replay guard با قید یکتای موجود `AuditLog.idempotencyKey` پیاده‌سازی شد؛ کلید SHA-256 از issuer، jti، repository_id، workflow_ref، run_id و run_attempt مشتق می‌شود. هیچ JWT یا jti خامی ذخیره نمی‌شود. این قید از Migration موجود `20261025193000_add_auditlog_idempotency_key` استفاده می‌کند؛ برای جلوگیری از دور باطل Backup-before-Migration، Migration جدیدی برای Replay Guard باقی نماند.
- قطع اتصال درخواست به stream منتقل شده و deadline حداکثر 45 ثانیه، `statement_timeout=10s` و `idle_in_transaction_session_timeout=10s` اعمال شده‌اند؛ تست‌های لغو و پایان مهلت اضافه شدند.
- CI جدید روی head فعلی با Run `50670501275` در زمان ثبت این بند هنوز queued/pending بود؛ تا دریافت نتیجه، هیچ تستی PASS اعلام نمی‌شود.
- مانع باز امنیتی: مجوز واقعی App Preview runtime credential برای اجرای `pg_control_system()` هنوز با شواهد role-level اثبات نشده است. اعطای superuser یا pg_monitor گسترده بدون بررسی ممنوع است.

#### Backup/Restore مستقل — پیاده‌سازی و حدود شواهد
- Workflow اختصاصی App-only از Age v1.4.0 با checksum pin استفاده می‌کند و Manifest اکنون باید `age_version=v1.4.0` و `post_quantum=true` را ثبت کند؛ Migration Gate v2 نیز هر دو را بررسی می‌کند.
- Replay guard در AuditLog ثبت می‌شود و به علت استفاده از جدول/قید موجود، چرخهٔ نیاز به Migration پیش از اولین Backup ایجاد نمی‌کند.
- ابزارهای `scripts/backup/restore-app-preview-offline.sh` و `scripts/backup/restore-app-preview-offline.ts` به PR افزوده شدند. این ابزار فقط PostgreSQL 17 محلی با نام دیتابیس `heavix_restore_*` را می‌پذیرد، Source SHA را با Git HEAD تطبیق می‌دهد، Age PQ private identity و minisign private key را خارج از repo نگه می‌دارد، export را در ترتیب وابستگی import می‌کند و row count، digest هر مدل، FK، index، sequence و migration ledger را کنترل می‌کند. خروجی، attestation متصل به manifest و امضای minisign است.
- CI قبلی `50639474823` فقط synthetic manifest export/restore در PostgreSQL disposable را ثابت می‌کند. Run زوجی `50629818034` از Age 1.2.1 و identity در GitHub Actions استفاده کرده و اثبات PQ/offline custody نیست.
- اجرای واقعی Restore مستقل از ciphertext واقعی B2، امضای attestation آفلاین و بارگذاری آن با credential جداگانه هنوز انجام نشده است. ابزار اجرایی اضافه شده، اما نتیجهٔ واقعی Restore را نباید ادعا کرد.
- هیچ Backup Workflow dispatch، export زنده، B2 upload، secret mutation، Worker deployment، migration، seed، Store DB یا Production operation انجام نشده است. هر دو Worker flag باید خاموش بمانند.

#### دروازه‌های بسته تا تکمیل
1. سبز شدن کامل CI روی head نهایی PR #755 و رفع تمام failureها.
2. اثبات role-level مجوز `pg_control_system()` یا جایگزینی مورد تأیید با identity probe محدود.
3. بررسی مستقل تمام review threads و تأیید امنیتی PR.
4. بررسی protected bindings/environments بدون افشای secret values.
5. اجرای offline restore واقعی از ciphertext B2 تازه، کنترل تمام digestها و constraints، امضای minisign و بارگذاری attestation pair با کلید جداگانهٔ offline.
6. فقط پس از تکمیل موارد بالا، تصمیم مستقل مالک برای Merge و سپس Enablement/Backup dispatch؛ این موارد خودبه‌خود مجوز migration، seed یا deploy نیستند.
### 16.9 وضعیت مرحلهٔ جاری — همگام‌سازی PR #755 و Backup/Restore مستقل — 2026-12-20

> این بند snapshot مراحل اولیه است؛ وضعیت و شواهد جدیدتر در §16.13 مرجع جاری است.

**دامنهٔ مصوب مالک فقط همین دو مورد است.** سایر کارهای پروژه تا اعلام نظر بعدی متوقف می‌مانند.

#### 1) همگام‌سازی و رفع مشکلات PR #755
- شاخهٔ PR #755 با Integration فعلی مقایسه شد: Integration SHA برابر `5e86956a8629fc2794f5fdb65ad17282d40352db` و PR head در زمان بررسی `61a7d0880c034a697514685fa07f48d394e9daa7` بود؛ مقایسه `ahead_by=46` و `behind_by=0` گزارش کرد. PR از نظر GitHub mergeable=true است؛ Merge انجام نشده است.
- Replay guard از قید یکتای موجود `AuditLog.idempotencyKey` استفاده می‌کند. کلید replay از issuer، repository_id، workflow_ref، run_id، run_attempt و source SHA مشتق می‌شود؛ بنابراین mint کردن jti جدید در همان run attempt نیز درخواست دوم را رد می‌کند. `jti` فقط به‌صورت SHA-256 digest در metadata audit ثبت می‌شود و JWT یا jti خام ذخیره نمی‌شود. تست مستقل، دو jti متفاوت برای یک run attempt را به یک claim موفق محدود می‌کند.
- مسیر export به درخواست OIDC با repository/ref/workflow/environment، run/attempt، source SHA، migration name و operation دقیق مقید است. endpoint همچنان fail-closed و disabled-by-default باقی می‌ماند.
- قطع اتصال به stream منتقل شده و deadline حداکثر 45 ثانیه، `statement_timeout=10s` و `idle_in_transaction_session_timeout=10s` اعمال شده‌اند.
- فراخوانی `pg_control_system()` از export route و Migration Gate runner حذف شده است. شناسهٔ system از protected out-of-band pin در Worker/GitHub environment خوانده می‌شود و database name/OID به‌صورت عادی بررسی می‌شوند؛ هیچ `pg_monitor` یا superuser grant برای این بررسی هویت درخواست نشده است.
- CI دقیق head در Runهای `50673000459` و `50672992114` در زمان ثبت این بند هنوز در حال اجرا بود. `Workerd runtime smoke` و `Cloudflare compatibility` موفق بودند؛ `Preview read-only paired migration diagnostics` و `Legacy archive inventory` به‌صورت SKIPPED باقی ماندند و PASS محسوب نمی‌شوند. تا تکمیل تمام jobها هیچ PASS کلی برای PR اعلام نمی‌شود.

#### 2) تکمیل امنیت Backup و Restore مستقل
- `getAppPreviewExportPlan` سه طرح نسخه‌دار برای schema واقعی پیش از هر Migration Gate operation تعریف می‌کند: `pre-sell7-b2-grants-v1`، `post-sell7-b2-grants-v1` و `post-homepage-layout-v1`. مدل/ستون‌هایی که migration انتخاب‌شده یا migrationهای بعدی ایجاد می‌کنند از export همان مرحله حذف می‌شوند؛ بنابراین export به ستون/جدول هنوز ایجادنشده دست نمی‌زند.
- Backup workflow ورودی‌های دقیق `operation`، `migration_name`، `source_sha` و confirmation دارد. job اعتبارسنجی بدون credential، شاخهٔ canonical، SHA، pairing عملیات/مهاجرت، inventory کامل و checksum SQL را پیش از job دارای دسترسی B2 بررسی می‌کند.
- Manifest شامل `export.plan_id`، مدل‌های دقیق، `source_pre_migration_history` و `schema_migration_history` است. Migration Gate v2 این موارد را با ورودی خود مقایسه می‌کند.
- Restore آفلاین source SHA را با Git HEAD و checksumهای migration تطبیق می‌دهد؛ فقط directoryهای ثبت‌شده در `restore.schema_migration_history` را در یک schema موقت کپی و deploy می‌کند، نه تمام migrationهای repository را. سپس مدل‌ها، digestها، FK، index، sequence و ledger دقیق بررسی می‌شوند.
- Attestation آفلاین به manifest SHA، source pre-history و `applied_migration_names` دقیق متصل است و با minisign خارج از GitHub امضا می‌شود.
- B2 read-back در هر دو workflow از `HEAVIX_APP_PREVIEW_B2_READ_KEY_ID` و `HEAVIX_APP_PREVIEW_B2_READ_KEY` با scope محدود به prefix App Preview استفاده می‌کند؛ کلید generic پایگاه‌داده دیگر برای این مسیر مصرف نمی‌شود.

#### دروازه‌های باز و ممنوعیت‌های جاری
1. CI روی head نهایی PR باید کامل و سبز شود؛ failureهای قبلی و runهای cancelled جایگزین آن نیستند.
2. مالک باید Worker system-identifier pin و GitHub protected variable متناظر را مستقلاً با metadata معتبر provider تطبیق دهد. مقدار pin خارج از باند است و نباید به‌عنوان خواندن مستقیم `pg_control_system()` توصیف شود.
3. protected secrets/variables و environment approvals باید در GitHub/Cloudflare توسط مالک بررسی و provision شوند؛ هیچ secret value در چت یا log ثبت نشود.
4. پس از تأیید جداگانهٔ مالک، backup واقعی با migration/operation دقیق dispatch، B2 read-back بررسی، ciphertext به‌صورت آفلاین decrypt/restore و attestation امضا و با کلید جداگانه بارگذاری شود.
5. بررسی امنیتی مستقل و تأیید صریح مالک قبل از enablement یا Migration Gate dispatch الزامی است.
6. هیچ Merge، Worker enablement، secret/binding mutation، B2 upload، deployment، migration، seed، Store DB یا Production operation در این مرحله انجام نشده است. PR باز می‌ماند تا CI و دروازه‌های مستقل تکمیل و مالک تصمیم بگیرد.

**قاعدهٔ خاتمه:** این دو مورد فقط وقتی کامل محسوب می‌شوند که CI دقیق head سبز، B2 read-back واقعی موفق، Restore مستقل با attestation امضاشده PASS، و تأیید امنیتی/مالک ثبت شده باشد. وجود کد یا موفقیت تست‌های synthetic به‌تنهایی تکمیل Backup/Restore را ثابت نمی‌کند.

### 16.10 اصلاح امنیت اصالت Backup و اصلاح ادعای immutability — 2026-12-20

**دامنه همچنان فقط دو اولویت مصوب مالک است:** PR #755 و امنیت Backup/Restore مستقل؛ سایر کارهای پروژه متوقف می‌مانند.

#### یافتهٔ ممیزی تکمیلی
- بازبینی workflow و runbook نشان داد که پیش از این، صحت ciphertext با SHA-256 و manifest کنترل می‌شد، اما خود manifest و ciphertext دارای provenance امضاشدهٔ قابل‌تأیید آفلاین نبودند. امضای minisign مربوط به restore attestation پس از بازیابی ایجاد می‌شود و به‌تنهایی اصالت artifact اولیه را ثابت نمی‌کند.
- واژهٔ «immutable» برای B2 نیز بیش از شواهد موجود بود: workflow از کلید یکتای run-scoped استفاده می‌کند و عمداً objectهای قبلی را overwrite/delete نمی‌کند، اما B2 Object Lock، retention lock یا bucket versioning در این مرحله بررسی/اثبات نشده است. بنابراین در اسناد جاری «run-scoped» جایگزین ادعای storage-immutable شد؛ اثبات کنترل سطح bucket همچنان Gate باز است.

#### اصلاحات پیاده‌سازی در PR #755- Workflow `.github/workflows/app-preview-backup.yml` اکنون با `actions/attest@v4.2.2` و commit pin ثابت، برای هر دو فایل ciphertext و manifest، GitHub Sigstore provenance تولید می‌کند. مجوزهای `attestations: write` و `artifact-metadata: write` فقط به job آپلود اضافه شدند.
- فایل `backup-provenance.sigstore.json` کنار ciphertext و manifest در prefix همان run بارگذاری می‌شود؛ job read-back آن را با SHA-256 کنترل می‌کند. کلیدهای B2 write و read همچنان جدا هستند.
- اسکریپت آفلاین `scripts/backup/restore-app-preview-offline.sh` اکنون bundle و `trusted_root.jsonl` تازه را به‌عنوان ورودی الزامی می‌گیرد و پیش از decrypt، provenance هر دو فایل manifest و ciphertext را با `gh attestation verify`، repository `HEAVIXIR/z-ai-2`، repository ID `1384356443` و signer workflow دقیق بررسی می‌کند. Age private identity و minisign private key همچنان خارج از GitHub و repository باقی می‌مانند.
- Migration Gate v2 نیز provenance bundle را از B2 دریافت و provenance هر دو artifact را پیش از پذیرش backup بررسی می‌کند؛ بررسی minisign attestation، SHA و read-back قبلی حفظ شده است.
- تست‌های قراردادی workflow، Migration Gate و offline restore برای الزام provenance به‌روزرسانی شدند. Runbook نیز مراحل تازه و مرز ادعای immutability را ثبت می‌کند.

#### شواهد و دروازه‌های باز
1. این تغییرات هنوز نیازمند CI کامل روی آخرین head نهایی PR هستند؛ هیچ PASS پیش از نتیجهٔ jobها اعلام نمی‌شود.
2. Restore مستقل واقعی از ciphertext واقعی B2، با trusted root تازه، تأیید Sigstore، decrypt آفلاین، restore روی PostgreSQL 17 disposable، بررسی تمام digest/constraint/ledger و minisign attestation هنوز اجرا نشده است.
3. تأیید مالک برای تطبیق system-identifier pin با metadata مرجع App Preview و بررسی protected environments/secrets هنوز لازم است.
4. وضعیت B2 Object Lock/versioning/retention هنوز اثبات نشده؛ کلید یکتای run-scoped به‌تنهایی تضمین immutability یا WORM نیست.
5. هیچ workflow backup dispatch، export زنده، B2 upload، تغییر Secret/Variable، Worker enablement/deploy، migration، seed، Store DB یا Production operation در این اصلاحات انجام نشده است.

**قاعدهٔ پذیرش:** فقط CI سبز روی head دقیق، provenance قابل‌تأیید برای هر دو artifact، B2 read-back واقعی، Restore مستقل واقعی با attestation امضاشده، و تأیید امنیتی/مالک می‌تواند این دو اولویت را کامل اعلام کند.

### 16.11 بستن مسیر دریافت dependency از شبکه در Restore آفلاین — 2026-12-20

- بازبینی ابزار Restore نشان داد `bunx` در صورت نبود dependency محلی می‌تواند برای دریافت package به registry شبکه متکی شود؛ این رفتار با شرط اجرای مستقل/آفلاین سازگار نیست.
- اسکریپت `scripts/backup/restore-app-preview-offline.sh` اکنون وجود `node_modules/.bin/prisma` و `node_modules/.bin/tsx` را پیش‌شرط می‌کند و مستقیماً همین binaryهای محلی را اجرا می‌کند. مسیر `bunx` حذف شد؛ در محیط آفلاین هیچ package download انجام نمی‌شود.
- Runbook آماده‌سازی checkout دقیق SHA و اجرای `bun install --frozen-lockfile` پیش از قطع شبکه را ثبت می‌کند. تست قراردادی نیز وجود binaryهای محلی و نبود `bunx` را الزام می‌کند.
- این اصلاح صرفاً کد و تست است؛ هیچ restore واقعی، B2 upload، secret change، Worker enablement، migration یا Production operation انجام نشده است. CI باید روی head جدید کامل شود.


### 16.12 اتصال دقیق B2 object path به شناسهٔ Backup Run — 2026-12-20

- Restore آفلاین اکنون `backup_run_id` را از manifest امضاشده استخراج می‌کند و `object_key` را به‌صورت exact equality با `heavix-migration-backups/app-preview/runs/$BACKUP_RUN_ID/app-preview.ndjson.age` تطبیق می‌دهد؛ اتکا به regex عمومی مسیر حذف شد.
- این کنترل مانع جایگزینی مسیر B2 با object متعلق به run دیگر می‌شود. تست قراردادی همین برابری دقیق را الزام می‌کند.
- Manifest اکنون هر دو فیلد top-level `backup_run_id` و `workflow_run_id` را با مقدار یکسان `GITHUB_RUN_ID` ثبت می‌کند؛ workflow و Restore برابری هر دو را کنترل می‌کنند. شناسهٔ run از export response نیز پیش از رمزنگاری با `GITHUB_RUN_ID` تطبیق داده می‌شود.
- این تغییر کد/تست است و Restore واقعی یا B2 transfer را اثبات نمی‌کند؛ Gateهای §16.10 و §16.11 همچنان برقرارند.
### 16.13 تثبیت provenance، run binding و نسخهٔ هدف Restore — 2026-12-20

#### کنترل‌های امنیتی تکمیل‌شده در کد PR #755
- `gh attestation verify` برای هر دو manifest و ciphertext اکنون علاوه بر repository `HEAVIXIR/z-ai-2`، repository ID `1384356443` و signer workflow دقیق، `--source-ref` و `--source-digest` را نیز الزام می‌کند. در Migration Gate، source ref از `GITHUB_REF` canonical و source digest از `SOURCE_SHA` معتبر گرفته می‌شود؛ در Restore آفلاین هر دو به Integration ref و SHA ثبت‌شده در manifest مقیدند.
- Restore آفلاین پیش از decrypt، provenance هر دو artifact را با Sigstore bundle و trusted root بررسی می‌کند. `backup_run_id` باید با `workflow_run_id` یکسان باشد و `object_key` باید دقیقاً `heavix-migration-backups/app-preview/runs/$BACKUP_RUN_ID/app-preview.ndjson.age` باشد.
- Restore آفلاین با `psql` مقدار `server_version_num` را می‌خواند و فقط PostgreSQL 17 را می‌پذیرد. مقصد باید loopback و نام دیتابیس با پیشوند `heavix_restore_` باشد.
- برای جلوگیری از network fetch، Restore فقط `node_modules/.bin/prisma` و `node_modules/.bin/tsx` محلی را اجرا می‌کند؛ `bun install --frozen-lockfile` باید پیش از قطع شبکه انجام شود. Age v1.4.0، minisign، jq، gh و psql پیش‌نیازهای صریح هستند.

#### وضعیت همگام‌سازی و CI
- Integration SHA: `5e86956a8629fc2794f5fdb65ad17282d40352db`; PR head در زمان ثبت: `8f23dd2fe10c3b8cde4e5af5baa061d8638cb168`; مقایسه: 82 ahead / 0 behind. PR mergeable=true؛ Merge انجام نشده است.
- CI روی همان head در Run `50675846361`: `phase-tests`، `audit-transaction`، `Workerd runtime smoke`، `tls-proof` و `Cloudflare compatibility` موفق بودند؛ `verify` و `docker-build-proof` هنوز در حال اجرا بودند. `Preview read-only paired migration diagnostics` و `Legacy archive inventory` به‌صورت SKIPPED باقی ماندند و PASS نیستند.
- Run `50675878039` مربوط به PR event در صف بود. Backblaze B2 Archive Run `50675852693` فقط مرحلهٔ `Validate workflow YAML and embedded Bash` را PASS کرد؛ jobهای Preview identity/archive readiness و actual archive عمداً SKIPPED بودند. این Run اثبات Backup واقعی نیست.

#### محدودیت‌های باقی‌مانده
1. CI کامل روی head نهایی PR باید سبز شود.
2. Backup واقعی، B2 read-back واقعی و Restore مستقل از ciphertext واقعی هنوز اجرا نشده‌اند؛ اجرای آن‌ها نیازمند تأیید جداگانهٔ مالک و protected environment/secretهای معتبر است.
3. تطبیق system-identifier pin با metadata مرجع App Preview و بررسی protected variables/secrets هنوز باید توسط مالک انجام شود.
4. B2 Object Lock، retention lock و bucket versioning هنوز بررسی/اثبات نشده‌اند؛ بنابراین فقط از run-scoped object naming صحبت می‌شود و ادعای WORM یا storage-immutability مجاز نیست.
5. هیچ backup dispatch، B2 upload، secret/variable mutation، Worker enablement/deploy، migration، seed، Store DB یا Production operation انجام نشده است.


### 16.14 وضعیت قطعی PR #755 و شواهد عملیاتی Backup/Restore — 2026-12-21

#### PR #755
- شاخهٔ PR: `feature/app-preview-export-endpoint-final-2026-12-20`؛ head در زمان این ثبت: `6ace18ee8eee90747c5175c22292bc33354e74ec`.
- Integration: `5e86956a8629fc2794f5fdb65ad17282d40352db`؛ مقایسه: 83 commit ahead / 0 behind؛ GitHub `mergeable=true`.
- CI دقیق head در Run `50676204216` با نتیجهٔ overall `success`: `verify`، `docker-build-proof`، `phase-tests`، `audit-transaction`، `tls-proof`، `Workerd runtime smoke (no database)` و `Cloudflare compatibility (report-only)` موفق‌اند. `Preview read-only paired migration diagnostics` و `Legacy archive inventory` همچنان `SKIPPED` هستند و PASS محسوب نمی‌شوند.
- ممیزی GitHub PR در این snapshot هیچ inline review thread و هیچ review submission ثبت‌شده‌ای برنگرداند. mergeable بودن معادل approval امنیتی یا مجوز Merge نیست. PR باز و ادغام‌نشده باقی می‌ماند.

#### Backup/Restore
- B2 Archive Run `50676075253` فقط YAML/Bash، تست رمزنگاری/رد tamper با Age و تست synthetic manifest/checksum را PASS کرد. jobهای Preview identity/archive readiness و actual archive به‌صورت `SKIPPED` بودند؛ این Run Backup زنده یا B2 read-back واقعی را اثبات نمی‌کند.
- کد App-only workflow، Age v1.4.0 PQ، Sigstore provenance برای ciphertext و manifest، B2 write/read جدا، run binding، Restore آفلاین بدون network fetch، PostgreSQL 17 disposable و minisign attestation در PR پیاده‌سازی و با CI پوشش داده شده‌اند.
- با این حال هیچ `workflow_dispatch`، live Preview export، B2 upload/read-back، decrypt/restore مستقل یا restore attestation واقعی انجام نشده است. بنابراین وضعیت این بخش «پیاده‌سازی و CI موفق؛ عملیات مستقل اثبات‌نشده» است، نه تکمیل نهایی.
- Gateهای مالک: (۱) تطبیق protected system-identifier pin با metadata معتبر App Preview؛ (۲) بررسی/provision کردن environment approvals و secrets بدون افشای مقادیر؛ (۳) بررسی B2 bucket versioning/Object Lock/retention؛ (۴) مجوز و اجرای یک backup migration-bound بدون اجرای Migration Gate؛ (۵) دانلود مستقل همان object، provenance verification با trusted root تازه، Restore آفلاین PostgreSQL 17 و امضای minisign.
- برای اجرای backup باید migration و operation دقیق از وضعیت معتبر App Preview تعیین شوند؛ از روی حدس انتخاب نمی‌شوند. `APPLY_ONE_PENDING` در این workflow فقط label مرحلهٔ snapshot است و نباید با اجرای migration اشتباه شود؛ اجرای واقعی Migration Gate یک عملیات جدا و خارج از این درخواست است.

#### محدودیت و ممنوعیت
- اجرای workflow دستی باید در GitHub Actions و از شاخهٔ canonical Integration با تأیید environmentهای محافظت‌شده انجام شود. تا فراهم شدن مسیر مجاز اجرا و تأییدهای لازم، هیچ مسیر جایگزین برای دور زدن approval استفاده نمی‌شود.
- هیچ Merge، Worker enablement/deploy، secret/binding mutation، migration، seed، Store DB یا Production operation انجام نشده است.

**قاعدهٔ خاتمه:** این دو اولویت فقط با CI موفق روی head نهایی، review امنیتی مستقل، backup واقعی و B2 read-back واقعی، Restore آفلاین از همان ciphertext با تمام کنترل‌ها، و attestation قابل‌تأیید کامل می‌شوند. CI سبز و `mergeable=true` به‌تنهایی کافی نیستند.

### 16.15 ممیزی read-only تنظیمات Worker برای Backup App Preview — 2026-12-21

- از Cloudflare API، تنظیمات و نام secret bindingهای Worker heavix-preview فقط‌خواندنی بررسی شد؛ هیچ secret value خوانده یا منتشر نشد و هیچ mutation انجام نشد.
- HEAVIX_BACKUP_EXECUTION_ENABLED موجود و مقدار آن false است؛ باید fail-closed باقی بماند.
- HEAVIX_APP_PREVIEW_EXPORT_ENABLED، HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER و HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE در bindingهای Worker موجود نیستند؛ HEAVIX_APP_PREVIEW_EXPORT_URL متغیر GitHub Actions Environment است و نباید در Worker جست‌وجو شود.
- نام secret HEAVIX_APP_PREVIEW_DATABASE_OID موجود است؛ کلیدهای اختصاصی B2 در Worker binding انتظار نمی‌روند؛ این credentialها باید در GitHub Environmentهای محافظت‌شدهٔ app-preview-backup و app-preview-backup-readback باشند. bindingهای legacy عمومی B2_KEY_ID و B2_APPLICATION_KEY مربوط به Worker نباید برای workflow اختصاصی App Preview استفاده شوند.
- نتیجه: Worker فعلی برای Export اختصاصی provision نشده و اجرای Backup زنده در وضعیت فعلی باید متوقف بماند. مالک باید system identifier را از metadata مرجع provider تأیید و bindingها/کلیدهای اختصاصی را در محیط محافظت‌شده provision کند. هیچ مقدار محرمانه‌ای نباید در سند یا چت ثبت شود.
- این یافته با Runbook ممیزی Cloudflare ثبت شد. هیچ flag فعال نشد، هیچ secret تغییر نکرد، و هیچ Backup/Restore عملیاتی انجام نشد.

### 16.16 اصلاح معماری ذخیره‌سازی: Backblaze B2 مرجع قطعی است — 2026-12-21

- R2 جزو معماری پشتیبان‌گیری HEAVIX نیست و فعال‌سازی آن پیش‌نیاز این پروژه محسوب نمی‌شود. به دلیل محدودیت پرداخت/فعال‌سازی حساب، استفاده از Cloudflare R2 منتفی است و نباید در برنامهٔ اجرایی دوباره پیشنهاد شود.
- مقصد رسمی backup، read-back و restore همچنان Backblaze B2 است. هیچ وابستگی جدیدی به Cloudflare R2، bucket R2 یا مجوز Workers R2 Storage ایجاد نشود.
- خطای Cloudflare API با کد 10042 صرفاً نشان می‌دهد R2 در حساب فعال نیست؛ برای معماری فعلی B2 این خطا blocker نیست و نباید به‌عنوان نقص دسترسی Cloudflare گزارش شود.
- Durable Object namespace در ممیزی فهرست خالی داشت؛ بااین‌حال replay guard پیاده‌سازی PR #755 از unique constraint اتمیک PostgreSQL AuditLog استفاده می‌کند و برای این طرح به Durable Object یا D1 cache متکی نیست.

### 16.17 ممیزی مجدد Cloudflare و وضعیت دقیق Workflowها — 2026-12-21

- اتصال Cloudflare با هویت حساب HEAVIX پاسخ داد؛ درخواست GET حساب، فهرست Workerها، تنظیمات Worker و نام secretهای Worker موفق بود. این شواهد، دسترسی خواندن تنظیمات/نام bindingها را ثابت می‌کند؛ هیچ عملیات نوشتن آزمایشی یا تغییر Secret انجام نشد، پس سطح write/admin این نشست همچنان از روی شواهد فعلی اثبات نشده است.
- Worker `heavix-preview` قابل مشاهده است. Bindingهای فعلی شامل `HEAVIX_BACKUP_EXECUTION_ENABLED=false`، `HEAVIX_APP_PREVIEW_DATABASE_OID`، و legacy `B2_KEY_ID` و `B2_APPLICATION_KEY` هستند. کلیدهای اختصاصی B2 در Worker binding انتظار نمی‌روند؛ آن‌ها GitHub Environment secrets هستند.
- `HEAVIX_APP_PREVIEW_EXPORT_ENABLED`، `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER` و `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE` در bindingهای Worker موجود نیستند؛ `HEAVIX_APP_PREVIEW_EXPORT_URL` متغیر GitHub Actions Environment است. هیچ secret value خوانده یا افشا نشد.
- وجود کلیدهای عمومی legacy B2 به معنی مجاز بودن استفادهٔ مجدد آن‌ها برای عملیات App Preview نیست. کلیدهای اختصاصی workflow باید از حساب Backblaze B2 و با محدودیت prefix/عملیات لازم صادر و در محیط محافظت‌شدهٔ مربوط قرار گیرند؛ مقدار کلید موجود از Cloudflare قابل بازیابی نیست و نباید کپی/استخراج شود.
- CI دقیق PR #755 روی head برابر `333755a59cac2ad3ae9fbcddf44aa4548700fc0f)، Run `50678383611`: تمام jobهای اصلی `verify`، `docker-build-proof`، `phase-tests`، `audit-transaction`، `tls-proof`، `Workerd runtime smoke` و `Cloudflare compatibility` موفق شدند. دو job `Preview read-only paired migration diagnostics` و `Legacy archive inventory` به‌صورت SKIPPED باقی ماندند و PASS نیستند.
- Push CI روی همان head، Run `50678331831`، نیز jobهای اصلی را موفق کرد و همان دو diagnostic job را SKIPPED داشت.
- Backblaze B2 Archive Run `50678336035` فقط YAML/Bash، Age crypto/tamper و synthetic manifest/checksum را موفق کرد؛ دو job مربوط به Preview identity/archive readiness و actual archive هر دو SKIPPED شدند. این Run نه backup واقعی B2 است و نه read-back یا Restore.
- مقایسهٔ شاخهٔ PR با Integration: 91 commit ahead / 0 behind؛ GitHub mergeable=true. mergeability جایگزین review مستقل یا تأیید مالک نیست.
- هیچ Worker deployment، secret mutation، workflow backup dispatch، B2 upload/read-back، migration، seed، Store DB یا Production operation انجام نشد. `HEAVIX_BACKUP_EXECUTION_ENABLED=false` حفظ می‌شود.
- گام بعدی عملیاتی: تکمیل protected App Preview bindings/URL و GitHub environment secrets از مقادیر معتبر؛ تأیید مستقل system identifier؛ تأیید B2 bucket versioning/retention؛ سپس با مجوز جداگانه اجرای workflow migration-bound و Restore آفلاین از همان ciphertext. R2 هیچ نقشی در این گام ندارد.



### 16.18 اتصال مجدد Cloudflare و CI دقیق آخرین head — 2026-12-21

- مالک تأیید کرد اتصال Cloudflare در ChatGPT مجدداً authorize شده و سطح دسترسی بالایی برای آن انتخاب شده است. ممیزی تازه، هویت اتصال را `heavixir@gmail.com` با شناسهٔ پایدار نشست `user:0797ed23a130cacee48d2597bab8260` نشان داد؛ GET حساب، Worker `heavix-preview`، تنظیمات و فهرست نام secretها موفق بود.
- این ممیزی فقط خواندنی بود؛ هیچ secret value خوانده نشد و هیچ mutation یا تست نوشتن انجام نشد. بنابراین احراز هویت و read access تأیید شده‌اند، اما write permission از این درخواست‌ها به‌تنهایی اثبات نمی‌شود. توکن تازه‌ای ساخته نشد؛ اتصال فعلی برای خواندن کافی بود و ایجاد credential اضافی بدون نیاز مشخص، خلاف اصل حداقل دسترسی است.
- CI دقیق PR #755 روی head مستنداتی `8309a6f68edfbf33d106fff81d67369dae88487d`، Run `50680379762`: jobهای `audit-transaction`، `phase-tests`، `verify`، `Workerd runtime smoke`، `Cloudflare compatibility`، `tls-proof` و `docker-build-proof` همگی SUCCESS شدند. `Preview read-only paired migration diagnostics` و `Legacy archive inventory` هر دو SKIPPED ماندند و PASS نیستند.
- B2 Archive Run `50680386976`: اعتبارسنجی YAML و Bash موفق شد؛ job اجرای آرشیو و job بررسی هویت/آمادگی Preview هر دو SKIPPED بودند. این Run backup واقعی، B2 upload/read-back یا Restore نیست.
- مقایسهٔ مجدد PR head با شاخهٔ canonical Integration نتیجهٔ 103 ahead / 0 behind و merge base برابر `5e86956a8629fc2794f5fdb65ad17282d40352db` داد. PR همچنان باز و merge نشده است؛ review مستقل و تأیید مالک همچنان وجود ندارد.
- وضعیت عملیاتی تغییر نکرده است: `HEAVIX_BACKUP_EXECUTION_ENABLED=false`؛ هیچ Worker deploy، secret mutation، backup dispatch، B2 transfer، migration، seed، Store DB یا Production action انجام نشده است. Backup/Restore زنده هنوز اثبات نشده و R2 همچنان خارج از معماری است.


### 16.19 اصلاح محل نگهداری تنظیمات و اعتبارنامه‌های Backup — 2026-12-21

بازبینی مستقیم کد Route و workflow نشان داد بخشی از ممیزی قبلی، محل bindingها را اشتباه طبقه‌بندی کرده بود؛ این اصلاحیه مرجع است:

- Worker `heavix-preview` باید فقط تنظیمات لازم برای endpoint را داشته باشد: `HEAVIX_BACKUP_EXECUTION_ENABLED`، `HEAVIX_APP_PREVIEW_EXPORT_ENABLED`، `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE`، `HEAVIX_APP_PREVIEW_DATABASE_OID` و `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER`. در ممیزی فعلی، backup flag برابر false و OID موجود است؛ export flag، audience و system-identifier pin در Worker مشاهده نشدند.
- `HEAVIX_APP_PREVIEW_EXPORT_URL` متغیر GitHub Actions Environment است، نه Worker binding.
- کلیدهای B2 با نام‌های `HEAVIX_APP_PREVIEW_B2_WRITE_KEY_ID` و `HEAVIX_APP_PREVIEW_B2_WRITE_KEY` باید فقط در GitHub Environment محافظت‌شدهٔ `app-preview-backup` باشند؛ کلیدهای `HEAVIX_APP_PREVIEW_B2_READ_KEY_ID` و `HEAVIX_APP_PREVIEW_B2_READ_KEY` فقط در `app-preview-backup-readback` قرار می‌گیرند. این‌ها نباید در Worker ذخیره شوند.
- `HEAVIX_APP_PREVIEW_DATABASE_OID` در workflow به‌عنوان GitHub Environment secret نیز لازم است؛ `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER` و `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE` و `HEAVIX_APP_PREVIEW_EXPORT_URL` در GitHub Environment variables استفاده می‌شوند. مقدارها باید از منبع معتبر مالک/Provider بیایند و secret value در چت یا مستندات ثبت نشود.
- کد workflow وجود این نام‌ها را ثابت می‌کند، نه provision شدن آن‌ها در GitHub. فهرست environment variables و وضعیت secretها باید جداگانه با API/تنظیمات GitHub بررسی شود. تا آن زمان هیچ dispatch انجام نشود.
- bindingهای عمومی legacy B2 در Worker مربوط به رسانه/کارکرد موجودند و جایگزین کلیدهای اختصاصی GitHub Environment نیستند. هیچ‌یک از آن‌ها برای backup اختصاصی دوباره استفاده نمی‌شود.
- این اصلاحیه، ادعای قبلی دربارهٔ «نبودن B2 write/read binding در Worker» و «نبودن EXPORT_URL در Worker» را پس می‌گیرد. R2 همچنان خارج از معماری است.


### 16.20 ممیزی پایان Workflowها و وضعیت دقیق دو عملیات — 2026-12-21

- PR #755 اکنون head برابر `ef58760c5d59149100ac112f0d19cedfaa54e8be` و base برابر `integration/preview-readiness-workerd-2026-11-15` است؛ مقایسه 105 commit ahead / 0 behind را نشان می‌دهد. PR باز، merge نشده و از دید GitHub mergeable=true است؛ این وضعیت جایگزین review/approval یا تصمیم ادغام نیست.
- Operation 1: push CI شماره `50681935309` و PR CI شماره `50681981072` روی head دقیق هر دو SUCCESS شدند. verify، phase-tests، audit-transaction، tls-proof، docker-build-proof، Workerd runtime smoke و Cloudflare compatibility موفق‌اند. دو job مربوط به Preview read-only paired migration diagnostics و Legacy archive inventory هر دو SKIPPED هستند و PASS محسوب نمی‌شوند.
- Operation 2: B2 Archive validation run `50681939713` فقط job اعتبارسنجی YAML/Bash، تست رمزنگاری Age، tamper rejection و manifest/checksum مصنوعی را PASS کرد. دو job Preview identity/archive readiness و Verify/archive databases هر دو SKIPPED شدند. Workflow اختصاصی `.github/workflows/app-preview-backup.yml` از نوع workflow_dispatch است و برای head فعلی هیچ اجرای آن مشاهده نشد؛ بنابراین backup واقعی، B2 read-back، offline PostgreSQL 17 restore و restore attestation انجام/اثبات نشده‌اند.
- موانع باقیمانده: provisioning و بررسی مستقل GitHub Environments `app-preview-backup` و `app-preview-backup-readback`؛ مقادیر export URL/audience و Age PQ recipient؛ secretهای اختصاصی B2 write/read؛ تطبیق OID و system identifier با metadata مرجع App Preview؛ بررسی retention/versioning در B2. Worker همچنان fail-closed است و `HEAVIX_BACKUP_EXECUTION_ENABLED=false` باقی می‌ماند. هیچ secret value خوانده یا تغییر داده نشد.
- برآورد زمان مشروط: پس از آماده و تأیید شدن تمام پیش‌نیازها و صدور مجوز dispatch، 1–2 ساعت برای export، upload و read-back واقعی؛ سپس 2–4 ساعت برای Restore آفلاین، reconciliation و attestation. این تخمین زمان اجراست و تا رفع پیش‌نیازها تاریخ پایان قطعی وجود ندارد.
- هیچ merge، dispatch، Worker mutation/deploy، secret mutation، migration، seed، Store DB یا Production operation انجام نشد. Backblaze B2 تنها archive target است؛ R2 خارج از دامنه است.


## Addendum — live App Preview migration inventory and latest CI — 2026-12-21

### Exact repository and CI state
- PR #755 is OPEN and unmerged. Exact head at audit: `cc83e77168c52e902311c8335402d35d0a0775dc`; canonical Integration base: `5e86956a8629fc2794f5fdb65ad17282d40352db`. Compare: 107 commits ahead / 0 behind; GitHub reports mergeable=true. This does not constitute review approval or merge authorization.
- Exact-head push CI run `50683329210` and PR CI run `50683331180` both completed SUCCESS. The seven substantive jobs passed: verify, docker-build-proof, Cloudflare compatibility, audit-transaction, phase-tests, Workerd runtime smoke, and tls-proof. `Preview read-only paired migration diagnostics` and `Legacy archive inventory` were SKIPPED on both runs and are not passes.
- B2 Archive run `50683331168` completed SUCCESS only for static YAML/Bash, Age crypto/tamper rejection and synthetic manifest/checksum checks. Preview identity/readiness and archive/upload jobs were SKIPPED.
- No run of dedicated `.github/workflows/app-preview-backup.yml` exists for this head. That workflow is manual-dispatch-only and has not been dispatched.

### Read-only live App Preview database verification
- Prisma inventory identifies `heavix-app-preview` as database `db_ew8d6duermpt125paxaqorr9`, project `proj_ixevv7dtzykr8qbj3xdxpcbq`, Europe (Frankfurt), status ready.
- Read-only SQL returned database name `postgres` and database OID `5`.
- Read-only `_prisma_migrations` inspection returned the 16 entries in `APP_BASE_HISTORY` as applied. None of the six workflow-scoped `PENDING_MIGRATIONS` appear in the ledger.
- The checked-in validator classifies the first three pending names as reconciliation-only (`RECONCILE_ALREADY_PRESENT`) because they are structurally present, and the final three as apply-only (`APPLY_ONE_PENDING`) because they are structurally absent. This is the repository's static migration-gate classification, not an attempted migration. No migration was executed.
- For a backup-only snapshot, a reconciliation-stage selection is the only non-migrating path. Exact operation/migration still requires the workflow's inventory and SQL checksum validation. No workflow was dispatched.

### Workflow and restore-path clarification
- `.github/workflows/b2-archive.yml` is not the correct live App Preview path. Its dispatch gate intentionally fails closed while `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false`; do not dispatch or bypass it.
- The correct path is `.github/workflows/app-preview-backup.yml`. It validates exact Integration SHA, operation/migration pairing, 22-directory migration inventory and SQL checksum before protected environments. It uses `app-preview-backup` for export URL/audience, Age PQ recipient, DB OID/system-identifier pin and dedicated B2 write credentials, then `app-preview-backup-readback` for dedicated read credentials and exact ciphertext/manifest/provenance SHA read-back.
- That workflow performs encrypted export/upload and remote B2 read-back. It does **not** execute offline restore. Restore is separate and offline via `scripts/backup/restore-app-preview-offline.sh`, using the exact downloaded ciphertext, manifest, Sigstore provenance, fresh trusted-root snapshot, offline Age private identity and minisign signing key, targeting only a fresh local disposable PostgreSQL 17 database.
- The live Worker read-only audit shows `HEAVIX_BACKUP_EXECUTION_ENABLED=false`, `HEAVIX_APP_PREVIEW_DATABASE_OID` present, and the export-enabled flag, export audience and system-identifier pin absent. No secret values were read. Live DB OID is 5, but the protected Worker/GitHub OID secret was not read or compared. Authoritative provider system identifier is not available from current evidence and must not be guessed or fetched through privileged SQL; it remains an out-of-band pin gate.
- GitHub Environment secret/variable metadata could not be inspected with the current GitHub connector. Signed-in browser inspection did not start because the browser-automation wallet balance was $0.00. No UI change or workflow dispatch occurred. Protected environment provisioning is unverified, not asserted missing.

### Safety and remaining gates
- No Worker binding/secret mutation, GitHub Environment secret/variable mutation, workflow dispatch, live Preview export, B2 upload/read-back, offline restore, migration, seed, Store DB or Production operation occurred. Execution flag remains false. Backblaze B2 is the only archive target; R2 remains out of scope.
- Remaining gates: verify protected Worker export bindings and OID/system-identifier pins from authoritative sources; verify GitHub Environment variable/secret presence and approval restrictions without exposing values; verify B2 versioning/retention/Object Lock; dispatch only the dedicated App Preview backup from canonical Integration after those gates; verify B2 read-back/provenance; restore the same ciphertext offline into disposable PostgreSQL 17 and verify signed minisign attestation.
- Estimate after protected configuration and identity gates are verified: 1–2 hours for export/upload/read-back and 2–4 hours for offline restore/reconciliation/attestation. No honest calendar finish is available before those prerequisites are met.


## Structural verification addendum — reconciliation-stage snapshot — 2026-12-21

A second read-only SQL inspection of the live App Preview database verified the schema effects of the first three workflow-scoped migrations:
- `20261207130000_sell7_dynamic_attributes_listing_link`: `SellIn7DaysApplication.attributeValues` (jsonb), `listingId` (nullable text), and `SellIn7DaysApplication_listingId_fkey` are present.
- `20261208190000_monthly_listing_quotas_and_featured_expiry`: `Listing.featuredUntil`, `Listing.featuredSource`, and `SubscriptionPlan.monthlyOrdinaryListings` are present.
- `20261210120000_add_listing_quota_runtime_schema`: `ListingQuotaUsage` exists with its primary key and both expected indexes (`ListingQuotaUsage_listingId_idx`, `ListingQuotaUsage_sellerId_periodStart_quotaType_idx`).

Combined with the live migration ledger (the six workflow-scoped pending migration names are absent) and the checked-in validator policy, this confirms the first three migrations are structurally present but not recorded in `_prisma_migrations`; they are reconciliation-only and historical SQL must not be re-executed. The final three remain apply-only and were not selected.

**Backup-only candidate identified (not dispatched):** `operation=RECONCILE_ALREADY_PRESENT`, `migration_name=20261207130000_sell7_dynamic_attributes_listing_link`, exact canonical Integration source SHA `5e86956a8629fc2794f5fdb65ad17282d40352db`. This is a snapshot-stage label only; no migration execution is part of the backup workflow. The dedicated workflow still performs its own exact source SHA, 22-directory inventory and migration SQL checksum validation.

No live database writes, DDL, migration, seed, backup dispatch, B2 transfer or restore occurred during this inspection. The live OID remains 5; protected OID and provider system-identifier pins still require a non-secret comparison against authoritative protected configuration. GitHub Environment secret/variable provisioning and B2 retention/versioning remain unverified.


## Integration deployment dependency — 2026-12-21

A direct file-existence check against canonical branch `integration/preview-readiness-workerd-2026-11-15` returned 404 for all three new PR artifacts:
- `.github/workflows/app-preview-backup.yml`
- `src/app/api/internal/backup/app-preview-export/route.ts`
- `scripts/backup/restore-app-preview-offline.sh`

They exist on PR #755's feature head only. The dedicated workflow's own job conditions require the canonical Integration ref. Therefore it cannot perform a real backup while it exists only in the feature branch; the workflow and export endpoint must first be admitted to Integration through the repository's protected PR process, then the Preview Worker must be deployed/configured. Manually dispatching the workflow from the feature branch would fail its canonical-ref conditions and is not an acceptable workaround.

This creates a strict dependency chain:
1. Complete exact-head CI on the final PR head.
2. Independent security review of the OIDC/export, replay guard, migration-stage export, B2 write/read and offline restore changes.
3. Owner-approved merge of PR #755 into Integration only (not main/Production).
4. Deploy the reviewed Integration version to the Preview Worker with the required endpoint bindings, while keeping `HEAVIX_BACKUP_EXECUTION_ENABLED=false` until the protected identity/configuration gates are verified.
5. Verify GitHub Environments and B2 retention/versioning; then dispatch the backup-only reconciliation snapshot, verify B2 read-back, and perform offline PostgreSQL 17 restore.

No merge, deployment, workflow dispatch or live backup was performed. The PR remains open/unmerged. The user has asked to continue, but the protected branch/review gate is not bypassed by tool access or by the presence of a mergeable flag.


## Apply-only migration absence check — 2026-12-21 (read-only)

A final read-only query against live App Preview confirmed that the effects of the three apply-only migrations are absent:
- `SellIn7DaysApplication.mediaAssetIds` is absent and table `SellIn7DaysUploadGrant` is absent.
- Table `HomepageLayoutSettings` is absent.
- Auction private-invitation columns (`visibility`, `sealedBids`, `sellerDecision`, `sellerDecisionAt`, `sellerDecisionById`) and table `AuctionInvite` are absent.

This independently confirms the migration-stage boundary: the first three pending migrations are structurally present and ledger-unrecorded (reconciliation-only); the final three are structurally absent (apply-only). For the requested backup-only operation, use only the reconciliation stage candidate; do not run any apply-only migration. This query was read-only; no DDL or data mutation occurred.



## Exact-head CI, Integration drift control, and zero-cost tooling — 2026-12-21

- Rechecked PR #755 against canonical Integration (the head of draft PR #340, branch `integration/preview-readiness-workerd-2026-11-15`). Exact comparison is **120 commits ahead / 0 behind**. The PR is not behind Integration at this checkpoint. Continue checking this comparison after every material update; do not allow a nonzero behind count to accumulate.
- PR #755 exact head: `ae3971bd2177da09057e979669510d956fd710d2`. Push CI `50684670572` and PR CI `50684672473` both completed SUCCESS. Seven substantive jobs passed in each. `Preview read-only paired migration diagnostics` and `Legacy archive inventory` were SKIPPED in each; skipped is not pass.
- B2 Archive run `50684672466` passed static YAML/Bash, Age crypto/tamper, and synthetic manifest/checksum checks. The actual archive/readiness jobs were SKIPPED. This is not a real B2 upload, read-back, or restore.
- PR #755 review API and inline review-comment inventory were empty at this checkpoint. Independent security review is still absent. Mergeable=true is not review approval and does not authorize bypassing branch protections.
- PR #340 is a DRAFT validation vehicle; its head is the canonical Integration branch. PR #755 remains open and unmerged.
- **Zero-cost project policy:** no paid capability, subscription, top-up, or paid automation may be introduced into HEAVIX. When a tool quota is exhausted, switch to an available free equivalent (including another already-connected plugin/connector). If no free equivalent is available, pause only that subtask and ask the owner to activate a free alternative. TinyFish is not to be topped up or treated as a project dependency. All other project tools are subject to the same rule.
- No merge, deployment, workflow dispatch, live Preview export, B2 transfer/read-back, offline restore, protected secret mutation, database write, migration, seed, Store DB, or Production operation occurred in this update. Keep `HEAVIX_BACKUP_EXECUTION_ENABLED=false`; R2 remains out of scope and Backblaze B2 remains the only archive target.


## 16.21 — ثبت اجرای پیگیری‌ها و تثبیت مرجع یگانه — 2026-12-21 (نسخهٔ 3.13)

این بخش، آخرین وضعیت اجرایی را جایگزین برداشت‌های قدیمی‌تر می‌کند. در صورت تعارض با بخش‌های تاریخی، این بخش و آخرین شواهد SHA/run ملاک‌اند.

### 16.21.1 — Single Source of Truth و حذف گزارش موازی

- تنها سند حاکمیتی، اجرایی و ثبت وضعیت پروژه همین فایل `docs/engineering/HEAVIX-OPS-001-execution-charter.md` است.
- محتوای گزارش موقت `docs/ops/reports/2026-12-21-preview-operations-report.md` در این سند ادغام شد و فایل موازی از شاخهٔ Integration حذف می‌شود. از این پس گزارش اجرایی مستقل ساخته نمی‌شود؛ Issue و PR comment فقط نقش پیگیری/ارجاع دارند و منبع حقیقت نیستند.
- تصمیم‌ها، نتایج، وضعیت PASS/FAIL/BLOCKED، شواهد، ریسک‌ها و اقدام بعدی باید در همین سند ثبت شوند.

### 16.21.2 — وضعیت شاخه و PRها

- شاخهٔ canonical Integration ابتدا روی `5117f738c3da331ea845e599b0bd86ee95d0c340` قرار داشت؛ سپس commit `0860702eac50c2556fb321b6cfb2a92cf2a51c21` ارتقای workflowهای Preview و تجمیع سند را ثبت کرد؛ commit مستندسازی جزئیات دو عملیات `4df027232f97b334ddded570c65183933e7637fa` و commit هم‌ترازی وضعیت سند `0e416cb5e322b7c30c0756ba1c8d729a583dd52f` بودند. commit اصلاح محدودیت Prisma و سند `d46c68f5b502b248f4cf0ad26be1f4f3578b6490` و هفت commit نگهداری Actionها تا head فعلی `2074256eb52d0a0a57f80c8cb654c4d494bb08a3` نیز ثبت شدند. head فعلی Integration و PR #340 برابر `2074256eb52d0a0a57f80c8cb654c4d494bb08a3` است؛ هفت commit آخر فقط نسخهٔ Actionها را تغییر دادند و منطق workflow را تغییر ندادند.
- PR #755 با تأیید مستقل reviewer `dellk00k` فقط به Integration ادغام شده است؛ merge commit: `23080e32dd6b4959984896e0f97563f00491d2c7`. این تأیید مجوز Main/Production، فعال‌سازی Worker، تغییر Secret، اجرای backup زنده یا migration/seed نیست.
- PR #340 همچنان OPEN و DRAFT است؛ base برابر Main با SHA `c5d66b5ddfde493c556224448f63ece2028692f1` و head همان Integration است. مقایسهٔ فعلی پس از commit `2074256`: 2434 commit ahead و صفر behind. هیچ merge به Main انجام نشده و Main دست‌نخورده است.
- اجرای CI روی commit `5117f738c3da331ea845e599b0bd86ee95d0c340` با run `50786968897`، نتیجهٔ SUCCESS گرفت: هفت job اصلی PASS شدند؛ دو job تشخیصی `Preview read-only paired migration diagnostics` و `Legacy archive inventory`، SKIPPED ماندند و PASS محسوب نمی‌شوند.
- اجرای CI روی head فعلی `0860702eac50c2556fb321b6cfb2a92cf2a51c21` با run `50788438267` نیز SUCCESS گرفت: هفت job اصلی PASS شدند، از جمله `verify` و `docker-build-proof`؛ همان دو job تشخیصی SKIPPED ماندند و PASS محسوب نمی‌شوند.

### 16.21.3 — جزئیات دو عملیات اجرایی و مدرک backup

#### عملیات ۱ — SALE listing browser acceptance
- Workflow: [50690709843](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50690709843)، job `sale-listing-browser-e2e` با شناسهٔ `156417108610`، نتیجهٔ SUCCESS، زمان اجرا حدود 1m57s.
- محیط کاملاً ایزوله: PostgreSQL 17 موقت و loopback-only با نام `heavix_sale_browser_test` و Playwright Chromium `141.0.7390.37`. این عملیات به دیتابیس Production یا Preview زنده متصل نشد.
- مسیر واقعی wizard فروش، مراحل 1 تا 8 را طی کرد: location cascade، قیمت، بارگذاری تصویر، review و انتخاب promotion یک‌باره.
- درخواست `POST /api/listings` با نوع SALE، دستهٔ CATALOG، قیمت و تصویر ثبت شد. رکورد با وضعیت PENDING و seller/category/price صحیح ذخیره شد؛ `ListingImage` به asset مربوط در B2 اشاره کرد و sidecar مربوط به B2 در وضعیت ATTACHED به Listing متصل شد.
- listing در feed عمومی ناشناس تا قبل از moderation نمایش داده نشد؛ replay تکراری همان listing ID را برگرداند و رکورد تکراری ایجاد نکرد؛ تأیید moderation به وضعیت PUBLISHED و مقدار `publishedAt` منجر شد.
- شناسهٔ listing آزمایشی: `cmxwglaq100023q2c5345500b`؛ slug: `heavix-isolated-sale-browser-acceptance-3224066c`. این Run artifact منتشر نکرد.
- نتیجه فقط پذیرش مرورگر روی fixture موقت است و به‌تنهایی سلامت Worker زنده یا آمادگی Production را اثبات نمی‌کند.

#### عملیات ۲ — paired encrypted Preview backup and restore

- Workflow: [50782909682](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50782909682)، job `paired-backup` با شناسهٔ `156713587443`، نتیجهٔ SUCCESS، زمان اجرا 1m46s، commit `2cdcc026729ed1d0f95a62e932d373b5869980c8`.- Age نسخهٔ 1.4.0 نصب شد؛ self-test رمزگذاری/رمزگشایی Post-Quantum موفق بود؛ recipient و identity هر دو Post-Quantum بودند و recipient مشتق‌شده با recipient پیکربندی‌شده تطبیق داشت.
- بررسی presence/format مقادیر محافظت‌شده، هویت هر دو دیتابیس Preview، TLS و read-only session-mode موفق بود.
- dumpهای Main و Store و manifest رمزگذاری‌شده تولید شدند؛ فایل‌های plaintext پیش از upload حذف شدند؛ objectهای رمزگذاری‌شده به Backblaze B2 رفتند؛ remote read-back و checksum رمزگذاری‌شده موفق بود.
- هر دو dump رمزگشایی شدند، checksum plaintextها موفق بود و restore rehearsal هر دو دیتابیس روی PostgreSQL 17 موقت پایان یافت. شمار جدول‌های restore‌شده: Main = 130 و Store = 36.
- مراحل RBAC seed، global brand seed و App Preview model-name migrations همگی SKIPPED بودند؛ هیچ migration یا seed در Preview اجرا نشد.
- هیچ Production database/deployment، Main، DNS، R2 یا Secret تغییر نکرد.

#### مدرک و صحت فایل

- اجرای paired backup/restore: workflow `50782909682`، نتیجهٔ SUCCESS؛ artifact ID `17428384578`، نام `heavix-preview-paired-backup-evidence`، اندازهٔ 481 بایت، انقضای GitHub: `2026-12-24T10:44:34Z`.
- فایل ZIP از GitHub دریافت و SHA-256 آن محاسبه شد: `4466a87b169c0fc5e17ec92f9ffb73fb570d8fc44e895e633d834a4895eb2203`.
- محتوای فایل evidence: backup SHA `2cdcc026729ed1d0f95a62e932d373b5869980c8`؛ backup prefix برابر `preview/paired/2026/12/21/2cdcc026729ed1d0f95a62e932d373b5869980c8/50782909682-1`.
- SHA-256 objectهای رمزگذاری‌شده: `main.dump.age` = `db564482e0e5f41a42cc568f629e289bb73b5f30208b9652e22e7b3e7bbd0655`؛ `store.dump.age` = `6963ffa1420a6c4b6201c34e3dbc7bc516f9fe429f65e6ec1109f69264f57f08`؛ `manifest.txt.age` = `764f40fd9cb467f5f1f876f77daf877dce414dbb8b8f0f1d7abf00e5c98dd9c7`.
- ZIP با ابزار GitHub دریافت شد و در فضای فایل همین گفت‌وگو موجود است؛ SHA-256 محاسبه‌شده روی فایل دریافت‌شده دقیقاً با مقدار ثبت‌شده در این سند برابر است: `4466a87b169c0fc5e17ec92f9ffb73fb570d8fc44e895e633d834a4895eb2203`. محتوای ZIP نیز بازبینی شد و فقط `backup-evidence.txt` (543 بایت) را دارد. این کار به معنی ذخیرهٔ دائمی در B2 یا آرشیو آفلاین مالک نیست. مالک باید فایل دریافت‌شده را در محل آرشیو مصوب نگهداری کند و hash را پس از کپی نهایی دوباره بررسی کند.
- محتوای artifact فقط evidence/checksum و شناسه‌های اجرا را دربر دارد؛ dump دیتابیس و کلید خصوصی یا Secret داخل ZIP نیست. مهلت `2026-12-24T10:44:34Z` فقط retention همین کپی موقت GitHub Actions Artifact است؛ با پایان آن فقط ZIP از فهرست artifactهای Actions حذف می‌شود، نه مخزن GitHub، کدها، شاخه‌ها، PRها، Issueها، سند OPS-001 یا اشیای مستقل رمزگذاری‌شده در B2. B2 همچنان تنها مقصد ذخیره‌سازی مجاز است؛ R2 خارج از دامنه است.

### 16.21.4 — ممیزی read-only ساختار App و Store Preview

- منبع مقایسه: `prisma/schema.prisma` و `prisma/store/schema.prisma` روی Integration؛ introspection مستقیم دیتابیس‌ها فقط‌خواندنی بود و هیچ DDL، DML، migration یا seed اجرا نشد.
- Store Preview: 34 مدل Prisma در برابر 36 جدول واقعی؛ هیچ جدول یا ستون مورد انتظار مفقود و هیچ ستون اضافهٔ غیرمنتظره‌ای یافت نشد. نتیجه: PASS برای ساختار فعلی Store.
- App Preview: 132 مدل Prisma در برابر 130 جدول واقعی؛ هیچ ستون اضافهٔ غیرمنتظره‌ای یافت نشد. تفاوت‌ها دقیقاً با migrationهای apply-only هنوز اجرا‌نشده منطبق‌اند:
  - جدول‌های غایب: `AuctionInvite`، `HomepageLayoutSettings` و `SellIn7DaysUploadGrant`.
  - ستون‌های غایب: `Auction.visibility`، `Auction.sealedBids`، `Auction.sellerDecision`، `Auction.sellerDecisionAt`، `Auction.sellerDecisionById` و `SellIn7DaysApplication.mediaAssetIds`.
  - ساختارهای reconciliation-only از قبل موجودند: `SellIn7DaysApplication.attributeValues/listingId` و FK آن، فیلدهای `Listing.featuredUntil/featuredSource)، `SubscriptionPlan.monthlyOrdinaryListings) و جدول `ListingQuotaUsage`.
- نتیجهٔ App: PASS فقط برای وضعیت stage-0 / pre-apply؛ اختلاف‌های بالا نقص غیرمنتظره تلقی نمی‌شوند، زیرا متعلق به migrationهای apply-only هستند. شکست workflow قدیمی `50690709602` به علت مقایسهٔ full-schema با وضعیت مرحله‌ای است؛ آن شکست مجوز اجرای migration نیست.
- هر migration apply-only همچنان BLOCKED تا مجوز جداگانهٔ مالک، backup تازه و پذیرش مستقل. Store و App هیچ تغییری دریافت نکرده‌اند.

### 16.21.5 — ممیزی دسترسی و طراحی least-privilege برای Backup

- نقش مؤثر اتصال App Preview برابر `prisma_application` است؛ `SUPERUSER`، `CREATEDB`، `CREATEROLE` و `BYPASSRLS` ندارد و مجوز CREATE روی خود database ندارد.
- ممیزی مجوز مؤثر روی 130 جدول عمومی نشان داد: SELECT روی 130، INSERT روی 130، UPDATE روی 130، DELETE روی 130 و TRUNCATE روی صفر جدول. بنابراین این نقش در سطح داده write-capable است؛ read-only بودن transaction و facade در کد، محدودیت واقعی Role در PostgreSQL نیست.
- Export فعلی از `SET TRANSACTION READ ONLY`، RepeatableRead و facade مبتنی بر `findMany` استفاده می‌کند؛ این‌ها دفاع‌های تکمیلی‌اند و جایگزین DB-role least privilege نیستند.
- طرح پیشنهادی قبل از هر enablement:
  1. اتصال مجزای Worker/Backup با متغیر/Secret اختصاصی؛ هرگز از credential عمومی اپلیکیشن برای Export استفاده نشود.
  2. Role مستقل با حداقل CONNECT و USAGE و SELECT فقط روی allowlist جدول‌های manifest همان migration stage و SELECT روی sequenceهای لازم؛ بدون INSERT/UPDATE/DELETE/TRUNCATE/CREATE، مالکیت جدول، SUPERUSER، CREATEDB، CREATEROLE یا BYPASSRLS.
  3. Replay guard فعلی از unique `AuditLog.idempotencyKey` برای claim اتمیک استفاده می‌کند؛ به Role خواندنی مجوز نوشتن عمومی روی AuditLog داده نشود. این claim باید از طریق تابع محدود و بازبینی‌شده با `SECURITY DEFINER`، search_path ثابت و EXECUTE محدود، یا مخزن اتمیک مستقلِ مصوب انجام شود.
  4. تست منفی در CI باید اثبات کند Role نمی‌تواند INSERT/UPDATE/DELETE/TRUNCATE/CREATE انجام دهد و فقط allowlist را SELECT می‌کند.
- اسکریپت `scripts/rbac-create-readonly-role.sql` فقط در PostgreSQL موقت CI اجرا می‌شود و SELECT گسترده روی تمام جدول‌های fixture می‌دهد؛ این اسکریپت evidence ساخت Role برای Preview واقعی نیست و روی دیتابیس Preview اجرا نشده است.
- هیچ Role، connection string، Worker binding یا GitHub Secret در این مرحله ساخته/تغییر داده نشده است. طراحی و بررسی provider capability ادامه دارد؛ اجرای زنده نیازمند مجوز جداگانه است.

### 16.21.6 — رفع هشدار Node.js 20 در مسیر CI

- در commit `5117f738c3da331ea845e599b0bd86ee95d0c340`، فایل `.github/workflows/ci.yml` از 9 مورد `actions/checkout@v4` به `@v7` و از 4 مورد `actions/upload-artifact@v4` به `@v7` ارتقا یافت. در commit `0860702eac50c2556fb321b6cfb2a92cf2a51c21` نیز `heavix-canonical-preview-deploy.yml` به checkout/upload-artifact v7 و cache v6 و `heavix-integration-preview.yml` به checkout v7 و cache v6 ارتقا یافت.
- CI دقیق همان SHA با run `50786968897` موفق شد. لاگ‌های jobهای verify و docker هیچ هشدار `Node.js 20 is deprecated` یا ارجاع به checkout/upload-artifact نسخهٔ 4 نداشتند. هشدار مستقل Next.js دربارهٔ middleware باقی است و با هشدار Node.js 20 یکی نیست.
- CI دقیق commit `0860702eac50c2556fb321b6cfb2a92cf2a51c21` با run `50788438267` نیز SUCCESS شد. لاگ‌های jobهای `verify` و `docker-build-proof` فاقد هشدار `Node.js 20 is deprecated` و فاقد ارجاع به checkout/upload-artifact/cache نسخهٔ 4 بودند. هشدار مستقل Next.js دربارهٔ middleware باقی است و با هشدار Node.js 20 یکی نیست.
- پس از commit مستندسازی `0e416cb5e322b7c30c0756ba1c8d729a583dd52f`، CI دقیق همان SHA با run `50790201910` نیز SUCCESS شد: هفت job اصلی (`audit-transaction`، `tls-proof`، `docker-build-proof`، Cloudflare compatibility report-only، `phase-tests`، Workerd runtime smoke و `verify`) موفق شدند؛ دو job تشخیصی paired migration diagnostics و legacy archive inventory، SKIPPED ماندند و PASS محسوب نمی‌شوند.
- Inventory شاخهٔ Integration شش workflow با checkout v4 و یک workflow paired-backup با SHA ثابت checkout v4 را یافت. در هفت commit متوالی تا `2074256eb52d0a0a57f80c8cb654c4d494bb08a3` فقط action referenceها ارتقا یافتند: `legacy-provenance.yml` (checkout و upload-artifact)، `prisma-preview-workerd-proof.yml`، `preview-activate-three-catalogs.yml`، `heavix-pr376-canonical-preview-deploy.yml`، `app-preview-product-model-attributes-migration.yml`، `app-preview-first-product-model-attributes-migration.yml` و `prisma-preview-backup-to-b2.yml` (checkout و upload-artifact). checkout به v7 و upload-artifact به v7 تغییر کرد. هیچ‌یک از این workflowها dispatch یا اجرا نشدند؛ هیچ migration، seed، deploy، Secret یا DB تغییر نکرد.
- CI روی head نگهداری Actionها `2074256eb52d0a0a57f80c8cb654c4d494bb08a3` با run `50794371611` در حال اجراست؛ run قبلی `50793787231` روی SHA مستندسازی‌شدهٔ قبلی با concurrency لغو شد و PASS محسوب نمی‌شود.

### 16.21.7 — وضعیت واقعی Preview Worker

- ممیزی read-only از Cloudflare در `2026-12-21T11:42:05Z` وجود Worker با نام `heavix-preview` را تأیید کرد. deployment ID برابر `6a4d24fe-7be5-4f85-b7aa-7c350e56afdc`، version ID برابر `61cf13df-021f-4a23-bc76-001780753500` و rollout برابر 100% است؛ workers.dev فعال و Preview version URL برابر `https://61cf13df-heavix-preview.heavixir.workers.dev` گزارش شد. نمودار read-only Cloudflare bindingهای ASSETS، D1 cache، KV cache و self-reference Worker را نیز نشان داد.
- این داده اثبات وجود و rollout deployment است، نه اثبات سلامت endpoint یا رفتار کامل برنامه. تلاش HTTP مستقیم برای `/` و `/api/health` از محیط این نشست به‌دلیل عدم دسترسی شبکه/DNS در ابزار اجرا نشد؛ این خطا هیچ دلالتی بر DOWN بودن Worker ندارد. پاسخ HTTP health هنوز تأیید نشده است.
- workflow canonical Preview به‌صورت `workflow_dispatch` است و PR #340، SHA دقیق Integration، Main base و تأیید reviewer محیط محافظت‌شده را لازم دارد. ابزار متصل GitHub در این نشست امکان dispatch ندارد و مسیر browser automation پولی نیز استفاده نشد؛ بنابراین deploy/health verification عملیاتی همچنان BLOCKED است.
- هیچ deploy، تغییر flag، secret، variable، route یا binding انجام نشده است. وضعیت fail-closed حفظ می‌شود.

### 16.21.8 — ترتیب ادامهٔ کار

1. ZIP مدرک با SHA-256 برابر 4466a87b169c0fc5e17ec92f9ffb73fb570d8fc44e895e633d834a4895eb2203 از GitHub دریافت و در این گفت‌وگو بازبینی شد؛ مالک هنوز باید آن را در آرشیو مصوب B2/آفلاین نگهداری کند و hash را پس از ذخیرهٔ نهایی دوباره محاسبه کند. مهلت 24 دسامبر فقط کپی موقت GitHub Actions Artifact را حذف می‌کند.
2. CI دقیق head مستندسازی `0e416cb5e322b7c30c0756ba1c8d729a583dd52f` با run `50790201910` موفق شده است؛ در تغییرات بعدی نیز CI باید روی SHA دقیق همان تغییر بررسی شود. skippedها همچنان PASS نیستند.
3. دسترسی عمومی Preview در هر دو URL تأیید شده است؛ برای بستن کامل دروازهٔ runtime، مسیرهای API، احراز هویت، اتصال DB و عملیات نوشتن باید با آزمون‌های کنترل‌شدهٔ مجاز بررسی شوند. اجرای workflow محافظت‌شده همچنان نیازمند مسیر dispatch و reviewer محیط است.
4. با توجه به عدم پشتیبانی Prisma Postgres از Custom Roles، ساخت DB-role read-only در همین Provider متوقف است؛ محدودیت را با کنترل‌های application-layer و جداسازی replay guard بررسی کند. هر تغییر Provider یا connection string/Secret نیازمند تصمیم و مجوز جداگانه است.
5. PR #340 تا عبور از دروازه‌های CI، schema، Preview runtime، امنیت و review مستقل DRAFT باقی بماند.
6. هیچ Main/Production، R2، migration یا seed در این مراحل مجاز نیست مگر با مجوز مستقل مالک.



### 16.21.9 — دریافت artifact، توضیح retention و بررسی دسترسی عمومی Preview

- Artifact شمارهٔ 17428384578 با ابزار رسمی دانلود GitHub دریافت شد. فایل ZIP در محیط گفت‌وگو موجود است؛ SHA-256 محاسبه‌شده برابر 4466a87b169c0fc5e17ec92f9ffb73fb570d8fc44e895e633d834a4895eb2203 و با مقدار ثبت‌شدهٔ قبلی برابر است.
- ZIP فقط یک فایل متنی به نام backup-evidence.txt با اندازهٔ 543 بایت دارد؛ هیچ dump دیتابیس، کلید خصوصی یا Secret در ZIP نیست. این artifact مدرک/manifest است و جایگزین backupهای رمزگذاری‌شده در B2 نیست.
- مهلت انقضای GitHub Artifact در 2026-12-24T10:44:34Z فقط برای فایل موقت GitHub Actions است. حذف آن فایل، مخزن GitHub، کد، تاریخچه، شاخه‌ها، PRها، Issueها، سند OPS-001 یا objectهای جداگانهٔ Backblaze B2 را حذف نمی‌کند.
- دسترسی عمومی محتوایی هر دو URL زیر به‌صورت فقط‌خواندنی بررسی شد و صفحهٔ اصلی HEAVIX از هر دو قابل دریافت بود: https://heavix-preview.heavixir.workers.dev و https://61cf13df-heavix-preview.heavixir.workers.dev. نتیجه PUBLIC_PREVIEW_HTTP_CONTENT = PASS است؛ این بررسی به‌تنهایی status code خام، API/auth/DB یا تراکنش را تأیید نمی‌کند.
- Cloudflare deployment read-only، rollout برابر 100% برای version 61cf13df-021f-4a23-bc76-001780753500 را نشان داد. هیچ deployment یا تنظیمی تغییر نکرد.
- ابزار اتصال GitHub در این نشست workflow_dispatch برای مسیر canonical Preview ارائه نمی‌کند و ابزار Backblaze B2 نیز در دسترس نیست؛ بنابراین آرشیو دائمی B2 و اجرای workflow محافظت‌شده هنوز تکمیل نشده‌اند.

### 16.21.10 — CI آخرین مستندسازی و تفسیر دقیق نتیجه

- CI روی head 0e416cb5e322b7c30c0756ba1c8d729a583dd52f با run 50790201910 موفق شد: هفت job اصلی PASS و دو job تشخیصی SKIPPED.
- commit مستندسازی بعدی ae28ad72eae4ce158b4e4fb302aea2cea2d0d434 فقط همین سند را تغییر داد و هیچ کد یا workflow اجرایی را عوض نکرد. برای آن commit، runهای CI مربوط به push و PR با concurrency لغو شدند؛ یک run مستقل Backblaze B2 Archive فقط اعتبارسنجی YAML را PASS کرد و دو مرحلهٔ آرشیو/backup را SKIPPED گذاشت. این وضعیت نباید به‌عنوان اجرای موفق کامل CI یا آرشیو B2 تعبیر شود.
- CI کامل قبلی روی SHA 0e416cb5 همچنان آخرین CI کامل موفق برای کد و workflow است؛ برای هر تغییر کد/Workflow بعدی CI کامل روی SHA دقیق همان تغییر لازم است.


## 16.22 — بازبینی محدودیت واقعی least-privilege در Prisma Postgres — 2026-12-21 (نسخهٔ 3.12)

### 16.22.1 — محدودیت قطعی Provider

- مستند رسمی Prisma Postgres صریحاً اعلام می‌کند Custom PostgreSQL roles پشتیبانی نمی‌شوند؛ اجرای `CREATE ROLE` با خطای `restricted superuser cannot create roles` شکست می‌خورد. همهٔ connection credentialها برای یک دیتابیس همان USER و سطح دسترسی کامل را دارند؛ امکان ساخت credential فقط‌خواندنی یا محدود به جدول/Schema/Role وجود ندارد. منابع: [Prisma Postgres FAQ — custom roles](https://www.prisma.io/docs/postgres/faq#can-i-create-my-own-database-roles) و [Connecting to Prisma Postgres — access and permissions](https://www.prisma.io/docs/postgres/database/connecting-to-your-database#access-and-permissions).
- فهرست read-only workspace نشان داد پروژه‌های `heavix-app-preview` و `heavix-store-preview` هر دو در منطقهٔ Frankfurt و وضعیت ready هستند. در App Preview چند connection نام‌گذاری‌شده از جمله `heavix-preview-worker`، `heavix-preview-app-worker` و `heavix-preview-direct-cli-backup` وجود دارد؛ در Store Preview نیز connectionهای Worker و recovery موجودند. فقط metadata نام/شناسه/زمان ایجاد خوانده شد؛ هیچ connection string یا Secret دریافت، ایجاد، حذف یا تغییر داده نشد.
- بنابراین پیشنهاد قبلی برای ساخت Role واقعی read-only در همان Prisma Postgres قابل اجرا نیست و نباید `CREATE ROLE` یا GRANT/REVOKE برای ایجاد چنین نقشی روی این Provider امتحان شود. فایل `scripts/rbac-create-readonly-role.sql` فقط fixture محلی CI است و به‌هیچ‌وجه گواه امکان Role سفارشی در Prisma Postgres نیست.
- ساخت connection string نام‌گذاری‌شدهٔ جداگانه فقط چرخش/ابطال مستقل credential را تسهیل می‌کند؛ سطح مجوز آن را کاهش نمی‌دهد و نباید با least-privilege اشتباه گرفته شود.

### 16.22.2 — ممیزی مسیرهای Backup فعلی

- Workflow جفتی `prisma-preview-backup-to-b2.yml` پیش از dump، TLS، `pg_control_system()` و شناسهٔ واقعی system identifier را با مقدار مورد انتظار بررسی می‌کند؛ همچنین `transaction_read_only` و `default_transaction_read_only` را می‌سنجد و `pg_dump` را با `PGOPTIONS=-c default_transaction_read_only=on` و `--serializable-deferrable` اجرا می‌کند. خود workflow صریحاً اعلام می‌کند credentialهای Prisma Postgres full-access هستند؛ این کنترل‌ها read-only session و رفتار ثابت job را اثبات می‌کنند، نه DB-role least-privilege.
- مسیر App logical export در `src/app/api/internal/backup/app-preview-export/route.ts` از `db` مشترک برنامه استفاده می‌کند. `findMany`-only facade و transaction read-only محدودیت‌های application-layer هستند؛ replay guard در `src/lib/backup/app-preview-backup-replay-guard.ts` با INSERT محدود در `AuditLog` claim می‌سازد. در نتیجه credential زیربنایی همچنان full-access است.
- در همان route، `system_identifier` از protected Worker environment pin خوانده و در پاسخ بازتاب داده می‌شود؛ خود route آن را از `pg_control_system()` دیتابیس استخراج نمی‌کند. مقایسهٔ همان header با همان protected pin در workflow، به‌تنهایی اثبات مستقل cluster identity نیست. قبل از فعال‌سازی این مسیر باید system identifier با منبع مستقل واقعی، مثلاً preflight مستقیم runner با query مجاز `pg_control_system()` یا metadata معتبر Provider، تطبیق داده شود.
- هر دو فلگ `HEAVIX_BACKUP_EXECUTION_ENABLED` و `HEAVIX_APP_PREVIEW_EXPORT_ENABLED` باید تا پایان بازبینی و تست‌ها fail-closed باقی بمانند؛ هیچ enablement، Secret یا binding در این بررسی انجام نشده است.

### 16.22.3 — تصمیم و مسیر جایگزین منطبق با معماری فعلی

- Prisma Postgres طبق معماری مصوب حفظ می‌شود؛ بنابراین در این Provider ادعای DB-level least-privilege ممنوع است. کنترل‌های جبرانی قابل اتکا عبارت‌اند از OIDC محدود به repository/workflow/ref/environment و SHA دقیق، fail-closed flags، allowlist ثابت مدل/فیلد، facade فقط‌خواندنی، transaction read-only، TLS، session ثابت و dump دستوری ثابت، رمزگذاری Age پیش از خروج از runner و نگهداری B2.
- اگر connection نام‌گذاری‌شدهٔ مجزا برای Backup لازم شود، فقط برای rotation/revocation مستقل استفاده و در سند «full-access» برچسب‌گذاری شود؛ این کار به‌تنهایی مجوز جدید یا کاهش سطح دسترسی نیست.
- replay guard همچنان یک write path است و باید از export read path جدا و از نظر سطح اثر محدود شود؛ تا زمانی که جداسازی معتبر و تست منفی آن بازبینی نشده، endpoint فعال نشود. هیچ نقش SECURITY DEFINER یا role سفارشی را نمی‌توان بر فرض پشتیبانی Prisma Postgres طراحی/اجرا کرد.
- اگر الزام غیرقابل‌چشم‌پوشی مالک DB-level least-privilege باشد، تنها مسیر فنی تغییر به PostgreSQL provider پشتیبان custom roles است؛ این کار تغییر معماری است، با الزام فعلی Prisma Postgres تعارض دارد و کاملاً خارج از اختیار این اجراست مگر با تصمیم صریح و جداگانهٔ مالک. اکنون هیچ تغییر Provider پیشنهاد یا اعمال نمی‌شود.
- اقدام بعدی: (1) حفظ fail-closed؛ (2) بازبینی تست‌های منفی application-layer برای جلوگیری از هر متد غیرخواندنی و هر query خارج از manifest؛ (3) اصلاح/اثبات مستقل system-identifier در مسیر App logical export؛ (4) طراحی جداسازی replay guard بدون ادعای Role سفارشی؛ (5) اجرای Preview health فقط از مسیر workflow محافظت‌شده و reviewer مجاز؛ (6) بررسی B2 archive فقط پس از تصمیم مالک دربارهٔ پذیرش کنترل‌های جبرانی full-access یا تغییر Provider. Main/Production، migration، seed، Worker flag و Secret همچنان خارج از دامنه‌اند.


### 16.22.4 — دروازهٔ fail-closed برای B2 full archive

- فایل `.github/workflows/b2-archive.yml` دارای مرحلهٔ static-validation برای رویداد Pull Request است و job آرشیو را فقط برای `workflow_dispatch` روی شاخهٔ canonical Integration تعریف می‌کند.
- dispatch gate به‌صراحت `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=true` و نام Roleهای backup مستقل را لازم دارد؛ اگر این مقدار false باشد، پیش از تماس با دیتابیس fail می‌کند. خود اسکریپت نیز اعلام می‌کند Prisma Postgres full-access است و Custom Role پشتیبانی نمی‌شود.
- با توجه به محدودیت رسمی Provider در 16.22.1، این gate با معماری فعلی قابل عبور نیست. workflow نباید dispatch شود و هیچ‌یک از مراحل اتصال دیتابیس، dump، encryption یا upload این workflow اجرا نشده‌اند. اجرای static-validation یا syntax check، اجرای archive محسوب نمی‌شود.
- موفقیت workflow جفتی قبلی `50782909682` با read-only session و `pg_dump` ثابت، مجوز اجرای workflow کامل `b2-archive.yml` نیست؛ آن workflow دامنه و کنترل‌های متفاوتی دارد. برای اجرای آن باید ابتدا طرح جایگزین و پذیرش ریسک full-access توسط مالک به‌صورت مستقل تصویب شود؛ هیچ تصمیمی از جانب مالک فرض نمی‌شود.

### 16.22.5 — وضعیت CI پس از نگهداری Actionها

- هفت workflow باقی‌مانده در Integration به نسخه‌های Action مبتنی بر Node 24 ارتقا یافتند؛ تغییرات صرفاً به نسخهٔ actionها محدود بود و منطق workflowها، ورودی‌ها، دسترسی‌ها و secrets تغییر نکردند.
- اجرای CI روی SHA دقیق `2074256eb52d0a0a57f80c8cb654c4d494bb08a3` با run `50794371611` در حال اجراست. هفت job اصلی در این اجرا تعریف شده‌اند؛ دو job تشخیصی paired migration diagnostics و legacy archive inventory، SKIPPED هستند و PASS محسوب نمی‌شوند. نتیجهٔ نهایی تا پایان run اعلام نمی‌شود.

### 16.23 — نتیجهٔ CI پس از ارتقای Actionها و اصلاح قرارداد تست — 2026-12-21 (نسخهٔ 3.14)

#### 16.23.1 — علت قطعی شکست CI روی head قبلی

- head بررسی‌شده: `3879252feef5295bf74a56b26a32116010d3d3c6`.
- هر دو اجرای CI روی همان SHA شکست خوردند: Push run `50794724410` و PR run `50794733835`.
- در هر دو اجرا فقط Job `verify` و فقط مرحلهٔ `All contract + unit tests` شکست خورد؛ 3,482 تست از 3,483 تست موفق بودند و 321 فایل تست از 322 فایل تست موفق بودند. Typecheck، Lint، Docker build، phase tests، audit transaction، TLS proof، Cloudflare compatibility report-only و Workerd runtime smoke موفق شدند. دو Job تشخیصی paired migration diagnostics و legacy archive inventory در CI اصلی SKIPPED بودند و PASS محسوب نمی‌شوند.
- خطای منفرد در `tests/contract/paired-preview-migration-governance.test.ts:109` بود: assertion قدیمی انتظار `actions/upload-artifact@v4` داشت، درحالی‌که workflow مورد آزمون به‌درستی به `actions/upload-artifact@v7` ارتقا یافته بود. بنابراین این شکست، ناسازگاری تست قراردادی با نسخهٔ Action جدید است؛ شواهد موجود آن را خطای اجرای Backup یا خرابی برنامه نشان نمی‌دهد.
- این یافته از لاگ Job `verify` استخراج شد؛ هیچ دیتابیس Preview/Production یا سرویس خارجی در این تست تغییری نکرد.

#### 16.23.2 — اصلاح انجام‌شده

- در commit `cdb8b28c0fbb32865df7469f609a05523f6b9a84` فقط assertion همان تست از `actions/upload-artifact@v4` به `actions/upload-artifact@v7` تغییر یافت.
- فایل تغییرکرده: `tests/contract/paired-preview-migration-governance.test.ts`.
- این تغییر تستی است؛ workflow، منطق backup، Secret، database، migration، seed، Worker، Main و Production تغییر نکردند.
- CI روی commit جدید باید اجرا و نتیجهٔ دقیق آن بررسی شود؛ تا قبل از PASS کامل، CI سبز اعلام نمی‌شود.

#### 16.23.3 — نتایج workflowهای جانبی روی head قبلی

- PR run `50794733987` برای OpenNext real-route smoke (بدون DB credentials) با SUCCESS پایان یافت.
- B2 Archive run `50794733868`: YAML و embedded Bash static validation موفق؛ database identity dispatch gate و archive job هر دو SKIPPED. هیچ اتصال DB، dump، encryption یا upload انجام نشد.
- Legacy archive provenance inventory run `50794733860` موفق شد؛ این فقط inventory خواندنی است.
- هیچ‌یک از این نتایج جایگزین CI اصلی یا اجرای واقعی B2 archive نیست.

#### 16.23.4 — تصمیم حفظ اطلاعات GitHub و Artifact

- GitHub Actions Artifact فایل خروجی متصل به یک workflow run است و انقضای آن به‌تنهایی Workflow YAML، مخزن، commitها، branchها، PRها، Issueها یا کامنت‌ها را حذف نمی‌کند. نگهداری log و run retention سیاست جداگانه دارد؛ حذف کامل workflow run می‌تواند logها و artifactهای همان run را نیز حذف کند.
- Artifact `17428384578` مربوط به paired Preview backup فقط مدرک متنی/manifest است؛ dumpهای رمزگذاری‌شدهٔ واقعی در Backblaze B2 قرار دارند. Hash ZIP دریافت‌شده قبلاً ثبت شده است. این کپی هنوز باید توسط مالک در آرشیو دائمی مصوب B2/آفلاین ذخیره و hash آن پس از ذخیره مجدداً بررسی شود.
- برنامهٔ آرشیو پایدار باید شامل snapshot دوره‌ای Branch/PR/Issue/review state، metadata و logهای Runهای مهم، دانلود Artifactهای مهم قبل از انقضا، OPS-001 و checksum manifest باشد. لینک GitHub به‌تنهایی نسخهٔ پشتیبان مستقل نیست.
- انقضای Artifact GitHub هیچ دلالتی بر حذف objectهای Backblaze B2 ندارد؛ نگهداری B2 تابع چرخهٔ عمر/قواعد خود B2 است.

#### 16.23.5 — روشن‌سازی شبکه و سطح ریسک Prisma Postgres

- Prisma Postgres از endpoint عمومی دیتابیس با TLS اجباری استفاده می‌کند؛ اتصال برنامه نیز از همان endpoint عمومی عبور می‌کند و private network endpoint یا IP allowlist دیتابیس در مستندات فعلی ارائه نشده است. منبع: مستند رسمی Prisma دربارهٔ اتصال و محدودیت‌های شبکه.
- تمام credentialهای یک دیتابیس همان سطح دسترسی کامل را دارند؛ جدا کردن connection credential امکان چرخش/ابطال مستقل می‌دهد، نه محدودسازی دسترسی. تولید credential جدید به‌تنهایی credentialهای قبلی را باطل نمی‌کند؛ باید هر credential قدیمی به‌صورت مستقل حذف/ابطال شود.
- «خصوصی کردن» پروژه/کد/اپلیکیشن یا خارج کردن آن از نمایش عمومی، به‌خودی‌خود endpoint دیتابیس را از اینترنت خارج نمی‌کند. کنترل شبکه‌ای واقعی در این معماری همچنان TLS و محرمانگی credential است؛ هر دارندهٔ connection string معتبر می‌تواند به دیتابیس متصل شود.
- تصمیم معماری حفظ Prisma Postgres بدون جایگزینی پابرجاست. کنترل‌های جبرانی لازم: جداسازی Preview و Production به‌صورت منابع مستقل، عدم افشای DATABASE_URL در مرورگر/کد/لاگ، نگهداری صرفاً در secret store سمت سرور، credential مجزا برای هر سرویس با نام‌گذاری و rotation/revocation واقعی، OIDC محدود به repository/workflow/ref/environment و SHA دقیق، approval برای عملیات حساس، allowlist ثابت query/model/field در لایهٔ برنامه، transaction/session read-only برای export، رمزگذاری Age پیش از خروج backup از runner، B2 read-back/checksum و restore drill.
- این کنترل‌ها ریسک را کاهش می‌دهند اما معادل DB-level least-privilege یا private networking نیستند. اگر credential full-access افشا شود، امکان خواندن و تغییر دادهٔ همان دیتابیس وجود دارد. پروژه باید این ریسک باقیمانده را صریحاً ثبت کند؛ هیچ ادعای «بی‌خطر» یا «کاملاً ایزوله» مجاز نیست.
- هیچ تغییر Prisma resource، connection string، Secret، network setting، DB data، migration یا seed در این بازبینی انجام نشد.

#### 16.23.6 — ترتیب ادامه

1. بررسی CI روی commit `cdb8b28c0fbb32865df7469f609a05523f6b9a84`؛ فقط پس از تکمیل همهٔ Jobهای لازم و PASS دقیق همان SHA نتیجه ثبت شود.
2. بازبینی و اصلاح فقط بر اساس خطاهای واقعی CI؛ skippedها جدا از PASS گزارش شوند.
3. تکمیل snapshot فهرست PRهای باز/Draft و Issueهای باز، Review threads و workflow runs تعیین‌تکلیف‌نشده در آرشیو مستقل.
4. ادامهٔ بازبینی App logical export: آزمون منفی facade فقط‌خواندنی، جداسازی replay guard، و اثبات مستقل system identifier.
5. حفظ fail-closed برای export flags و B2 full archive تا عبور از کنترل‌ها و تصمیم صریح دربارهٔ پذیرش ریسک credential full-access.
6. هیچ Main/Production، R2، migration، seed، deploy، secret یا Worker binding تغییر نکند.


### 16.24 — Exact-head CI completion, Prisma backup coverage and immediate recovery posture — 2026-12-21 (version 3.15)

#### 16.24.1 — Exact-head CI and workflow results

Canonical Integration / PR #340 remains OPEN / DRAFT / NOT MERGED. Exact head verified from PR metadata:
`2988f68f8441847eeb7a54eee0a5f67d8552c015`.

- Push CI run `50797210838`: SUCCESS on exact head. Jobs `verify`, `phase-tests`, `audit-transaction`, `tls-proof`, `docker-build-proof`, `Workerd runtime smoke (no database)`, and `Cloudflare compatibility (report-only)` all SUCCESS. `Legacy archive inventory (read-only)` and `Preview read-only paired migration diagnostics` SKIPPED; not PASS.
- PR CI run `50797218942`: SUCCESS on exact head with the same seven substantive jobs SUCCESS; the two diagnostic jobs SKIPPED; not PASS.
- OpenNext PR real-route smoke `50797219034`: SUCCESS.
- Legacy archive/member hash inventory `50797218890`: SUCCESS; read-only inventory only.
- B2 Archive PR/static validation `50797219194`: static YAML/embedded Bash validation SUCCESS; database-identity dispatch gate SKIPPED and archive job SKIPPED. No database connection, dump, encryption or B2 upload occurred.
- Push OpenNext run `50797210852` was CANCELLED by concurrency/supersession; the exact-head PR OpenNext run `50797219034` succeeded and is the accepted exact-head smoke proof.
- The previous CI failure on head `3879252...` was one stale contract assertion expecting upload-artifact v4 after the workflow had moved to v7. The assertion was corrected in `cdb8b28c0fbb32865df7469f609a05523f6b9a84`; exact-head CI is now green on `2988f68...`.

#### 16.24.2 — Actual paired Preview B2 backup status

- Paired App + Store Preview backup workflow run `50782909682` remains SUCCESS, with its `paired-backup` job SUCCESS.
- It verified both Preview database identities, TLS and read-only session settings; created paired PostgreSQL dumps; encrypted with Age v1.4.0 PQ recipient; uploaded ciphertext and manifest to Backblaze B2; read the remote objects back; verified ciphertext checksums; decrypted and verified plaintext checksums; and restored both dumps into disposable PostgreSQL 17 (App/Main Preview: 130 tables; Store Preview: 36 tables).
- RBAC seed, brand seed and model-name migrations were all SKIPPED. No Main/Production data or schema was changed.
- This is a real successful encrypted B2 paired database backup and restore rehearsal. It is not the separate full Git-history/B2 archive workflow.
- GitHub evidence artifact `17428384578` is only a small text evidence/manifest file, not the database dumps. It was downloaded and its ZIP SHA-256 verified as `4466a87b169c0fc5e17ec92f9ffb73fb570d8fc44e895e633d834a4895eb2203`; its GitHub expiry is `2026-12-24T10:44:34Z`. The encrypted database objects already uploaded to B2 are independent of this artifact expiry. B2 lifecycle/versioning/Object Lock were not inspected and must not be assumed.
- No fresh paired B2 backup was dispatched during this continuation because the connected GitHub action surface exposes read/commit/comment operations but no workflow_dispatch operation. Do not claim a new backup was created.

#### 16.24.3 — Prisma provider-managed recovery coverage (new read-only finding)

Read-only Prisma metadata inspection was performed for the existing Preview databases only:

- App Preview database `db_ew8d6duermpt125paxaqorr9`: automated backup list empty; PITR is available on current plan for a rolling 12-hour window; returned `backupRetentionDays=0`, `windowHours=12`, oldest `2026-12-21T00:23:48.590Z`, newest `2026-12-21T12:13:48.590Z`.
- Store Preview database `db_cmtgxfrfwxw5mi77020tcnc3`: automated backup list empty; PITR is available on current plan for a rolling 12-hour window; returned `backupRetentionDays=0`, `windowHours=12`, oldest `2026-12-21T00:23:50.045Z`, newest `2026-12-21T12:13:50.045Z`.
- Thus Prisma PITR is a short-window recovery aid, not the durable backup strategy. The successful encrypted B2 paired backup is currently the durable external database backup evidence. No automated Prisma daily backup is present in the returned inventory.
- Read-only connection-label inventory found multiple historic `console-connection-string` entries plus named Worker/backup/Vercel connections. No connection values were read. Do not delete or rotate any connection until every runtime consumer is mapped and replacement credentials have been installed and verified; Prisma credentials all retain full database access.
- No Prisma project, database, connection string, credential, secret or environment variable was changed.

#### 16.24.4 — Prisma security decision and practical controls

- Prisma Postgres remains the selected provider. No provider replacement is proposed or authorized.
- Provider facts reconfirmed against current official Prisma docs: custom PostgreSQL roles are unsupported; every connection credential has full access to its database; credentials differ by password, not permission; generating a new credential does not automatically revoke old credentials; TLS is mandatory on public database endpoints. See official docs: https://www.prisma.io/docs/postgres/faq and https://www.prisma.io/docs/postgres/database/connecting-to-your-database.
- The current risk is material if any connection string is exposed, but it does not mean anonymous web visitors can connect without credentials. Treat all connection strings as privileged secrets.
- Keep the existing application-layer read facade restricted to explicit models/fields and findMany only; enforce bounded keyset pagination, row/byte/time ceilings and read-only transactions; keep Preview and Production resources separate; use dedicated connection names per consumer and revoke only after verified cutover; keep OIDC audience/repository/workflow/ref/SHA/environment restrictions; encrypt before B2 upload; perform remote read-back and disposable restore.
- The App Preview logical-export Worker route remains disabled/fail-closed. It checks database name and OID from the database, but the System Identifier in its response is currently the protected Worker pin echoed back, not an independent live database read. Do not enable this route until an independent, authoritative Provider metadata or approved preflight attests the same cluster identity.
- The one-time OIDC replay guard inserts a digest-scoped claim into `AuditLog` using the existing unique idempotency key. This write is deliberately outside the read-only export transaction; it means the endpoint is not globally zero-write, even though the exported data transaction is read-only. Keep this distinction explicit and test duplicate/replay rejection. Do not weaken the replay guard merely to claim a read-only endpoint.
- No privileged SQL result is accepted as the out-of-band System Identifier pin. The earlier diagnostic `pg_control_system()` query is not the approval source for changing protected pins.

#### 16.24.5 — Immediate next execution sequence

1. Preserve the successful paired Preview B2 workflow as the currently proven backup path. A new run must be manually dispatched by an authorized owner from the canonical Integration branch with target `PREVIEW_ONLY`, confirmation `BACKUP_PREVIEW_ONLY`, and all three optional actions explicitly `SKIP`; do not run any seed or migration.
2. Before claiming durable retention, owner must verify B2 bucket lifecycle/versioning/Object Lock and independently verify that the encrypted object prefix from run `50782909682` still exists. Do not assume GitHub artifact retention governs B2.
3. Build a GitHub operations archive as a separate, least-privilege workflow: snapshot branch/PR/Issue/review/run metadata and logs, download selected artifacts before expiry, create checksums, Age-encrypt payloads, upload/read-back in B2. It must not include DB credentials, JWTs, private keys or unredacted secrets. Use a dedicated B2 key and protected environment. The full archive workflow `b2-archive.yml` remains fail-closed until its explicit Prisma full-access blocker and all identity gates are resolved; static validation is not an archive.
4. Prisma scheduled backup automation cannot be considered active yet: GitHub scheduled workflows execute from the repository default branch; adding a schedule only on this non-default Integration branch will not run, and Main must not be modified or merged without the release gates. Until a separately authorized release/default-branch change, use owner-dispatched paired Preview backup runs and record every run.
5. Map each existing Prisma connection label to its actual consumer (Cloudflare Worker, Vercel Preview, backup workflow, local CLI) before creating replacements or deleting any historic credential. Rotation must be staged per Preview service, verify the new credential, then explicitly revoke the old one; Production remains excluded.
6. Continue App export work only after a supported independent System Identifier source is available; keep Worker flags false/absent. Preserve the existing AuditLog replay claim and add/retain negative tests for replay, unsupported query methods, unexpected models/fields and size/time limits.
7. PR #340 remains Draft; PR #745 remains open and non-Draft; no PR merge, Main/Production deployment, migration, seed, Worker binding/secret change or R2 operation is authorized by this checkpoint.


### 16.25 — Continuation after owner approval: backup dispatch blocker and PR review inventory — 2026-12-21 (version 3.16)

#### 16.25.1 — Attempted immediate paired-backup dispatch

- A browser-based attempt was made to dispatch the existing `HEAVIX Preview paired encrypted B2 backup` workflow on canonical Integration with:
  - target `PREVIEW_ONLY`
  - confirmation `BACKUP_PREVIEW_ONLY`
  - `rbac_seed=SKIP`
  - `brand_seed=SKIP`
  - `model_name_migration=SKIP`
  - all optional seed/migration confirmations empty.
- The automation provider rejected the request before browser execution because its wallet balance was `$0.00` (negative balance bucket). No GitHub workflow dispatch request was submitted and no new backup run was created.
- Do not retry the browser automation until the user funds the automation wallet. The previous successful B2 backup run `50782909682` remains the latest proven paired Preview backup.
- This limitation does not affect the already-uploaded B2 ciphertext from run `50782909682` or the previously downloaded evidence artifact; it only prevented starting a fresh run in this continuation.
#### 16.25.2 — Current Integration head and new CI after OPS documentation update

- OPS-001 v3.15 was committed as `f7bbb7af1861e1e67e26b4b60f55c50f439be3cb`; PR #340 now points to this exact head and remains OPEN / DRAFT / NOT MERGED.
- New exact-head CI triggered by the documentation-only commit:
  - Push CI `50800037489`: IN_PROGRESS at the time of this record. Workerd smoke, Cloudflare compatibility, audit transaction, phase tests and other completed jobs are SUCCESS; Verify and Docker remain in progress. Preview diagnostics and Legacy inventory are SKIPPED.
  - PR CI `50800046762`: IN_PROGRESS at the time of this record. Workerd smoke and Cloudflare compatibility have completed SUCCESS; Verify, Docker and remaining jobs are in progress. Preview diagnostics and Legacy inventory are SKIPPED.
  - OpenNext PR `50800046756`: IN_PROGRESS at the time of this record.
  - B2 Archive `50800046860`: static validation SUCCESS; database-identity gate and archive job SKIPPED.
  - Legacy archive inventory `50800046808`: SUCCESS; read-only inventory only.
- These are documentation-head checks, not a new code or backup change. Do not mark the new head green until all required jobs complete.
#### 16.25.3 — Complete open PR and review disposition inventory

- Current open PR inventory contains two entries:
  - PR #340: OPEN / DRAFT / NOT MERGED; Integration to Main; head `f7bbb7af1861e1e67e26b4b60f55c50f439be3cb`; 1,255 changed files. This is the broad Integration-to-Main roll-up and remains blocked from merge.
  - PR #745: OPEN / non-Draft / NOT MERGED; head `28f61f294ac0a159b93a79c53e8fd7e68e6e960b`; no review submissions or inline review threads returned in the current inventory.
- PR #340 has two inline review threads; both are resolved and outdated. The review history still contains an active `CHANGES_REQUESTED` review from `dellk00k` (submitted 2026-12-19 against older head `c8ae047...`). Later COMMENTED reviews do not withdraw this review. A separate DISMISSED review entry does not erase the still-present CHANGES_REQUESTED review. Do not dismiss or override it; request a fresh independent review after exact-head evidence is complete.
- PR #340 is not eligible for Main merge merely because the latest CI is green. The required same-SHA Preview acceptance, independent review, B2 archive/restore decision and release gates remain outstanding.
- Issue #758 remains OPEN and is a tracking checklist only; OPS-001 remains the sole source of truth.

#### 16.25.4 — Immediate controls

1. Preserve the existing successful B2 backup and run a fresh paired Preview backup as soon as the automation wallet permits the browser dispatch, or the owner dispatches it manually. Use only `PREVIEW_ONLY`; set RBAC seed, brand seed and model-name migration to `SKIP`.
2. Verify B2 object existence and retention with B2 Console/API access; do not infer object retention from the GitHub artifact.
3. Wait for runs `50800037489`, `50800046762`, and `50800046756` to complete and record the exact conclusions; skipped diagnostic jobs remain distinct.
4. Keep PR #340 Draft and unmerged. Obtain a fresh independent review to address the still-active CHANGES_REQUESTED review; do not dismiss it.
5. Keep PR #745 open until its scope and required checks are reviewed; no automatic merge.
6. Prisma remains selected. Its Preview PITR is 12 hours with no automated backup objects listed; B2 paired backup is the durable external recovery path until a longer retention mechanism is verified.
7. Do not change Main, Production, Prisma connections, Secrets, Worker flags/bindings, migrations, seeds, deployments or R2 in this phase.


### 16.26 — Current canonical head after v3.16 documentation and exact-head workflow ledger — 2026-12-21 (version 3.17)

- OPS-001 v3.16 documentation commit: `020ad81aab55bedfaf944a63459cf81af469ef0f`.
- At this checkpoint PR #340 is OPEN / DRAFT / NOT MERGED and its exact head is `020ad81aab55bedfaf944a63459cf81af469ef0f`. Main remains unchanged.
- Exact-head runs created by the v3.16 documentation commit:
  - Push CI `50800434321`: IN_PROGRESS at last check. Workerd no-DB smoke and Cloudflare compatibility SUCCESS; phase tests, TLS, audit transaction, Verify and Docker still running. Preview diagnostics and Legacy inventory SKIPPED.
  - PR CI `50800443997`: IN_PROGRESS at last check; substantive jobs still running; Preview diagnostics and Legacy inventory SKIPPED.
  - OpenNext PR `50800443850`: IN_PROGRESS at last check.
  - B2 Archive `50800443913`: static YAML/Bash validation SUCCESS; database-identity gate and archive job SKIPPED. No database or B2 archive action occurred.
  - Legacy archive inventory `50800443822`: SUCCESS; read-only inventory only.
- These results are from the current head before this v3.17 documentation commit. The v3.17 commit is documentation-only and will trigger another exact-head CI cycle. Its CI must be checked separately; do not infer success from the previous head.
- The previous exact-head code validation remains green on `2988f68f8441847eeb7a54eee0a5f67d8552c015`: Push `50797210838` and PR `50797218942` SUCCESS; OpenNext `50797219034` SUCCESS. This evidence is not substituted for the current documentation head.
- Current open PR inventory remains exactly PR #340 (Draft) and PR #745 (non-Draft). PR #340 retains one CHANGES_REQUESTED review; two inline threads are resolved/outdated. No merge is authorized.
- The fresh paired-backup dispatch attempt in §16.25 did not start because the browser automation wallet was empty. No workflow run was created. Last proven paired B2 backup remains `50782909682`; no new database backup was made during this continuation.
- The owner can run the paired backup manually from https://github.com/HEAVIXIR/z-ai-2/actions/workflows/prisma-preview-backup-to-b2.yml with branch `integration/preview-readiness-workerd-2026-11-15`, target `PREVIEW_ONLY`, confirmation `BACKUP_PREVIEW_ONLY`, and RBAC/brand/model-name migration selections all `SKIP`. Leave their confirmation fields empty. This action only backs up, encrypts, uploads, reads back, checksums and restores into disposable PostgreSQL; it does not migrate or seed when those selections are SKIP.
- Prisma App and Store Preview remain on 12-hour PITR, with no automated backup objects returned and `backupRetentionDays=0`. Preserve the existing B2 paired backup path; do not enable the separate full archive workflow while its explicit fail-closed Prisma credential blocker remains.


### 16.27 — v3.17 exact-head workflow ledger — 2026-12-21 (version 3.18)

- OPS-001 v3.17 commit and current PR #340 / Integration head: `200cf45113fca2e8dfbfc1b9772233ebca124741`.
- PR #340 remains OPEN / DRAFT / NOT MERGED; PR #745 remains OPEN / non-Draft / NOT MERGED. The active CHANGES_REQUESTED review on #340 remains a release blocker; its two inline threads are resolved/outdated.
- Exact-head runs created by v3.17 documentation commit:
  - Push CI `50800663300`: IN_PROGRESS at last check. Workerd no-DB, Cloudflare compatibility, TLS and phase tests are running; Verify and audit transaction are queued; Docker is in progress. Preview diagnostics and Legacy inventory SKIPPED.
  - PR CI `50800671122`: IN_PROGRESS at last check. Audit transaction and Workerd no-DB are running; other substantive jobs queued. Preview diagnostics and Legacy inventory SKIPPED.
  - OpenNext PR `50800671068`: IN_PROGRESS at last check.
  - Push OpenNext `50800663397`: CANCELLED by concurrency/supersession; the exact-head PR OpenNext run is the relevant one.
  - B2 Archive `50800670990`: static validation IN_PROGRESS at last check; identity gate and archive job SKIPPED. No live database/archive work occurred.
  - Legacy archive inventory `50800671092`: SUCCESS; read-only inventory only.
- These run conclusions are not final; do not mark v3.17 head green until all required jobs complete.
- The most recent attempt to launch a fresh paired Preview backup through browser automation was blocked before execution because the automation wallet balance was `$0.00`; no workflow dispatch was submitted. The latest proven paired B2 backup remains run `50782909682`. The owner may dispatch the same workflow manually with PREVIEW_ONLY, BACKUP_PREVIEW_ONLY and all seed/migration options set to SKIP.
- Prisma App and Store Preview PITR remains 12 hours with no automated backup objects listed and `backupRetentionDays=0`. Keep the successful B2 paired backup path; do not change provider, credentials, Worker bindings, Main or Production.


### 16.28 — اجرای موفق بکاپ جفت‌شده Preview و ادامه کنترل‌های نگهداشت — 2026-12-21 (version 3.19)

#### 16.28.1 — اجرای دستی مالک و نتیجه قطعی

- مالک اجرای workflow شماره `50802166047` را روی شاخه canonical Integration و commit دقیق `40bc9f6c2cd6adb2177d03c46ae70dde52a51e93` انجام داد.
- Workflow: `HEAVIX Preview paired encrypted B2 backup`; event برابر `workflow_dispatch`؛ وضعیت نهایی `completed / success`.
- Job یگانه `paired-backup` با شناسه `156778773093` موفق شد.
- کنترل شاخه، commit و تأیید صریح Preview موفق بود؛ age v1.4.0 نصب شد؛ بررسی مقادیر محیط محافظت‌شده و هویت هر دو دیتابیس Preview، TLS و read-only session mode موفق بود. یادآوری: credentialهای Prisma همچنان از نظر ارائه‌دهنده full-access هستند؛ session mode یک کنترل عملیاتی است و least privilege در سطح نقش دیتابیس محسوب نمی‌شود.
- dump هر دو دیتابیس تولید و رمزنگاری شد؛ اشیای رمز‌شده به Backblaze B2 ارسال و read-back شدند؛ بررسی checksum انجام شد؛ رمزگشایی و checksum محتوای plaintext و restore آزمایشی روی PostgreSQL 17 موفق بود.
- نتیجه restore: App/Main Preview برابر 130 جدول و Store Preview برابر 36 جدول.
- RBAC seed، global brand seed و model-name migration همگی `SKIPPED` بودند. هیچ migration یا seed در این اجرا انجام نشد.
- Prefix ثبت‌شده برای این اجرا: `preview/paired/2026/12/21/40bc9f6c2cd6adb2177d03c46ae70dde52a51e93/50802166047-1`.
- Artifact شواهد GitHub Actions:
  - ID: `17438580603`
  - نام: `heavix-preview-paired-backup-evidence`
  - اندازه: 480 bytes
  - SHA-256 digest: `f23d27ffe32332c4610965470ba0599d5370f3e906f1cc1146eb5976216db362`
  - انقضا: `2026-12-24T12:38:57Z`
  - این artifact صرفاً evidence metadata است، نه فایل dump رمز‌شده. انقضای artifact بر وجود اشیای مستقل B2 اثر ندارد.
- اجرای موفق و جزئیات: https://github.com/HEAVIXIR/z-ai-2/actions/runs/50802166047

#### 16.28.2 — وضعیت CI روی head دقیق Integration

تمام اجراهای زیر روی commit `40bc9f6c2cd6adb2177d03c46ae70dde52a51e93` تکمیل و موفق شدند:
- Push CI: `50800796648` — SUCCESS.
- PR CI: `50800807150` — SUCCESS.
- Backblaze B2 Archive: `50800807228` — SUCCESS در اعتبارسنجی workflow؛ با این حال database-identity gate و archive job همچنان SKIPPED بودند و این اجرا هیچ آرشیو زنده‌ای ایجاد نکرد.
- OpenNext runtime integration proof: `50800807090` — SUCCESS.
- Legacy archive provenance inventory: `50800807193` — SUCCESS؛ inventory فقط خواندنی است.
- این نتایج، موفقیت CI روی head جاری را ثابت می‌کنند؛ اما skipped بودن تشخیص‌های Preview و آرشیو زنده را نباید به‌عنوان اجرای موفق آن عملیات‌ها تفسیر کرد.

#### 16.28.3 — محدودیت ابزار و قاعده استفاده از ابزارهای رایگان

- مالک تصریح کرده است که هیچ قابلیت، سرویس یا ابزار پولی در پروژه مجاز نیست. بنابراین TinyFish و هر نوع شارژ/خرید برای آن از مسیر اجرا حذف می‌شوند و نباید مجدداً پیشنهاد یا استفاده شوند.
- اجرای `50802166047` به‌صورت دستی توسط مالک انجام شد و نشان داد که برای dispatch این workflow نیازی به ابزار مرورگر پولی نیست. از این پس از اتصال GitHub و ابزارهای رایگان/فعال موجود استفاده شود؛ هر اقدام نیازمند دسترسی حسابی که ابزار موجود ندارد، به‌عنوان blocker شفاف گزارش شود و دور زدن کنترل‌ها مجاز نیست.

#### 16.28.4 — گام بعدی و کنترل‌های باقی‌مانده

1. **تأیید ماندگاری B2:** وجود prefix بالا و تنظیمات lifecycle/versioning/Object Lock باید از پنل یا API رسمی Backblaze B2 به‌صورت مستقل بررسی و ثبت شود. اتصال Backblaze در ابزارهای فعال این اجرا موجود نبود؛ بنابراین این کنترل هنوز تأیید نشده است. موفقیت upload/read-back فقط وجود و صحت اشیاء در لحظه اجرا را ثابت می‌کند، نه مدت نگهداری یا Object Lock.
2. **آرشیو عملیاتی GitHub:** طراحی/اجرای آرشیو جداگانه metadata، PR، Issue، review، run، log و artifactها با رمزنگاری Age و B2، بدون credentials، JWT، private keys یا secrets؛ workflow فعلی `b2-archive.yml` تا رفع blocker صریح Prisma full-access و عبور از identity gates fail-closed باقی بماند.
3. **Prisma:** هر دو Preview همچنان PITR دوازده‌ساعته و بدون automated backup object فهرست‌شده دارند؛ backup جفت‌شده B2 اکنون دوباره با موفقیت ثابت شد. mapping اتصال‌ها به مصرف‌کنندگان پیش از هر credential replacement/revocation ادامه یابد؛ هیچ secret یا connection در این مرحله تغییر نکند.
4. **App logical export:** تا زمان ارائه منبع مستقل و معتبر برای System Identifier، endpoint همچنان disabled/fail-closed باقی بماند.
5. **PRها:** PR #340 همچنان OPEN / DRAFT / NOT MERGED و PR #745 همچنان OPEN / non-Draft / NOT MERGED. review فعال CHANGES_REQUESTED روی #340 مانع انتشار است؛ review تازه مستقل پس از تکمیل evidence لازم است.
6. هیچ تغییری در Main، Production، R2، Prisma credentials، Worker secrets/bindings، deployment، migration یا seed مجاز نشده است.


### 16.29 — آماده‌سازی ممیزی فقط‌خواندنی ماندگاری Backblaze B2 — 2026-12-21 (version 3.20)

- به دلیل نبود اتصال Backblaze در ابزارهای فعال و ممنوعیت ابزارهای پولی، workflow مستقل و فقط‌خواندنی `.github/workflows/b2-retention-audit.yml` ایجاد شد.
- Workflow فقط از روی شاخه canonical Integration با `workflow_dispatch` قابل اجراست؛ مجوز GitHub آن به `contents: read` محدود است و هیچ اتصال Prisma، credential دیتابیس، age identity یا secret دیگری جز چهار مقدار موجود B2 را دریافت نمی‌کند.
- این workflow هیچ شیئی را ایجاد، حذف، overwrite یا تغییر نمی‌دهد. فقط bucket location، versioning، lifecycle configuration، Object Lock configuration، وجود چهار شیء رمز‌شده در prefix مشخص و فهرست نسخه‌ها/delete markerها را می‌خواند. خطای دسترسی/API به‌عنوان شکست گزارش می‌شود؛ نبود configuration به‌صورت صریح NOT_CONFIGURED چاپ می‌شود.
- مسیر workflow: https://github.com/HEAVIXIR/z-ai-2/actions/workflows/b2-retention-audit.yml
- تنظیمات dispatch برای بررسی بکاپ جدید:
  - Branch: `integration/preview-readiness-workerd-2026-11-15`
  - `backup_prefix`: `preview/paired/2026/12/21/40bc9f6c2cd6adb2177d03c46ae70dde52a51e93/50802166047-1`
  - سایر ورودی‌ها وجود ندارند.
- پیش‌نیاز: secretهای موجود `B2_S3_ENDPOINT`، `B2_BUCKET`، `B2_APPLICATION_KEY_ID` و `B2_APPLICATION_KEY` باید در همان محیطی که workflow backup از آن استفاده می‌کند قابل دسترسی باشند. workflow مقادیر را چاپ نمی‌کند. اگر کلید فعلی اجازه خواندن تنظیمات bucket را نداشته باشد، اجرا fail می‌شود و هیچ دسترسی جدیدی اعطا نمی‌شود.
- تا پیش از اجرای موفق این ممیزی، lifecycle/versioning/Object Lock و ماندگاری بلندمدت B2 همچنان **UNVERIFIED** محسوب می‌شوند. اجرای موفق backup شماره `50802166047` فقط upload/read-back و restore را در لحظه اجرا ثابت می‌کند.
- ایجاد این workflow هیچ تغییری در bucket، اشیای B2، Main، Production، Prisma، Worker، secrets یا deployments ایجاد نکرده است. TinyFish و هر ابزار پولی همچنان خارج از محدوده‌اند.


### 16.30 — علت نمایش ندادن فرم دیسپچ ممیزی B2 و محدودیت شاخه پیش‌فرض — 2026-12-21 (version 3.21)

- مالک گزارش کرد لینک workflow ممیزی B2 باز می‌شود اما Run workflow / ورودی‌ها نمایش داده نمی‌شود.
- بررسی GitHub API تأیید کرد شاخه پیش‌فرض مخزن `main` است و فایل `.github/workflows/b2-retention-audit.yml` فقط روی شاخه `integration/preview-readiness-workerd-2026-11-15` وجود دارد؛ فایل روی `main` وجود ندارد (درخواست contents روی main با 404 پاسخ داد).
- علت قطعی مطابق مستندات رسمی GitHub: رویداد `workflow_dispatch` فقط وقتی دریافت می‌شود که فایل workflow روی default branch موجود باشد؛ دکمه Run workflow نیز فقط در این حالت نمایش داده می‌شود. منابع:
  - https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
  - https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow
- لینک قبلی برای دیسپچ از UI در وضعیت فعلی قابل استفاده نیست. ورودی prefix صحیح است، اما وارد کردن آن در صفحه خالی ممکن نیست؛ مالک نباید مجدداً برای آن تلاش کند.
- برای قابل اجرا شدن از UI باید فایل workflow ابتدا از مسیر تغییر کنترل‌شده به default branch برسد. با توجه به قاعده محافظت از Main، هیچ commit مستقیم یا تغییر خودکار روی `main` انجام نشد. هیچ PR برای افزودن آن نیز بدون بررسی کامل و مجوز صریح باز/ادغام نشده است.
- GitHub connector فعال در این نشست عملیات dispatch API/CLI را ارائه نمی‌کند؛ هیچ درخواست dispatch جایگزین ارسال نشده است. ابزارهای پولی/TinyFish نیز ممنوع و خارج از مسیرند.
- وضعیت فعلی: workflow فقط روی Integration موجود است؛ فرم UI قابل dispatch نیست؛ ممیزی B2 هنوز اجرا نشده؛ تنظیمات lifecycle/versioning/Object Lock همچنان UNVERIFIED.
- گام بعدی امن: افزودن workflow به main فقط از مسیر PR کنترل‌شده و پس از تأیید مالک برای تغییر در شاخه پیش‌فرض؛ یا استفاده از روش رایگان دیگری که به‌طور رسمی مجوز workflow_dispatch API دارد، بدون تغییر Main و بدون دور زدن سیاست‌های مخزن. تا آن زمان هیچ dispatch لازم نیست.


### 16.31 — ممیزی زنده Prisma، وضعیت واقعی بکاپ‌ها و مسیر رفع کنترل‌شده — 2026-12-21 (version 3.22)

#### 16.31.1 — شواهد مستقل Workspace و منابع Prisma

- اتصال Prisma در Workspace موجود با مجوز read/write برای عملیات عادی و قاعدهٔ ask برای برخی عملیات Production/admin خوانده شد؛ هیچ عملیات نوشتن، حذف، ساخت دیتابیس، ساخت connection string، recovery یا تغییر Secret انجام نشد.
- Workspace: Personal workspace.
- پروژه‌های موجود:
  - `heavix-production`
  - `heavix-store-preview`
  - `heavix-app-preview`
  - `heavix-web-preview`
  - `heavix-listing-preview-free`
- فهرست زنده دیتابیس‌ها فقط چهار مورد را برگرداند و همگی `ready` در منطقه `eu-central-1 / Europe (Frankfurt)` هستند:
  - `heavix-production` — دیتابیس Production موجود.
  - `heavix-store-preview` — Store Preview.
  - `heavix-app-preview` — App Preview.
  - `heavix-listing-preview-free` — Listing Preview.
- برای پروژه `heavix-web-preview` دیتابیسی در فهرست دیتابیس‌های فعلی برنگشت.
- **هیچ دیتابیس مستقلی با نام/نقش `heavix-store-production` در فهرست فعلی وجود ندارد.** تا تعیین تکلیف معماری و تأیید مالک، دیتابیس جدیدی ساخته نشود و هیچ اتصال Store Production فرض نشود.
- این موجودی با بند 1.1 سند که Production DBها را مقصد خالی انتشار نهایی می‌داند سازگار است؛ اما پیش از هر برنامه انتشار باید تعداد و نقش مقصدهای App/Store به‌طور صریح نهایی شود.

#### 16.31.2 — وضعیت بکاپ خودکار و PITR

- برای هر چهار دیتابیس، ابزار Prisma فهرست Automated Backup را خالی برگرداند.
- وضعیت PITR برای هر چهار مورد:
  - `availableOnPlan = true`
  - `windowHours = 12`
  - `backupRetentionDays = 0`
  - پنجرهٔ بازیابی گزارش‌شده در زمان ممیزی: حدود 2026-12-21 01:17 UTC تا 2026-12-21 13:07 UTC.
- نتیجه: هیچ Automated Backup object در Prisma فهرست نشده و PITR به‌تنهایی فقط پنجرهٔ ۱۲ ساعته را پوشش می‌دهد؛ این وضعیت، نگهداری بلندمدت نیست.
- برای `heavix-production` یک SQL صرفاً خواندنی اجرا شد. تنها جدول غیرسیستمی مشاهده‌شده `ppg.query_stats` بود؛ introspection Prisma نیز خطای `Prisma Postgres schema was not found` برگرداند. این شواهد با وضعیت دیتابیس مقصد خالی/بدون schema برنامه‌ای سازگار است؛ آن را دیتابیس فعال App Production تلقی نکنید.
- شمار connection stringهای فهرست‌شده (فقط نام و زمان ایجاد؛ هیچ مقدار اتصال خوانده یا چاپ نشد): Production = 1، App Preview = 21، Store Preview = 10، Listing Preview = 4. وجود این connectionها به‌تنهایی اثبات مصرف‌کنندهٔ فعال یا نقش least-privilege نیست.
- برای App و Store Preview، introspection زندهٔ schema موفق بود. فهرست connectionها شامل چند نام قدیمی/مبهم نیز هست؛ تا زمانی که هر consumer به‌طور مستقل به یک connection map نشده، هیچ connection string حذف، rotate یا revoke نشود.
- محدودیت امنیتی ثبت‌شده در workflow backup پابرجاست: credentialهای Prisma Postgres full-access هستند؛ `PGOPTIONS` و read-only transaction حالت همان session را محدود می‌کنند و جایگزین role-level least privilege نیستند.

#### 16.31.3 — بکاپ B2 که واقعاً اثبات شده است

- آخرین بکاپ جفت‌شدهٔ Preview همچنان اجرای موفق GitHub Actions شماره `50802166047` روی commit `40bc9f6c2cd6adb2177d03c46ae70dde52a51e93` است.
- App/Main Preview و Store Preview dump شدند، با age v1.4.0 رمزگذاری شدند، به B2 ارسال و read-back شدند؛ checksum فایل رمز‌شده و plaintext، decrypt و restore rehearsal روی PostgreSQL 17 موفق شد.
- نتیجه restore: App Preview برابر 130 جدول و Store Preview برابر 36 جدول.
- RBAC seed، global brand seed و model-name migration همگی SKIPPED بودند؛ هیچ migration یا seed انجام نشد.
- Prefix: `preview/paired/2026/12/21/40bc9f6c2cd6adb2177d03c46ae70dde52a51e93/50802166047-1`.
- این مدرک، یک backup/restore موفق در همان زمان را اثبات می‌کند؛ **زمان‌بندی خودکار، retention بلندمدت، Versioning و Object Lock را اثبات نمی‌کند.**
- این workflow فقط App/Store Preview را پوشش می‌دهد؛ از آن برای ادعای Production backup استفاده نشود. دیتابیس فعلی Production طبق بند 16.31.2 مقصد خالی است و بکاپ برنامه‌ای Production هنوز موضوع اجرایی جداگانه‌ای نیست.

#### 16.31.4 — PR محدود برای فعال‌شدن ممیزی B2 از UI

- فایل `.github/workflows/b2-retention-audit.yml` روی Integration موجود بود، اما روی default branch یعنی `main` وجود نداشت؛ به همین دلیل فرم `workflow_dispatch` در UI نمایش داده نمی‌شد.
- برای جلوگیری از merge کردن کل Integration به Main، شاخهٔ مستقل `ops/b2-retention-audit-main-workflow-2026-12-21` از `main` ساخته شد و فقط همان یک فایل به آن افزوده شد.
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/759
  - وضعیت: OPEN / DRAFT / NOT MERGED.
  - Base: `main`; head فعلی پس از اصلاح workflow: `05e2140051fb8ef73be03274fbcd40310049bb65`.
  - Scope: دقیقاً یک فایل `.github/workflows/b2-retention-audit.yml`; هیچ تغییر دیگری در Main انجام نشده است.
  - Workflow دارای `contents: read` است، فقط روی ref canonical Integration اجرا می‌شود، از Environment محافظت‌شدهٔ `preview-backup` برای دسترسی به Secretهای B2 استفاده می‌کند و AWS CLI/Python را روی runner نصب می‌کند.
  - عملیات آن فقط خواندن bucket configuration و object/version inventory است؛ هیچ شیء B2 را ایجاد، حذف یا overwrite نمی‌کند و هیچ credential دیتابیس/Prisma دریافت نمی‌کند.
  - CI روی commit اصلاح‌شده با Run `50809879754` در زمان ثبت این بخش QUEUED بود؛ تا پایان اجرای required checks آن را PASS اعلام نکنید.
- PR #759 مجوز merge ندارد. پس از بررسی و تأیید صریح مالک، merge کنترل‌شدهٔ همین PR باعث می‌شود workflow در default branch شناخته شود؛ سپس باید از UI با انتخاب شاخهٔ canonical Integration و prefix دقیق بالا dispatch شود. اگر Environment approval لازم شد، مالک/Reviewer مجاز آن را تأیید می‌کند.
- تا قبل از اجرای موفق audit، B2 Versioning، Lifecycle، Object Lock و retention بلندمدت همچنان **UNVERIFIED** باقی می‌مانند.

#### 16.31.5 — اقدامات ممنوع/باقی‌مانده

1. هیچ Prisma plan upgrade، خرید سرویس، ساخت دیتابیس جدید، تغییر Secret، rotate/revoke connection، recovery، migration، seed یا deployment در این مرحله انجام نشده است.
2. هیچ workflow dispatch از طریق API ارسال نشد؛ اتصال GitHub فعال فعلی dispatch action ارائه نمی‌کند. PR #759 تنها مسیر کنترل‌شده برای آشکارشدن فرم UI است.
3. تا زمان اثبات mapping مصرف‌کننده‌ها، connection stringهای متعدد Preview دست‌نخورده بمانند.
4. پس از audit موفق B2، برنامهٔ backup cadence برای Preview به‌صورت جداگانه تعریف شود. زمان‌بندی خودکار فقط پس از بررسی حفاظت Environment، محدودیت مصرف GitHub Actions و عدم نیاز به خرید/هزینهٔ جدید مجاز است.
5. هرگونه backup از Production فقط پس از ایجاد/تأیید مقصدهای واقعی App و Store Production و احراز هویت دقیق آن‌ها طراحی شود؛ دیتابیس خالی فعلی را با دادهٔ Preview اشتباه نگیرید.
6. Main و Production دست‌نخورده‌اند؛ PR #340 و PR #759 ادغام نشده‌اند؛ هیچ deployment انجام نشده است.

### 16.32 — ادغام کنترل‌شده workflow ممیزی B2 و حفاظت از مسیر ادغام PR #340 — 2026-12-21 (version 3.23)

#### 16.32.1 — وضعیت قطعی PR #759
- مالک در PR #759 یک Review از نوع APPROVED ثبت کرد؛ زمان ثبت GitHub: 2026-12-21T13:36:12Z.
- پس از موفقیت همه Jobهای CI، PR #759 با روش squash ادغام شد.
- PR: https://github.com/HEAVIXIR/z-ai-2/pull/759
- Merge commit روی `main`: `6defbf3beaadce2fce89148a3c97b31dbe554c0a`.
- Scope ادغام دقیقاً یک فایل بود: `.github/workflows/b2-retention-audit.yml`. هیچ کد محصول، schema، migration، seed، secret، دیتابیس، تنظیم B2 یا deployment تغییر نکرد.
- هدف ادغام فقط فعال‌شدن workflow_dispatch در default branch بود؛ اجرای audit هنوز انجام نشده است.

#### 16.32.2 — کشف و رفع تعارض بین Main و Integration
- پس از ادغام #759، مقایسهٔ واقعی Main و Integration وضعیت `diverged` و Integration را یک commit عقب‌تر نشان داد.
- بررسی محتوای فایل workflow در دو شاخه نشان داد نسخه Integration فاقد دو جزء موجود در نسخه Main بود: `environment: preview-backup` و مرحلهٔ نصب AWS CLI/Python. بنابراین ادغام بعدی PR #340 می‌توانست در فایل workflow تعارض ایجاد کند.
- این اختلاف روی شاخه canonical Integration با جایگزینی فایل از نسخهٔ تأییدشدهٔ Main رفع شد؛ هیچ تغییری روی Main انجام نشد.
- Commit همسان‌سازی Integration: `588134f731777d64bb92bb6a4edf8da2cab3a8b0`.
- Blob SHA همسان در هر دو شاخه: `023a0ebc2a3a6ce5655ea120e33c93d26038ccca`.
- Workflow همچنان فقط روی ref `integration/preview-readiness-workerd-2026-11-15` اجرا می‌شود، از Environment محافظت‌شدهٔ `preview-backup` استفاده می‌کند و عملیات B2 آن read-only است.

#### 16.32.3 — مسیر امن و الزامات PR #340
- PR #340 همچنان OPEN و DRAFT است و ادغام نشده؛ در زمان ممیزی دارای 1,256 فایل تغییر یافته و 2,446 commit در مقایسه با base قدیمی Main بود. این PR یک roll-up بسیار بزرگ است و نباید صرفاً به دلیل سبز بودن یک CI یا رفع تعارض workflow ادغام شود.
- بعد از merge #759، مقایسهٔ شاخه‌ها یک commit divergence را نشان داد. workflow file هم‌اکنون همسان شده است؛ پیش از هر merge بعدی باید وضعیت mergeability و اختلاف کامل دوباره از GitHub خوانده شود.
- ترتیب لازم برای ادامهٔ PR #340:
  1. بررسی دوبارهٔ PR metadata، changed files، base/head SHA، mergeability و فهرست تمام conflictها؛
  2. همگام‌سازی کنترل‌شدهٔ Integration با Main فقط از طریق تغییر branch مجاز و بدون force-push یا تغییر مستقیم Main؛
  3. اجرای CI کامل روی head نهایی و ثبت لینک/نتیجهٔ تمام required checks؛
  4. تکمیل capability/source inventory و تعیین تکلیف هر فایل یا feature تاریخی؛
  5. تأیید Preview acceptance و سلامت مسیرهای اصلی، نه صرفاً HTTP health؛
  6. اثبات artifact/runtime نهایی و بررسی Cloudflare Workers Builds/Preview gate؛
  7. بررسی مستقل migration/seed/data rights و تأیید backup/restore قبل از هر تغییر دیتابیس؛
  8. انجام release review و دریافت مجوز صریح مالک برای merge نهایی PR #340.
- ادغام #759 به‌تنهایی مجوز ادغام #340 نیست. هیچ Production deployment، migration، seed یا فعال‌سازی Workers Builds از این ثبت مجاز نمی‌شود.
- اگر GitHub پس از همسان‌سازی همچنان conflict یا mergeable=false گزارش کند، PR #340 متوقف می‌ماند تا conflictها در شاخهٔ Integration حل و CI دوباره اجرا شود؛ هیچ دورزدن branch protection مجاز نیست.

#### 16.32.4 — ممیزی B2 و Dispatch مالک
- workflow در Main اکنون قابل شناسایی از Actions UI است؛ اجرای audit هنوز pending است.
- مالک باید در GitHub Actions، workflow با نام `HEAVIX Backblaze B2 retention audit (read-only)` را انتخاب کند، branch را `integration/preview-readiness-workerd-2026-11-15` بگذارد و prefix زیر را عیناً وارد کند:
  `preview/paired/2026/12/21/40bc9f6c2cd6adb2177d03c46ae70dde52a51e93/50802166047-1`
- در صورت درخواست، تأیید Environment `preview-backup` لازم است.
- تا زمان اجرای موفق workflow، Versioning، Lifecycle، Object Lock و retention همچنان UNVERIFIED باقی می‌مانند.
- هیچ عملیات Dispatch از طریق API، هیچ عملیات نوشتن/حذف B2 و هیچ ابزار پولی/TinyFish استفاده نشده است.

#### 16.32.5 — نتیجهٔ بازبینی پس از همسان‌سازی — 2026-12-21
- پس از commit همسان‌سازی workflow و ثبت آرشیو، GitHub وضعیت PR #340 را دوباره محاسبه کرد: `mergeable=true`، PR همچنان OPEN / DRAFT / NOT MERGED است.
- Integration در مقایسه با main یک commit عقب است (commit ادغام #759) و 2,449 commit ahead گزارش شده؛ فایل workflow در هر دو شاخه blob یکسان `023a0ebc2a3a6ce5655ea120e33c93d26038ccca` دارد. این نتیجه تعارض شناخته‌شدهٔ workflow را برطرف می‌کند، اما جایگزین بررسی تمام 1,257 فایل تغییر‌یافته یا gateهای انتشار نیست.
- CI جدید Integration روی head آرشیو `80fd99860e2a3ca7d43c04bb3bc837516aa651db` با Run `50813371163` شروع شده و هنگام ثبت این بند Jobها QUEUED هستند؛ تا پایان، PASS اعلام نشود.
- اجرای OpenNext runtime integration proof متناظر با این push لغو شده است؛ بنابراین runtime proof جدید از این push حاصل نشده است.
- مسیر آیندهٔ PR #340 همچنان: انتظار برای CI کامل، رفع هرگونه شکست، تکمیل capability/source inventory، Preview acceptance و runtime/artifact proof، سپس review مهاجرت/seed/backup و تأیید صریح release توسط مالک. هیچ merge #340 در این مرحله انجام نشده است.


### 16.33 — نتیجهٔ اجرای ممیزی فقط‌خواندنی B2 و blocker مجوز Object Lock — 2026-12-21 (version 3.24)

- اجرای Dispatch شماره [50814518836](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50814518836) روی شاخهٔ canonical Integration با Job شناسهٔ `156820918376` بررسی شد.
- اعتبارسنجی ref، endpoint/bucket مورد انتظار و prefix دقیق با موفقیت انجام شد؛ مقدار prefix بدون متن اضافه بود.
- نصب AWS CLI و Python موفق شد؛ AWS CLI نسخهٔ `2.44.0` گزارش شد.
- درخواست‌های خواندنی Bucket نتیجه دادند:
  - LocationConstraint: `us-east-005`.
  - Versioning: `Enabled`.
  - Lifecycle: دو Rule فعال فقط با Filter پیشوند `heavix-archive/`. Rule اول انقضای 30 روزه و حذف نسخه‌های غیرجاری پس از 1 روز دارد؛ Rule دوم حذف ExpiredObjectDeleteMarker را فعال می‌کند.
  - این Lifecycle ruleها Prefix بکاپ Preview یعنی `preview/paired/` را پوشش نمی‌دهند؛ بنابراین retention این prefix با این پیکربندی اثبات نشده است.
- درخواست `GetObjectLockConfiguration` با خطای `AccessDenied: not entitled` خاتمه یافت. در نتیجه Object Lock نه تأییدشده و نه به‌عنوان غیرفعال اثبات شده است؛ فقط مشخص است هویت/سطح دسترسی فعلی امکان خواندن این پیکربندی را نداشته است.
- به‌دلیل توقف Job در مرحلهٔ Object Lock، مرحلهٔ بررسی چهار شیء رمز‌شده، metadata و version inventory اجرا نشد. اجرای workflow با conclusion برابر `failure` است؛ این Dispatch یک ممیزی کامل موفق محسوب نمی‌شود.
- اجرای قبلی `50813911543` به علت چسبیدن متن اضافی «کپی Prefix» به ورودی در مرحلهٔ validation متوقف شد؛ هیچ مرحلهٔ B2 پس از validation اجرا نشد.
- هیچ عملیات نوشتن، حذف، overwrite، تغییر lifecycle، فعال‌سازی Object Lock، تغییر secret، تغییر Prisma یا deployment انجام نشد.
- اقدام بعدی باید فقط از مسیر مجاز و پس از تعیین مجوز read-only مناسب برای خواندن Object Lock یا دریافت تأیید مستقل تنظیمات آن باشد. برای lifecycle، باید جداگانه روشن شود آیا retention موردنیاز Preview باید تحت prefix `preview/paired/` اعمال شود؛ هیچ Rule یا مدت نگهداری بدون بررسی و تأیید مالک تغییر نکند.
- وضعیت نهایی شواهد: Versioning = **VERIFIED ENABLED**؛ Lifecycle = **VERIFIED, but does not cover preview/paired/**؛ Object Lock = **UNVERIFIED (AccessDenied / not entitled)**؛ وجود و metadata اشیای بکاپ در این اجرای audit = **NOT CHECKED**.


### 16.34 — اصلاح Dispatch ممیزی B2 برای تداوم بررسی اشیا در محدودیت مجوز Object Lock — 2026-12-21 (version 3.25)

- پس از پایان اجرای قبلی، مشخص شد workflow در مرحلهٔ خواندن Object Lock با پاسخ B2 برابر `AccessDenied: not entitled` کل Job را متوقف می‌کند؛ در نتیجه بررسی مستقل اشیای رمز‌شده و نسخه‌ها اجرا نمی‌شود.
- اصلاح فقط روی شاخهٔ canonical Integration انجام شد؛ فایل تغییرکرده: `.github/workflows/b2-retention-audit.yml`.
- Commit اصلاحی: `17f404df09af529030841562c9ab9c9bb58ddff6`.
- رفتار جدید:
  1. اگر Object Lock قابل خواندن باشد، نتیجهٔ تنظیمات چاپ می‌شود.
  2. اگر B2 صریحاً اعلام کند Object Lock پیکربندی نشده، وضعیت `NOT_CONFIGURED` ثبت می‌شود.
  3. اگر پاسخ، AccessDenied / not entitled / not authorized باشد، وضعیت `UNVERIFIED_ACCESS_DENIED` ثبت می‌شود و ممیزی به مرحلهٔ مستقل list-objects و list-object-versions ادامه می‌یابد.
  4. خطاهای دیگر همچنان باعث شکست Job می‌شوند؛ هیچ خطای ناشناخته‌ای به‌عنوان موفقیت نادیده گرفته نمی‌شود.
- این اصلاح صرفاً رفتار گزارش‌دهی/کنترل خطای workflow است؛ مجوز B2 را افزایش نمی‌دهد، Object Lock را فعال یا غیرفعال نمی‌کند و هیچ تنظیم bucket یا شیئی را تغییر نمی‌دهد.
- CI قبلی روی commit `e3f5fd9` موفق بود، اما اجرای OpenNext runtime proof لغو شد؛ این نتایج، CI یا runtime proof commit اصلاحی را اثبات نمی‌کنند. CI جدید باید روی commit اصلاحی بررسی شود.
- گام بعد: اجرای مجدد workflow از Actions UI روی شاخهٔ canonical Integration با همان prefix دقیق:
  `preview/paired/2026/12/21/40bc9f6c2cd6adb2177d03c46ae70dde52a51e93/50802166047-1`
- نتیجهٔ مطلوب این اجرا، ثبت جداگانهٔ Object Lock به‌عنوان UNVERIFIED در صورت تداوم محدودیت مجوز، و تکمیل inventory چهار شیء رمز‌شده و نسخه‌های آن‌هاست. این اجرا همچنان فقط‌خواندنی است.
- هیچ Dispatch جدیدی از طرف این تغییر ادعا نمی‌شود؛ تا مشاهدهٔ run تازه، اصلاح کد انجام‌شده ولی رفع عملی blocker و تکمیل inventory در انتظار اجرای مجدد است.


### 16.35 — نتیجه Dispatch شماره 50816887425 و رفع خطای نحوی ممیزی — 2026-12-21 (version 3.26)

- Dispatch [50816887425](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50816887425) روی شاخهٔ canonical Integration اجرا شد.
- اعتبارسنجی شاخه، endpoint/bucket و prefix دقیق PASS شد؛ نصب AWS CLI/Python نیز موفق بود.
- خواندن bucket config موفق بود: Location = `us-east-005`، Versioning = `Enabled` و Lifecycle فقط روی `heavix-archive/` اعمال می‌شود (30 روز expiration و noncurrent version پس از 1 روز؛ حذف marker منقضی نیز فعال است).
- Object Lock با `AccessDenied: not entitled` مواجه شد. کد جدید به‌درستی این مورد را به‌عنوان `UNVERIFIED_ACCESS_DENIED` تشخیص داد و از توقف فوری در همان درخواست جلوگیری کرد.
- با این حال، یک خطای نحوی در دستور چاپ وضعیت رخ داد: کوتیشن مسیر `object-lock-status.txt` بسته نشده بود. Job با exit code 2 متوقف شد و مرحلهٔ object inventory اجرا نشد. این خطا ناشی از patch قبلی workflow است و به ورودی کاربر یا تنظیمات B2 مربوط نیست.
- اصلاح خط نحوی روی Integration ثبت شد:
  - Commit: `b2863ef7f82c31256e1f8afb3141c5d3bf911847`
  - Blob جدید workflow: `7f8eab0596ade84453d4d23865680700371df71e`
  - اصلاح: `cat "$TMP/object-lock-status.txt" 2>/dev/null || true`
- این patch فقط quoting اسکریپت را اصلاح می‌کند؛ هیچ Secret، permission، lifecycle، Object Lock، شیء یا نسخه‌ای در B2 تغییر نکرده است.
- وضعیت فعلی: اصلاح syntax ثبت شده، اما اجرای مجدد برای اثبات ادامهٔ inventory لازم است. CI/Runtime برای commit جدید هنوز اثبات نشده است.
- گام بعد: Dispatch مجدد همان workflow روی شاخهٔ canonical Integration با همان prefix دقیق:
  `preview/paired/2026/12/21/40bc9f6c2cd6adb2177d03c46ae70dde52a51e93/50802166047-1`.
- هیچ ادعایی دربارهٔ تکمیل inventory، وضعیت Object Lock یا retention برای `preview/paired/` تا اجرای موفق بعدی مطرح نمی‌شود.


### 16.36 — نتیجه موفق Dispatch ممیزی B2 و تکمیل inventory — 2026-12-21 (version 3.27)

- Dispatch [50817301284](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50817301284) روی شاخهٔ canonical Integration با Job شناسهٔ `156830545893` بررسی شد؛ نتیجهٔ Job و Run برابر **SUCCESS** است.
- اعتبارسنجی ref، endpoint/bucket مورد انتظار و prefix دقیق PASS شد. Prefix ممیزی‌شده:
  `preview/paired/2026/12/21/40bc9f6c2cd6adb2177d03c46ae70dde52a51e93/50802166047-1`.
- نصب ابزارها موفق بود؛ AWS CLI نسخهٔ `2.44.0` گزارش شد.
- Bucket configuration:
  - LocationConstraint: `us-east-005`.
  - Versioning: `Enabled`.
  - Lifecycle: دو Rule فعال فقط روی prefix `heavix-archive/` اعمال می‌شوند؛ Rule اول expiration پس از 30 روز و حذف noncurrent version پس از 1 روز دارد؛ Rule دوم حذف expired delete marker را فعال می‌کند. این Ruleها `preview/paired/` را پوشش نمی‌دهند؛ retention این prefix با Lifecycle فعلی اثبات نشده است.
  - GetObjectLockConfiguration با `AccessDenied: not entitled` پاسخ داد. Workflow این محدودیت را به‌درستی به‌صورت `UNVERIFIED_ACCESS_DENIED` ثبت کرد و بدون تغییر مجوز، به inventory مستقل ادامه داد. بنابراین Object Lock همچنان **UNVERIFIED** است؛ نه غیرفعال بودن آن اثبات شده و نه فعال بودن آن.
- Object inventory برای prefix دقیق با موفقیت انجام شد و هر چهار شیء مورد انتظار حاضر بودند:
  - `ENCRYPTED_SHA256SUMS` — اندازه 244 بایت.
  - `main.dump.age` — اندازه 1,045,091 بایت.
  - `manifest.txt.age` — اندازه 2,027 بایت.
  - `store.dump.age` — اندازه 159,499 بایت.
- Version inventory نیز موفق بود: برای هر چهار شیء یک Version با `IsLatest=true` مشاهده شد؛ هیچ Delete Marker گزارش نشد.
- هیچ عملیات write، delete یا overwrite انجام نشد. هیچ تنظیم B2، Secret، Prisma، دیتابیس یا deployment تغییر نکرد.
- این اجرا خطای نحوی ثبت‌شده در 16.35 را به‌صورت عملی رفع‌شده نشان می‌دهد: مرحلهٔ Object Lock با وضعیت UNVERIFIED خاتمه یافت و مراحل list-objects و list-object-versions هر دو PASS شدند.
- وضعیت نهایی شواهد:
  - Versioning = **VERIFIED ENABLED**.
  - Lifecycle = **VERIFIED; does not cover preview/paired/**.
  - Object Lock = **UNVERIFIED (AccessDenied / not entitled)**.
  - چهار شیء رمز‌شده = **VERIFIED PRESENT**.
  - Version inventory = **VERIFIED; one latest version per object, no delete markers observed**.
- اقدام باقی‌مانده: تعیین تکلیف retention موردنیاز برای `preview/paired/` و بررسی مستقل Object Lock از مسیر دسترسی مجاز/کنسول مالک. هیچ lifecycle rule، retention یا permission بدون بررسی و تأیید مالک تغییر نکند.
- این موفقیت فقط ممیزی read-only همین prefix و همین زمان را اثبات می‌کند؛ زمان‌بندی خودکار بکاپ، retention بلندمدت، Object Lock، یا پوشش Production را اثبات نمی‌کند.


### 16.37 — همگام‌سازی کنترل‌شده Main با Integration و وضعیت PR #340 — 2026-12-21 (version 3.28)

- Main پیش از عملیات با SHA برابر `6defbf3beaadce2fce89148a3c97b31dbe554c0a` خوانده شد و پس از عملیات نیز همان SHA را حفظ کرد؛ Main همچنان protected است.
- علت `mergeable=false` در PR #340، divergence یک commitی پس از ادغام PR #759 بود: Main فقط commit مربوط به افزودن Workflow ممیزی B2 را جلوتر داشت؛ نسخه Integration همان فایل را با اصلاحات بعدی Object Lock و inventory تکمیل کرده بود.
- مقایسهٔ واقعی نقطهٔ مشترک تا Main نشان داد delta شاخهٔ Main فقط همان فایل `.github/workflows/b2-retention-audit.yml` است. درخت Integration این تغییر را در نسخهٔ کامل‌تر خود دربر داشت.
- برای همگام‌سازی، بدون force-push و بدون تغییر Main، merge commit کنترل‌شده روی Integration ایجاد شد:
  - Commit: `0746ddf27d69bac24bf5eaf99e975322c53b8713`.
  - Parent اول: Integration قبلی `aed6be4aa80f76201c5af563df01ff8ce06d796f`.
  - Parent دوم: Main `6defbf3beaadce2fce89148a3c97b31dbe554c0a`.
  - Tree از Integration قبلی حفظ شد؛ workflow اصلاح‌شدهٔ B2 و سایر فایل‌های Integration دست‌نخورده باقی ماندند.
- پس از همگام‌سازی، GitHub برای PR #340 مقدار `mergeable=true` گزارش کرد؛ Integration در مقایسه با Main صفر commit عقب و 2,458 commit جلو است.
- PR #340 همچنان OPEN / DRAFT / NOT MERGED است و 1,257 فایل تغییر یافته دارد. این merge commit فقط Main را به Integration وارد کرده است؛ PR #340 به Main ادغام نشده است.
- توضیح PR اصلاح شد تا وضعیت واقعی Cloudflare Builds را منعکس کند. Comment اجرایی با شناسه `7915150097` نیز شواهد و gateهای باقی‌مانده را ثبت می‌کند.
- هیچ Production deploy، migration، seed، secret mutation، B2 write یا تغییر Cloudflare در این مرحله انجام نشد.

### 16.38 — شواهد workflowها و Legacy provenance روی Head برابر 0746ddf — 2026-12-21

- OpenNext real-route smoke، PR run [50819509730](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50819509730)، روی همین SHA با نتیجهٔ **SUCCESS** پایان یافت. این proof بدون DB credentials است و deployment یا database identity را اثبات نمی‌کند.
- CI push run [50819497350](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50819497350) روی همین SHA اجرا شد. هنگام ثبت این بخش:
  - `audit-transaction`، `phase-tests`، `tls-proof`، `Workerd runtime smoke (no database)`، `docker-build-proof` و `Cloudflare compatibility (report-only)` همگی SUCCESS بودند.
  - Job `verify` هنوز در مرحلهٔ Production Build در حال اجرا بود؛ نتیجهٔ نهایی CI هنوز PASS اعلام نمی‌شود.
  - `Legacy archive inventory` و `Preview read-only paired migration diagnostics` در این Push workflow به‌صورت SKIPPED ثبت شدند.
- CI PR run [50819509695](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50819509695) به علت concurrency duplicate لغو شد؛ Push run فوق، اجرای فعال همان SHA است.
- Backblaze B2 Archive PR run [50819509627](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50819509627):
  - YAML/Bash/static cryptographic validation = SUCCESS.
  - Jobهای `Require Preview identity, archive readiness, and encryption implementation` و `Verify and archive databases and Git history` = SKIPPED.
  - دلیل fail-closed بودن: `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false`؛ Prisma Postgres credentials فعلی full-access هستند و workflow به‌درستی از اجرای pg_dump با این credentialها خودداری می‌کند. این Run هیچ آرشیو واقعی یا backup جدیدی تولید نکرد.
- Legacy provenance inventory، PR run [50819509664](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50819509664)، روی همین SHA SUCCESS شد:
  - Legacy source ref: `217f98ecc800aa64ae4739d27ed2aeb95dd260ed`.
  - 13 archive معتبر؛ 1,715 archive file occurrences؛ 909 unique member paths.
  - 54/54 manifest paths در آرشیوها حاضر بودند.
  - 27 unique paths بدون mapping و 437 target-path/content mismatch pairs گزارش شد؛ 0 path دارای چند legacy hash.
  - Secret values emitted = false؛ archive members extracted/executed = false.
  - Artifact ID: `17445556643`.
- موفقیت Legacy inventory به معنی پذیرش اختلاف‌ها نیست. تعیین تکلیف 437 mismatch و 27 unmapped path باید بر اساس CSVهای artifact و ماتریس disposition انجام شود؛ تا آن زمان capability/source inventory کامل محسوب نمی‌شود.
- وضعیت قبلی paired Preview backup [50802166047](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50802166047) همچنان فقط برای SHA قدیمی `40bc9f6c2cd6adb2177d03c46ae70dde52a51e93` معتبر است: App/Store dump رمزگذاری، upload/read-back/checksum/decrypt و restore rehearsal موفق؛ App 130 جدول و Store 36 جدول. این مدرک backup موفق روی Head فعلی نیست.
- B2 retention audit موفق [50817301284](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50817301284) روی commit قدیمی‌تر `cf0661c205b5f3d274a0ab54151b55beeb306671` اجرا شده و فقط bucket config و inventory همان prefix را اثبات می‌کند؛ روی Head برابر 0746 اجرا نشده است.
- هیچ Preview migration/seed واقعی، هیچ Production migration/seed و هیچ deploy در این workflowها انجام نشد.

### 16.39 — ممیزی read-only Cloudflare Worker و وضعیت واقعی Workers Builds — 2026-12-21

- اتصال Cloudflare متصل به حساب مالک بررسی شد؛ Worker موجود با نام `heavix-preview` است.
- Cloudflare Workers Builds configuration:
  - Repository: `HEAVIXIR/z-ai-2`، provider = GitHub، branch = `integration/preview-readiness-workerd-2026-11-15`.
  - Repository connection record همچنان موجود است و `deleted_on=null`؛ بنابراین ادعای «قطع کامل اتصال repository» با وضعیت فعلی API مطابقت ندارد.
  - `auto_build_enabled=false` و `previews_enabled=false`؛ Build خودکار و branch Preview غیرفعال‌اند.
  - build command = `bun run build:cloudflare`; Preview deploy command = `bunx wrangler preview`.
- آخرین Buildهای موفق مشاهده‌شده:
  - `ec7a961f-4b39-4ddf-93e8-ee619db85be8`، manual، در 2026-12-20، روی commit قدیمی `c1c32353f7c944ed2e291db54bcdc8134e1b5a28`.
  - Build قبلی `8bf12fb5-ce3f-4d4f-841c-38fee62ccc1e` نیز روی همان commit موفق بود.
  - هیچ Build برای Head برابر `0746ddf` در فهرست آخرین Buildها مشاهده نشد.
- آخرین Deployment مشاهده‌شده Worker، نسخهٔ 273 با ID `61cf13df-021f-4a23-bc76-001780753500`، در 2026-12-19T16:10Z و با سهم 100% است. Deployment جدیدی برای Head فعلی ثبت نشده است.
- Worker environment دارای `HEAVIX_ENV=preview` و `HEAVIX_BACKUP_EXECUTION_ENABLED=false` است. Secret valueها خوانده یا افشا نشدند.
- نتیجه: Worker Preview موجود است اما روی Head فعلی deploy نشده؛ branch previews و auto-build خاموش‌اند، در حالی که repository connection هنوز ثبت شده است. این وضعیت در توضیح PR اصلاح شد.
- این بررسی فقط‌خواندنی بود؛ هیچ اتصال، token، build setting، Preview flag، Worker version، deployment یا secret تغییر نکرد.

### 16.40 — تعیین تکلیف فعلی B2 Object Lock و retention — 2026-12-21

- Dispatch ممیزی read-only شماره [50817301284](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50817301284) SUCCESS شد و نشان داد:
  - Bucket location = `us-east-005`.
  - Versioning = `Enabled`.
  - Lifecycle rules فقط prefix `heavix-archive/` را پوشش می‌دهند؛ rule انقضای 30 روزه و حذف noncurrent version پس از 1 روز دارد و expired delete marker نیز پاک می‌شود.
  - هیچ rule فعلی برای `preview/paired/` مشاهده نشد.
  - هر چهار شیء `ENCRYPTED_SHA256SUMS`، `main.dump.age`، `manifest.txt.age` و `store.dump.age` در prefix ممیزی‌شده موجود بودند؛ برای هرکدام یک نسخهٔ latest و هیچ Delete Marker گزارش نشد.
  - `GetObjectLockConfiguration` با `AccessDenied: not entitled` مواجه شد؛ بنابراین Object Lock **UNVERIFIED** باقی می‌ماند. این خطا به‌هیچ‌وجه اثبات disabled بودن Object Lock نیست.
- تعیین تکلیف واقعی Object Lock نیازمند مشاهدهٔ read-only از B2 Web Console با هویت مالک/مدیر bucket است: B2 Cloud Storage → Buckets → `heavix-db-backups` → Object Lock status و default retention؛ سپس Browse Files و مشاهدهٔ metadata هر چهار شیء برای retention expiration و Legal Hold.
- **ممنوعیت ایمنی:** Object Lock پس از فعال‌شدن روی bucket قابل غیرفعال‌کردن نیست؛ mode و duration نیز تصمیم‌های ماندگارند. تا مشاهدهٔ وضعیت فعلی و تأیید جداگانهٔ مالک، روی Enable/Save کلیک نشود و هیچ mode/duration تغییر نکند.
- Lifecycle برای `preview/paired/` نیز تا تعیین مدت نگهداری مجاز نیست؛ اضافه‌کردن Rule می‌تواند فایل‌ها را خودکار مخفی/حذف کند. مدت پیشنهادی برای تصمیم‌گیری مالک: 30 روز، اما هنوز تصویب یا اعمال نشده است.
- هیچ B2 setting، object، version، lifecycle، Object Lock، secret یا permission تغییر نکرد.

### 16.41 — اصلاح وضعیت منبع دادهٔ مکان ایران و دروازه‌های باقی‌ماندهٔ PR #340 — 2026-12-21

- Manifest فعلی `prisma/data/iran-locations-1404.manifest.json` مقدار `rightsReviewStatus=APPROVED` و `commercialUseAllowed=true` دارد؛ owner authorization در 2026-11-24 برای استفادهٔ HEAVIX از dataset شامل Preview catalog seeding و marketplace location selection ثبت شده است.
- این مجوز پروژه، upstream license را تغییر نمی‌دهد؛ `sourceLicense=GPL-3.0` همچنان باید در attribution/redistribution رعایت شود.
- این تأیید فقط برای همین dataset است و مجوز اجرای seed روی دیتابیس واقعی محسوب نمی‌شود. هیچ seed اجرا نشده است.
- PR #340 review history بررسی شد: review مستقل APPROVED روی Head فعلی `0746ddf` وجود ندارد؛ commentهای قبلی approval نیستند. دو inline thread قدیمی resolved/outdated هستند. PR همچنان DRAFT باقی می‌ماند.
- فهرست 1,257 فایل تغییر‌یافته نشان می‌دهد PR بسیار گسترده است؛ از جمله 405 فایل `src/app`، 141 فایل `src/lib`، 47 component، 21 migration، 27 workflow، 152 contract test، 127 unit test و 66 security test. اجرای موفق CI به‌تنهایی جایگزین review کامل رفتارهای Payment/Store/Auth/Data و Preview نیست.
- گام‌های اجباری قبل از ارزیابی merge نهایی:
  1. تکمیل CI روی Head نهایی؛ در صورت هر تغییر مستنداتی/کدی، CI/Runtime روی Head جدید تکرار شود.
  2. اجرای دستی workflow [Preview read-only paired migration diagnostics](https://github.com/HEAVIXIR/z-ai-2/actions/workflows/preview-readonly-migration-diagnostics.yml) روی شاخهٔ canonical Integration؛ در صورت درخواست، Environment `preview-backup` را approve کنید. این workflow فقط read-only است.
  3. مشاهدهٔ read-only Object Lock و retention از B2 Web Console؛ تعیین مدت نگهداری `preview/paired/` و تأیید جداگانهٔ مالک پیش از هر Lifecycle change.
  4. تعیین تکلیف 437 content mismatch و 27 unmapped path در Legacy inventory.
  5. حل blocker full archive: معماری export با least-privilege read-only برای Prisma؛ تا آن زمان B2 Archive workflow باید fail-closed بماند.
  6. اجرای Build/Preview واقعی Cloudflare روی SHA نهایی و پذیرش مسیرهای اصلی کاربر؛ تست Workerd/OpenNext محلی جایگزین این gate نیست.
  7. بازبینی مستقل و APPROVED روی exact final SHA و سپس تصمیم جداگانهٔ مالک برای خروج از Draft و Release.
- هیچ‌یک از موارد فوق مجوز merge PR #340 به Main، Production deployment، migration، seed، تغییر secret، فعال‌سازی Workers Builds/Previews یا تغییر B2 نیست.


### 16.42 — سیاست نگهداری بکاپ، هشدار انقضا و تفکیک Production در Prisma — 2026-12-21 (version 3.29)

#### 16.42.1 — تصمیم مالک دربارهٔ مدت نگهداری

- مالک یک ماه را برای مدت نگهداری بکاپ‌های Preview مناسب دانست و اختیار تعیین جزئیات فنی استاندارد را به تیم اجرا سپرد.
- سیاست مصوب این مرحله: **۳۰ روز نگهداری برای بکاپ‌های جفت‌شدهٔ App/Store Preview در prefix برابر `preview/paired/`**. این تصمیم به‌معنای مجوز تغییر Object Lock، فعال‌سازی Governance/Compliance mode، یا تغییر غیرقابل‌بازگشت تنظیمات bucket نیست.
- این مدت فعلاً فقط برای Preview تعریف می‌شود؛ سیاست Production باید جداگانه، پیش از ورود دادهٔ واقعی Production و بر اساس RPO/RTO و ظرفیت واقعی B2 تصویب و مستند شود.
- هیچ Lifecycle rule در این ثبت تغییر نکرده است. پیش از اعمال Rule باید وضعیت Object Lock از کنسول مالک فقط‌خواندنی مشاهده و اثر دقیق Rule روی current/noncurrent versions بررسی شود.

#### 16.42.2 — واقعیت فنی B2 و جلوگیری از اتکا به فرض «جایگزینی هنگام پرشدن»

- B2 با آپلود مجدد یک نام فایل می‌تواند نسخهٔ جدید ایجاد کند؛ نسخهٔ قدیمی به‌صورت hidden/noncurrent باقی می‌ماند و در حالت پیش‌فرض نسخه‌های قدیمی نگهداری می‌شوند.
- Hidden بودن به‌معنای حذف یا آزادشدن فضا نیست. حذف نسخه‌های قدیمی به Lifecycle Rules یا حذف صریح وابسته است.
- بنابراین هیچ فرضی مبنی بر اینکه B2 هنگام پرشدن سهمیه، backupهای قدیمی را خودکار overwrite یا حذف می‌کند مجاز نیست. در صورت رسیدن به محدودیت ظرفیت/سهمیه، امکان ردشدن upload باید به‌عنوان failure قابل هشدار در نظر گرفته شود.
- شواهد فعلی bucket: Versioning = ENABLED؛ Lifecycle فقط prefix `heavix-archive/` را پوشش می‌دهد و `preview/paired/` را پوشش نمی‌دهد؛ Object Lock همچنان UNVERIFIED به‌دلیل `AccessDenied: not entitled`.
- ممیزی موفق قبلی چهار object رمز‌شده را در prefix مشخص پیدا کرده است، اما این موضوع به‌تنهایی retention سی‌روزه یا وجود نسخهٔ محلی را اثبات نمی‌کند.

#### 16.42.3 — طراحی هدف بکاپ و هشدار (بدون سرویس یا ابزار پولی)

- cadence هدف برای Preview: یک بکاپ جفت‌شدهٔ رمز‌شده در هر ۲۴ ساعت، با prefix یکتا و manifest شامل commit SHA، شناسهٔ workflow، زمان ایجاد، فهرست objectها، اندازه‌ها و SHA-256.
- **وضعیت فعلی با هدف اشتباه نشود:** workflow جفت‌شدهٔ `.github/workflows/prisma-preview-backup-to-b2.yml` فقط `workflow_dispatch` دارد؛ از credentialهای full-access Prisma استفاده می‌کند (هرچند session را read-only می‌کند) و AGE private identity را از Secret دریافت می‌کند. این workflow را نباید بدون بازطراحی امنیتی به scheduler روزانه متصل کرد.
- workflow جدیدتر `.github/workflows/app-preview-backup.yml` نیز فقط دستی و App-only/migration-stage-specific است؛ Store را پوشش نمی‌دهد و به‌تنهایی بکاپ کامل جفت‌شده محسوب نمی‌شود. بنابراین **در حال حاضر بکاپ خودکار روزانه و آلارم انقضا فعال نیستند**.
- پیش‌نیاز حذف کار دستی: تکمیل مسیر export کم‌دسترسی و بدون credential دیتابیس در GitHub، ساخت مسیر هم‌ارز و مستقل برای Store، استفاده از age public recipient در runner و نگهداری private key به‌صورت offline، B2 write-only برای producer و read-only برای verifier، سپس restore مستقل و attestation؛ بعد از آن schedule روزانه قابل فعال‌سازی است.

- هر اجرای موفق باید علاوه بر upload، read-back، checksum، decrypt و restore rehearsal روی PostgreSQL موقت را به‌عنوان معیار پذیرش حفظ کند. صرف موفقیت upload کافی نیست.
- هشدارهای انقضا باید در ۷، ۳ و ۱ روز مانده به پایان پنجرهٔ ۳۰روزه صادر شوند. هشدار جداگانه برای عدم ایجاد بکاپ روزانه، شکست checksum/decrypt/restore، نبود فضای قابل‌استفاده یا شکست upload لازم است.
- مسیر بدون هزینهٔ جدید: GitHub Actions زمان‌بندی‌شده و B2 API read-only برای محاسبهٔ عمر objectها؛ اعلان از طریق Issue/notification در GitHub با اشاره به مالک و ادمین‌های تعیین‌شده. GitHub schedule ممکن است با تأخیر اجرا شود؛ بنابراین پایش باید روزانه باشد و نبود اجرای scheduler نیز خودش هشدار مستقل ایجاد کند.
- فهرست گیرندگان ادمین، حساب‌های GitHub آن‌ها و مسیر اعلان باید پیش از فعال‌سازی نهایی ثبت شود؛ هیچ آدرس ایمیل یا حساب ادمینی حدس زده نشود.
- برای هر بکاپی که وارد بازهٔ هشدار می‌شود، مالک و ادمین باید فایل رمز‌شده را به محیط محلی/لپ‌تاپ دانلود کنند، SHA-256 را با manifest تطبیق دهند و موفقیت decrypt/restore آزمایشی را ثبت کنند. فایل‌ها باید رمز‌شده باقی بمانند و کلید خصوصی age جدا از فایل‌های بکاپ و ترجیحاً به‌صورت آفلاین نگهداری شود.
- وضعیت local-copy باید به‌صورت evidence ثبت شود (زمان دانلود، مسئول، نام دستگاه/محیط بدون درج اطلاعات حساس، checksum و نتیجهٔ آزمون). هشدار تا ثبت evidence معتبر بسته نمی‌شود.
- Lifecycle deletion نباید پیش از راه‌اندازی و آزمون هشدارها و تأیید مسیر دانلود محلی فعال شود. اگر تأیید دانلود محلی وجود ندارد، باید هشدار escalate شود؛ خودکار فرض نشود که نسخهٔ محلی وجود دارد.
- استفاده از GitHub Actions، B2 و ابزارهای رایگان/متصل مجاز است؛ TinyFish یا هر قابلیت/سرویس پولی ممنوع است.

#### 16.42.4 — Prisma: وضعیت واقعی و مرز Production

- ممیزی read-only متصل به Prisma در 2026-12-21 فهرست ۵ پروژه و ۴ دیتابیس را نشان داد:
  - پروژهٔ مستقل `heavix-production` و دیتابیس `heavix-production` با شاخهٔ `main` و نقش Production.
  - پروژه‌های Preview جداگانه برای App، Store و Listing؛ هرکدام دیتابیس مختص خود را دارند.
  - پروژهٔ `heavix-web-preview` در فهرست پروژه‌ها وجود دارد، اما در فهرست دیتابیس‌های فعلی دیتابیس مستقلی برای آن دیده نشد.
- در هر چهار دیتابیس، فهرست automated backups خالی است؛ PITR برابر ۱۲ ساعت و `backupRetentionDays=0` گزارش شد. این نتیجه با plan فعلی Free و مستند رسمی Prisma سازگار است.
- introspection دیتابیس `heavix-production` با خطای `Prisma Postgres schema was not found` خاتمه یافت. بنابراین وجود منبع Production به‌تنهایی اثبات نمی‌کند که schema برنامه روی آن مستقر است یا Worker/اپلیکیشن به آن متصل است.
- در پروژه‌های نام‌گذاری‌شدهٔ Preview نیز شاخهٔ `main` با role داخلی `production` دیده می‌شود. این role در محدودهٔ همان پروژه است و نباید با دیتابیس Production نهایی HEAVIX اشتباه گرفته شود.
- اقدام لازم: inventory فقط‌خواندنی اتصال‌های مصرف‌شده، متغیرهای resolved بدون افشای value، شناسهٔ cluster/database، branch binding و schema fingerprint برای هر runtime. هیچ connection string حذف/rotate/revoke نشود تا mapping کامل شود.
- معماری هدف: دیتابیس App Production و Store Production مستقل از App Preview و Store Preview؛ connectionهای مجزا و کم‌دسترسی؛ migration فقط از مسیر release کنترل‌شده؛ backup قبل از migration؛ عدم استفاده از دادهٔ Preview در Production؛ و جداسازی secrets بر اساس محیط.
- ساخت دیتابیس جدید، تغییر schema، ایجاد/تغییر role یا connection string، تغییر secret، اجرای migration/seed و تغییر runtime binding در این مرحله انجام نشده است. برای هرکدام ابتدا طرح تغییر و rollback ارائه و سپس مجوز صریح همان اقدام اخذ شود.

#### 16.42.5 — وضعیت CI و PR #340 روی head فعلی

- Head بررسی‌شده: `77118610dcef40d9cf899cd43fd2d7f483d976ed`.
- CI push run `50820955682` و CI pull_request run `50820970776` با conclusion برابر SUCCESS هستند؛ jobهای substantive در run مربوط به PR موفق شدند، اما دو job مجزای Preview read-only paired migration diagnostics و Legacy inventory در Push CI به‌صورت SKIPPED باقی ماندند.
- OpenNext real-route smoke run `50820970849` موفق است، اما بدون DB credentials اجرا می‌شود و جایگزین Preview acceptance نیست.
- B2 Archive run `50820970790` فقط static YAML/Bash و cryptographic/checksum tests را با موفقیت گذراند؛ دو job محافظت‌شدهٔ identity/archive به‌دلیل `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` SKIPPED ماندند. این Run بکاپ/آرشیو واقعی جدیدی تولید نکرد.
- Legacy archive provenance inventory run `50820971157` موفق شد؛ موفقیت inventory به‌معنای رفع یا پذیرش mismatchها و unmapped paths نیست و disposition آن‌ها همچنان لازم است.
- PR #340 در بررسی مجدد OPEN / DRAFT / NOT MERGED و `mergeable=true` بود؛ head همان SHA بالاست و 1,257 فایل تغییر یافته دارد. review مستقل APPROVED روی head فعلی ثبت نشده است.
- با وجود سبزشدن CI و OpenNext، نبود Preview deployment/critical journey acceptance روی SHA فعلی، نبود paired migration diagnostics تازه، blocker credential کم‌دسترسی برای archive، inventory disposition و review مستقل، ادغام #340 را فعلاً نامناسب می‌کند.
- #340 پس از عبور از gateهای OPS-001 و review مستقل، مسیر دائمی توسعه باقی می‌ماند؛ توسعه روی Integration ادامه می‌یابد و هر release پذیرفته‌شده با PR/فرآیند کنترل‌شده به Main منتقل می‌شود. این بند مجوز ادغام یا انتشار خودکار نیست.
- Main، Production، Prisma، B2، Cloudflare و secrets در این ممیزی تغییر نکردند.


### 16.43 — تکمیل inventory فقط‌خواندنی connectionهای Prisma — 2026-12-21 (version 3.29)

- نام و شناسهٔ connectionها از Prisma خوانده شد؛ هیچ connection URL، token یا secret value دریافت/چاپ نشد:
  - `heavix-production`: یک connection با نام عمومی `Prisma Postgres API Key`.
  - `heavix-app-preview`: ۲۱ connection؛ شامل چند مورد با نام تکراری `console-connection-string)، اتصال‌های `heavix-preview-worker` و `heavix-preview-app-worker)، و نام‌های تاریخی مرتبط با Vercel/CLI.
  - `heavix-store-preview`: ۱۰ connection؛ شامل چند `console-connection-string)، `heavix-preview-worker) و نام‌های تاریخی Vercel.
  - `heavix-listing-preview-free`: چهار connection؛ شامل نام‌های Vercel و `heavix-auth-preview-vercel`.
- این نام‌ها و تاریخ ایجاد به‌تنهایی مصرف‌کنندهٔ فعال را ثابت نمی‌کنند. هیچ connection حذف، rotate، revoke یا جایگزین نشود تا mapping از هر Worker/CI/اپ به شناسهٔ connection با شواهد مستقل تکمیل شود.
- در Prisma Compute، متغیرهای resolved برای branch داخلی `main) در پروژه‌های `heavix-production)، `heavix-app-preview) و `heavix-store-preview) خالی برگشتند. این فقط metadata متغیرهای Prisma Compute است و چیزی دربارهٔ Secrets/Bindings موجود در Cloudflare Worker اثبات نمی‌کند.
- این inventory صرفاً read-only بود؛ هیچ connection string، environment variable، role، database، secret یا deployment تغییر نکرد.

### 16.44 — ایجاد منبع مستقل Store Production و بازبینی CI نهایی — 2026-12-21 (version 3.30)

#### 16.44.1 — مجوز و نتیجهٔ ایجاد Prisma Store Production

- مالک صریحاً ایجاد پروژه و دیتابیس خالی مستقل `heavix-store-production` را تأیید کرد.
- منبع جدید در workspace مجاز Prisma و منطقهٔ `eu-central-1` (Europe/Frankfurt) ایجاد شد:
  - Project: `heavix-store-production` — ID: `proj_h4dyogpadasiwmo86dzhp14j`.
  - Database: `heavix-store-production` — ID: `db_ygtqm9iu3f60l5tv2qxyc4xs`.
  - Status: `ready`.
  - Branch inventory: تنها شاخهٔ پیش‌فرض `main` با role برابر `production`.
  - Connection metadata: فقط نام/شناسهٔ connection پیش‌فرض Prisma ثبت شد؛ هیچ connection string یا secret value خوانده، چاپ یا در GitHub/Cloudflare ثبت نشد.
- راستی‌آزمایی فقط‌خواندنی SQL نشان داد در دیتابیس تازه هیچ application table وجود ندارد؛ تنها view سیستمی ارائه‌دهنده `ppg.query_stats` دیده شد. `current_database()` مقدار `postgres` و schema جاری `public` گزارش شد. Prisma introspection نیز پیام `Prisma Postgres schema was not found` داد؛ بنابراین هیچ schema یا migration برنامه‌ای روی منبع جدید مستقر نشده است.
- این منبع مستقل از `heavix-store-preview` و `heavix-production` است. هیچ داده‌ای کپی/منتقل نشد و هیچ seed، migration، role change، named connection، runtime binding، environment variable، secret، deploy یا تغییر Main انجام نشد.
- اقدام بعدی باید از مسیر Integration باشد: بررسی Store Prisma schema و migration history در کد، طراحی اتصال اختصاصی Store Production، least-privilege roles/connection، backup/restore قبل از اولین migration، و سپس یک release plan جداگانه. ایجاد منبع خالی به‌تنهایی مجوز اتصال سایت زنده یا اجرای migration نیست.

#### 16.44.2 — وضعیت workflowها روی Head فعلی PR #340

- Head بررسی‌شده: `08013cd0816976cb4517d3899cf0b44eaa6d4c32`; Base Main: `6defbf3beaadce2fce89148a3c97b31dbe554c0a`.
- CI مربوط به Pull Request، run [50823809095](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50823809095)، با conclusion برابر `success` پایان یافت. تمام jobهای substantive شامل verify، phase-tests، audit-transaction، tls-proof، Docker build و Workerd runtime smoke موفق شدند. دو job جداگانهٔ `Legacy archive inventory` و `Preview read-only paired migration diagnostics` در همین CI به‌صورت `skipped` باقی ماندند و نباید PASS تلقی شوند.
- CI مربوط به Push، run [50823796655](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50823796655)، موفق شد.
- OpenNext real-route smoke، run [50823808895](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50823808895)، موفق شد؛ این تست بدون DB credentials است و جایگزین Cloudflare Preview یا acceptance دیتابیس‌دار نیست. Push attempt موازی آن با run [50823796798](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50823796798) به‌دلیل concurrency لغو شد؛ PR run موفق، نتیجهٔ معتبر این gate است.
- B2 Archive run [50823809667](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50823809667) در سطح workflow موفق شد، اما فقط job اعتبارسنجی YAML/Bash/age/checksum اجرا شد. هر دو job محافظت‌شدهٔ identity/archive به‌دلیل `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` به‌صورت `skipped` باقی ماندند؛ هیچ dump یا archive واقعی در این run تولید نشد. Fail-closed gate صحیح عمل کرد.
- Legacy provenance inventory run [50823808976](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50823808976) موفق شد و این مقادیر را گزارش کرد: 909 unique member paths/content pairs، 54/54 manifest paths present، 27 unmapped unique paths، 437 target-path/content mismatch pairs، صفر secret value emitted و صفر archive member extracted/executed. موفقیت inventory به‌معنای رفع یا پذیرش 27/437 مورد نیست؛ disposition آن‌ها همچنان باز است. Artifact فقط provenance inventory و metadata است، نه archive payload.
- هیچ‌یک از این workflowها Preview paired migration diagnostics را اجرا نکرده‌اند؛ آن gate همچنان نیازمند Dispatch مستقل و approval محیط محافظت‌شده است.

#### 16.44.3 — وضعیت PR #340 و تصمیم ادغام

- PR #340 در بازبینی API فعلی همچنان `OPEN`، `DRAFT` و `NOT MERGED` است؛ `mergeable=true` ولی `mergeable_state=blocked`، با 1,257 فایل تغییر‌یافته.
- Review history شامل هیچ review از نوع `APPROVED` روی Head فعلی نیست؛ reviewهای قدیمی و وضعیت‌های dismissed/changes-requested جایگزین approval مستقل روی SHA نهایی نیستند.
- با وجود موفقیت CI اصلی و OpenNext، موارد زیر هنوز مانع ادغام‌اند: Preview acceptance روی SHA فعلی، paired read-only migration diagnostics تازه، disposition اختلاف‌های Legacy، least-privilege Prisma archive identity، review مستقل APPROVED و release review.
- بنابراین PR #340 فعلاً باز و Draft می‌ماند. اختیار کلی مالک برای ادغام در زمان مناسب، الزام gateهای OPS-001 و تأیید مستقل release را حذف نمی‌کند. هیچ تغییری روی Main/Production انجام نشده است.



### 16.45 — نتیجهٔ Dispatch تشخیصی Preview و تصمیم اصلاح‌شده — 2026-12-21 (version 3.31)

#### 16.45.1 — شواهد قطعی Dispatch 50827611918

- Workflow مستقل read-only با run [50827611918](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50827611918) و job `156866225157` با نتیجهٔ SUCCESS پایان یافت.
- branch canonical Integration، وجود دو URL مجزای Preview، هویت دقیق App و Store Preview و اتصال TLS تأیید شد.
- Migration ledger:
  - App Preview: 16 موفق، صفر unfinished و صفر rolled back.
  - Store Preview: سه موفق، صفر unfinished و صفر rolled back.
- هیچ DDL، DML، Prisma migration، Seed، اتصال Production یا Deployment اجرا نشد.
- App Preview شامل داده‌های آزمایشی است. شمارش Brand/Alias/Users/Listings/Categories و وضعیت نمونه‌های فعلی، صرفاً inventory داده است و نباید به‌عنوان نقص قابلیت محصول، مانع انتشار یا مجوز پاک‌سازی/Seed تعبیر شود. به‌ویژه 18 مورد normalized alias collision فقط یک مشاهدهٔ داده‌ای است؛ تا زمانی که تست رفتاری انتخاب برند آن را بازتولید نکند، هیچ تغییر در Brand/Alias یا منطق انتخاب برند مجاز/لازم نیست.
- تعداد صفر ProductModel و وضعیت Category/Form نیز در این دیتابیس آزمایشی صرفاً snapshot محتواست؛ برای ارزیابی آن‌ها باید از تست‌های قراردادی/رفتاری و fixtureهای کنترل‌شده استفاده شود، نه از انتظار وجود محتوای واقعی در Preview.
- بنا بر تصریح مالک، آگهی‌ها و درخواست‌های فعلی آزمایشی و فاقد ارزش اطلاعاتی‌اند؛ هیچ پاک‌سازی، بازنویسی، تولید محتوای مصنوعی جدید یا Seed برای واقعی جلوه‌دادن آن‌ها انجام نشود.

#### 16.45.2 — وضعیت شش Migration ثبت‌نشده در App Preview

- این شش نام در `_prisma_migrations` به‌عنوان successful ثبت نشده‌اند:
  1. `20261207130000_sell7_dynamic_attributes_listing_link`
  2. `20261208190000_monthly_listing_quotas_and_featured_expiry`
  3. `20261210120000_add_listing_quota_runtime_schema`
  4. `20261210193000_sell7_b2_upload_grants`
  5. `20261212120000_add_homepage_layout_settings`
  6. `20261212130000_add_private_auction_invitations`
- DDL این شش فایل بازبینی شد. بعضی اجزای quota/featured در Preview موجودند و migration مورخ 2026-12-10 دارای `IF NOT EXISTS` و backfill/insert برای quota accounting است؛ بنابراین وجود بخشی از ستون‌ها/جدول‌ها به‌تنهایی اثبات نمی‌کند کل migration به‌طور کامل و با همان semantics اجرا شده است.
- preflight فقط‌خواندنی نشان داد برخی اشیای مورد انتظار هنوز غایب‌اند؛ از جمله `SellIn7DaysUploadGrant`، `HomepageLayoutSettings` و `AuctionInvite`. بنابراین این شش مورد را نباید به‌عنوان «قبلاً حل‌شده و قابل صرف‌نظر» یا «قابل اجرای دسته‌جمعی» علامت زد. وضعیت درست فعلی: **ledger gap همراه با DDL drift جزئی/ترکیبی؛ نیازمند reconciliation کنترل‌شده**.
- اقدام بعدی صرفاً در Preview: ساخت ماتریس دقیق برای هر migration شامل تمام ستون‌ها، نوع/nullability/default، index، constraint/FK، table و data effect؛ سپس مقایسهٔ موردبه‌مورد با DDL واقعی و ledger. برای quota migration باید رکوردهای فعلی و semantics مربوط به سهمیه حفظ شود. برای homepage singleton باید تصمیم مشخص دربارهٔ ایجاد رکورد پیش‌فرض ثبت شود. برای private auction و upload grant باید dependency و رفتار اپلیکیشن با migration متناظر تطبیق داده شود.
- هیچ `prisma migrate resolve`، `migrate deploy`، SQL دستی، migration repair یا تغییر Ledger تا تکمیل ماتریس و تأیید مستقل انجام نشود. اگر objectها واقعاً از قبل با تعریف دقیق معادل موجود باشند، گزینهٔ اصلاح ledger فقط پس از اثبات برابری کامل و با طرح جداگانه بررسی می‌شود؛ در غیر این صورت migration اصلاحی/اجرای کنترل‌شده در Preview لازم خواهد بود.
- Store Preview در این Dispatch سه migration موفق و بدون unfinished/rollback دارد؛ فعلاً مغایرت ledger در Store مشاهده نشد.

#### 16.45.3 — اصلاح روش ارزیابی و اولویت اجرا

1. هشدارهای ناشی از محتوای آزمایشی از release blockers جدا شوند. فقط تست رفتاری قابل تکرار، regression، schema mismatch یا خطای runtime می‌تواند نقص محصول ثبت کند.
2. داده‌های فعلی Preview حفظ شوند؛ هیچ Seed/پاک‌سازی/بازنویسی برای پرکردن Brand، ProductModel، Category، Form، Listing یا Request اجرا نشود.
3. تمرکز بعدی بر reconciliation شش migration، صحت Prisma schemaها، CI، Preview runtime و مسیر Backup/Restore باشد.
4. README مهاجرت‌ها تا زمان تهیهٔ inventory قطعی تمام 22 directory فعال، با شمارش یا فهرست ناقص اصلاح نشود؛ عدد 12 فعلی در README با inventory قبلی 22 directory سازگار نیست و باید در همان تغییر مستنداتی با فهرست کامل تصحیح شود.
5. این Dispatch به‌تنهایی gateهای Preview acceptance، Cloudflare build/deployment، legacy inventory disposition، کم‌دسترسی‌سازی credentialهای archive، review مستقل و release approval برای PR #340 را نمی‌بندد.



### 16.46 — تثبیت نتایج CI، ماتریس اولیهٔ شش Migration و حفاظت از حساب مدیر — 2026-12-21 (version 3.32)

#### 16.46.1 — نتایج نهایی workflowها روی commit 7fa5389852f5cb1d1d5dd9605678c83684726fe3

- PR CI run [50828646214](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50828646214): jobهای `docker-build-proof`, `Workerd runtime smoke (no database)`, `Cloudflare compatibility (report-only)`, `tls-proof`, `audit-transaction`, `verify` و `phase-tests` همگی SUCCESS.
- OpenNext real-route smoke run [50828646180](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50828646180): SUCCESS.
- Push CI run [50828636412](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50828636412): تمام jobهای substantive موفق.
- PR B2 Archive run [50828646396](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50828646396): فقط static YAML/Bash validation موفق؛ identity/archive jobs به‌علت `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` SKIPPED. هیچ archive/pg_dump اجرا نشد.
- PR Legacy provenance run [50828646428](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50828646428): read-only inventory موفق؛ این نتیجه disposition اختلاف‌های legacy را اثبات نمی‌کند.
- در PR CI، دو job `Legacy archive inventory` و `Preview read-only paired migration diagnostics` SKIPPED هستند. بنابراین این موارد PASS نیستند و Dispatch تشخیصی تازهٔ Preview هنوز لازم است.
- این CIها بدون DB credentials برای smoke اجرا شده‌اند؛ جایگزین Cloudflare Preview واقعی، تست مسیرهای دیتابیس‌دار یا مهاجرت نیستند.

#### 16.46.2 — وضعیت همسانی Git

- مقایسهٔ `main` با شاخهٔ canonical Integration نشان داد Integration صفر commit عقب‌تر از Main است (`behind_by=0)); مبنای مشترک `6defbf3beaadce2fce89148a3c97b31dbe554c0a` است.
- Integration جلوتر از Main است و تغییرات توسعه‌ای آن نباید با force-push، reset یا بازنویسی تاریخچه حذف شوند.
- صفر بودن behind فقط همسانی ancestry را ثابت می‌کند؛ برابری محتوا، صحت همهٔ فایل‌ها یا آمادگی انتشار را ثابت نمی‌کند. PR #340 باید همچنان با diff و review کامل و gateهای OPS-001 ارزیابی شود.

#### 16.46.3 — ماتریس ایستای اولیهٔ شش Migration ثبت‌نشده

این جدول از SQL migrationهای Integration بازخوانی‌شده استخراج شده است؛ هنوز مقایسهٔ کامل هر ستون/index/constraint با دیتابیس واقعی Preview نیست و مجوز اجرا یا ثبت resolve محسوب نمی‌شود.

| Migration | اشیای مورد انتظار در SQL | اثر داده‌ای | خطر/شرط reconciliation |
|---|---|---|---|
| `20261207130000_sell7_dynamic_attributes_listing_link` | `SellIn7DaysApplication.attributeValues JSONB NULL`, `listingId TEXT NULL`, index و FK به Listing با SET NULL/CASCADE | ندارد | ستون‌ها، نوع دقیق، index و FK جداگانه بررسی شوند. |
| `20261208190000_monthly_listing_quotas_and_featured_expiry` | `SubscriptionPlan.monthlyOrdinaryListings INTEGER NOT NULL DEFAULT 0`; `Listing.featuredUntil TIMESTAMP(3) NULL`, `featuredSource TEXT NOT NULL DEFAULT 'NONE'`; جدول ListingQuotaUsage و دو index | به‌روزرسانی مقادیر quota برای BASIC/PRO/PREMIUM و featuredCredits؛ مقادیر سایر طرح‌ها حفظ می‌شوند | مقادیر فعلی تمام SubscriptionPlanها و ردیف‌های quota باید قبل/بعد حفظ و مقایسه شوند؛ اجرای دوبارهٔ UPDATEها مجاز نیست. |
| `20261210120000_add_listing_quota_runtime_schema` | همان ستون‌ها و جدول/indexهای quota با IF NOT EXISTS | تغییر featuredSource برای featuredهای قدیمی به ADMIN؛ درج رکورد ORDINARY برای آگهی‌های عادی ماه جاری فاقد usage | DDLهای IF NOT EXISTS فقط ساختار را پوشش می‌دهند؛ backfill ممکن است اثر تکراری/ناهمسان داشته باشد. شمارش و محتوای usage باید دقیقاً مقایسه شود. |
| `20261210193000_sell7_b2_upload_grants` | `mediaAssetIds JSONB NULL`; جدول SellIn7DaysUploadGrant، PK، دو unique index، یک index و FK به SellIn7DaysApplication | ندارد | جدول/ستون/همهٔ indexها و FK باید کامل و با semantics دقیق بررسی شوند. |
| `20261212120000_add_homepage_layout_settings` | جدول HomepageLayoutSettings با singleton CHECK و شش ستون DOUBLE PRECISION nullable | درج ردیف پیش‌فرض main با padding صفر و ON CONFLICT DO NOTHING | وجود جدول به‌تنهایی کافی نیست؛ CHECK، default، nullability و وضعیت singleton main بررسی شود؛ تنظیمات موجود overwrite نشوند. |
| `20261212130000_add_private_auction_invitations` | پنج ستون جدید Auction، index visibility/status/endDate؛ جدول AuctionInvite، PK، unique/indexها و سه FK | defaultهای PUBLIC/false/PENDING برای ستون‌های جدید | وضعیت و دادهٔ Auction موجود حفظ شود؛ تمام FKها و on-delete actions بررسی شوند. |

#### 16.46.4 — الزام حفاظت از حساب مالک/مدیر و ورود کاربران

- حساب مدیر/ادمین موجود که مالک مشخص کرده باید در تمام تغییرات حفظ شود؛ هیچ migration، seed، پاک‌سازی یا اصلاح نقش/حساب نباید آن را حذف، غیرفعال، تکراری یا از دسترس خارج کند.
- ایمیل تأییدشدهٔ مالک و شمارهٔ ثبت‌شدهٔ حساب، شناسه‌های حفاظتی برای acceptance هستند؛ مقادیر آن‌ها در سند عمومی Git ثبت نمی‌شوند.
- مکانیزم ثبت‌نام و ارسال کد یک‌بارمصرف ایمیلی باید فعال بماند و در Preview به‌صورت end-to-end با دریافت کد و تکمیل ثبت‌نام آزموده شود.
- پیامک و تأیید شمارهٔ موبایل در این مرحله قابلیت آینده است؛ فعال‌سازی provider، خرید اعتبار، secret یا سرویس پیامکی بدون تصمیم و مجوز جداگانه ممنوع است.
- شش migration موضوع این ماتریس مستقیماً جدول User یا دادهٔ احراز هویت را تغییر نمی‌دهند؛ بااین‌حال این موضوع جایگزین بررسی کل diff برنامه، migrationهای دیگر و تست login/OTP نیست.
- پیش از هر تغییر دیتابیس یا merge نهایی، باید snapshot/backup قابل‌بازیابی از وضعیت Preview موجود و آزمون صریح حفظ حساب مدیر، نقش admin و ایمیل OTP ثبت شود. برای Production نیز این gate جداگانه و با backup/restore مستقل لازم است.

#### 16.46.5 — تصمیم اجرایی

1. حفظ Main و عدم اجرای migration یا deployment روی Production.
2. حفظ تاریخچهٔ Integration؛ صفر بودن behind ثبت شد، اما هیچ reset/force-push مجاز نیست.
3. تکمیل diagnostic read-only روی Preview برای هر شش migration شامل تمام columns/types/nullability/defaults، indexes، PK/unique/check/FK/on-delete و شمارش/محتوای داده‌های quota و singleton.
4. تکمیل least-privilege Prisma identity برای archive، سپس backup و restore rehearsal تازه پیش از هر تغییر schema.
5. اجرای migration فقط یکی‌یکی در App Preview، از طریق gate موجود و با backup تازه، precondition و postcondition دقیق، پس از تکمیل reconciliation و تأیید مستقل.
6. اجرای acceptance واقعی روی Cloudflare Preview برای ورود مدیر موجود، نقش admin، ارسال/دریافت email OTP و ثبت‌نام کاربر جدید؛ شماره پیامکی در این فاز خارج از دامنه است.
7. PR #340 همچنان OPEN/DRAFT می‌ماند تا disposition کامل legacy، migration diagnostics، Preview acceptance، Cloudflare build/runtime proof و review مستقل APPROVED تکمیل شوند.



### 16.47 — Live Preview reconciliation, owner-admin preservation and CI v3.32 — 2026-12-21 (version 3.33)

#### 16.47.1 — Databases confirmed by owner and identified read-only

The owner clarified that the active Integration data sources are the two Preview databases below. All migration conclusions in this section refer to these exact resources, not the empty Production databases:

- App Preview project `proj_ixevv7dtzykr8qbj3xdxpcbq`, database `db_ew8d6duermpt125paxaqorr9`, name `heavix-app-preview`, region eu-central-1.
- Store Preview project `proj_ai0qym0x93siv4oeo11bkmuy`, database `db_cmtgxfrfwxw5mi77020tcnc3`, name `heavix-store-preview`, region eu-central-1.

Prisma live schema introspection and SELECT-only catalog/ledger queries were performed. No DDL, DML, migration, seed, backup, connection, or secret operation was performed.

#### 16.47.2 — App Preview migration ledger and exact reconciliation

- App Preview ledger contains 16 successful, finished, non-rolled-back migrations. The six target migrations below are all absent from the ledger.
- Store Preview ledger contains 3 successful, finished, non-rolled-back migrations; no Store migration gap was observed.
- Migration `20261207130000_sell7_dynamic_attributes_listing_link`: both nullable columns `attributeValues JSONB` and `listingId TEXT`, its listingId index, and its FK to Listing with ON DELETE SET NULL / ON UPDATE CASCADE are present exactly as specified in SQL. The ledger row is absent.
- Migration `20261208190000_monthly_listing_quotas_and_featured_expiry`: `SubscriptionPlan.monthlyOrdinaryListings INTEGER NOT NULL DEFAULT 0`, `Listing.featuredUntil TIMESTAMP WITHOUT TIME ZONE NULL`, `Listing.featuredSource TEXT NOT NULL DEFAULT 'NONE'`, ListingQuotaUsage, primary key and both expected indexes are present. Plan values observed: BASIC 2 monthly ordinary / 0 featured; PRO 2 / 4; PREMIUM 4 / 8. These values match the migration's target updates. Nine quota usage rows currently exist. The ledger row is absent.
- Migration `20261210120000_add_listing_quota_runtime_schema`: its expected idempotent columns, table and indexes are present. Its data-effect postconditions were checked: zero featured listings remain with featuredSource NONE; four current-month listings meet the migration's ordinary-quota backfill predicate and zero of those four lack a ListingQuotaUsage row. This is strong evidence that the backfill's intended postcondition currently holds, but not proof of the historical execution event. The ledger row is absent.
- Migration `20261210193000_sell7_b2_upload_grants`: `SellIn7DaysApplication.mediaAssetIds` is absent and table `SellIn7DaysUploadGrant` is absent. Its three indexes, PK and FK consequently are absent. This is a genuine schema gap.
- Migration `20261212120000_add_homepage_layout_settings`: table `HomepageLayoutSettings`, its singleton CHECK/PK and default singleton row are absent. This is a genuine schema gap.
- Migration `20261212130000_add_private_auction_invitations`: all five expected Auction columns (`visibility`, `sealedBids`, `sellerDecision`, `sellerDecisionAt`, `sellerDecisionById`), its composite index, table `AuctionInvite`, PK, unique/indexes and three FKs are absent. No Auction rows currently exist, so no existing Auction records need backfill; still preserve the Auction schema and do not fabricate test rows. This is a genuine schema gap.
- Existing ListingQuotaUsage has no Listing FK, as intentionally specified by the migration comments so deletion cannot refund quota; do not add one.
- Current Preview listings/requests remain owner-designated test data; do not clean, rewrite, or fabricate records.

#### 16.47.3 — Owner-admin and email verification preservation check

A privacy-preserving read-only predicate check against App Preview confirmed exactly one User row matches the owner-provided account email/mobile pair. The matched row has role ADMIN, status ACTIVE, and emailVerified=true. No account identifiers, password hashes, OTP values or personal data were copied into this document.

- User table role/status snapshot: one ACTIVE ADMIN and three PENDING BUYER users.
- VerificationCode table exists; four rows currently present, three with email-type codes and zero mobile-type codes; zero codes currently unused.
- This proves the existing admin identity/role and email verification schema/records are present in this Preview snapshot. It does NOT prove current SMTP/provider delivery, OTP issue/expiry/consumption end-to-end, or that a user can authenticate through the current deployed application. These remain mandatory runtime acceptance tests.
- Do not change the admin row, role, status, emailVerified, mobile, password hash, or any verification records during migration. Do not seed/recreate the owner account.
- SMS/mobile verification is future scope only; no provider, paid service, secret or mobile OTP activation in this phase.

#### 16.47.4 — CI for OPS-001 v3.32 commit

Commit `4db660463abed4a688b6a91b53e828e0143262ad`:
- PR CI run [50830568418](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50830568418): verify, Workerd smoke, Cloudflare compatibility, phase-tests, audit-transaction, tls-proof and docker-build-proof all SUCCESS. Both legacy archive inventory and Preview paired migration diagnostics SKIPPED.
- OpenNext real-route smoke [50830568295](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50830568295): SUCCESS; this job has no DB credentials.
- Legacy provenance inventory [50830568304](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50830568304): read-only inventory SUCCESS; this is not an approval/disposition of all legacy artifacts.
- B2 Archive [50830568255](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50830568255): YAML/Bash static validation SUCCESS; required Preview identity/archive readiness job and actual archive job SKIPPED. No backup/archive/pg_dump was performed.

#### 16.47.5 — Reconciliation decision and next actions

1. The first three migration schemas and observable data postconditions are already present. Do NOT re-run their DDL or DML. Do NOT yet write `migrate resolve` ledger rows: first capture a fresh paired Preview backup, retain checksums, and obtain independent review that exact schema, indexes, constraints and data postconditions are sufficient to attest those migrations as applied.
2. The last three migrations are genuine missing schema. After fresh backup and independent review, apply only those three, in chronological order, to App Preview through the controlled migration workflow. Validate every expected column/type/nullability/default/index/constraint/FK and postcondition after each step.
3. Preserve the existing owner ADMIN row and all current data. Before/after snapshots must compare the matched admin identity, role, status, emailVerified, User counts, VerificationCode counts, SubscriptionPlan quota values, all existing ListingQuotaUsage rows and current Listing/SellIn7DaysApplication records.
4. Perform real Cloudflare Preview acceptance for admin login and outbound email OTP delivery/verification plus a new test-user signup. No current evidence proves mail delivery merely from the VerificationCode table.
5. Store Preview requires no migration action based on the current three-row successful ledger.
6. PR #340 remains OPEN/DRAFT. No Production migration, seed, deployment, secret changes, Main edits, or merge is authorized by this read-only reconciliation. Once Preview schema repair and runtime acceptance are complete, re-run current-head CI and complete the remaining OPS-001 release review before explicit final merge approval.



### 16.48 — اجرای مرحله‌ای OPS-001 و بازبینی PR حراج و Migrationها — 2026-12-21 (version 3.34)

#### 16.48.1 — تعیین تکلیف PR #745

- PR [#745](https://github.com/HEAVIXIR/z-ai-2/pull/745) روی head `28f61f294ac0a159b93a79c53e8fd7e68e6e960b` بازبینی شد؛ سه فایل تغییر دارد و تمام jobهای substantive در check-runهای همان SHA موفق‌اند.
- بررسی مستقیم فایل جزئیات تأیید کرد `if (!base || base.status === "CANCELLED") notFound()` پیش از دسترسی به `base.visibility` وجود دارد؛ بنابراین گزارش اولیهٔ null dereference بر اساس diff ناقص بود و به‌عنوان defect ثبت نمی‌شود.
- منطق PR فهرست عمومی را به `visibility=PUBLIC` و Listing منتشرشده محدود می‌کند؛ در نبود ستون‌های private-auction به‌جای fallback ناامن، حالت آماده‌سازی را نمایش می‌دهد؛ مسیر جزئیات نیز در نبود ستون/جدول invite به not-found ختم می‌شود.
- دو gate مستقل Preview migration diagnostics و Legacy inventory در CI این PR SKIPPED هستند؛ PASS محسوب نمی‌شوند.
- شاخهٔ PR بر پایهٔ Integration قدیمی `c1c32353f7c944ed2e291db54bcdc8134e1b5a28` ساخته شده و در مقایسه با Integration فعلی `ee36d10da46ba099c4ed82187e94cf677bdc0398`، 201 commit از تاریخچهٔ فعلی را در base خود ندارد. PR نباید مستقیم ادغام شود؛ باید روی Integration جاری transplant/rebase و exact-head CI اجرا شود.
- کامنت بازبینی و درخواست بازپایه‌گذاری در PR ثبت شد: https://github.com/HEAVIXIR/z-ai-2/pull/745#issuecomment-7917975166.
- این PR هنوز مستقل review/approve نشده و merge نشده است. هیچ DB، Seed، Migration، Deployment، Main یا Production تغییری انجام نشد.

#### 16.48.2 — بازبینی مجدد read-only شش Migration در App Preview

- مقصد: App Preview با شناسهٔ `db_ew8d6duermpt125paxaqorr9` در پروژهٔ `proj_ixevv7dtzykr8qbj3xdxpcbq`.
- query فقط‌خواندنی در 2026-12-21 مجدداً ledger و اشیای schema را بررسی کرد؛ هیچ DDL/DML اجرا نشد.
- هیچ‌یک از شش Migration هدف در ledger با وضعیت finished و non-rolled-back ثبت نشده‌اند.
- از اشیای بررسی‌شده، ستون‌های `SellIn7DaysApplication.attributeValues` و `listingId`، `SubscriptionPlan.monthlyOrdinaryListings)، `Listing.featuredUntil` و `featuredSource` و جدول `ListingQuotaUsage` حاضرند؛ این نتیجه با reconciliation قبلی سازگار است.
- در query جاری، ستون `SellIn7DaysApplication.mediaAssetIds` و ستون‌های پنج‌گانهٔ Auction و جدول‌های `SellIn7DaysUploadGrant)، `HomepageLayoutSettings` و `AuctionInvite` حاضر نبودند؛ سه Migration آخر همچنان schema gap هستند.
- این query کوتاه فقط presence/absence ستون‌ها و جدول‌های منتخب را تأیید می‌کند؛ به‌تنهایی برابری کامل type/default/index/constraint/FK/data semantics را اثبات نمی‌کند و مجوز `migrate resolve` یا `migrate deploy` نیست.
- paired backup موفق [50834143438](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50834143438) روی همان Integration head قبلی `ee36d10...` موجود است و از زمان اجرای آن هیچ DB write انجام نشده است؛ بنابراین در این مرحله backup تکراری درخواست یا اجرا نشد.
- Gate مستقل OPS-001 برای بررسی کامل ماتریس schema و تأیید مستقل پیش از هر ledger write/DDL همچنان برقرار است. ابزار متصل GitHub در این نشست endpoint مجاز workflow_dispatch در اختیار ندارد؛ هیچ API جایگزین یا ابزار پولی برای دور زدن این gate استفاده نشد.

#### 16.48.3 — ترتیب ادامهٔ اجرا

1. PR #745 به‌صورت انتخابی روی Integration جاری منتقل شود؛ سپس exact-head CI و تست قرارداد اجرا و review مستقل ثبت شود.
2. برای سه Migration اول، فقط پس از تطبیق کامل تمام object definitions و data postconditions و review مستقل، دربارهٔ ledger attestation تصمیم گرفته شود؛ DDL/DML آن‌ها تکرار نشود.
3. سه Migration غایب به‌ترتیب زمانی، فقط از مسیر workflow کنترل‌شدهٔ App Preview و با pre/post snapshots اعمال شوند؛ Store Preview و Production خارج از دامنه‌اند.
4. Cloudflare Preview روی SHA نهایی Integration build/deploy و مسیرهای حیاتی با DB واقعی و OTP ایمیلی پذیرش شوند؛ CI بدون DB credential جایگزین این تست نیست.
5. legacy provenance mismatchها و unmapped paths با نگاشت/دلیل موردی تعیین تکلیف شوند؛ inventory success به‌تنهایی closure نیست.
6. exact-head CI نهایی و release review مستقل انجام شود.
7. فقط پس از تکمیل همهٔ gateها، انتقال نهایی Integration به Main با حفظ ancestry و مقایسهٔ tree انجام شود؛ PR #340 تا آن زمان OPEN/DRAFT باقی می‌ماند.

- تا این ثبت، هیچ تغییر در Main، Production، secrets، دیتابیس‌ها، migration ledger، Seed، Cloudflare deployment یا B2 retention انجام نشده است.



### 16.49 — بررسی جزئی artifact موجودی Legacy و انتقال انتخابی اصلاح حراج — 2026-12-21

#### 16.49.1 — بررسی artifact دقیق Legacy provenance

- Workflow run [50839823827](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50839823827) روی Integration commit `d07ca83b0ae9ed4ba606f8e196035247a36ed5fb` با SUCCESS خاتمه یافت.
- Artifact `legacy-member-provenance` با ID `17453713052` و SHA-256 برابر `3a161591505427703eb256268a0f5656b79b7527f73e3571b53ccb9d728fc6c1` دریافت و فایل‌های CSV و summary.json آن بررسی شد.
- 13 آرشیو ZIP معتبر، 1,715 occurrence، 909 unique member path/content pairs و صفر path با چند hash متفاوت گزارش شد. هیچ secret value منتشر، هیچ عضو آرشیو extract یا execute نشد.
- هر 54 مسیر Manifest در آرشیو حاضرند. تصمیم‌های Manifest به چهار گروه تقسیم می‌شوند:
  - EXCLUDE: 19 مورد (secret، runtime، database data، startup تکراری، patch archive، upload تأییدنشده و workspace artifact).
  - REJECT: 10 مورد (migration/schema/route/audit/security/API/contract/gateway/model منسوخ یا ناسازگار و direct seed import).
  - HOLD: 19 مورد (مستندات نیازمند تطبیق، asset/data mutation و migration archive).
  - REWRITE_BEFORE_IMPORT: شش اسکریپت audit.
- 27 مسیر unmapped همگی زیر `src/lib/generated/store-client/` هستند؛ شامل فایل‌های generated JavaScript/TypeScript، WASM و native engine. این‌ها کد منبع مستقل نیستند و نباید از ZIP وارد Git شوند؛ باید از schema و build جاری بازتولید شوند.
- 437 مسیر موجود در Integration دارای hash متفاوت از snapshot Legacy هستند: 395 مسیر `src/`، 18 مسیر `prisma/`، هشت مسیر `tests/`، چهار مسیر `scripts/` و 12 مسیر root/docs/config. این‌ها فایل‌های tracked فعلی‌اند و نباید با نسخهٔ قدیمی آرشیو overwrite شوند. تفاوت hash به‌تنهایی اثبات parity عملکردی یا مجوز بستن همهٔ موارد نیست؛ disposition عملکردی آن‌ها همچنان باید در سطح قابلیت/قرارداد انجام شود.
- نتیجهٔ این بررسی: موارد EXCLUDE/REJECT و generated client قابل جداسازی‌اند؛ 19 HOLD و شش REWRITE طبق Manifest باز می‌مانند؛ 437 مسیر موجود با حفظ نسخهٔ canonical Integration نگه داشته می‌شوند و برای ادعای parity کامل نیازمند بررسی معنایی هستند.

#### 16.49.2 — انتقال انتخابی PR حراج به Integration جاری

- به‌جای merge کردن branch قدیمی PR #745 که 201 commit از Integration جاری عقب بود، یک transplant انتخابی از سه فایل آن روی Integration جاری ساخته شد.
- PR جدید [#760](https://github.com/HEAVIXIR/z-ai-2/pull/760) به‌صورت DRAFT و با base دقیق `d07ca83b0ae9ed4ba606f8e196035247a36ed5fb` باز شد.
- Head PR #760: `2a22c7a27b9708f2d024cb0ebfe5c082ab89a2f1`; سه فایل، سه commit، 90 additions و 31 deletions.
- تغییرات شامل فیلتر PUBLIC/PUBLISHED، projection صریح، fail-closed در نبود private-auction schema، not-found در نبود invite storage و contract tests است.
- CI exact-head run [50840462087](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50840462087) در زمان ثبت این بخش queued بود؛ دو gate Preview migration diagnostics و Legacy inventory در این PR skipped هستند.
- PR #745 باز نگه داشته شد تا #760 پس از exact-head CI و independent review پذیرفته شود. هیچ migration یا deployment به‌عنوان بخشی از این transplant اجرا نشد.

#### 16.49.3 — ادامهٔ ترتیب release

- Migration reconciliation و Preview deployment هنوز gateهای جداگانه‌اند؛ صرف موفقیت code CI یا provenance inventory آن‌ها را نمی‌بندد.
- برای اجرای Migration workflow، connector GitHub در این نشست endpoint workflow_dispatch ندارد. بنابراین هیچ SQL migration/ledger write از مسیر جایگزین اجرا نشود.
- Cloudflare Workers Builds configuration روی Worker `heavix-preview` هنوز auto-build و previews را غیرفعال نشان می‌دهد؛ buildهای موفق اخیر روی commit قدیمی `c1c32353...` بوده‌اند. تا تکمیل PR حراج و تثبیت کد، build/deploy جدید آغاز نشود.
- ادغام #340 به Main تا بسته‌شدن migration, Preview, legacy, independent review و release gates ممنوع/متوقف باقی می‌ماند.


### 16.50 — تأیید مستقل PRهای #760 و #761 و آماده‌سازی اجرای diagnostics — 2026-12-21 (version 3.36)

#### 16.50.1 — وضعیت Review و محدودهٔ تغییرات

- مالک اعلام کرد هر دو PR #760 و #761 را از سمت reviewer مستقل تأیید کرده است؛ بازخوانی مستقیم GitHub این موضوع را تأیید کرد.
- PR [#760](https://github.com/HEAVIXIR/z-ai-2/pull/760):
  - head دقیق: `2a22c7a27b9708f2d024cb0ebfe5c082ab89a2f1`؛ سه فایل، 90 additions و 31 deletions.
  - Review مستقل `APPROVED` از `dellk00k` در 2026-12-21T18:41:03Z ثبت شده است. Review مالک از نوع COMMENTED است و مجوز اجرای DB یا Deployment محسوب نمی‌شود.
  - PR از Draft خارج شده و OPEN است؛ GitHub در snapshot این بررسی `mergeable=true` گزارش کرد.
  - مقایسه با Integration جاری در SHA `4d84cfff0654142db679cc8349932db6584f7797`: شاخهٔ PR سه commit جلو و دو commit عقب است؛ merge-base برابر `ee36d10da46ba099c4ed82187e94cf677bdc0398` است. فقط سه فایل مورد انتظار در diff گزارش شد. این divergence باید هنگام merge و پس از بازخوانی وضعیت جاری لحاظ شود؛ force-push/rebase بدون ضرورت انجام نشود.
- PR [#761](https://github.com/HEAVIXIR/z-ai-2/pull/761):
  - head دقیق: `0ad015cd2fb77310a64d6f3529cb5c9b494c8d7a`؛ دقیقاً یک فایل workflow، 115 additions و صفر deletions.
  - Review مستقل `APPROVED` از `dellk00k` در 2026-12-21T18:54:38Z ثبت شده است.
  - PR از Draft خارج شده و OPEN است؛ GitHub در snapshot این بررسی `mergeable=true` گزارش کرد.
  - مقایسه با Integration SHA `4d84cfff...`: یک commit جلو و صفر عقب؛ فقط `.github/workflows/preview-readonly-migration-diagnostics.yml` تغییر کرده است.
- تأیید PR #761 صریحاً فقط تأیید کد workflow است و مجوز Migration، `migrate resolve`، DDL یا DML نیست.

#### 16.50.2 — CI exact-head در زمان ثبت این snapshot

- PR #760: run [50874038410](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50874038410) در حال اجرا بود. در snapshot هفت job از نه job تکمیل شده و بدون failure بودند؛ `verify` و `docker-build-proof` هنوز in progress بودند. دو job `Legacy archive inventory` و `Preview read-only paired migration diagnostics` به‌صورت SKIPPED خاتمه یافته بودند؛ SKIPPED به‌معنای PASS نیست.
- PR #761: run [50874044680](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50874044680) در حال اجرا بود. در snapshot هفت job از نه job تکمیل شده و بدون failure بودند؛ `verify` و `docker-build-proof` هنوز in progress بودند. همان دو job تشخیصی SKIPPED بودند.
- دو run قبلی نیز روی headهای مربوطه SUCCESS داشتند: #760 run [50840462087](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50840462087) و #761 run [50871893953](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50871893953). این runهای قبلی جایگزین انتظار برای نتیجهٔ کامل runهای جدید نیستند.
- تا زمان این snapshot هیچ‌یک از PRهای #760 و #761 merge نشده‌اند.

#### 16.50.3 — ترتیب کنترل‌شدهٔ ادامه

1. ابتدا نتیجهٔ نهایی exact-head CI برای هر دو PR بازخوانی شود؛ هیچ job در حال اجرا، skipped یا cancelled نباید PASS تلقی شود.
2. در صورت موفقیت کامل و حفظ `mergeable=true`، PR #761 ابتدا به Integration ادغام شود تا push مسیر workflow تشخیصی را فعال کند.
3. اجرای جدید `preview-readonly-migration-diagnostics.yml` روی Integration باید از نظر هویت DB، TLS و SELECT-only بودن بررسی شود؛ خروجی کامل آن در بخش بعدی همین سند ثبت شود.
4. سپس PR #760 با بازخوانی مجدد base/head و mergeability به Integration منتقل شود؛ PR قدیمی #745 پس از تأیید پذیرش #760 به‌عنوان مسیر superseded تعیین تکلیف شود، نه اینکه branch قدیمی merge شود.
5. پس از خروجی diagnostics، برای M1 تا M3 فقط دربارهٔ schema/data attestation تصمیم‌گیری شود. هیچ `migrate resolve` بدون تطبیق دقیق تمام object definitions و postconditions و مجوز جداگانه انجام نشود.
6. سه Migration واقعی غایب M4 تا M6 همچنان نیازمند paired backup تازهٔ متصل به عملیات Migration، تأیید مستقل و اجرای کنترل‌شدهٔ جداگانه‌اند.
7. هیچ‌یک از این Reviewها مجوز تغییر Production، Main، Secrets، Seed، Cloudflare deployment یا B2 retention نیست. PR #340 همچنان OPEN/DRAFT و Main بدون تغییر باقی می‌ماند.

- در زمان ثبت این snapshot هیچ تغییر دیتابیس، Migration، Resolve، Seed، Production، Main، Cloudflare deployment یا B2 انجام نشده است.


### 16.51 — ادغام اصلاح حراج، اجرای diagnostics واقعی و وضعیت بازمانده‌ها — 2026-12-21 (version 3.37)

#### 16.51.1 — نتیجهٔ PRهای اصلاحی

- PR [#761](https://github.com/HEAVIXIR/z-ai-2/pull/761) پس از CI موفق و Review مستقل APPROVED، در Integration ادغام شد؛ merge commit: `29e21e98a676211c90f226b2b848fffc80bb7409`.
- PR [#760](https://github.com/HEAVIXIR/z-ai-2/pull/760) پس از exact-head CI موفق و Review مستقل APPROVED، در Integration ادغام شد؛ merge commit: `2f21dbd0975c98216c0849eab5d6b94a0cbb16ed`. تغییرات محدود به سه فایل سازگاری حراج Preview و contract test بود.
- PR قدیمی [#745](https://github.com/HEAVIXIR/z-ai-2/pull/745) پس از پذیرش #760 به‌عنوان superseded بسته شد؛ merge نشده است و نباید دوباره باز یا ادغام شود.
- هیچ‌یک از این ادغام‌ها شامل Migration، Seed، DDL/DML، Production، Secrets، Cloudflare deployment یا B2 نبود.

#### 16.51.2 — اجرای واقعی Preview diagnostics روی Integration

- Workflow [50876559874](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50876559874) روی Integration commit `29e21e98a676211c90f226b2b848fffc80bb7409` با SUCCESS خاتمه یافت.
- guard شاخهٔ Integration موفق بود؛ هویت دقیق هر دو دیتابیس App Preview و Store Preview و اتصال TLS با `verify-full` تأیید شد.
- تمام Queryهای تشخیصی SELECT-only بودند. انتهای workflow صریحاً PASS اعلام کرد و هیچ DDL، DML، Prisma migration، deployment یا اتصال Production اجرا نشد.
- خروجی App Preview برای شش Migration هدف:
  - هر شش Migration در `_prisma_migrations` هنوز `recorded_successfully=false` دارند.
  - M1: ستون‌های `SellIn7DaysApplication.attributeValues` از نوع JSONB nullable و `listingId` از نوع TEXT nullable حاضرند؛ ایندکس `SellIn7DaysApplication_listingId_idx` و FK با `ON DELETE SET NULL ON UPDATE CASCADE` حاضر و تعریف‌شان با Migration تطبیق دارد.
  - M2: `SubscriptionPlan.monthlyOrdinaryListings` از نوع INTEGER، NOT NULL و default صفر است؛ `Listing.featuredUntil` nullable و `featuredSource` از نوع TEXT، NOT NULL و default برابر NONE است. جدول `ListingQuotaUsage` با ستون‌های مورد انتظار، Primary Key و دو ایندکس مورد انتظار حاضر است.
  - مقادیر پلن‌های موجود حفظ شده‌اند و سهمیه‌ها مطابق Migration مشاهده شدند: BASIC برابر 2 ordinary / 0 featured، PRO برابر 2 / 4 و PREMIUM برابر 4 / 8.
  - M3: از 12 آگهی featured، تعداد 8 مورد `ADMIN`، چهار مورد `SUBSCRIPTION` و صفر مورد `NONE` هستند. این با منطق Migration سازگار است؛ backfill فقط featuredهای دارای source برابر NONE را به ADMIN تبدیل می‌کند و چهار مورد SUBSCRIPTION نباید به ADMIN بازنویسی شوند.
  - M3 quota backfill: چهار آگهی عادی ایجادشده در ماه جاری بررسی شدند؛ هر چهار مورد رکورد ORDINARY متناظر دارند و تعداد missing برابر صفر است. جدول ListingQuotaUsage در مجموع 9 ردیف داشت و هیچ listingId تهی در breakdown مشاهده نشد.
  - مشاهدهٔ تکمیلی: در snapshot فعلی، برای 12 آگهی featured مقدار featuredUntil تهی بود. این مورد به‌تنهایی شکست Migration نیست، چون M3 برای این ستون مقداردهی نمی‌کند؛ اما منطق انقضای featured و رفتار null باید در تست runtime محصول بررسی شود.
  - M4: ستون `SellIn7DaysApplication.mediaAssetIds` و جدول `SellIn7DaysUploadGrant` و ایندکس‌ها/قیدهای مربوط حاضر نیستند.
  - M5: جدول `HomepageLayoutSettings` و قید singleton حاضر نیستند.
  - M6: ستون‌های private-auction و جدول `AuctionInvite` و ایندکس‌ها/قیدهای آن حاضر نیستند؛ مسیر حراج در PR #760 در نبود این schema به‌صورت fail-closed عمل می‌کند.
- نتیجهٔ فنی M1 تا M3: شواهد schema و data postcondition در موارد بررسی‌شده با Migrationهای موجود سازگارند؛ اما هیچ Ledger write یا `migrate resolve` انجام نشده است. ثبت Ledger همچنان نیازمند gate و مجوز مستقل است.
- نتیجهٔ فنی M4 تا M6: شکاف واقعی schema باقی است و اجرای آن‌ها باید فقط در App Preview، با paired backup تازه، pre/post checks، تأیید مستقل و مجوز مشخص انجام شود. Store Preview هدف اجرای این سه Migration نیست.

#### 16.51.3 — CI پس از ادغام و وضعیت مستندات

- CI ادغام PR #760 روی Integration در run [50876798743](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50876798743) در زمان ثبت این بخش «در حال اجرا» بود و سپس با SUCCESS خاتمه یافت؛ نتیجه نهایی این run در بازخوانی review فنی PR #762 در 2026-12-21T19:49:47Z تأیید شد. (اصلاح F-2 — جزئیات در 16.52)
- OpenNext runtime integration proof در run [50876798670](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50876798670) ابتدا CANCELLED شد؛ اجرای مجدد همان run در 2026-12-22 با SUCCESS خاتمه یافت. Job `OpenNext real-route smoke (no DB credentials)` موفق است؛ این اثبات فقط CI/Workerd است و جایگزین استقرار Preview، اتصال واقعی دیتابیس یا E2E ورود/OTP نیست. جزئیات در بخش 16.53 آمده است.
- PR #762 صرفاً برای ثبت همین سند canonical است. CI قبلی آن [50874999940](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50874999940) موفق شد؛ پس از افزودن این بخش، exact-head CI جدید لازم است.
- Integration در این snapshot روی merge commit #760 برابر `2f21dbd0975c98216c0849eab5d6b94a0cbb16ed` است. Main همچنان `6defbf3beaadce2fce89148a3c97b31dbe554c0a` است. مقایسهٔ Main با Integration: 2,475 commit جلو و صفر commit عقب.
- PR #340 همچنان OPEN/DRAFT و به Main متصل است؛ ادغام نشده است. اصلاح F-1: تنها تغییر Main نسبت به بازنگری پیشین، ادغام PR [#759](https://github.com/HEAVIXIR/z-ai-2/pull/759) (workflow فقط-خواندنی B2 retention audit) در 2026-12-21T13:40:32Z است؛ سر فعلی Main یعنی `6defbf3beaadce2fce89148a3c97b31dbe554c0a` دقیقاً merge commit همان PR است (سر پیشین Main: `c5d66b5` از PR #723 در 2026-12-17) و هیچ محتوایی از #340 به Main منتقل نشده است.

#### 16.51.4 — کارهای باقیمانده و ترتیب الزامی

1. تکمیل CI پس از ادغام #760 و اجرای مجدد OpenNext runtime integration proof؛ هیچ run لغوشده یا job skipped به‌عنوان PASS ثبت نشود.
2. تهیهٔ paired backup تازه از App Preview و Store Preview، read-back، checksum و restore proof؛ backup قبلی به‌تنهایی جایگزین backup متصل به عملیات بعدی نیست.
3. دریافت مجوز عملیاتی مستقل برای M4، M5 و M6 و اجرای کنترل‌شدهٔ آن‌ها فقط در App Preview؛ حفظ داده‌های موجود و حساب ADMIN الزامی است.
4. دربارهٔ M1 تا M3، پس از review مستقل کامل، تصمیم جداگانه دربارهٔ ثبت Ledger گرفته شود؛ هیچ DDL/DML تکراری اجرا نشود و `migrate resolve` بدون مجوز مشخص انجام نشود.
5. اجرای Cloudflare Preview روی SHA نهایی Integration و تست واقعی مرورگر برای حراج، آگهی، حساب ADMIN و Email OTP؛ build یا smoke بدون DB credential جایگزین این پذیرش نیست.
6. تعیین تکلیف Legacy residualها: 19 HOLD، شش REWRITE_BEFORE_IMPORT و بررسی parity معنایی 437 مسیر اختلاف hash؛ generated Store clientها از schema/build جاری بازتولید شوند.
7. تکمیل بررسی expiry semantics برای featuredUntil و مسیرهای امنیتی/دسترسی حراج خصوصی.
8. ثبت تمام شواهد فوق در همین سند، اجرای exact-head CI نهایی، independent release review و بررسی tree/diff مربوط به Main با حفظ فایل‌های اختصاصی Electron/Mobile.
9. PR #340 فقط پس از بسته‌شدن تمام gateها از Draft خارج و برای تصمیم نهایی مالک ارائه شود؛ انتقال به Main تنها با تأیید صریح نهایی مالک مجاز است.

- تا پایان این ثبت هیچ Migration، `migrate resolve`، Seed، DDL/DML، backup جدید، Cloudflare deployment، تغییر B2 retention، تغییر Secrets، Production یا Main انجام نشده است.


### 16.52 — اصلاحات review فنی PR #762، تأیید مستقل و شواهد CI دقیق — 2026-12-21 (version 3.38)

#### 16.52.1 — وضعیت Reviewهای PR #762

- Review مستقل انسانی `APPROVED` از `dellk00k` روی head `e619fdcd0910fb602b5b51482116b65051942e95` در 2026-12-21T19:39:25Z ثبت شد.
- Review فنی `COMMENTED` از حساب نویسنده PR (HEAVIXIR — agent-assisted) در 2026-12-21T19:49:47Z ثبت شد؛ این یک دور review فنی است، نه تأیید مستقل، و هرگز جایگزین review انسانی نمی‌شود.
- سه یافته غیرمسدودکننده در review فنی ثبت شد: F-1 (دقت ثبت وضعیت Main)، F-2 (به‌روزرسانی snapshot CI و OpenNext proof)، F-3 (خودکفایی Manifest درباره منبع بازتولید Store Client). مالک دستور داد اصلاحات پیش از ادغام، در همین سند یگانه اعمال شود؛ بخش حاضر و ردیف افزوده‌شده در Manifest نتیجه همان دستور است و هیچ سند موازی ایجاد نشده است.

#### 16.52.2 — اصلاحات اعمال‌شده در این commit

- اصلاح F-1 در 16.51.3: جمله «هیچ تغییری در Main انجام نشده است» با ثبت دقیق جایگزین شد؛ تنها دلتای Main نسبت به بازنگری پیشین، ادغام PR #759 است و هیچ محتوایی از #340 به Main منتقل نشده است.
- اصلاح F-2 در 16.51.3: وضعیت run 50876798743 از «در حال اجرا» به SUCCESS قطعی به‌روزرسانی شد؛ اجرای نخست OpenNext run [50876798670](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50876798670) لغو شد، اما rerun همان run در 2026-12-22 موفق شد؛ محدودیت دامنهٔ این اثبات در 16.53 ثبت شده است.
- اصلاح F-3 در `docs/legacy-parity/IMPORT-MANIFEST-2026-10-26.csv`: ردیف `src/lib/generated/store-client/**,REGENERATE_FROM_CURRENT_SCHEMA` افزوده شد؛ یعنی Store Client تنها از Schema فعلی برای runtime فعلی (شامل variantهای WASM/engine) بازتولید می‌شود و استفاده مجدد از باینری‌های آرشیوی — از جمله `libquery_engine-debian-openssl-3.0.x.so.node` — با runtime فعلی Workers ممنوع است. تطبیق مسیر در `audit-legacy-provenance.py` دقیق است، ردیف الگوی `**` با ۲۷ ردیف دقیق `EXCLUDE_GENERATED_CLIENT` تداخل ندارد و تعداد ردیف‌های Manifest به ۸۲ می‌رسد.
- CI دقیق-سر روی head پیشین این PR (`e619fdcd`) در runهای [50878869019](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50878869019) و [50878869385](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50878869385): ۱۰ check تکمیل شد — ۸ success، ۲ skip طراحی‌شده از نوع dispatch-gated، صفر failure. skip هرگز PASS عملیاتی محسوب نمی‌شود.

#### 16.52.3 — ممیزی B2 پس از اجرای مالک و محدودیت‌های باقی‌مانده

- دو اجرای workflow فقط‌خواندنی [50894879503](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50894879503) و [50896552656](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50896552656) در 2026-12-22 با SUCCESS خاتمه یافتند.
- هر دو run دقیقاً prefix زیر را ممیزی کردند: `preview/paired/2026/12/21/ee36d10da46ba099c4ed82187e94cf677bdc0398/50834143438-1`؛ چهار آبجکت مورد انتظار `main.dump.age`، `store.dump.age`، `manifest.txt.age` و `ENCRYPTED_SHA256SUMS` موجود بودند. Versioning فعال و چهار نسخهٔ جاری مشاهده شد؛ Delete Marker مشاهده نشد.
- Lifecycle فقط روی prefix آرشیو `heavix-archive/` اعمال می‌شود و پوشش retention برای Preview اثبات نشده است.
- Object Lock به علت `AccessDenied` قابل استعلام نبود؛ وضعیت آن **UNVERIFIED** باقی می‌ماند و نباید Enabled یا Disabled فرض شود. موفقیت این دو ممیزی فقط نتیجهٔ list/head و بررسی تنظیمات قابل‌دسترسی است، نه اثبات کامل Object Lock یا retention قانونی تک‌تک آبجکت‌ها.
- این دو workflow فقط‌خواندنی بودند؛ هیچ آبجکتی ایجاد، حذف یا تغییر داده نشد.

#### 16.52.4 — مرز این اصلاح و گام بعد

- این commit فقط دو فایل همین PR را تغییر می‌دهد (این سند و Manifest) و پس از CI سبز روی head جدید، ادغام کنترل‌شده #762 به Integration طبق ترتیب مالک انجام می‌شود؛ SHA ادغام در ثبت بعدی منعکس خواهد شد.
- تا پایان این اصلاح هیچ Migration، `migrate resolve`، Seed، DDL/DML، backup جدید، Cloudflare deployment، تغییر B2 retention، تغییر Secrets، Production یا تغییر Main انجام نشده است.


### 16.53 — وضعیت اجرایی مالکیت، CI و موانع زیرساخت — 2026-12-22 (version 3.39)

#### 16.53.1 — OpenNext Runtime Proof

- اجرای مجدد run [50876798670](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50876798670) با موفقیت خاتمه یافت؛ job `OpenNext real-route smoke (no DB credentials)` نتیجهٔ SUCCESS دارد.
- شواهد اجرا شامل بارگذاری PPG Adapter در Workerd بدون DB credentials، ساخت OpenNext Worker، درخواست واقعی به Route در App Router که `@/lib/db` و `@/lib/store-db` را import می‌کند، و پردازش تصویر jSquash/WASM بدون وابستگی native host است.
- این شواهد CI runtime proof است؛ استقرار Cloudflare Preview، اتصال واقعی به دیتابیس، تست ورود Admin، تحویل OTP ایمیلی و E2E محصول را اثبات نمی‌کند.

#### 16.53.2 — Exact-head CI برای PR #762

- اصلاح F-1/F-2 در commit `3aafb4f001dd94f9af461b567bf7d02ad25b7d12` اعمال و blob سند با `ed4147248113175c20f54fee656af0043069dcaa` بازخوانی و تأیید شد.
- CI دقیق-سر [50905795110](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50905795110) هنگام ثبت این بخش هنوز در حال اجرا بود؛ Workerd runtime smoke و Cloudflare compatibility (report-only) موفق، دو job dispatch-gated عمداً skipped و چهار job دیگر در حال اجرا بودند. تا اتمام run، نتیجهٔ CI نهایی PASS اعلام نمی‌شود.
- Legacy archive inventory run [50905795300](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50905795300) با SUCCESS خاتمه یافت.
- PR #762 باز و ادغام‌نشده است. پس از CI نهایی، review/approval مستقل باید روی همین head جدید ثبت شود؛ approval مربوط به head قبلی برای این commit کافی نیست.

#### 16.53.3 — Environment mismatch در App Preview Backup

- فایل workflow `.github/workflows/app-preview-backup.yml` برای job بارگذاری دقیقاً از Environment با نام `app-preview-backup` و برای job بازخوانی از `app-preview-backup-readback` استفاده می‌کند.
- Environment موجودی که مالک قبلاً گزارش کرده `preview-backup` است؛ این نام با هیچ‌یک از دو نام مورد انتظار workflow تطبیق ندارد و secrets/variables آن به jobهای مذکور تزریق نمی‌شوند. Environment دوم نیز طبق گزارش مالک وجود ندارد.
- در نتیجه workflow فعلی در وضعیت پیکربندی معتبر برای اجرای migration-bound backup قرار ندارد. تا زمان فراهم‌شدن Environmentهای دقیق و مقادیر لازم با نام‌های تعریف‌شده در workflow، dispatch ممنوع است. هیچ secret یا variable توسط این ثبت تغییر نکرده و هیچ مقدار محرمانه‌ای در سند درج نمی‌شود.
- این workflow به‌طور خاص به migration-bound App Preview backup مربوط است؛ نباید آن را با paired App+Store backup موفق قبلی یا B2 read-only audit یکی دانست.

#### 16.53.4 — پایش، نگهداری و ابزارهای رایگان

- Sentry هنوز در حد design seam است؛ SDK/DSN فعال و ارسال رویداد تأییدشده وجود ندارد. راه‌اندازی فقط پس از تأیید امکان استفادهٔ رایگان و بدون تعهد پرداخت و تأمین DSN از مسیر امن انجام می‌شود؛ هیچ سرویس پولی مجاز نیست.
- Semgrep هنوز پیاده‌سازی نشده است؛ گزینهٔ رایگان/report-only باید قبل از افزودن workflow از نظر مجوز، سهمیه و عدم ایجاد هزینه بررسی شود.
- سیاست نگهداری ۳۰روزه و هشدارهای ۷ روز، ۲ روز و روز انقضا مورد توافق است، اما lifecycle Preview و اعلان‌های مالک/ادمین هنوز پیاده‌سازی و اثبات نشده‌اند. پوشش فعلی Lifecycle در B2 به `heavix-archive/` محدود است.
- هیچ migration، `migrate resolve`، seed، DDL/DML، secret write، تغییر B2 retention، Cloudflare deployment یا Main/Production change در این مرحله انجام نشده است؛ `HEAVIX_BACKUP_EXECUTION_ENABLED=false` حفظ می‌شود.



### 16.54 — تکمیل CI و ثبت PR عملیاتی برای رفع موانع Preview Backup و Migration — 2026-12-22 (version 3.40)

#### 16.54.1 — PR #763 و نتیجهٔ Workflow

- PR عملیاتی [#763](https://github.com/HEAVIXIR/z-ai-2/pull/763) با هدف انتقال سه فایل Workflow به Main ایجاد شد:
  - `.github/workflows/app-preview-backup.yml`
  - `.github/workflows/app-preview-migration-gate-v2.yml`
  - `.github/workflows/heavix-canonical-preview-deploy.yml` (همسان‌سازی نسخهٔ Main با نسخهٔ canonical Integration)
- دامنهٔ تغییر محدود به Workflowهاست؛ هیچ application source، Prisma schema، migration SQL، seed، Secret، Environment variable، دادهٔ دیتابیس یا Worker deployment در این PR تغییر نکرده است.
- head فعلی PR: `3b188e2b1f5492b4a8d6895712f8d8e23603b604`؛ base Main در زمان ثبت: `6defbf3beaadce2fce89148a3c97b31dbe554c0a`.
- CI دقیق-سر [51078023749](https://github.com/HEAVIXIR/z-ai-2/actions/runs/51078023749) در 2026-12-22 با نتیجهٔ SUCCESS خاتمه یافت. Jobهای tls-proof، verify، Cloudflare compatibility (report-only)، docker-build-proof، phase-tests و audit-transaction موفق شدند.
- Job مربوط به Legacy archive inventory با وضعیت SKIPPED خاتمه یافت؛ این Job در این PR dispatch نشده بود و نباید PASS عملیاتی تلقی شود.
- PR #763 باز و ادغام‌نشده است؛ Review انسانی مستقلی ثبت نشده و mergeable_state در snapshot فعلی blocked است. CI سبز به‌تنهایی مجوز ادغام نیست. پیش از ادغام، علت blocked باید از Checks/Branch protection بررسی و Review/approval لازم ثبت شود.
- Main هنوز مقصد انتشار است و این PR هیچ Worker را deploy نکرده است.

#### 16.54.2 — دلیل ایجاد PR #763 و راه‌حل

- GitHub Actions امکان انتخاب workflow در UI را به وجود فایل Workflow در شاخهٔ پیش‌فرض وابسته می‌کند. دو Workflow مربوط به App Preview backup و Migration Gate v2 در Integration وجود داشتند اما در Main نبودند؛ نسخهٔ Main از Canonical Preview deployment نیز قدیمی بود.
- PR #763 این شکاف را با افزودن دو Workflow و همسان‌سازی Workflow سوم رفع می‌کند. هر سه Workflow باید فقط با ref canonical Integration اجرا شوند.
- Workflow Canonical Preview یک مسیر Preview-only است؛ شرط exact head و CI و environment approval را بررسی می‌کند و مقصد آن stable Preview Worker است، نه Production. پذیرش واقعی مرورگر و مسیرهای حیاتی همچنان باید پس از استقرار همان SHA انجام شود.
- Backup workflow از Age و دو Environment مجزای upload/read-back استفاده می‌کند و ciphertext را از B2 بازخوانی می‌کند. این فرآیند به‌تنهایی Restore آفلاین را اثبات نمی‌کند.
- Migration Gate v2 برای یک Migration و یک عملیات در هر اجرا طراحی شده و به exact source SHA، SQL checksum، Backup موفق همان SHA، Restore attestation امضاشدهٔ آفلاین و تازه، مجوز صریح مالک و Protected Preview Environment نیاز دارد.
- کلید خصوصی Age و Minisign باید آفلاین بمانند؛ نه در GitHub Secret، نه Cloudflare و نه مکالمه قرار گیرند. اجرای Backup و Migration تا تکمیل بررسی OIDC identity/replay، Environmentها، مجوزها و Restore proof ممنوع است.

#### 16.54.3 — وضعیت موانع عملیاتی و تصمیم‌ها

- Environment mismatch قبلی همچنان مانع قطعی است: Workflow به Environmentهای دقیق `app-preview-backup` و `app-preview-backup-readback` نیاز دارد؛ Environment با نام `preview-backup` جایگزین آن‌ها نیست. وجود و پیکربندی دقیق هر دو Environment باید از GitHub بررسی و توسط مالک/ادمین تکمیل شود.
- هیچ Backup جدیدی از طریق Workflow جدید اجرا نشده است؛ هیچ Restore attestation تازه‌ای نیز ارائه نشده است.
- بنابراین هیچ Migration، `migrate resolve`، Seed، DDL یا DML اجرا نشده است. App Preview و Store Preview بدون تغییر باقی مانده‌اند.
- `HEAVIX_BACKUP_EXECUTION_ENABLED=false` باید حفظ شود؛ `HEAVIX_APP_PREVIEW_EXPORT_ENABLED` نباید فعال شود. هیچ Flag یا Secret برای سبزکردن Workflow تغییر داده نشود.
- PR #763 تا زمانی که Review/approval مستقل و دلیل `mergeable_state=blocked` تعیین تکلیف نشده، نباید merge شود. ادغام این PR نیز صرفاً ثبت Workflow و سند در Main است؛ نه مجوز اجرای آن‌ها و نه مجوز انتشار محصول.

#### 16.54.4 — گام‌های بعدی با مالکیت و معیار خروج روشن

1. تکمیل Review مستقل PR #763 روی head دقیق `3b188e2b1f5492b4a8d6895712f8d8e23603b604` و رفع علت blocked بودن merge state؛ اگر Branch protection/required review عامل است، از مسیر تنظیمات محافظت‌شده رفع شود، نه با دورزدن کنترل.
2. پس از ادغام مجاز PR #763، Environmentهای دقیق backup/read-back و secret/variableهای نام‌گذاری‌شده در Workflow را فقط با ادمین و از مسیر امن پیکربندی کنید؛ مقادیر محرمانه در سند ثبت نشوند.
3. قبل از dispatch، OIDC subject/audience، محدودیت prefix در B2، مجوز write-only upload و read-only read-back، جلوگیری از replay و fail-closed بودن هر دو Workflow را مستقل بازبینی کنید.
4. سپس فقط Backup مربوط به App Preview را طبق Runbook اجرا کنید؛ ciphertext read-back، checksum و Manifest را تأیید کنید.
5. Restore آفلاین را روی PostgreSQL 17 موقت اجرا و invariantها را بررسی کنید؛ attestation را با Minisign آفلاین امضا و در محل مورد انتظار قرار دهید. تا این گام کامل نشده Migration Gate اجرا نشود.
6. پس از تأیید Backup/Restore، برای هر Migration دقیقاً یک بار و با عملیات مجاز همان gate اقدام شود: M1–M3 فقط در صورت اثبات کامل ساختار/داده و approval، با `RECONCILE_ALREADY_PRESENT` و بدون DDL/DML؛ M4–M6 هر کدام جداگانه با `APPLY_ONE_PENDING` فقط در App Preview.
7. پس از هر Migration، Ledger، schema، postcondition و داده‌های موجود را read-back کنید؛ سپس Preview deploy exact-SHA و پذیرش واقعی سناریوها را اجرا کنید.
8. پس از بستن تمام Gateهای بخش 6، PR #340 و همسان‌سازی Integration→Main به‌صورت مستقل و با تأیید صریح مالک بررسی شوند. Production همچنان gate و مجوز جداگانه دارد.

#### 16.54.5 — وضعیت نهایی ثبت

- CI مربوط به PR #763: PASS (با یک Job اختیاری/dispatch-gated که SKIPPED است).
- PR #763: OPEN، بدون Review مستقل، ادغام نشده، mergeable_state=blocked.
- App Preview Backup / Restore: BLOCKED تا رفع Environment mismatch و تکمیل OIDC/restore attestation.
- Migration Gate: BLOCKED تا Backup و Restore معتبر و مجوز صریح.
- PR #340 / Integration→Main: BLOCKED تا Preview acceptance، Migration reconciliation، review مستقل و بررسی اختلافات باقی‌مانده.
- Production: هیچ تغییری مجاز/انجام نشده است.
- این ثبت صرفاً سند و Workflowهای GitHub را تغییر می‌دهد؛ هیچ دادهٔ عملیاتی یا تنظیم محرمانه‌ای تغییر نکرده است.

#### 16.54.6 — ثبت وضعیت پس از افزودن سند به PR #763

- برای جلوگیری از اتکا به CI روی head قدیمی، پس از افزودن سند OPS-001 نسخهٔ 3.40، PR به head جدید `83daaebfa683da26907d6ff2dc65a529fb64cea4` رسید.
- CI دقیق-سر جدید [51080806787](https://github.com/HEAVIXIR/z-ai-2/actions/runs/51080806787) برای این head در وضعیت QUEUED مشاهده شد؛ تا پایان موفق آن، PR از نظر CI نهایی تأییدشده نیست.
- PR #763 اکنون چهار فایل دارد: سه Workflow و سند OPS-001. Review مستقل هنوز ثبت نشده و mergeable_state برابر BLOCKED است؛ علت باید از branch protection/required review تعیین تکلیف شود.
- سند OPS-001 نسخهٔ 3.40 در Integration ثبت شده و همان نسخه به PR #763 افزوده شده تا پس از ادغام کنترل‌شده در Main نیز موجود باشد.
- تا این ثبت، هیچ Workflow از نوع backup، migration یا deployment اجرا نشده است؛ هیچ DB/Secret/Environment/Production تغییری نکرده است.


### 16.55 — ممیزی مستقل پس از ثبت تنظیمات Backup توسط مالک — 2026-12-22 (version 3.41)

#### 16.55.1 — دامنه و روش ممیزی

- ممیزی فقط‌خواندنی روی شاخهٔ canonical Integration، فایل‌های Workflow، کد Export/OIDC، PR #763، GitHub Actions و تنظیمات واقعی Worker با نام `heavix-preview` انجام شد.
- هیچ Secret value، کلید خصوصی، مقدار credential، محتوای دیتابیس یا دادهٔ کاربر خوانده نشد.
- هیچ Environment/Secret/Variable، Worker binding، Workflow dispatch، Backup، Restore، Migration، Seed، DDL/DML، Deploy یا Production resource تغییر نکرد.
- مالک اعلام کرده تمام مقادیر و موارد قبلی را در GitHub ثبت کرده است. این گزارش آن را به‌عنوان **Owner-reported** ثبت می‌کند؛ API متصل GitHub در این ممیزی امکان خواندن فهرست/مقادیر Environment secrets و variables را ارائه نمی‌کند. بنابراین وجود و مقدار واقعی هر Environment variable/secret از سمت GitHub مستقلاً قابل تأیید نبود و هیچ‌یک از آن‌ها صرفاً بر مبنای گفتهٔ مالک به وضعیت VERIFIED ارتقا داده نمی‌شود.

#### 16.55.2 — کنترل کد و Workflow

- فایل‌های canonical بررسی‌شده:
  - `.github/workflows/app-preview-backup.yml` — blob `e1cbcefb95d809434f9bdc21012112f98a79b1b4`
  - `.github/workflows/app-preview-migration-gate-v2.yml`
  - `src/app/api/internal/backup/app-preview-export/route.ts` — blob `8ebae1ab4dd43e3ee74097c50c9f634bd2e76dd8`
  - `src/lib/backup/github-oidc.ts` — blob `d60dae8544d9d541eeb93d0278641c8af7877c34`
  - `src/lib/backup/app-preview-backup-replay-guard.ts` — blob `34daef7a1e4e31080e121c994b3663a9d73fb508`
  - `wrangler.jsonc` — blob `6e6253351dfa4af6deaec10d5b26d77e72c560d4`
- Backup workflow از Environmentهای مجزای `app-preview-backup` برای upload و `app-preview-backup-readback` برای read-back استفاده می‌کند. credentialهای B2 write و read در دو scope جدا هستند؛ read-back، ciphertext، manifest، provenance و SHA-256/size را از B2 بازخوانی و کنترل می‌کند.
- Inventory صحیح Environmentها باید دقیقاً با Workflow تطبیق داشته باشد:
  - `app-preview-backup`: Secrets: `HEAVIX_APP_PREVIEW_B2_WRITE_KEY_ID`, `HEAVIX_APP_PREVIEW_B2_WRITE_KEY`, `HEAVIX_APP_PREVIEW_DATABASE_OID`. Variables: `HEAVIX_APP_PREVIEW_AGE_RECIPIENT`, `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER`, `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE`, `HEAVIX_APP_PREVIEW_EXPORT_URL`.
  - `app-preview-backup-readback`: Secrets: `HEAVIX_APP_PREVIEW_B2_READ_KEY_ID`, `HEAVIX_APP_PREVIEW_B2_READ_KEY`, **`HEAVIX_APP_PREVIEW_DATABASE_OID`**. Variable: **`HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER`**.
- `preview-backup` جایگزین هیچ‌یک از دو Environment بالا نیست. کلید خصوصی Age و کلید خصوصی Minisign باید خارج از GitHub/Cloudflare و به‌صورت آفلاین نگهداری شوند.
- Workflow نسخهٔ Age را روی v1.4.0 pin می‌کند، checksum بسته را بررسی می‌کند و PQ self-test انجام می‌دهد؛ recipient پیکربندی‌شده نیز باید با پیشوند `age1pq1` آغاز شود. این بررسی در زمان اجراست و تا اجرای واقعی Workflow، ثبت شدن مقدار در Environment یا تطبیق آن با identity آفلاین اثبات نشده است.
- کد OIDC امضای RS256 را با JWKS رسمی GitHub بررسی می‌کند و issuer، audience، subject، repository و owner IDs، ref، workflow ref/name، environment، event، SHA، زمان‌های صدور/انقضا، run identity و `jti` را کنترل می‌کند. Replay guard برای هر run/attempt/SHA یک idempotency key یکتا را در AuditLog ثبت می‌کند و اجرای مجدد همان مجوز را رد می‌کند.
- این کنترل کد/قرارداد است؛ بدون اجرای واقعی، اتصال end-to-end میان GitHub Environment، OIDC token، Worker و B2 اثبات عملیاتی محسوب نمی‌شود.

#### 16.55.3 — Cloudflare Worker: یافتهٔ قطعی و مانع اصلی

تنظیمات زندهٔ فقط‌خواندنی Worker `heavix-preview` از Cloudflare API خوانده شد. فقط نام bindingها و متغیرهای غیرمحرمانه ثبت شد؛ secret values خوانده نشدند.

- `HEAVIX_ENV=preview` و `HEAVIX_PREVIEW_ORIGIN=https://heavix-preview.heavixir.workers.dev` برقرارند.
- `HEAVIX_BACKUP_EXECUTION_ENABLED=false` در تنظیمات واقعی Worker مشاهده شد.
- binding به نام `HEAVIX_APP_PREVIEW_EXPORT_ENABLED` وجود ندارد.
- bindingهای `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE` و `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER` نیز در تنظیمات مشاهده‌شده وجود ندارند.
- binding محرمانهٔ `HEAVIX_APP_PREVIEW_DATABASE_OID` موجود است؛ مقدار آن عمداً خوانده یا ثبت نشد.
- Route مربوط به Export در کد، قبل از پردازش درخواست، هر دو شرط `HEAVIX_BACKUP_EXECUTION_ENABLED === "true"` و `HEAVIX_APP_PREVIEW_EXPORT_ENABLED === "true"` را لازم می‌داند و در غیر این صورت پاسخ 404 می‌دهد.

**نتیجه:** Export endpoint در Worker مستقر فعلی عمداً fail-closed و غیرفعال است. این وضعیت صحیح و مطابق سیاست ایمنی است؛ اما به معنی آماده‌بودن Backup عملیاتی نیست. صرف ثبت متغیرهای GitHub، این Worker را فعال یا OIDC audience/DB identity را به آن متصل نمی‌کند. هیچ‌یک از Flagها نباید برای سبز کردن Workflow یا بدون مجوز جداگانه فعال شوند.

#### 16.55.4 — GitHub Actions و PR #763

- PR #763 همچنان OPEN و ادغام‌نشده است؛ head دقیق در زمان ممیزی `aad04e16b91507376332d5fcace26c941e100441` و base شاخهٔ `main` است.
- CI دقیقاً روی همین head با Run [51080928198](https://github.com/HEAVIXIR/z-ai-2/actions/runs/51080928198) در 2026-12-22 با نتیجهٔ SUCCESS خاتمه یافته است. شش Job اصلی موفق شدند: `verify`, `phase-tests`, `audit-transaction`, `tls-proof`, `Cloudflare compatibility (report-only)`, `docker-build-proof`.
- Job مربوط به `Legacy archive inventory (read-only)` در همین Run برابر SKIPPED است؛ بنابراین این Gate PASS نشده است. این Run، Workflow دستی Backup یا Migration را اجرا نکرده است.
- یک Review با وضعیت APPROVED از حساب `dellk00k` در 2026-12-22 ثبت شده است. این مورد به‌عنوان تأیید مالک ثبت می‌شود؛ شواهد موجود برای طبقه‌بندی آن به‌عنوان **بازبینی فنی مستقل** کافی نیست. بنابراین شرط review مستقل، در صورت الزام Branch Protection/OPS، همچنان باید جداگانه احراز شود.
- هیچ Workflow dispatch، Backup، Restore attestation، Migration یا Deploy در این ممیزی انجام نشد.

#### 16.55.5 — وضعیت Gateها

| کنترل | وضعیت ممیزی | توضیح |
|---|---|---|
| Source/workflow contract | PASS (static review) | مسیرها، Environment names، OIDC claims و replay guard در کد بررسی شدند |
| PR #763 exact-head CI | PASS | Run 51080928198 روی SHA دقیق موفق است |
| Legacy archive inventory | SKIPPED | به‌عنوان PASS محاسبه نمی‌شود |
| GitHub Environment variables/secrets | OWNER-REPORTED / NOT INDEPENDENTLY VERIFIED | ابزار متصل فهرست/مقادیر Environment را در اختیار نمی‌گذارد |
| Age recipient stored in GitHub | OWNER-REPORTED / NOT INDEPENDENTLY VERIFIED | مقدار و تطبیق با identity آفلاین از GitHub خوانده نشد |
| Cloudflare export enablement | FAIL-CLOSED / DISABLED | Execution=false و Export-enabled/audience/system-identifier bindings موجود نیستند |
| OIDC end-to-end | NOT RUN | هیچ Workflow dispatch یا token exchange انجام نشده |
| App-only encrypted B2 backup/read-back | NOT RUN | هیچ Backup جدید اجرا نشده |
| Offline PostgreSQL 17 restore + Minisign attestation | NOT PROVIDED | پیش‌نیاز Migration Gate هنوز احراز نشده |
| Migration Gate v2 | BLOCKED | Backup/restore attestation و مجوز جداگانه لازم است |
| Production | UNCHANGED | هیچ عملیات Production انجام نشده است |

#### 16.55.6 — اقدام‌های بعدی و حدود اختیار

1. مالک/ادمین، بدون ارسال هیچ مقدار محرمانه در مکالمه، در GitHub Environmentها فقط **نام** کلیدها و متغیرها را با inventory بند 16.55.2 تطبیق دهد؛ به‌خصوص OID secret و system-identifier variable در readback Environment فراموش نشوند.
2. مقدار public Age recipient باید همان public key استخراج‌شده از identity آفلاین باشد؛ private identity هرگز در GitHub یا Cloudflare قرار نگیرد. صرف prefix check، تطبیق keypair را اثبات نمی‌کند.
3. قبل از هر فعال‌سازی، OIDC audience و subject باید با سیاست Worker و workflow دقیقاً تطبیق داده شوند؛ replay/fail-closed و B2 least privilege نیز بازبینی مستقل شوند.
4. چون Worker فعلی صریحاً Export را خاموش نگه داشته است، هر تغییر Worker binding/flag/deploy یک تغییر عملیاتی مستقل است و بدون مجوز صریح مالک انجام نمی‌شود. تا آن زمان `HEAVIX_BACKUP_EXECUTION_ENABLED=false` و Export غیرفعال باقی بمانند.
5. پس از تأیید مستقل تنظیمات و مجوز جداگانه، Backup فقط روی App Preview اجرا شود؛ سپس ciphertext read-back و checksum بررسی شود. بعد از آن Restore آفلاین PostgreSQL 17 و امضای Minisign انجام شود.
6. Migration Gate تا ارائهٔ Restore attestation تازه و امضاشده و مجوز صریح برای یک migration مشخص اجرا نشود. هیچ Production migration/deploy مجاز نشده است.
7. PR #763 تا تعیین تکلیف review مستقل/required checks و تصمیم صریح مالک ادغام نشود.

**جمع‌بندی:** ثبت تنظیمات از سوی مالک دریافت شد و کد/CI با موفقیت ممیزی شد؛ اما بررسی زندهٔ Cloudflare یک مانع واقعی را نشان داد: Worker Export را خاموش نگه داشته و bindingهای لازم برای فعال‌شدن endpoint را ندارد. بنابراین وضعیت کل Backup/Migration هنوز BLOCKED است؛ این تصمیم عمدی و امن است، نه نقصی که باید با فعال‌سازی عجولانه رفع شود.


#### 16.55.7 — Snapshot پس از ثبت نسخهٔ 3.41 در PR #763 — 2026-12-22

- نسخهٔ 3.41 سند روی Integration با commit `cf92786b0ef8a00788ef9461d343a515e84002f9` ثبت شد و همان محتوا با commit `f81bee7545ae87857139b32b894459dae6079f1e` به شاخهٔ PR #763 منتقل شد.
- با تغییر head، تأیید قبلی `dellk00k` به وضعیت **DISMISSED** درآمده است؛ این رفتار با stale-review dismissal سازگار است. آن approval دیگر برای head جدید معتبر نیست.
- head فعلی PR #763 برابر `f81bee7545ae87857139b32b894459dae6079f1e` است؛ base برابر `main` و base SHA برابر `6defbf3beaadce2fce89148a3c97b31dbe554c0a` است.
- برای head جدید، در زمان این snapshot هیچ Run از نوع `pull_request` یا `push` و هیچ commit status ثبت نشده است. CI موفق Run `51080928198` فقط متعلق به head قبلی `aad04e16b91507376332d5fcace26c941e100441` است و برای head جدید قابل استفاده نیست.
- GitHub API وضعیت PR را `mergeable_state=blocked` گزارش می‌کند؛ PR باز و ادغام‌نشده باقی می‌ماند. هیچ تلاش برای merge، دورزدن Branch Protection یا dispatch دستی انجام نشده است.
- بنابراین ثبت سند 3.41 کامل است، اما پذیرش PR #763 روی head جدید هنوز **BLOCKED** است تا CI دقیق‌سر و review مستقل معتبر دوباره ثبت شوند.


#### 16.55.8 — قاعدهٔ اعتبارسنجی پس از آخرین همگام‌سازی سند

- این زیر‌بخش برای ثبت اثر همگام‌سازی همین سند افزوده شده است: هر commit جدید روی شاخهٔ PR #763، head را تغییر می‌دهد و CI/review قبلی را برای head جدید نامعتبر می‌کند.
- آخرین CI قابل استناد پیش از این همگام‌سازی، Run `51080928198` روی head قبلی `aad04e16b91507376332d5fcace26c941e100441` است؛ این Run برای commitهای مستنداتی بعدی PASS محسوب نمی‌شود.
- پس از همگام‌سازی نهایی سند 3.41، head فعلی PR باید مستقیماً از GitHub خوانده شود و CI دقیق‌سر و review مستقل تازه برای همان SHA لازم است.
- تا ثبت هر دو مدرک، PR #763 ادغام نمی‌شود؛ Workflow دستی Backup/Migration نیز اجرا نخواهد شد.


### 16.56 — تأیید CI روی head نهایی PR #763 و تعیین گام بعد — 2026-12-22 (version 3.42)

#### 16.56.1 — اجرای CI دقیق‌سر

- پس از ثبت OPS-001 v3.41 روی head شاخهٔ PR، اجرای CI با Run `51101354964` روی SHA دقیق `a8ce6c23817677bc3f36123a3d373e8093494b00` خاتمه یافت.
- نتیجهٔ Run برابر `success` است. Jobهای `verify`, `phase-tests`, `audit-transaction`, `Cloudflare compatibility (report-only)`, `tls-proof` و `docker-build-proof` همگی PASS شدند.
- Job با عنوان `Legacy archive inventory (read-only)` برابر `skipped` است و PASS محسوب نمی‌شود.
- لینک Run: https://github.com/HEAVIXIR/z-ai-2/actions/runs/51101354964

#### 16.56.2 — وضعیت جاری PR #763

- PR #763 باز و ادغام‌نشده است. head برابر `a8ce6c23817677bc3f36123a3d373e8093494b00` و base برابر `6defbf3beaadce2fce89148a3c97b31dbe554c0a` است.
- GitHub در آخرین خواندن، `mergeable=true` و `mergeable_state=clean` گزارش کرد.
- یک Review با وضعیت `APPROVED` از حساب `dellk00k` روی head فعلی ثبت شده است. PR را حساب `HEAVIXIR` ایجاد کرده؛ بنابراین review از نظر حساب GitHub متمایز است، اما شواهد فنی/سازمانی موجود برای احراز مستقل‌بودن reviewer کافی نیست. در PR هیچ requested reviewer و هیچ review comment ثبت نشده است.
- Branch protection جزئیات لازم را از API متصل‌شده در اختیار نگذاشت (403). بنابراین وضعیت clean به‌تنهایی جایگزین احراز همهٔ قواعد Branch Protection نیست.

#### 16.56.3 — گام بعدی و محدودیت تغییرات

- مرحلهٔ CI برای head فعلی تکمیل شده است.
- گام بعدی عملیاتی، تکمیل پیکربندی Preview Worker برای Export است؛ ولی بررسی زندهٔ Cloudflare در بخش 16.55 نشان داده Worker هنوز Export را غیرفعال دارد و bindingهای Export-enabled، audience و database system identifier را ندارد.
- هیچ Worker binding، secret، deploy، GitHub Environment، Workflow dispatch، Backup، Restore یا Migration در این مرحله تغییر نکرده است.
- هر تغییر در Cloudflare حتی اگر صرفاً Preview باشد، باید با مجوز روشن و محدود به همان Worker انجام شود. تا پیش از آن، `HEAVIX_BACKUP_EXECUTION_ENABLED=false` حفظ می‌شود و Export فعال نمی‌شود.
- پیش از Backup عملیاتی، Environment inventory باید از نظر نام و حضور متغیرها/secretها با Workflow تطبیق داده شود؛ مقادیر Secret نباید در مکالمه افشا شوند. سپس Backup، read-back و Restore آفلاین باید جداگانه اثبات شوند.

**وضعیت:** CI دقیق‌سر PASS؛ PR باز و clean؛ Legacy archive inventory skipped؛ Export Worker هنوز fail-closed؛ Backup/Migration همچنان مجاز به اجرا نیستند.


### 16.57 — پیکربندی محدود Preview Worker و بازبینی Fail-Closed — 2026-12-22 (version 3.43)

#### 16.57.1 — مجوز و دامنه
- مالک صریحاً افزودن سه Binding غیرمحرمانه و Deploy محدود به Worker با نام `heavix-preview` را تأیید کرد.
- هیچ تغییری در Production، Main، دیتابیس، Secret value، GitHub Environment، Workflow dispatch، Backup، Restore، Migration، Seed، DDL یا DML انجام نشد.
- هیچ Secret value خوانده یا در سند ثبت نشد.

#### 16.57.2 — تغییر Cloudflare و شواهد پس از آن
- سه Binding زیر به Worker `heavix-preview` افزوده شدند:
  - `HEAVIX_APP_PREVIEW_EXPORT_ENABLED=false`
  - `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE=heavix-app-preview-export`
  - `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER=7701427422680793119`
- تنظیمات قبل از تغییر شامل 26 Binding بود؛ پس از تغییر، GET مستقل Cloudflare API تعداد 29 Binding را نشان داد. Bindingهای موجود از جمله Secret bindings، KV, D1, Assets و Service bindings در خروجی بازخوانی حفظ شده‌اند؛ مقادیر Secretها خوانده نشدند.
- `HEAVIX_BACKUP_EXECUTION_ENABLED=false` پس از تغییر نیز در GET مستقل تأیید شد.
- نسخهٔ جدید Worker: `274`؛ Version ID: `e78a4f8b-27f5-488c-8cc3-94611b9fabce`.
- Deployment ID: `51b591c0-cb19-4e23-920b-41b997d5f3b4`؛ سهم ترافیک نسخهٔ 274 برابر 100% گزارش شد.
- این تغییر، پیکربندی را آماده کرده اما Export را فعال نکرده است.

#### 16.57.3 — بازبینی کد و آزمون مسیر
- کد canonical در `src/app/api/internal/backup/app-preview-export/route.ts` بازخوانی شد.
- در handler مربوط به POST، اگر هر یک از دو شرط `HEAVIX_BACKUP_EXECUTION_ENABLED === "true"` یا `HEAVIX_APP_PREVIEW_EXPORT_ENABLED === "true"` برقرار نباشد، پاسخ 404 بازگردانده می‌شود؛ در وضعیت فعلی هر دو مقدار `false` هستند.
- handler مربوط به GET پاسخ 405 می‌دهد.
- تلاش برای بازکردن URL عمومی مسیر از طریق ابزار وب ناموفق بود؛ بنابراین آزمون زندهٔ HTTP برای GET/POST انجام‌نشده ثبت می‌شود. نتیجهٔ static code review را نباید به‌عنوان live endpoint test گزارش کرد.
- به دلیل خاموش بودن هر دو Flag، هیچ POST عملیاتی، OIDC token exchange، replay-guard write، export stream یا اتصال B2 آزمایش نشد.

#### 16.57.4 — Gateها و تصمیم ادامه
| کنترل | وضعیت | توضیح |
|---|---|---|
| سه Binding غیرمحرمانه | VERIFIED | GET مستقل تنظیمات Cloudflare |
| حفظ Bindingهای قبلی | VERIFIED | شمارش 29 و بازخوانی نام/نوع Bindingها؛ Secret values خوانده نشد |
| Export enabled | DISABLED | مقدار false |
| Backup execution | DISABLED | مقدار false |
| کد Fail-Closed | STATIC REVIEW PASS | دو شرط روشن و مسیر 404 بررسی شد |
| HTTP live smoke test | NOT RUN | URL از ابزار وب قابل دسترسی نبود |
| OIDC end-to-end | NOT RUN | هیچ Workflow dispatch انجام نشد |
| B2 encrypted backup/read-back | NOT RUN | هیچ Backup جدیدی اجرا نشد |
| Offline restore + signed attestation | NOT PROVIDED | پیش‌نیاز Migration Gate موجود نیست |
| Migration Gate | BLOCKED | تا Restore attestation تازه و مجوز جداگانه |
| Production | UNCHANGED | هیچ تغییری انجام نشد |

#### 16.57.5 — اقدام‌های بعدی
1. آزمون زندهٔ GET/POST در Preview باید از مسیر قابل اعتماد و با ثبت status/header انجام شود؛ POST فقط باید بدون Bearer معتبر و با قفل‌های خاموش، 404 بدهد و نباید هیچ اثر جانبی داشته باشد.
2. تکمیل بازبینی مستقل OIDC policy، Environment inventory، B2 least privilege و replay protection؛ مقادیر محرمانه در مکالمه درخواست یا ثبت نشوند.
3. بررسی مستقل public Age recipient با identity آفلاین و سپس اجرای Restore آفلاین PostgreSQL 17 با Minisign؛ هیچ private key از محیط آفلاین خارج نشود.
4. تا تکمیل موارد بالا، هر دو Flag خاموش بمانند و هیچ Backup/Migration workflow dispatch نشود.
5. PR #763 باز و ادغام‌نشده باقی بماند تا review مستقل و الزامات branch protection به‌طور معتبر احراز شوند.

**وضعیت نهایی:** پیکربندی Preview Worker با حفظ قفل‌های امنیتی تکمیل و بازخوانی شد؛ کد Fail-Closed از نظر ایستا بررسی شد؛ آزمون HTTP زنده، OIDC، Backup، Restore و Migration هنوز انجام نشده‌اند و نباید PASS تلقی شوند.


### 16.58 — قفل تعیین تکلیف آرشیوهای Z و جلوگیری از ممیزی تکراری — 2026-12-22 (version 3.44)

#### 16.58.1 — منبع و هویت آرشیوها
- منبع اصلی: مخزن `HEAVIXIR/z` در commit ثابت `217f98ecc800aa64ae4739d27ed2aeb95dd260ed`.
- مرجع استخراج‌شده: `dellk00k/z` در commit `bbb1f4947e4b1a05e39f7b510c5c7801d52389e7`، شاخه `legacy/extracted-archives`.
- سند تطبیق 2026-11-11 تأیید کرده است که هر 13 فایل ZIP در دو مخزن از نظر Git blob SHA و اندازه بایت دقیقاً یکسان‌اند؛ 10 خانواده آرشیو استخراج‌شده‌اند و `db.zip`، `upload.zip` و `bun.zip` در قرنطینه باقی مانده‌اند.
- بنابراین آرشیوهای اشاره‌شده در این بند همان مجموعه‌ای هستند که ممیزی‌های قبلی روی آن انجام شده‌اند؛ منبع یا مجموعه آرشیو جدیدی محسوب نمی‌شوند.

#### 16.58.2 — ممیزی‌های قبلی که مرجع تصمیم باقی می‌مانند
- `ARCHIVE-SCAN-RESULTS-2026-10-27.md`: اسکن امنیتی/ساختاری 13 آرشیو؛ بدون استخراج به دیسک یا اجرای محتوا.
- `IMPORT-DECISION-SUMMARY-2026-10-26.md` و `VALUE-BASED-DISPOSITION-2026-10-27.md`: تعیین تکلیف تاریخی مسیرها و قابلیت‌ها.
- `COMPREHENSIVE-LEGACY-FILE-AUDIT-2026-10-27.md`، `ISSUE-144-LINE-BY-LINE-AUDIT-2026-10-27.md` و `ISSUE-144-PRISMA-FIELD-PARITY-2026-10-27.md`: ممیزی محتوایی/خط‌به‌خط و تطبیق مدل‌ها.
- `LEGACY-SOURCE-AND-EXTRACTION-RECONCILIATION-2026-11-11.md`: اثبات یکسانی منبع و نسخه استخراج‌شده و معنای شمارش‌ها.
- `STEP-18.2.7.3.2-ADAPTATION-DECISION-RECONCILIATION.md`: تصمیم مهندسی درباره 23 نامزد انتقال؛ هیچ‌کدام مجوز کپی مستقیم نگرفته‌اند.
- این اسناد مرجع واحدند. بررسی مجدد همان آرشیوها، همان فایل‌ها یا همان تصمیم‌ها بدون شواهد جدید ممنوع است.

#### 16.58.3 — کنترل محدود و تازهٔ 2026-12-22
- Workflow موجودی فقط‌خواندنی Run `51109938130` روی منبع ثابت فوق با نتیجه SUCCESS خاتمه یافت؛ Artifact `legacy-member-provenance` با شناسه `17569705111`.
- خلاصه این اجرای جدید: 13 آرشیو معتبر، 1,715 رخداد فایل، 909 مسیر/جفت محتوایی یکتا، صفر مسیر بدون تطبیق با مسیرهای tracked فعلی، صفر مسیر با چند هش قدیمی، 437 اختلاف هش محتوایی با نسخه فعلی.
- اختلاف هش، به‌تنهایی نشانه فقدان قابلیت، فساد، یا مجوز انتقال نیست. این عدد صرفاً اختلاف نسخه محتوا را نشان می‌دهد و با شمارش تاریخی 899 مسیر در اسناد اکتبر، به‌دلیل تفاوت روش/دانه‌بندی گزارش، قابل جمع یا جایگزینی نیست.
- 81 از 82 ردیف Manifest به‌صورت مسیر دقیق در آرشیو ظاهر شده‌اند؛ ردیف باقی‌مانده الگوی پوششی `src/lib/generated/store-client/**` است. فایل‌های واقعی Generated Client در Manifest با `EXCLUDE_GENERATED_CLIENT` تعیین تکلیف شده‌اند؛ مورد واقعیِ جاافتاده‌ای از این ردیف گزارش نشده است.
- این Run یک کنترل منشأ/هش است، نه ممیزی قابلیت، اجرای کد، استخراج فایل، یا اثبات خرابی.

#### 16.58.4 — تصمیم نهایی و وضعیت نامزدها
- مجموعه تاریخی 899 مسیر با چهار وضعیت ثبت‌شده تعیین تکلیف شده است: 845 مورد INTEGRATE (نسخه مرجع آن‌ها در خط مبنای ممیزی canonical بوده)، 17 مورد ADAPT_THEN_INTEGRATE، 19 مورد PRESERVE_AS_REFERENCE و 18 مورد SAFE_ARCHIVE. این اعداد snapshot تاریخی‌اند و نباید با شمارش Run جدید مخلوط شوند.
- تصمیم مهندسی متأخرتر برای 23 نامزد انتقال، ملاک اجراست:
  - پیاده‌سازی‌های قدیمی AI Gateway، Price Intelligence، Compare UI و Price UI: رد کپی مستقیم؛ قراردادهای canonical فعلی مرجع‌اند.
  - هفت اسکریپت audit و اسکریپت security قدیمی: رد انتقال عینی؛ فقط کنترل واقعاً مفقود و غیرتکراری، در صورت اثبات، قابل پیشنهاد است.
  - Store comprehensive seed و taxonomy rebuild قدیمی: رد انتقال/اجرای مستقیم؛ منطق مخرب یا invariantهای اثبات‌نشده دارند.
  - پنج seed قدیمی و چهار ابزار پردازش تصویر: برای انتقال به محصول جاری بسته می‌شوند؛ این‌ها قابلیت کاربریِ مفقود اثبات‌شده نیستند و بدون نیاز مشخص محصول، منبع داده/حقوق روشن و طرح ایمن، کاری روی آن‌ها انجام نمی‌شود. این تصمیم مانع بررسی یک نیاز داده‌ای یا دارایی جدید در آینده نیست؛ اما بازکردن مجدد پرونده فقط با یک شکاف مشخص و مستند مجاز است.
- نتیجه فعلی: هیچ قابلیت جدیدِ مفقود و اثبات‌شده‌ای از این 13 آرشیو برای انتقال فوری باقی نمانده است. هیچ فایل قدیمی به‌صورت verbatim منتقل نمی‌شود.

#### 16.58.5 — قاعده ضدبازگشت و محرک بازگشایی
- پرونده آرشیو Z در وضعیت **CLOSED — REFERENCE ONLY / NO RE-AUDIT** قرار می‌گیرد.
- در گزارش‌ها و برنامه‌های ماهانه، این آرشیوها «کار باز» محسوب نمی‌شوند و نباید دوباره از ابتدا بررسی شوند.
- بازگشایی فقط در یکی از این حالت‌ها مجاز است: (الف) منبع Z یا آرشیو جدید با commit/hash متفاوت ارائه شود؛ (ب) یک قابلیت مشخص در نیاز جاری پروژه مفقود باشد و با مسیر/رفتار/معیار پذیرش قابل اثبات معرفی شود؛ یا (ج) شواهد امنیتی/حقوقی تازه و معتبر پدید آید.
- در صورت بازگشایی، فقط همان مسیر/قابلیت مشخص بررسی می‌شود؛ کل 13 آرشیو دوباره اسکن یا مرور نمی‌شوند.
- هر قابلیتِ اثبات‌شده که در پروژه جاری موجود نباشد، باید به‌صورت feature/fix مستقل روی شاخه مبتنی بر Integration، با تطبیق معماری، تست، CI و Preview منتقل شود. هیچ انتقال مستقیم به Main مجاز نیست.

**نتیجه:** آرشیوهای Z برای چرخه فعلی بسته و فقط به‌عنوان مرجع نگهداری می‌شوند؛ مرحله بعد پروژه باید روی گیت‌های جاری Integration/Preview و سلامت معماری/دیتابیس متمرکز باشد، نه ممیزی مجدد این آرشیوها.

### 16.59 — checkpoint همسان‌سازی Integration/Main و ممیزی زندهٔ Preview — 2026-12-22 (version 3.45)

#### 16.59.1 — هویت شاخه‌ها و وضعیت Pull Requestها
- شاخهٔ canonical Integration: `integration/preview-readiness-workerd-2026-11-15`.
- SHA دقیق Integration در این checkpoint: `3eb0c41a4c9729c57b5cb923679f6cc38f79b48c`.
- Main در مقایسهٔ GitHub روی SHA `6defbf3beaadce2fce89148a3c97b31dbe554c0a` قرار دارد.
- مقایسهٔ تازهٔ GitHub: Integration برابر **2,484 commit ahead / 0 behind** است؛ بنابراین Main از نظر ancestry در تاریخچهٔ Integration قرار دارد. این نتیجه به‌تنهایی همسانی محتوایی، runtime، migration یا آمادگی انتشار را ثابت نمی‌کند.
- PR #340 همچنان OPEN / DRAFT / NOT MERGED است؛ base=main، head=Integration، و 1,259 فایل تغییرکرده دارد. Reviewer برای head جاری درخواست شده، اما در فهرست Reviewها تأیید مستقلی که به SHA جاری `3eb0c41a4c9729c57b5cb923679f6cc38f79b48c` متصل باشد مشاهده نشد. Reviewهای قدیمی و کامنت‌های headهای قبلی جایگزین review دقیق-head نیستند.
- PR #763 روی head دقیق `e42a37f4ff73150e90d79be25c123d06c3d44ddf` قرار دارد؛ CI دقیق-head Run `51114832339` موفق است و Review با وضعیت APPROVED از `dellk00k` در `2026-12-22T16:54:10Z` پس از تغییر head ثبت شده است. PR هنوز OPEN و UNMERGED است. این PR فقط Workflow/مستندات کنترل‌شده را به Main می‌برد؛ Merge آن مجوز Dispatch، Backup، Migration یا Production deployment نیست.
- Branch protection و Required Checks از طریق ابزار متصل در این checkpoint به‌صورت مستقل قابل خواندن نبودند؛ تا زمانی که از تنظیمات مخزن تأیید نشوند، وضعیت آن‌ها VERIFIED محسوب نمی‌شود.

#### 16.59.2 — CI و شواهد Build روی SHA دقیق
- Integration push CI: Run `51114508081` — SUCCESS.
- Integration OpenNext real-route smoke: Run `51114508039` — SUCCESS؛ این workflow بدون DB credentials اجرا شده است و پذیرش واقعی Preview متصل به دیتابیس را جایگزین نمی‌کند.
- PR #340 exact-head CI: Run `51114527612` — SUCCESS؛ هفت Job اصلی موفق شدند. دو Job اختیاری `Preview read-only paired migration diagnostics` و `Legacy archive inventory (read-only)` در همین PR run برابر SKIPPED بودند و PASS محسوب نمی‌شوند.
- Legacy provenance inventory جداگانه: Run `51114527619` — SUCCESS. این اجرای تازه فقط Inventory منشأ/هش است و تصمیم‌های آرشیو را باز نمی‌کند؛ بخش 16.58 همچنان مرجع و پروندهٔ آرشیو Z همچنان CLOSED است.
- B2 Archive workflow: Run `51114527626` — YAML/Bash validation موفق، اما دو Job عملیاتی `Require Preview identity, archive readiness, and encryption implementation` و `Verify and archive databases and Git history` برابر SKIPPED بوده‌اند. بنابراین هیچ Backup واقعی، B2 upload/read-back یا Archive دیتابیس/Git در این Run انجام نشده است.
- Cloudflare Workers Builds Preview با Build UUID `3ba3ed8a-c4d6-4f07-91d7-efbb415193e9` روی commit دقیق `3eb0c41a4c9729c57b5cb923679f6cc38f79b48c` با نتیجهٔ SUCCESS خاتمه یافت. فرمان Build برابر `bun run build:cloudflare` و فرمان استقرار `bunx wrangler preview --name integration-preview-readiness-workerd-2026-11-15` بود.
- Preview URL: `https://integration-preview-readiness-workerd-2026-11-15-heavix-preview.heavixir.workers.dev`.
- Unique Preview URL: `https://d45973b4-heavix-preview.heavixir.workers.dev`.
- لاگ Build، تکمیل OpenNext، تولید Worker، اصلاح WASM bootstrap، آپلود asset و تکمیل فرمان Preview را ثبت کرده است. این مدرک Build/Preview deployment است؛ ابزار وب نتوانست URL را باز کند و در این checkpoint هیچ HTTP/browser critical-journey acceptance ثبت نشده است. بنابراین Preview behavioral acceptance همچنان NOT VERIFIED است.
- Build logs هشدار unset بودن `NEXT_PUBLIC_SITE_URL` و fallback به دامنهٔ canonical، deprecation قرارداد Middleware و باقی‌ماندن SDK قدیمی ZAI در dependency install را نشان دادند. این‌ها به‌عنوان یافتهٔ بررسی/بهبود ثبت می‌شوند؛ هیچ Provider یا Secret در این عملیات تغییر نکرده است.

#### 16.59.3 — ممیزی فقط‌خواندنی App و Store Preview
- منابع واقعی فقط‌خواندنی از Prisma فهرست شدند: App Preview `db_ew8d6duermpt125paxaqorr9` در پروژهٔ `heavix-app-preview` و Store Preview `db_cmtgxfrfwxw5mi77020tcnc3` در پروژهٔ `heavix-store-preview`. هر دو در وضعیت READY و منطقهٔ Frankfurt گزارش شدند.
- App Preview: دقیقاً 16 ردیف Migration با `finished_at` معتبر، صفر unfinished و صفر rolled-back.
- Store Preview: دقیقاً 3 ردیف Migration موفق، منطبق با سه Migration موجود Store؛ صفر unfinished و صفر rolled-back.
- در Integration بیست Migration فایل App به‌علاوهٔ دو baseline تاریخی موجود در زنجیرهٔ Main دیده می‌شود؛ شش Migration مورد اختلاف App در زیر فهرست شده‌اند. README مربوط به Migration در این checkpoint هنوز فقط 12 مورد را فهرست می‌کرد؛ اصلاح مستندات آن باید در همان شاخه انجام شود.
- شش Migration غایب از Ledger App:
  1. `20261207130000_sell7_dynamic_attributes_listing_link`
  2. `20261208190000_monthly_listing_quotas_and_featured_expiry`
  3. `20261210120000_add_listing_quota_runtime_schema`
  4. `20261210193000_sell7_b2_upload_grants`
  5. `20261212120000_add_homepage_layout_settings`
  6. `20261212130000_add_private_auction_invitations`
- Migrationهای 1 تا 3: بررسی زندهٔ فقط‌خواندنی نشان داد ستون‌های `attributeValues` و `listingId`، index و FK مربوطه وجود دارند؛ ساختار quota شامل `monthlyOrdinaryListings`، `featuredUntil`، `featuredSource`، جدول `ListingQuotaUsage` و indexهای مورد انتظار موجود است. مقادیر پلن‌ها BASIC=2/0، PRO=2/4 و PREMIUM=4/8 مشاهده شدند؛ 9 رکورد quota (5 ordinary و 4 featured) وجود دارد؛ هر چهار Listing عادی ماه جاریِ واجد شرط، quota usage متناظر دارند؛ هیچ Listing ویژه با `featuredSource=NONE` مشاهده نشد. این‌ها **وجود ساختار/پس‌شرط داده‌ای** را نشان می‌دهند، نه ثبت رخداد تاریخی Migration در Ledger. هیچ `migrate resolve` یا SQL نوشتنی اجرا نشود؛ تعیین تکلیف Ledger فقط پس از Backup/Restore معتبر، بررسی مستقل و مجوز جداگانه مجاز است.
- Migrationهای 4 تا 6 واقعاً Pending هستند: ستون `mediaAssetIds` و جدول `SellIn7DaysUploadGrant` موجود نیست؛ جدول `HomepageLayoutSettings` موجود نیست؛ ستون‌های visibility/sealed-bids/seller-decision در `Auction` و جدول `AuctionInvite` موجود نیستند. هیچ‌یک اجرا نشده‌اند.
- Aggregateهای داده‌ای فقط برای ارزیابی اثر Migration خوانده شدند؛ هیچ PII یا ردیف کاربر/فروشنده استخراج یا ثبت نشد.

#### 16.59.4 — تصمیم اجرایی و موانع انتشار
- **CI/Build:** PASS روی SHA ثبت‌شده.
- **Cloudflare Preview Build:** PASS روی SHA ثبت‌شده؛ **HTTP/browser acceptance:** NOT VERIFIED.
- **Store migration ledger:** PASS.
- **App migration ledger:** BLOCKED — شش Migration فاقد Ledger؛ سه مورد با ساختار/پس‌شرط موجود ولی بدون سابقهٔ ثبت‌شده، سه مورد واقعاً Pending.
- **Backup/B2/read-back/Restore:** BLOCKED — Run عملیاتی B2 به‌صورت SKIPPED؛ Restore آفلاین PostgreSQL 17 و attestation امضاشدهٔ تازه در این checkpoint ارائه نشده است.
- **PR #340:** BLOCKED — تأیید مستقل دقیق-head، پذیرش رفتاری Preview، تعیین تکلیف Migrationها و review محتوایی ریسک‌های مجموعهٔ بزرگ تغییرات هنوز لازم است.
- **PR #763:** CI و Approval دقیق-head موجود، اما هنوز UNMERGED؛ Merge به Main نیازمند عبور از سیاست صریح بخش 2.2 و مجوز جداگانهٔ مالک است.
- **Main synchronization:** HOLD. ancestry fast-forward (2484 ahead / 0 behind) فقط یک شرط Git را تأیید می‌کند؛ شرط‌های بخش 6، Preview acceptance، migration/backup، review و مجوز صریح Main همچنان لازم‌اند.
- **Production:** NO CHANGE؛ هیچ Migration، Seed، DDL/DML، Secret change، Worker Production deploy یا انتشار دامنه انجام نشده است.

#### 16.59.5 — ترتیب ادامه بدون کار تکراری
1. اصلاح README Migration برای فهرست کامل 22 Migration جاری App و سه Migration Store؛ بدون دست‌زدن به SQL migrationهای موجود.
2. ثبت دقیق شواهد همین checkpoint در PR #340 و حفظ درخواست Review روی SHA جاری؛ review باید کل دامنهٔ ریسک و نه فقط چند فایل منتخب را پوشش دهد یا PR به بسته‌های قابل‌بررسی مستقل شکسته شود.
3. تکمیل HTTP/browser acceptance از مسیر مجاز و امن Preview روی SHA جاری، شامل مسیرهای عمومی، ثبت آگهی، OTP ایمیل، حفظ حساب ADMIN مالک، رسانه/B2 و مسیرهای حیاتی Store؛ دادهٔ آزمایشی موجود پاک یا بازنویسی نشود.
4. تکمیل Backup واقعی App Preview، B2 ciphertext read-back/checksum، Restore آفلاین PostgreSQL 17 و attestation امضاشده؛ Environment/Secret values در مکالمه خوانده یا افشا نشوند.
5. پس از Backup/Restore و Review مستقل، برای هر یک از شش Migration، precondition/postcondition، data effect، lock/rollback و ledger disposition جداگانه تعیین شود. برای سه مورد اول هیچ DDL/DML تکراری اجرا نشود؛ سه مورد واقعاً Pending نیز فقط یک‌به‌یک و پس از مجوز صریح قابل اجرا هستند.
6. پس از بستن گیت‌های بخش 6 و تهیهٔ اختلاف محتوایی/رفتاری Integration/Main، گزارش Acceptance Checkpoint برای مالک ارسال شود و فقط پس از تأیید صریح او همسان‌سازی Main آغاز گردد.
7. `HEAVIX_BACKUP_EXECUTION_ENABLED=false` و `HEAVIX_APP_PREVIEW_EXPORT_ENABLED=false` حفظ شوند. هیچ Backup/Migration workflow dispatch، Production change یا Merge به Main صرفاً برای سبزشدن وضعیت انجام نشود.

**مرز عملیات این checkpoint:** تمام بررسی‌های Prisma در این بخش SELECT/metadata read-only بودند. تنها تغییر زیرساختی، Preview build/deployment روی مسیر `wrangler preview` بود؛ Main، Production، DB schema/data/ledger، Secretها، B2 و Workflow dispatch دست‌نخورده باقی ماندند.

### 16.60 — Mobile/browser acceptance، رفع خطاهای گیت Migration و آمادگی Backup — 2026-12-22 (version 3.46)

#### 16.60.1 — وضعیت دقیق Integration، CI و Preview
- SHA کد/آزمون پذیرفته‌شده در این checkpoint: `2f12d898d49a16a942f4f5bb06d2fc56e873305f`. Commit بعدی این بخش فقط مستندات OPS-001 است.
- مقایسهٔ GitHub با Main: Integration برابر **2,497 commit ahead / 0 behind**؛ Main همچنان ancestor Integration است. این فقط fast-forward ancestry را ثابت می‌کند، نه مجوز Merge یا انتشار.
- PR #340: OPEN / DRAFT / NOT MERGED، Head برابر SHA فوق، 1,261 فایل تغییرکرده، Reviewer `dellk00k` درخواست‌شده؛ هیچ Approval تازه‌ای روی Head فعلی ثبت نشده است. Reviewهای قدیمی/کامنت‌ها جایگزین تأیید exact-head نیستند.
- Push CI Run `51127019299` و PR CI Run `51127042004` روی Head دقیق `2f12d898` موفق شدند. تمام Jobهای اصلی از جمله verify، phase-tests، audit-transaction، TLS، Workerd، Cloudflare compatibility و Docker build proof موفق‌اند.
- OpenNext real-route smoke، Run `51127042260`، SUCCESS.
- در Job `verify`: Preview SQLite schema validation، Prisma generation، Typecheck، Lint، Security tests، Integration tests، همهٔ Contract/Unit tests، E2E smoke، Migration proofهای PostgreSQL 17 و Restore proofهای دیتابیس‌های disposable موفق شدند.
- **Responsive public browser smoke موفق شد**؛ Chromium در viewportهای موبایل 320px، تبلت 768px و دسکتاپ 1280px آزموده شد. این آزمون، responsive layout را تأیید می‌کند، نه موتور اختصاصی Samsung Internet.
- PR CI در دو Job اختیاری `Preview read-only paired migration diagnostics` و `Legacy archive inventory (read-only)` وضعیت SKIPPED داشت؛ این‌ها PASS محسوب نمی‌شوند.
- Backblaze B2 Archive Run `51127041922`: اعتبارسنجی YAML/Bash موفق، اما دو Job عملیاتی هویت/آمادگی آرشیو و آرشیو واقعی هر دو SKIPPED. هیچ Backup یا Archive واقعی از این Run نتیجه نمی‌شود.
- Cloudflare Workers Builds Preview روی SHA دقیق `2f12d898`: Build UUID `570dca09-1536-4e83-a9ec-865099ccc835`، نتیجه SUCCESS. Preview alias: `https://integration-preview-readiness-workerd-2026-11-15-heavix-preview.heavixir.workers.dev`. Unique URL: `https://e1ca2280-heavix-preview.heavixir.workers.dev`.
- نام میزبان alias شاخه‌ای یک DNS label با 63 کاراکتر است (حد مجاز). برای تشخیص مشکل Samsung Internet، Unique URL کوتاه‌تر مرجع آزمون دستگاه است.
- Cloudflare Observability در بازهٔ بررسی: یک درخواست GET صفحهٔ اصلی از Android Chrome با HTTP 200 دیده شد؛ هیچ درخواست با User-Agent مرورگر Samsung Internet در همان بازه ثبت نشد. این نشان می‌دهد تلاش گزارش‌شدهٔ Samsung در لاگ Worker قابل مشاهده نبوده؛ علت قطعی می‌تواند در DNS، TLS یا مسیر شبکه باشد و تا آزمون Unique URL تعیین تکلیف نشده است.
- نه درخواست GET به `/api/media/*` با HTTP 503 ثبت شد. تنظیمات غیرمحرمانهٔ B2 با مقادیر مورد انتظار کد مطابقت داشتند و نام Bindingهای محرمانهٔ B2 موجود بود؛ مقدار هیچ Secret خوانده نشد.
- برای تشخیص ایمن خطای رسانه، `src/lib/media-read-diagnostics.ts` و تست آن اضافه شد و GET در `src/app/api/media/[id]/route.ts` فقط classification محدودشده را log می‌کند؛ Asset ID، object key، URL خصوصی، credential، متن خام خطا یا stack trace ثبت نمی‌شود. این کد در CI و Preview Build فوق حضور دارد؛ تشخیص دقیق علت 503 پس از درخواست مجدد رسانه قابل بررسی است.
- Build log در مرحلهٔ build-time برای بعضی Queryهای صفحهٔ اصلی fallback ثبت کرد؛ در Observability درخواست‌های runtime صفحهٔ اصلی خطای مشابهی دیده نشد. Warningهای unset بودن `NEXT_PUBLIC_SITE_URL` با fallback به دامنهٔ canonical و deprecation قرارداد Middleware ثبت شدند؛ این‌ها هشدارهای غیربلوکه‌کننده‌اند و باید در کار بعدی تعیین تکلیف شوند.

#### 16.60.2 — تطبیق Schema و Migrationهای Preview
- App Preview Ledger: 16 Migration موفق؛ Store Preview Ledger: 3 Migration موفق؛ هیچ Migration ناموفق/rollback‌شده‌ای در ممیزی قبلی ثبت نشد.
- شش Migration App در Ledger موفق ثبت نشده‌اند:
  1. `20261207130000_sell7_dynamic_attributes_listing_link`
  2. `20261208190000_monthly_listing_quotas_and_featured_expiry`
  3. `20261210120000_add_listing_quota_runtime_schema`
  4. `20261210193000_sell7_b2_upload_grants`
  5. `20261212120000_add_homepage_layout_settings`
  6. `20261212130000_add_private_auction_invitations`
- سه مورد اول از نظر ساختار و پس‌شرط داده‌ای از قبل موجودند، اما رخداد تاریخی Migration در Ledger ثبت نشده است؛ فقط با `RECONCILE_ALREADY_PRESENT` و `prisma migrate resolve --applied` قابل تعیین تکلیف‌اند. این عملیات DDL نیست، اما **نوشتن در Migration Ledger** است و بدون Backup/Restore و مجوز صریح ممنوع است.
- سه مورد آخر واقعاً Pending هستند: جدول/ستون‌های Upload Grant، Homepage Layout Settings و Private Auction Invitations وجود ندارند. این‌ها فقط با `APPLY_ONE_PENDING`، یک Migration در هر اجرا، Backup/Restore تازه و مجوز جداگانه قابل اجرا هستند.
- اختلاف schema diff اضافی `BuyRequestAttributeValue.updatedAt` بررسی شد: دیتابیس `CURRENT_TIMESTAMP` دارد و Migration تاریخی آن را ایجاد کرده است. مدل اصلی و `prisma/preview-schema.prisma` اکنون به `@default(now()) @updatedAt` همسان شدند؛ CI آزمون Preview SQLite schema را موفق گذراند. هیچ تغییری در دیتابیس Preview انجام نشد.
- Workflow `.github/workflows/heavix-preview-readonly-reconciliation.yml` اصلاح شد تا Schema دیتابیس را با **دقیقاً Migrationهای موفق همان Ledger** مقایسه کند، نه با کل Migrationهای آیندهٔ Integration. Workflow از PostgreSQL 17 موقت به‌عنوان Shadow DB استفاده می‌کند و URL هدف را read-only تنظیم می‌کند؛ DDL/DML روی Preview انجام نمی‌دهد.
- Read-only reconciliation Run `51127019314` روی SHA `2f12d898` هنوز PENDING است و برای دسترسی به Secretهای محیط محافظت‌شدهٔ `heavix-preview-deploy` به تأیید Environment نیاز دارد. تا تکمیل این Run، تطبیق فیزیکی Schema با Ledger را PASS اعلام نکنید.

#### 16.60.3 — Backup/Restore و گیت مهاجرت
- در Workflow `.github/workflows/app-preview-migration-gate-v2.yml`، محیط Job بررسی Readback از نام نامنطبق `preview-backup` به محیط واقعی `app-preview-backup-readback` اصلاح شد. تست قراردادی و سند `docs/ops/APP-PREVIEW-B2-BACKUP-RESTORE-LEAST-PRIVILEGE.md` نیز به‌روزرسانی شدند.
- همین اصلاح Workflow در شاخهٔ PR #763 نیز ثبت شده است. Head فعلی PR #763 برابر `6134466cd9c937b4e10be2229e00f61996197ae7` و CI آن موفق است؛ آخرین Review وضعیت COMMENTED دارد، نه APPROVED. Approval قبلی پس از تغییر Head معتبر نیست.
- Environment `app-preview-backup-readback` باید علاوه بر B2 read-only credentials و App Preview identity pins، متغیر عمومی `HEAVIX_BACKUP_ATTESTATION_PUBLIC_KEY` را برای اعتبارسنجی امضای minisign داشته باشد. وجود/حفاظت این متغیر از طریق ابزار متصل مستقلاً قابل تأیید نبود؛ مالک باید آن را بررسی کند. کلید خصوصی minisign هرگز نباید به GitHub منتقل شود.
- روی Worker `heavix-preview`، `HEAVIX_BACKUP_EXECUTION_ENABLED=false` و `HEAVIX_APP_PREVIEW_EXPORT_ENABLED=false` باقی مانده‌اند. هیچ Backup واقعی App Preview، B2 ciphertext upload/readback، Restore آفلاین یا attestation تازه انجام نشده است.
- برای اجرای Backup واقعی، هر دو Flag باید فقط برای یک عملیات App Preview و با مجوز صریح موقتاً فعال و بلافاصله پس از Backup غیرفعال شوند. این مجوز از دستور کلی Merge/Release استنباط نمی‌شود.
- Backup workflow و Migration Gate v2 هر دو به عملیات دقیق و منبع SHA مشخص متصل‌اند. پس از Backup/Readback، اپراتور باید Restore را آفلاین با کلید خصوصی محلی انجام دهد و attestation امضاشده را به مسیر B2 مورد انتظار برساند. تنها پس از تأیید این مدرک، یک Migration/ledger operation مجاز است.
- هیچ Migration، `migrate resolve`، Seed، DDL/DML، B2 upload/readback/restore، Secret read/change یا Production deployment در این checkpoint اجرا نشد.

#### 16.60.4 — Main و PRها
- PR #340 همچنان OPEN / DRAFT / UNMERGED است. CI exact-head و Responsive browser smoke موفق‌اند، اما پذیرش Samsung Internet، رسانه‌های B2، Read-only Preview reconciliation و Review مستقل exact-head هنوز باز هستند. دامنهٔ 1,261 فایل گسترده است؛ Review فعلی نباید به‌عنوان بررسی exhaustive تلقی شود.
- PR #763 همچنان OPEN / UNMERGED است. اصلاح Environment آن CI را پاس کرده، اما Review فعلی COMMENTED است و Approval exact-head وجود ندارد. سند OPS-001 داخل PR باید با نسخهٔ canonical همین checkpoint همسان شود و سپس Review تازه درخواست شود.
- Main در SHA `6defbf3beaadce2fce89148a3c97b31dbe554c0a` باقی است؛ هیچ Merge، force push یا Production deployment انجام نشده است. Fast-forward ancestry مجوز همسان‌سازی نیست؛ گیت‌های بخش 6 و تأیید صریح مالک همچنان لازم‌اند.

#### 16.60.5 — ترتیب ادامه
1. آزمون Unique Preview URL `https://e1ca2280-heavix-preview.heavixir.workers.dev` در Samsung Internet و ثبت نتیجه/متن دقیق خطا؛ سپس بررسی Observability برای User-Agent و پاسخ‌ها.
2. مالک Run `51127019314` را در GitHub Actions و Environment `heavix-preview-deploy` بررسی و در صورت تأیید، فقط دسترسی Read-only reconciliation را Approve کند.
3. مالک وجود متغیر عمومی `HEAVIX_BACKUP_ATTESTATION_PUBLIC_KEY` را در `app-preview-backup-readback` بررسی کند؛ هیچ Secret value در چت ارسال نشود.
4. پیش از هر Backup واقعی، تأیید صریح جداگانه برای فعال‌سازی موقت دو Flag Preview و اجرای اولین عملیات `RECONCILE_ALREADY_PRESENT` روی Migration `20261207130000_sell7_dynamic_attributes_listing_link` اخذ شود. سپس Backup، Readback و Restore آفلاین/attestation تکمیل شود.
5. سه Migration reconcile-only به ترتیب و هرکدام با Backup/Restore و مجوز مستقل تعیین تکلیف شوند؛ سپس سه Migration واقعی Pending نیز فقط یک‌به‌یک و پس از Review/مجوز اجرا شوند.
6. پس از پذیرش رفتاری کامل Preview، بسته‌شدن اختلاف‌های Migration/Backup و Review exact-head، Acceptance Checkpoint نهایی تهیه و برای مجوز صریح همسان‌سازی Main ارسال شود.

**مرز عملیات این checkpoint:** تمام Queryهای Prisma روی Preview فقط SELECT/metadata read-only بودند. تست‌های Backup/Restore در CI فقط روی PostgreSQL 17 موقت اجرا شدند. تنها Deploy این checkpoint، Cloudflare Workers Builds Preview روی مسیر `wrangler preview` بود؛ Main، Production، دیتابیس‌های واقعی، Migration Ledger واقعی، Seed، Secretها و B2 بدون تغییر باقی ماندند.


### 16.61 — Backup تازهٔ App Preview و تأیید کامل B2 Read-back — 2026-12-25 (version 3.47)

#### 16.61.1 — شناسنامهٔ اجرای قطعی
- Workflow Run: [51677036223](https://github.com/HEAVIXIR/z-ai-2/actions/runs/51677036223)
- شاخه: `integration/preview-readiness-workerd-2026-11-15`
- Source SHA: `e86ba7b766294fd21a2e087d10eaa0103961f68c`؛ اجرای Workflow دقیقاً همین SHA را checkout کرده است.
- Operation: `RECONCILE_ALREADY_PRESENT`
- Migration binding: `20261207130000_sell7_dynamic_attributes_listing_link`
- Export plan: `pre-sell7-b2-grants-v1`
- Artifact handoff: `app-preview-readback-51677036223`، Artifact ID `17805800269`، اندازه 409 bytes، digest ثبت‌شده: `sha256:c268f168abf1e17e6368beaabf2e8bfee2fdc03deecac14e1201188bf23fdc9f`. Artifact کوتاه‌عمر است و در 2026-12-25T22:20:01Z منقضی می‌شود؛ metadata آن در این سند ثبت شد.
- اجرای Run در تاریخ 2026-12-24 بین 22:18Z تا 22:20Z ثبت شده است؛ تاریخ اجرای واقعی از timestamp لاگ‌ها اخذ شده، نه زمان ثبت این بازنگری.

#### 16.61.2 — نتایج Jobها و کنترل‌های فنی
- Job `159743020830` — Validate exact migration-bound backup request: SUCCESS. کنترل exact source SHA، عملیات، Migration pairing، inventory بیست‌ودو پوشه و SQL checksum موفق.
- Job `159743214695` — Export and upload encrypted App Preview backup: SUCCESS. کنترل پیکربندی محافظت‌شده و هویت Run، نصب Age v1.4.0، PQ encryption self-test، preflight مسیر Export، GitHub OIDC، Export، رمزنگاری، ساخت manifest، تولید Sigstore provenance و Upload هر سه شیء موفق.
- Job `159743819053` — Verify B2 ciphertext read-back: SUCCESS. Artifact handoff دریافت شد؛ Manifest و Provenance از B2 دریافت شدند؛ ciphertext با HEAD و GET خوانده شد؛ اندازه و SHA-256 ciphertext، manifest و provenance با مقادیر handoff تطبیق یافتند. Bindingهای Run، source SHA، Migration/operation، Export plan، database identity pins و مشخصات Age/PQ نیز با Manifest تطبیق داده شدند.
- نتیجهٔ Run: هر سه Job SUCCESS؛ این یک Backup عملیاتی تازه با read-back واقعی B2 است، نه صرفاً موفقیت Upload.
- هیچ credential، مقدار Secret، کلید Age یا کلید خصوصی minisign در این سند ثبت نمی‌شود.

#### 16.61.3 — مرز آنچه اثبات شده و آنچه هنوز باز است
- اثبات‌شده: Export از App Preview، رمزنگاری Age v1.4.0 با PQ self-test، provenance امضاشدهٔ Sigstore، Upload run-scoped به B2 و دریافت مجدد/تطبیق checksum برای ciphertext، manifest و provenance.
- اثبات‌نشده: رمزگشایی ciphertext با کلید خصوصی Age مالک، Restore واقعی روی دیتابیس disposable PostgreSQL 17، تطبیق کامل داده و schema پس از Restore، و صدور Restore Attestation امضاشده با minisign.
- بنابراین این Run به‌تنهایی مجوز اجرای Migration یا نوشتن در Prisma migration ledger نیست. وضعیت گیت Restore همچنان BLOCKED/PENDING تا ارائهٔ Restore واقعی و Attestation معتبر است.
- عملیات این Run فقط Backup/Export و B2 read-back بود؛ هیچ Migration، `migrate resolve`، Seed، DDL/DML یا تغییر Production/Store انجام نشد.

#### 16.61.4 — مسیر اجرایی بعدی
1. Artifact metadata و run-scoped object references را تا پیش از انقضای artifact handoff در محیط امن حفظ کن؛ از چاپ یا انتقال Secretها خودداری شود.
2. از محیط آفلاین مالک، ciphertext و manifest/provenance همین Run دریافت شوند؛ manifest، provenance و source/run binding پیش از رمزگشایی مجدداً اعتبارسنجی شوند.
3. کلید خصوصی Age فقط در اختیار مالک و در محیط آفلاین استفاده شود؛ plaintext در GitHub Actions، مخزن، چت یا B2 بارگذاری نشود.
4. Restore فقط روی دیتابیس disposable PostgreSQL 17 مستقل انجام شود؛ پیش و پس از Restore، database OID/system identifier، نسخهٔ PostgreSQL، schema، migration history و شمارش/تطبیق داده‌ها ثبت و بررسی شوند.
5. Restore Attestation شامل run ID، source SHA، object identity، manifest/ciphertext digests، مقصد disposable identity، نسخهٔ ابزار، نتایج validation و timestamp تهیه شود؛ امضای minisign فقط با کلید خصوصی آفلاین مالک انجام شود.
6. پس از تأیید مستقل امضای Attestation و عبور از Migration Gate v2، برای هر Migration درخواست/مجوز جداگانه بررسی شود. تا آن زمان هیچ ledger reconciliation یا Migration اجرا نشود.
7. دو Flag مربوط به Backup/Export فقط در صورت نیاز عملیاتی و با ثبت تغییر، برای پنجرهٔ محدود Preview مدیریت شوند؛ وضعیت پس از عملیات بررسی و به حالت غیرفعال بازگردد. هیچ Flag یا Secret در Production تغییر نکند.

**مرز عملیات بخش 16.61:** GitHub Actions فقط Backup رمز‌شدهٔ App Preview و B2 read-back را اجرا کرد. دیتابیس‌ها، Migration Ledger، Production، Store و کلیدهای خصوصی بدون تغییر/دسترسی باقی ماندند.


#### 16.61.5 — Exact-SHA و تازگی Backup برای اجرای Gate
- نکتهٔ کنترلی پس از ثبت این بخش: Commit مستنداتی OPS-001 برابر `3b2e4afc4672ee1abef445cb3f0e65aa0f364542` است و HEAD شاخهٔ Integration را از SHA بکاپ `e86ba7b766294fd21a2e087d10eaa0103961f68c` جلو برده است.
- Migration Gate v2 عمداً الزام می‌کند `backup_run.head_sha == SOURCE_SHA == GITHUB_SHA`؛ بنابراین Run `51677036223` با وجود موفقیت کامل Backup/Read-back، پس از این commit مستنداتی دیگر برای عبور Gate روی HEAD جدید exact-SHA محسوب نمی‌شود. این Run همچنان مدرک معتبر تاریخی Backup/Read-back است.
- Gate همچنین تازگی Manifest را حداکثر شش ساعت کنترل می‌کند. برای Gate نهایی باید پس از تثبیت سند، یک Backup تازه روی HEAD نهایی اجرا و Restore آفلاین دقیقاً از همان Run انجام شود؛ هیچ commit دیگری نباید بین Backup و Gate ایجاد شود.
- اجرای Gate v2 خود Job `migrate-one` را در صورت عبور از گیت‌ها اجرا می‌کند. از آن برای صرفاً «آزمون» استفاده نشود؛ اجرای آن فقط پس از Restore Attestation معتبر و مجوز صریح همان عملیات مجاز است.
- محدودیت اجرایی فعلی: اتصال GitHub در این نشست امکان `workflow_dispatch` ندارد. Run جدید باید از رابط Actions توسط مالک آغاز شود؛ پس از آن بررسی Jobها و ادامهٔ شواهد از طریق اتصال قابل انجام است. هیچ API یا مسیر جایگزین غیرمجاز برای دورزدن این کنترل استفاده نشود.


### 16.62 — Backup تازهٔ App Preview و B2 Read-back؛ تعیین گام Restore — 2026-12-25 (version 3.48)

#### 16.62.1 — اجرای قطعی جدید
- Workflow Run: [51778221055](https://github.com/HEAVIXIR/z-ai-2/actions/runs/51778221055)
- شاخه: `integration/preview-readiness-workerd-2026-11-15`
- Source SHA: `91d83e7dce0f67c1b753c2165cd7e39e27286ff1`
- Operation: `RECONCILE_ALREADY_PRESENT`
- Migration binding: `20261207130000_sell7_dynamic_attributes_listing_link`
- Export plan: `pre-sell7-b2-grants-v1`
- B2 run-scoped prefix: `heavix-migration-backups/app-preview/runs/51778221055/`

#### 16.62.2 — Jobها و شواهد
- Job `160071298373` — Validate exact migration-bound backup request: SUCCESS؛ exact source SHA، عملیات/Migration pairing، inventory بیست‌ودو پوشه و SQL checksum تأیید شد.
- Job `160071378500` — Export and upload encrypted App Preview backup: SUCCESS؛ preflight هویت App Preview و system-identifier pin موفق؛ Export شامل 11,002 ردیف از 121 مدل؛ Age v1.4.0 و post-quantum self-test؛ manifest و Sigstore provenance تولید و سه شیء مربوطه در B2 بارگذاری شدند.
- Job `160074596473` — Verify B2 ciphertext read-back: SUCCESS؛ ciphertext، manifest و provenance از B2 دریافت شدند و اندازه/هش‌های SHA-256 با مقادیر مورد انتظار تطبیق یافتند؛ bindingهای Run، source SHA، Migration/operation، Export plan و database identity نیز تأیید شدند.
- لاگ provenance تأیید می‌کند امضای Sigstore در Rekor ثبت و attestation به Repository بارگذاری شده است.
- نتیجه: هر سه Job موفق؛ این Run یک Backup رمز‌شدهٔ تازه با B2 read-back واقعی و صحت‌سنجی تمامیت فایل‌هاست.

#### 16.62.3 — مرز اثبات
- اثبات‌شده: Export از App Preview، تطبیق هویت دیتابیس، رمزنگاری Age، provenance امضاشده، Upload به B2 و دریافت مجدد/تطبیق SHA-256 ciphertext، manifest و provenance.
- هنوز اثبات‌نشده: رمزگشایی با Age private identity مالک، Restore روی PostgreSQL 17 disposable، اعتبارسنجی کامل schema/data/constraints/indexes/sequences/migration ledger پس از Restore و امضای Restore Attestation با minisign.
- این Run مجوز اجرای Migration یا نوشتن در `_prisma_migrations` نیست. هیچ Migration، `migrate resolve`، Seed، DDL/DML، Store یا Production در این Run انجام نشد.

#### 16.62.4 — گام اجرایی بعدی و مالکیت
1. از همین Run و فقط همین Run، ciphertext، manifest و Sigstore provenance را با B2 read-only credential دریافت کن؛ پیش از رمزگشایی، SHA-256 و GitHub provenance را در محیط مورد اعتماد اعتبارسنجی کن.
2. Age private identity و minisign private signing key فقط نزد مالک و روی محیط آفلاین باقی می‌مانند؛ این کلیدها نباید در ChatGPT، GitHub Actions، Repository، Artifact یا B2 قرار گیرند.
3. Restore را فقط روی PostgreSQL 17 تازه و disposable با میزبان loopback و نام دیتابیس با پیشوند `heavix_restore_` انجام بده؛ هرگز از App Preview، Store یا Production به‌عنوان مقصد Restore استفاده نکن.
4. اسکریپت Restore و migration inventory/checksum باید از checkout دقیق Source SHA همین Run استفاده کنند. پس از Import، شمارش و digest مدل‌ها، self-referenceها، `@updatedAt`، sequenceها، primary/unique constraints، foreign keys، indexes و migration history بررسی شوند.
5. Restore Attestation باید دقیقاً به Run ID، Source SHA، manifest/ciphertext digest، B2 object key، App Preview identity، مقصد disposable و نتیجهٔ PASS متصل شود؛ سپس فقط روی دستگاه آفلاین با minisign private key مالک امضا شود.
6. فایل‌های `restore-attestation.json` و `restore-attestation.json.minisig` با B2 write-only credential محدود به همان run prefix بارگذاری شوند. سپس Gate v2 صرفاً برای بررسی read-only امضا/مدرک اجرا و نتیجه ثبت شود؛ Job `migrate-one` به‌هیچ‌وجه برای آزمون Restore اجرا نشود.
7. پس از تأیید مستقل Attestation و exact-SHA/freshness Gate، برای هر عملیات Migration همچنان مجوز جداگانه لازم است.

**محدودیت اجرایی ثبت‌شده:** Restore و امضای آفلاین به Age private identity و minisign private key تحت کنترل مالک نیاز دارد؛ این نشست به آن‌ها دسترسی ندارد و نباید داشته باشد. بنابراین بخش آفلاین را نمی‌توان به‌جای مالک انجام داد. تا ارائهٔ Attestation معتبر، وضعیت Restore برابر BLOCKED/PENDING و Migration Gate بسته باقی می‌ماند.

**مرز عملیات بخش 16.62:** فقط GitHub Actions Backup/Export و B2 read-back؛ هیچ Restore، Migration، Ledger write، تغییر Secret/Flag، Store یا Production انجام نشده است.


### 16.63 — دریافت محلی Backup، بررسی Bundle و مانع اعتبارسنجی Sigstore TUF — 2026-12-25 (version 3.50)

#### 16.63.1 — دریافت و تطبیق Artifact
- Backup source همچنان Run [51778221055](https://github.com/HEAVIXIR/z-ai-2/actions/runs/51778221055) با Source SHA `91d83e7dce0f67c1b753c2165cd7e39e27286ff1` است.
- Workflow دانلود read-only: [51816335976](https://github.com/HEAVIXIR/z-ai-2/actions/runs/51816335976)، Job `160192805958`، وضعیت SUCCESS؛ ورودی Run ID دقیقاً `51778221055` بود.
- Artifact: `heavix-app-preview-backup-51778221055`، Artifact ID `17860252613`، حجم 3,597,982 bytes؛ انقضای اعلام‌شده 2027-01-01T16:43:38Z.
- ZIP در محیط Windows مالک در مسیر `C:\Users\ahmadzia\heavix-backup\heavix-app-preview-backup-51778221055.zip` دریافت و با موفقیت استخراج شد. سه فایل مورد انتظار حاضرند: `app-preview.ndjson.age` (3,586,830 bytes)، `manifest.json` (8,880 bytes)، `backup-provenance.sigstore.json` (12,073 bytes).
- SHA-256 محلی ciphertext برابر `25ba7a75ea751b4d2ad8341442312949c4f43048f39d6ad01c52d25843af7c37` و اندازه 3,586,830 bytes است؛ هر دو دقیقاً با Manifest تطبیق دارند. این نتیجه با B2 read-back ثبت‌شده در بخش 16.62 سازگار است.
- Workflow دانلود تأیید کرد ciphertext/Manifest مطابق‌اند و provenance bundle دریافت شده است؛ خود لاگ تصریح می‌کند اعتبارسنجی رمزنگاری‌شدهٔ provenance مرحله‌ای جداگانه است.

#### 16.63.2 — بررسی ساختاری و هویتی Sigstore Bundle
- Bundle media type برابر `application/vnd.dev.sigstore.bundle.v0.3+json` است.
- `verificationMaterial` شامل گواهی X.509، یک Rekor tlog entry با inclusion proof/checkpoint و timestamp verification data خالی است.
- گواهی از `sigstore-intermediate` صادر شده است. Subject Alternative Name دقیقاً Workflow `.github/workflows/app-preview-backup.yml` در شاخهٔ `integration/preview-readiness-workerd-2026-11-15` را نشان می‌دهد.
- Extensionهای GitHub OIDC/Actions در گواهی، از جمله issuer برابر `https://token.actions.githubusercontent.com`، رویداد `workflow_dispatch`، repository `HEAVIXIR/z-ai-2`، Source SHA `91d83e7dce0f67c1b753c2165cd7e39e27286ff1`، Run ID `51778221055`، attempt `1` و workflow identity را نمایش می‌دهند. مقادیر عمومی هویت با Manifest و Run ثبت‌شده سازگارند.
- Authority Key Identifier گواهی: `dfd3e9cf56241196f9a8d8e92855a2c62e18643f`. زمان اعتبار گواهی کوتاه‌مدت و در محدودهٔ اجرای Backup است.
- این موارد **بررسی ساختاری/هویتی** هستند؛ به‌تنهایی امضای گواهی، Rekor inclusion proof، checkpoint یا زنجیرهٔ اعتماد TUF را رمزنگاری‌شده اعتبارسنجی نمی‌کنند.
- Bundle حاوی `tlogEntries[0].logIndex` و `inclusionProof.logIndex` با مقادیر متفاوت است. تا بررسی با نسخه/قواعد دقیق Bundle و Rekor، هیچ‌یک به‌عنوان جعل یا خطا طبقه‌بندی نمی‌شود؛ ابزار رسمی باید معنای این دو فیلد را بررسی کند.

#### 16.63.3 — مانع Trusted Root و نتیجهٔ شبکه
- `gh attestation trusted-root` در Windows PowerShell 5.1 نتوانست metadata مخزن تولیدی `https://tuf-repo-cdn.sigstore.dev/` را دریافت کند؛ درخواست Root شماره 11 با HTTP 403 و پاسخ Google/CDN مبنی بر نداشتن مجوز برای مسیر `/11.root.json` رد شد.
- آزمون مستقل `curl -4` نیز HTTP 403 با اندازه پاسخ 307 bytes داد؛ `curl -6` با خطای DNS/resolve و HTTP 000 مواجه شد. آزمایش از شبکهٔ hotspot نیز مشکل 403 را برطرف نکرد.
- دریافت Root شماره 16 از `https://sigstore.github.io/root-signing/` دسترسی به انتشار رسمی preproduction پروژهٔ اصلی `sigstore/root-signing` را اثبات می‌کند. README و سند زیرساخت رسمی می‌گویند این یک TUF repository کامل برای آزمون کلاینت‌هاست و پس از موفقیت آزمون‌ها، همان انتشار به CDN تولیدی منتقل می‌شود. این URL، endpoint نهایی Production نیست؛ اما می‌تواند برای آزمون رمزنگاری‌شدهٔ TUF با bootstrap معتبر به‌عنوان mirror پیش‌تولید استفاده شود. نتیجهٔ موفق آن به‌تنهایی اثبات نمی‌کند محتوای CDN تولیدی در همان لحظه byte-for-byte یکسان است.
- Root تاریخی شماره 10 نیز صرفاً bootstrap/historical metadata است و تا تکمیل زنجیرهٔ TUF از آن به‌عنوان Root نهایی یا Trusted Root مستقل استفاده نمی‌شود.
- GitHub raw mirror قبلی به دلیل مسیر اشتباه metadata (درخواست `timestamp.json` از ریشه به‌جای مسیر صحیح مخزن) 404 داده است؛ این رخداد، شکست رمزنگاری TUF را اثبات نمی‌کند.
- نتیجه: Sigstore provenance هنوز از نظر رمزنگاری‌شده **UNVERIFIED / BLOCKED** است. هیچ Trusted Root آزمایشی، منقضی، ناقص یا تأییدنشده جایگزین نشده است.

#### 16.63.4 — گام‌های اجرایی با اولویت
1. از metadata و مستندات رسمی Sigstore، layout دقیق TUF production و روش bootstrap/rotation را مشخص کن؛ Root bootstrap را فقط از مسیر رسمی و با زنجیرهٔ امضای قابل‌اعتبارسنجی به‌کار ببر.
2. علت HTTP 403 را بدون خاموش‌کردن TLS، bypass امضا یا استفاده از testing repository بررسی کن. اگر CDN از شبکهٔ مالک قابل دسترسی نیست، فقط یک مسیر رسمی و مستقل برای دریافت metadata پیدا شود و همان metadata با TUF client معتبر و زنجیرهٔ کامل امضا/نسخه/انقضا بررسی شود.
3. از GitHub CLI یا ابزار رسمی Sigstore نسخهٔ سازگار با Bundle v0.3 برای اعتبارسنجی گواهی، workflow identity، DSSE signature، Rekor SET/inclusion proof و checkpoint استفاده کن؛ صرفاً decode کردن certificate کافی نیست.
4. پس از تأیید provenance، اسکریپت آفلاین Restore از checkout دقیق Source SHA همین Run اجرا شود. مقصد فقط PostgreSQL 17 disposable روی loopback و دیتابیس با پیشوند `heavix_restore_` باشد.
5. Age private identity و minisign private signing key فقط نزد مالک و روی دستگاه او باقی بمانند؛ هیچ‌کدام در چت/Repository/CI/B2 قرار نگیرند. رمزگشایی plaintext فقط روی همان مقصد disposable انجام شود.
6. در صورت PASS کامل Restore، Attestation با minisign محلی امضا شود؛ سپس Gate صرفاً read-only برای بررسی مدرک اجرا شود. Migration gate v2 به‌دلیل داشتن Job `migrate-one` ابزار آزمون Restore نیست و تا مجوز جداگانهٔ عملیات Migration نباید dispatch شود.
7. پس از ثبت شواهد Restore، برای هر عملیات Migration همچنان تأیید مستقل مالک لازم است.

**مرز عملیات بخش 16.63:** فقط دانلود Artifact، استخراج، تطبیق محلی SHA/اندازه، و خواندن ساختار عمومی Bundle/گواهی انجام شده است. هیچ رمزگشایی Age، Restore، اتصال به دیتابیس مقصد، DDL/DML، migration، B2 write، تغییر Secret/Flag، Store یا Production انجام نشده است.


### 16.64 — تأیید رمزنگاری‌شدهٔ Sigstore Provenance برای Backup Run 51778221055 — 2026-12-25 (version 3.51)

#### 16.64.1 — اجرای رسمی اعتبارسنجی محلی
- فایل Trusted Root مورد استفاده: `trusted_root-preprod.jsonl`، تولیدشده از TUF repository رسمی پیش‌تولید پروژهٔ اصلی `sigstore/root-signing` با bootstrap Root 10 و فرمان `gh attestation trusted-root --tuf-url https://sigstore.github.io/root-signing --tuf-root 10.root.json`. فایل در مسیر محلی مالک قرار دارد؛ SHA-256 ثبت‌شده: `3C2CC7F357DC064EC527FDCD78DA6E9245C21A381E1ABAA0F2B62B186BCAC1A1`.
- نسخهٔ GitHub CLI حاضر، `gh attestation verify` را با گزینه‌های `--bundle` و `--custom-trusted-root` پشتیبانی می‌کند.
- Bundle: `backup-provenance.sigstore.json`، media type برابر `application/vnd.dev.sigstore.bundle.v0.3+json` و predicate برابر `https://slsa.dev/provenance/v1`.
- Bundle دارای یک DSSE signature و دو Subject است:
  - `app-preview.ndjson.age`: SHA-256 برابر `25ba7a75ea751b4d2ad8341442312949c4f43048f39d6ad01c52d25843af7c37`.
  - `manifest.json`: SHA-256 برابر `4a690cc15dd1c650220bfb8a91079943d576dfa9844b7f9fca07d999d9d09ec7`.
- هش محلی ciphertext با Subject امضاشده برابر است. اندازهٔ محلی 3,586,830 bytes و SHA-256 برابر `25ba7a75ea751b4d2ad8341442312949c4f43048f39d6ad01c52d25843af7c37` است.
- هویت SAN گواهی دقیقاً `https://github.com/HEAVIXIR/z-ai-2/.github/workflows/app-preview-backup.yml@refs/heads/integration/preview-readiness-workerd-2026-11-15` است.

#### 16.64.2 — نتایج تأیید CLI
- اجرای `gh attestation verify` روی فایل `app-preview.ndjson.age` با `--repo HEAVIXIR/z-ai-2`، Bundle محلی، Trusted Root پیش‌تولید، SAN دقیق Workflow، Predicate SLSA v1 و Source Ref دقیق Integration با پیام `Verification succeeded!` و `GH_EXIT_CODE=0` پایان یافت.
- اجرای مستقل همان سیاست روی `manifest.json` نیز `Verification succeeded!` و `GH_EXIT_CODE=0` برگرداند.
- سیاست اعمال‌شده در هر دو اجرا شامل تطبیق Predicate، Source Repository Owner، Source Repository، Source Ref، SAN و OIDC Issuer برابر `https://token.actions.githubusercontent.com` بود.
- نتیجه: امضای DSSE/Attestation، زنجیرهٔ اعتماد مبتنی بر Trusted Root انتخاب‌شده و هویت Workflow برای هر دو Subject توسط GitHub CLI پذیرفته شد؛ Subject digest فایل‌های محلی نیز در جریان verify بارگذاری و بررسی شد.

#### 16.64.3 — محدودیت اعتماد و مرز اثبات
- این تأیید رمزنگاری‌شده با Trusted Root استخراج‌شده از TUF mirror رسمی **پیش‌تولید** انجام شد؛ CDN تولیدی `https://tuf-repo-cdn.sigstore.dev/` در شبکه‌های آزموده‌شده همچنان HTTP 403 می‌دهد.
- بنابراین نتیجه، اثبات موفق تحت Trusted Root پیش‌تولیدِ تأییدشده با TUF است؛ **به‌معنای اثبات byte-for-byte یکسان‌بودن Trusted Root پیش‌تولید و CDN تولیدی نیست** و نباید با عبارت «تأیید با Production Trusted Root» گزارش شود.
- هر دو Subject در Bundle تحت سیاست یکسان تأیید شده‌اند؛ این نتیجه جایگزین Restore نیست.
- هنوز اثبات‌نشده: رمزگشایی Age با private identity مالک، Restore روی PostgreSQL 17 disposable، اعتبارسنجی کامل داده/قیود/ایندکس‌ها/sequenceها/migration ledger پس از Restore و امضای Restore Attestation با minisign.
- هیچ‌یک از کلیدهای خصوصی Age یا Minisign به ChatGPT، GitHub، Repository، CI یا B2 منتقل نشده‌اند.

#### 16.64.4 — گام بعدی و مرز عملیات
1. پیش از Restore، فایل‌ها و ابزارها از checkout دقیق Source SHA `91d83e7dce0f67c1b753c2165cd7e39e27286ff1` استفاده کنند؛ نه HEAD متغیر شاخه.
2. مقصد فقط PostgreSQL 17 تازه و disposable روی loopback و دیتابیس با نام مجاز `heavix_restore_*` باشد. اتصال به App Preview، Store یا Production برای Restore ممنوع است.
3. پیش از هر رمزگشایی، مقصد، PostgreSQL major version، خالی‌بودن جداول، migration ledger و متغیرهای محافظ Restore فقط‌خواندنی بررسی شوند.
4. Age private identity و minisign private signing key فقط نزد مالک و روی دستگاه آفلاین باقی بمانند؛ محتویات کلیدها هرگز در چت یا لاگ چاپ نشوند.
5. پس از Restore، فقط در صورت PASS تمام کنترل‌های row count/hash، FK، index، sequence و migration history، Restore Attestation محلی تولید و با Minisign مالک امضا شود.
6. Gate v2 که دارای Job اجرایی `migrate-one` است، برای آزمایش Restore dispatch نشود. هر Migration به مجوز مستقل و صریح نیاز دارد.

**مرز عملیات بخش 16.64:** فقط اعتبارسنجی رمزنگاری‌شدهٔ آفلاین دو Subject با GitHub CLI و Trusted Root پیش‌تولید انجام شد. هیچ Age decryption، PostgreSQL connection/write، Restore، Migration، B2 write، تغییر Secret/Flag، Store یا Production انجام نشده است.


### 16.65 — آماده‌سازی محلی Restore و وضعیت ابزارها — 2026-12-25 (version 3.52)

#### 16.65.1 — وضعیت Checkout و وابستگی‌های پروژه
- مسیر Checkout مالک: `C:\\Users\\ahmadzia\\z-ai-2`.
- HEAD محلی detached و دقیقاً برابر Source SHA پشتیبان است: `91d83e7dce0f67c1b753c2165cd7e39e27286ff1`. وضعیت `git status --short --branch` فقط `## HEAD (no branch)` را نشان داد؛ working tree پاک است.
- Bun نسخهٔ `1.4.4` و نصب وابستگی‌ها با `--frozen-lockfile --ignore-scripts` موفق شد؛ 540 package نصب شدند. اسکریپت‌های Prisma به‌صورت انتخابی و پس از بررسی اجرا شدند؛ اسکریپت‌های غیرضروری esbuild و workerd همچنان مسدود ماندند.
- Prisma و `@prisma/client` نسخهٔ `6.19.3` هستند. Prisma Client با اجرای `prisma generate --schema prisma/schema.prisma` با موفقیت تولید شد؛ خروجی‌ها در `node_modules\\@prisma\\client` و `src\\lib\\generated\\worker-client` قرار گرفتند.
- `tsx` نسخهٔ `4.23.15` اجرا شد و Runtime آن Node.js `v26.13.1` گزارش شد. فایل `package.json` مقدار `engines` تعریف‌شده‌ای برای Node گزارش نکرد؛ در این مرحله ناسازگاری اثبات‌شده‌ای مشاهده نشد.
- اجرای trust برای اسکریپت‌های Prisma به‌صورت موقت انجام و تغییرات احتمالی `package.json` و `bun.lock` با Git restore به HEAD برگردانده شد. در پایان، working tree پاک و HEAD روی SHA دقیق باقی ماند.
- هیچ‌گونه اتصال دیتابیس، migration، seed، DDL یا DML در این مرحله انجام نشده است.

#### 16.65.2 — ابزارهای Windows و Git Bash
- در PowerShell، مسیرهای اجرایی `age.exe`، `minisign.exe`، `jq.exe` و `gh.exe` پیدا شدند.
- `python3` در PowerShell به WindowsApps alias اشاره می‌کند؛ Python نصب‌شدهٔ واقعی قبلاً در `C:\\Python314\\python.exe` با نسخهٔ 3.14.6 شناسایی شده است. در اجرای Restore باید PATH به Python واقعی هدایت شود یا مسیر معتبر آن صریحاً استفاده شود؛ WindowsApps alias نباید مبنای اجرا باشد.
- `psql` در PowerShell و Git Bash از PATH فعلی پیدا نشد؛ با این حال PostgreSQL 17.10 و فایل اجرایی آن قبلاً در `C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe` تأیید شده‌اند. مسیر bin باید فقط برای همان نشست Git Bash به PATH افزوده شود.
- Git Bash ابزارهای `realpath`، `stat`، `sha256sum`، `awk` و `grep` را دارد؛ همچنین `age`، `minisign`، `jq` و `gh` از PATH قابل resolve هستند.
- بنابراین نبودن `psql` در PATH یک مانع تنظیم محیط است، نه نبود PostgreSQL. پیش از Restore باید با اجرای نسخهٔ دقیق `psql.exe`، اتصال صرفاً به دیتابیس disposable loopback و نسخهٔ server 17 تأیید شود.

#### 16.65.3 — کنترل‌های اسکریپت و موانع باز
- اسکریپت مرجع `scripts/backup/restore-app-preview-offline.sh` از checkout دقیق Source SHA استفاده می‌کند و پیش از رمزگشایی، مقصد loopback، نام دیتابیس با الگوی `heavix_restore_*`، PostgreSQL 17، نسخهٔ Age برابر `v1.4.0`، وجود کلیدها، Trusted Root و ابزارهای لازم را کنترل می‌کند.
- اسکریپت برای هر دو فایل Manifest و ciphertext فرمان `gh attestation verify` را با Bundle محلی، Trusted Root سفارشی، signer workflow، Source Ref و Source SHA اجرا می‌کند و شناسهٔ عددی Repository را نیز در نتیجه کنترل می‌کند. اجرای موفق قبلی GitHub CLI روی هر دو Subject با Trusted Root پیش‌تولید ثبت شده است؛ اما هنوز اجرای دقیق همین فرمان‌ها و policy داخل اسکریپت به‌عنوان یک مرحلهٔ یکپارچه ثبت نشده است.
- اسکریپت از `stat -c` و `sha256sum` استفاده می‌کند؛ هر دو در Git Bash موجودند. خروجی موقت plaintext در پوشهٔ کاری موقت با مجوز محدود ایجاد و در پایان پاک‌سازی می‌شود؛ در صورت وجود `shred` تلاش برای حذف امن انجام می‌شود.
- کلید Age private identity و Minisign secret key هنوز در این نشست از نظر مسیر فایل تأیید نشده‌اند. فقط وجود فایل‌ها و مجوز خواندن آن‌ها باید بررسی شود؛ محتوای کلیدها نباید چاپ، کپی یا در چت ارسال شود.
- دیتابیس disposable با نام مجاز هنوز ایجاد و آماده نشده است. پیش از Restore باید یک دیتابیس کاملاً تازه با نام `heavix_restore_*` روی PostgreSQL 17 محلی ایجاد شود و migration history مورد انتظار اسکریپت طبق migration inventory دقیق Source SHA آماده باشد؛ هیچ دیتابیس موجود یا Preview/Store/Production نباید مقصد باشد.
- متغیرهای محافظ Restore باید فقط در همان نشست محلی تنظیم شوند: `HEAVIX_RESTORE_TARGET=disposable-postgresql-17`، `HEAVIX_ALLOW_DISPOSABLE_RESTORE=1`، `DATABASE_URL` محلی، `MIGRATION_NAME=20261207130000_sell7_dynamic_attributes_listing_link` و `OPERATION=RECONCILE_ALREADY_PRESENT`. `HEAVIX_UPLOAD_RESTORE_ATTESTATION` باید unset یا `0` باقی بماند؛ هیچ B2 upload در این مرحله مجاز یا لازم نیست.
- اجرای Restore تا تکمیل پیش‌نیازهای بالا آغاز نشده است. هیچ Age decryption، اتصال به دیتابیس مقصد، Restore، Migration، B2 write، تغییر Secret/Flag، Store یا Production انجام نشده است.

#### 16.65.4 — اقدام بعدی بدون تکرار ممیزی
1. در یک نشست Git Bash، فقط PATH را برای PostgreSQL 17 و Python واقعی تنظیم و نسخهٔ `psql`، `python3`، `age`، `minisign`، `jq` و `gh` را یک‌بار کنترل کن.
2. مسیر فایل‌های Age identity و Minisign secret key را بدون خواندن یا چاپ محتوا، فقط از نظر وجود و اندازهٔ غیرصفر بررسی کن.
3. یک PostgreSQL 17 database کاملاً تازه با نام `heavix_restore_51778221055` روی loopback بساز؛ قبل از هر Restore، migration history و خالی‌بودن مقصد را مطابق کد دقیق Source SHA کنترل کن.
4. فرمان‌های provenance دقیق داخل اسکریپت را روی Manifest و ciphertext در حالت verify-only/بدون رمزگشایی اجرا و نتیجه ثبت کن؛ در صورت هر اختلاف policy یا Trusted Root، Restore متوقف بماند.
5. فقط پس از PASS همهٔ preflightها، اسکریپت آفلاین Restore روی همین دیتابیس disposable اجرا شود. پس از PASS کامل، Restore Attestation محلی با Minisign امضا شود؛ بارگذاری B2 و اجرای Migration Gate همچنان خارج از این مرحله و نیازمند مجوز جداگانه است.

**مرز عملیات بخش 16.65:** فقط نصب وابستگی‌های محلی، تولید Prisma Client، بررسی نسخه‌ها و PATH، خواندن اسکریپت و تأیید وضعیت Git انجام شده است. هیچ دیتابیس یا داده‌ای تغییر نکرده و Restore هنوز اجرا نشده است.


### 16.66 — پیش‌نیاز کلیدهای خصوصی و توقف ایمن Restore — 2026-12-25 (version 3.53)

- مالک آخرین بررسی محلی را روی Windows PowerShell اجرا کرد. PostgreSQL client نسخهٔ 17.10 و سرویس `postgresql-x64-17` در وضعیت Running/Automatic هستند. Python واقعی نسخهٔ 3.14.6 در `C:\\Python314\\python.exe` موجود است.
- Bundle محلی `C:\\Users\\ahmadzia\\heavix-backup\\restore-51778221055` شامل سه فایل مورد انتظار است: ciphertext با اندازهٔ 3,586,830 بایت، provenance bundle با اندازهٔ 12,073 بایت و manifest با اندازهٔ 8,880 بایت.
- جست‌وجوی محدود به فایل‌های داخل `C:\\Users\\ahmadzia\\heavix-backup` هیچ فایل نام‌گذاری‌شده‌ای مطابق الگوهای Age identity/private key یا Minisign secret key پیدا نکرد. این نتیجه فقط نبود فایل با آن الگوها در همین پوشه را ثابت می‌کند؛ محل دیگری در دستگاه بررسی نشده و وجود کلیدها در کل سیستم رد نشده است.
- **Restore متوقف و ایمن باقی می‌ماند.** اسکریپت پیش از decrypt به Age private identity با فرمت PQ و Minisign secret signing key نیاز دارد. بدون این دو فایل، اجرای Restore ممکن نیست و نباید با کلید جایگزین، حذف بررسی امضا یا تغییر اسکریپت دور زده شود.
- هیچ کلید یا محتوای محرمانه‌ای چاپ یا ارسال نشده است. از مالک نباید خواسته شود private key، recovery phrase یا secret key content را در چت وارد کند. فقط مسیر فایل و نتیجهٔ وجود/اندازهٔ غیرصفر کافی است.
- هیچ دیتابیس disposable ساخته نشده، هیچ اتصال psql به دیتابیس برقرار نشده، هیچ Age decryption، import، migration، B2 write یا عملیات Production انجام نشده است.
- وضعیت سایر پیش‌نیازها: PostgreSQL 17 service آماده است؛ ابزارهای age/minisign/jq/gh و Git Bash utilities قبلاً در PATH قابل resolve بودند؛ `psql` نیازمند افزودن مسیر `C:\\Program Files\\PostgreSQL\\17\\bin` به PATH همان نشست Git Bash است. Trusted Root preprod موجود است و تأیید GH CLI روی ciphertext و manifest قبلاً موفق بوده است، با محدودیت trust root پیش‌تولید ثبت‌شده در بخش 16.64.
- **تنها اقدام لازم برای ادامه:** مالک باید مسیر فایل Age PQ identity و مسیر فایل Minisign secret key موجود و متعلق به همین backup/restore process را روی دستگاه خود مشخص کند. سپس فقط تست `Test-Path` و اندازهٔ فایل انجام شود؛ محتوا هرگز نمایش داده نشود. پس از تأیید فایل‌ها، اجرای دقیق preflight اسکریپت ادامه می‌یابد.
- هدف عملیاتی همچنان Restore محلی و ایزولهٔ backup run `51778221055` در دیتابیس `heavix_restore_51778221055`، تولید attestation امضاشدهٔ محلی و ثبت نتیجه است. بارگذاری B2 و هرگونه اجرای Migration Gate خارج از دامنه و نیازمند مجوز جداگانه است.

**مرز عملیات بخش 16.66:** فقط بررسی وضعیت سرویس PostgreSQL، نسخهٔ Python و وجود فایل‌های bundle و جست‌وجوی نام فایل کلید در پوشهٔ backup انجام شد. به دلیل پیدا نشدن کلیدها در آن پوشه، Restore اجرا نشد و هیچ داده یا دیتابیسی تغییر نکرد.


### 16.67 — شناسایی قالب کلیدهای آفلاین — 2026-12-25 (version 3.54)

- مسیر پوشهٔ کلیدهای آفلاین که مالک ارائه کرد: `C:\\Users\\ahmadzia\\heavix-offline-keys`.
- دو فایل `app-preview-backup.agekey` و `app-preview-backup-v2.agekey` هر دو در بررسی محلی وجود داشتند و هر دو دارای نشانگر قالب `AGE-SECRET-KEY-PQ-1` هستند. این بررسی صرفاً وجود نشانگر قالب را ثابت می‌کند؛ اعتبار رمزنگاری، تطبیق recipient با ciphertext یا انتخاب نسخهٔ صحیح هنوز اثبات نشده است.
- فایل‌های `heavix-backup.key` و `heavix-backup.pub` هر دو دارای قالب متنی Minisign با پیشوند `untrusted comment:` هستند. این بررسی صرفاً قالب ظاهری را ثابت می‌کند؛ صحت جفت کلید، تطبیق امضای محلی یا مناسب بودن کلید برای attestation این Restore هنوز اثبات نشده است.
- فایل `PRIVET-KEY.txt` و سایر فایل‌های کلید موجود در پوشه به‌عنوان منبع کلید Restore انتخاب نشده‌اند؛ هیچ محتوای محرمانه‌ای چاپ یا ارسال نشده است.
- **انتخاب Age identity هنوز باز است:** نباید بین دو فایل Age حدس زد. باید recipientهای ciphertext با ابزار Age و بدون نمایش identity خصوصی بررسی و با recipientهای هر دو فایل تطبیق داده شوند؛ فقط identity متناظر مجاز به استفاده است.
- **انتخاب Minisign key هنوز مشروط است:** باید public key متناظر با secret key به‌صورت محلی و بدون چاپ secret تأیید شود و سپس سیاست/قصد امضای restore-attestation از روی اسکریپت و مستندات پروژه بررسی شود. صرف داشتن قالب Minisign به معنی تأیید آن برای این عملیات نیست.
- هیچ رمزگشایی، ساخت دیتابیس، اتصال یا تغییر دیتابیس، import، migration، امضای attestation، B2 write یا عملیات Production انجام نشده است.
- اقدام بعدی: بررسی امن recipientهای ciphertext و تطبیق با هر دو Age identity، سپس بررسی رابطهٔ Minisign key pair؛ تمام خروجی‌ها باید فقط وضعیت PASS/FAIL یا fingerprint/public identifier غیرمحرمانه باشند و هرگز secret key content چاپ نشود.

**مرز عملیات بخش 16.67:** فقط قالب متنی فایل‌های کلید در دستگاه مالک بررسی شد. هیچ‌یک از کلیدها هنوز برای Restore انتخاب یا استفاده نشده‌اند.



### 16.68 — تطبیق قطعی Age identity با ciphertext — 2026-12-25 (version 3.55)

- مالک فرمان رمزگشایی آزمایشی را جداگانه با هر Age identity روی ciphertext دقیق backup run `51778221055` اجرا کرد؛ خروجی plaintext به `NUL` هدایت شد و هیچ محتوای export چاپ یا ذخیرهٔ اضافی نشد.
- فایل `app-preview-backup.agekey` با `age --decrypt --identity ... --output NUL` موفق شد و `EXIT_CODE=0` داد. این آزمون، تطبیق عملی identity با recipientهای ciphertext و صحت رمزگشایی authenticated payload را اثبات می‌کند.
- فایل `app-preview-backup-v2.agekey` با خطای `no identity matched any of the recipients` و `EXIT_CODE=1` رد شد؛ این identity برای ciphertext این backup مناسب نیست.
- **Age identity منتخب برای ادامهٔ Restore فقط** `C:\\Users\\ahmadzia\\heavix-offline-keys\\app-preview-backup.agekey` است. این فایل private identity محرمانه است و باید خارج از Repository بماند؛ محتوای آن نباید چاپ، ارسال یا در اسناد ثبت شود. فایل v2 نباید برای این Restore استفاده شود.
- این آزمون فقط قابلیت decrypt را ثابت می‌کند؛ هنوز Restore کامل، validation داده‌ها، ایجاد/تغییر دیتابیس یا امضای Minisign انجام نشده است.
- بازبینی کد اسکریپت آفلاین نشان می‌دهد پس از provenance verification و Age decrypt، اسکریپت `validate-app-preview-migration-gate.mjs` را با `OPERATION` و migration مشخص‌شده اجرا می‌کند، سپس فقط migrationهای فهرست‌شده در `RESTORE_HISTORY` را در دایرکتوری موقت آماده کرده و `prisma migrate deploy` را روی `DATABASE_URL` مقصد اجرا می‌کند. این migration deploy فقط باید روی دیتابیس disposable محلی PostgreSQL 17 انجام شود؛ اسکریپت نباید با URL هیچ محیط اشتراکی/Preview/Production اجرا شود.
- هنوز لازم است جفت Minisign با امضای یک پیام آزمایشی موقت و verify با public key متناظر، بدون نمایش secret، بررسی شود. سپس مقصد disposable تازه و فقط loopback آماده و تمام preflightهای اسکریپت اجرا شوند.
- هیچ اتصال دیتابیس، Restore/import، migration، امضای attestation، B2 write یا عملیات Store/Production در این مرحله انجام نشده است.

**مرز عملیات بخش 16.68:** تنها Age identity منتخب با رمزگشایی آزمایشی به مقصد NUL تأیید شد. هیچ plaintext قابل‌استفاده‌ای نگهداری نشد و هیچ دیتابیس یا محیط اشتراکی تغییر نکرد.



### 16.69 — تأیید رمزنگاری‌شدهٔ جفت کلید Minisign — 2026-12-25 (version 3.56)

- مالک با Minisign محلی یک پیام آزمایشی تصادفی و موقت ایجاد کرد و آن را با secret key فایل `heavix-backup.key` امضا کرد؛ فرمان با `SIGN_EXIT_CODE=0` پایان یافت.
- همان امضا با public key فایل `heavix-backup.pub` بررسی شد و خروجی `Signature and comment signature verified` و `VERIFY_EXIT_CODE=0` دریافت شد.
- نتیجه: فایل‌های `heavix-backup.key` و `heavix-backup.pub` از نظر عملیاتی یک جفت Minisign متناظر هستند و برای امضای محلی restore-attestation قابل استفاده‌اند، مشروط به اینکه مالک همین کلید را برای این منظور انتخاب کرده باشد.
- پیام آزمایشی و فایل امضای موقت در بلوک `finally` حذف شدند. هیچ secret key content، رمز عبور یا کلید محرمانه‌ای در خروجی ثبت نشده است.
- پس از اجرای موفق، یک رشتهٔ اضافی در PowerShell به‌عنوان فرمان تفسیر شد و خطای `CommandNotFoundException` داد. این خطا بعد از پایان موفق SIGN و VERIFY رخ داده و نتیجهٔ آزمون کلید را تغییر نمی‌دهد. اگر رشتهٔ اضافی حاوی اطلاعات محرمانه بوده، نباید مجدداً در چت یا لاگ ارسال شود.
- Age identity منتخب برای backup run `51778221055` در بخش 16.68 تأیید شده است. در این مرحله هر دو پیش‌نیاز کلیدی برای مسیر Restore محلی از نظر عملکردی آزموده شده‌اند.
- هنوز دیتابیس disposable ساخته نشده و اجرای Restore آغاز نشده است. پیش از اجرا باید مقصد تازهٔ PostgreSQL 17 فقط روی loopback ایجاد شود، migration history مورد انتظار با validator دقیق Source SHA بررسی شود، و تمام provenance/preflightهای اسکریپت PASS شوند. Restore script شامل `prisma migrate deploy` روی همان مقصد است؛ بنابراین استفاده از هر DATABASE_URL غیرمحلی/اشتراکی ممنوع است.
- هیچ اتصال دیتابیس، Restore/import، migration، B2 write یا عملیات Store/Production در این مرحله انجام نشده است.

**مرز عملیات بخش 16.69:** فقط امضای پیام آزمایشی موقت با Minisign و تأیید آن با public key متناظر انجام شد. فایل‌های موقت پاک شدند و هیچ دیتابیس یا دادهٔ پروژه تغییر نکرد.



### 16.70 — وضعیت هر دو جفت کلید و منطق migration restore — 2026-12-25 (version 3.57)

- آزمون Age در بخش 16.68 identity صحیح را با decrypt واقعی ciphertext تعیین کرد: `app-preview-backup.agekey` موفق و فایل v2 نامنطبق است.
- آزمون Minisign در بخش 16.69 با secret key امضای آزمایشی و با public key متناظر verify موفق انجام داد؛ هر دو exit code برابر صفر بود. در نتیجه هر دو جفت کلید لازم برای مسیر Restore محلی از نظر عملکردی آزموده شده‌اند.
- کد دقیق `validate-app-preview-migration-gate.mjs` از Source SHA ثابت بررسی شد. برای `20261207130000_sell7_dynamic_attributes_listing_link` همراه با `RECONCILE_ALREADY_PRESENT`، validator فقط 22 migration directory دقیق و checksumهای pin‌شده را می‌پذیرد؛ `restoreHistory` برابر APP_BASE_HISTORY به‌علاوهٔ سه migration نخست PENDING است (19 migration در مجموع) و export plan باید `pre-sell7-b2-grants-v1` باشد.
- کد دقیق `restore-app-preview-offline.sh` نیز بررسی شد: پس از provenance verification و decrypt، validator فوق اجرا می‌شود؛ سپس فقط migrationهای `restoreHistory` به پوشهٔ موقت کپی و `prisma migrate deploy` روی DATABASE_URL مقصد اجرا می‌شود؛ سپس import و راستی‌آزمایی row counts/content hashes/FK/indexes/sequences/migration ledger انجام می‌شود و در پایان فایل attestation محلی با Minisign امضا می‌شود.
- بنابراین Restore یک import صرف روی schema از پیش‌موجود نیست: اسکریپت ابتدا schema مقصد disposable را از migration history pin‌شده می‌سازد. این عملیات فقط روی دیتابیس تازهٔ `heavix_restore_*` در PostgreSQL 17 loopback مجاز است. هرگونه DATABASE_URL به Preview، Store، Production یا میزبان غیرloopback باید fail-closed شود.
- گام بعدی پیش از ساخت دیتابیس: فقط اتصال read-only به instance محلی PostgreSQL 17 و شناسایی role مجاز برای ایجاد یک دیتابیس تازه انجام شود. سپس دیتابیس disposable با مالکیت مناسب ساخته و Restore preflight اجرا شود.
- هیچ اتصال دیتابیس، ایجاد DB، Restore/import، migration، B2 write یا عملیات Store/Production در این مرحله انجام نشده است.

**مرز عملیات بخش 16.70:** بررسی کد validator و Restore script در Source SHA دقیق و ثبت منطق migrationهای مقصد انجام شد. هیچ فرمان SQL یا عملیات دیتابیسی اجرا نشده است.



### 16.71 — دسترسی مدیریتی به PostgreSQL 17 محلی — 2026-12-25 (version 3.58)

- اتصال TCP به `127.0.0.1:5432` با کاربر `postgres` و دیتابیس نگهداری `postgres` موفق شد.
- سرور گزارش کرد: PostgreSQL `17.10`، پلتفرم `x86_64-windows`، کامپایل MSVC 19.44؛ مقدار `current_user=postgres` و `current_database=postgres` بود.
- تلاش قبلی بدون تعیین `-U` به علت نبود role همنام کاربر ویندوز (`ahmadzia`) رد شد؛ این رفتار با موفقیت اتصال صریح `-U postgres` حل شد.
- در این مرحله فقط SELECT اطلاعات اتصال/نسخه اجرا شد. هیچ دیتابیس، role، schema، table یا داده‌ای ساخته/تغییر/حذف نشد.
- مقصد Restore هنوز ایجاد نشده است. گام بعدی فقط بررسی read-only نام دیتابیس هدف `heavix_restore_51778221055`، وجود آن، و ویژگی‌های role `postgres` (به‌ویژه CREATEDB) است. فقط اگر نام هدف از قبل وجود نداشته باشد و role مجوز لازم را داشته باشد، می‌توان در گام مجزای بعد آن را ساخت.
- تمام عملیات بعدی باید با `-h 127.0.0.1 -p 5432 -U postgres` و مقصد صریح loopback انجام شوند؛ هیچ اتصال به Preview/Store/Production مجاز نیست.

**مرز عملیات بخش 16.71:** فقط SELECT روی سرور PostgreSQL 17.10 محلی انجام شد؛ هنوز هیچ دیتابیس disposable ساخته نشده و Restore آغاز نشده است.



### 16.72 — بررسی مجوز و نام دیتابیس مقصد Restore — 2026-12-25 (version 3.59)

- اتصال read-only با `postgres` به سرور محلی PostgreSQL 17.10 انجام شد.
- نتیجه `pg_roles`: کاربر جاری `postgres` دارای `rolcreatedb=true` و `rolsuper=true` است.
- نتیجه `pg_database`: نام مقصد `heavix_restore_51778221055` در حال حاضر وجود ندارد.
- این بررسی فقط SELECT بود؛ هنوز دیتابیس ساخته نشده و هیچ schema/migration/import اجرا نشده است.
- بر اساس مجوز موجود و آزاد بودن نام، گام بعدی ساخت همین دیتابیس disposable محلی با مالک `postgres` و UTF-8 است. این دیتابیس صرفاً مقصد Restore آفلاین است و هیچ ارتباطی با Preview/Production/Store ندارد.

**مرز عملیات بخش 16.72:** فقط مجوز و عدم وجود نام دیتابیس بررسی شد؛ تغییری روی PostgreSQL اعمال نشد.



### 16.73 — تأیید دیتابیس خالی مقصد Restore — 2026-12-25 (version 3.60)

- اتصال به `127.0.0.1:5432` و دیتابیس `heavix_restore_51778221055` موفق بود.
- نسخهٔ سرور: PostgreSQL 17.10 روی Windows x86_64.
- شمار جدول‌های schema عمومی پیش از Restore: صفر.
- جدول `_prisma_migrations` پیش از Restore وجود ندارد.
- بنابراین مقصد یک دیتابیس تازه و خالی است؛ اسکریپت آفلاین Restore باید migration history و schema مورد انتظار را خودش روی همین مقصد disposable ایجاد کند.
- هیچ migration یا داده‌ای هنوز اعمال/وارد نشده است.

**مرز عملیات بخش 16.73:** فقط SELECT روی دیتابیس محلی تازه‌ساخته‌شده؛ Preview، Production و Store دست‌نخورده‌اند.



### 16.74 — تکمیل Restore آفلاین App Preview و Attestation امضاشده — 2026-12-26 (version 3.61)

- Backup مورد استفاده همان run دقیق `51778221055` است؛ Source SHA برابر `91d83e7dce0f67c1b753c2165cd7e39e27286ff1` و artifact محلی از قبل با manifest و provenance همان run تطبیق داده شده بود. عملیات Restore در checkout دقیق همین Source SHA و به‌صورت detached HEAD انجام شد؛ شاخهٔ Integration یا Main برای اجرای Restore جابه‌جا نشد.
- مقصد فقط دیتابیس disposable محلی `heavix_restore_51778221055` روی `127.0.0.1:5432` بود. سرور PostgreSQL نسخهٔ `17.10` و `server_version_num=170010` گزارش کرد. هیچ اتصال یا تغییری روی Preview، Production یا Store انجام نشد.
- اجرای اولیه پس از اعمال 19 migration متوقف شد، زیرا کد Restore نام ستون خروجی `SHOW server_version` را اشتباه `version` فرض کرده بود. Prisma مقدار واقعی را به‌صورت `{"server_version":"17.10"}` برمی‌گرداند. اصلاح محلی در `scripts/backup/restore-app-preview-offline.ts` نوع خروجی و هر دو ارجاع را به `server_version` تغییر داد. این patch فقط برای اجرای محلی Restore اعمال شد؛ در این مرحله commit، push یا deploy نشده است.
- پیش از ادامه، بررسی read-only وضعیت مقصد نشان داد 130 جدول عمومی وجود دارد، 19 migration موفق ثبت شده‌اند و تمام جدول‌های داده‌ای (به‌جز ledger مهاجرت) خالی‌اند. بنابراین اجرای مجدد اسکریپت از مرحلهٔ migration deploy عبور کرد و Prisma اعلام کرد هیچ migration معوقی وجود ندارد.
- اجرای نهایی `run-restore.sh` با `RESTORE_EXIT=0` پایان یافت. لاگ صریحاً اعلام کرد: `PASS: independent offline restore verified; signed attestation written locally.` و سپس `PASS: offline restore and signed attestation complete.`
- مطابق manifest بکاپ، export شامل 121 مدل و 11,002 ردیف بود. اسکریپت مسیر validation مستقل را با موفقیت به پایان رساند؛ این مسیر شامل بررسی محتوا/هش مدل‌ها، روابط خارجی، وضعیت indexها، sequenceها و migration ledger است. Attestation محلی ایجاد و با Minisign امضا شد. هیچ secret، private key یا رمز عبوری در این سند ثبت نمی‌شود.
- provenance بکاپ و ciphertext قبلاً با GitHub CLI و trusted root رسمی Sigstore preproduction mirror تأیید شده بودند. این موفقیت، اعتبار زنجیرهٔ preproduction را برای این بررسی نشان می‌دهد و به‌هیچ‌وجه ادعای یکسان‌بودن آن با production TUF CDN نیست.
- هیچ restore-attestation به B2 بارگذاری نشد؛ `HEAVIX_UPLOAD_RESTORE_ATTESTATION=0` باقی ماند. هیچ Migration Gate، migration روی دیتابیس اشتراکی، Worker deploy، Production deploy یا تغییر در Main اجرا نشد.
- وضعیت هدف Restore آفلاین: **PASS / COMPLETE**. وضعیت انتشار patch تشخیص نسخه به شاخهٔ canonical: **NOT YET PORTED**؛ patch محلی باید در یک تغییر مستقل و تست‌شده به شاخهٔ Integration منتقل شود، بدون انتقال تغییرات ناخواستهٔ checkout محلی. هرگونه Migration Gate یا تغییر محیط اشتراکی همچنان نیازمند بررسی و مجوز جداگانه است.

**مرز عملیات بخش 16.74:** Restore رمزگشایی‌شده و import داده‌ها فقط روی PostgreSQL 17.10 محلی disposable انجام شد؛ 19 migration مورد انتظار از قبل روی همان مقصد اعمال شده بودند؛ validation مستقل PASS شد و Attestation محلی Minisign امضا شد. Preview، Production، Store، B2 و Main تغییر نکردند.


### 16.75 — انتقال اصلاح Prisma server_version به Integration از مسیر PR — 2026-12-26 (version 3.62)

- پس از Restore موفق بخش 16.74، کد شاخهٔ Canonical Integration مستقیماً بررسی شد. فایل `scripts/backup/restore-app-preview-offline.ts` هنوز سه ارجاع ناسازگار داشت: نوع خروجی `SHOW server_version` به شکل `{ version: string }` تعریف شده بود، کنترل نسخه `version[0]?.version` را می‌خواند و Attestation نیز `version[0].version` را ثبت می‌کرد؛ درحالی‌که Prisma 6.19.3 خروجی واقعی را با کلید `server_version` می‌دهد.
- اصلاح دقیق و محدود به همان سه ارجاع در شاخهٔ کاری مستقل `fix/restore-prisma-server-version-column` انجام شد. هیچ فایل دیگری، schema، migration، dependency، secret یا تنظیم محیطی تغییر نکرد.
- Commit اصلاح: `5f1c3b8efaf8ecfd2095a3eff759c5742aabd60e`; تغییر فایل فقط 3 خط افزوده و 3 خط حذف دارد.
- PR شمارهٔ 774 به مقصد `integration/preview-readiness-workerd-2026-11-15` ایجاد شد: https://github.com/HEAVIXIR/z-ai-2/pull/774 . وضعیت هنگام ثبت این بخش: OPEN، NOT MERGED؛ mergeability هنوز قطعی نیست و CI روی exact head هنوز از GitHub Actions گزارش نشده است. بنابراین این تغییر **در انتظار CI و review** است و نباید Complete/Merged اعلام شود.
- شواهد محلی برای اصلاح: Prisma query روی PostgreSQL 17.10 مقدار `[{"server_version":"17.10"}]` برگرداند؛ پس از patch محلی، Restore کامل backup run `51778221055` روی دیتابیس disposable با `RESTORE_EXIT=0` پایان یافت و Attestation محلی Minisign امضا شد (بخش 16.74). این شواهد، آزمون end-to-end محلی را ثابت می‌کند؛ جایگزین CI روی PR head نیست.
- گام بعدی: دریافت workflow runs مربوط به exact head `5f1c3b8efaf8ecfd2095a3eff759c5742aabd60e`، بررسی همهٔ required checks و reviewها، رفع هر شکست فقط در همین PR و سپس merge فقط پس از PASS کامل. پس از merge، ثبت SHA و CI دقیق Integration؛ هیچ cherry-pick مستقیم به Main و هیچ deploy انجام نشود.
- مرز عملیات: فقط یک feature branch، یک فایل و یک PR ایجاد/تغییر داده شد. هیچ migration، DB، Preview، Store، Production، B2، Main یا Worker deploy تغییر نکرد.


### 16.76 — شروع ممیزی انتقال Provider عملیاتی ZAI به Workers AI — 2026-12-26 (version 3.63)

- پس از ثبت PR #774، اولویت بعدی طبق §7 و §16.6 و Issue #757 بررسی شد؛ این مرحله فقط inventory خواندنی است و هنوز هیچ Provider، Secret، binding یا تنظیم Worker تغییر نکرده است.
- فایل canonical wrangler.jsonc روی Integration در هر دو vars و previews.vars مقدار AI_PROVIDER: "zai" و ZAI_MODEL: "glm-4.6-flash" دارد. این تعارض با معماری مصوب Workers AI را تأیید می‌کند.
- package.json هنوز وابستگی z-ai-web-dev-sdk را دارد.
- src/lib/ai-provider-router.ts در حال حاضر SDK را import می‌کند، default provider را zai می‌گذارد، ZAI_API_KEY/ZAI_BASE_URL/ZAI_MODEL را می‌خواند و تابع getZAISDK() را برای عملیات غیرچتی ارائه می‌دهد. بنابراین حذف package یا env قبل از انتقال کامل مصرف‌کننده‌ها باعث regression می‌شود و ممنوع است.
- سرویس‌های src/lib/ai-search.ts، src/lib/ai-listing-builder.ts، src/lib/moderation.ts و src/lib/ai-operational.ts در نسخهٔ فعلی Integration از getAIProvider() در router مرکزی استفاده می‌کنند؛ توضیحات بعضی headerها هنوز نام SDK قدیمی را ذکر می‌کنند و باید بعداً همراه قراردادها اصلاح شوند.
- src/lib/ai-agents/index.ts برای عملیات image search و image generation از getZAISDK() استفاده می‌کند (از جمله جست‌وجوی لوگو و تولید تصویر دسته‌بندی). این مسیرها با Workers AI text adapter یکسان نیستند و باید جداگانه به retrieval/image-generation adapter مناسب منتقل یا تا تعیین Provider مجاز disable شوند؛ Llama و Moondream نباید به‌عنوان موتور image generation یا web search معرفی شوند.
- scripts/audit-ai-gateway.mjs وجود دارد و الگوی import مستقیم SDK را بررسی می‌کند؛ پیش از حذف SDK باید coverage این audit و testهای router/consumers با inventory کامل تطبیق داده شود.
- تصمیم اجرایی بعدی: اول قرارداد provider router و تمام call-siteها/قابلیت‌های غیرچتی inventory شوند؛ سپس یک Workers AI binding adapter مرکزی با timeout، cancellation، bounded retry، error mapping، budget/quota guard، RBAC/audit و حفظ draft پیاده‌سازی شود. بعد تست‌های فارسی listing/search/moderation و رفتار failure اجرا شوند. مسیر image understanding با Moondream و retrieval/image generation مستقل بماند. فقط پس از اثبات نبود consumer، ZAI SDK و vars حذف شوند.
- هیچ ZAI credential خوانده/چاپ/حذف نشده، هیچ secret rotation یا تغییر Cloudflare انجام نشده و هیچ هزینه یا deploy ایجاد نشده است. Issue اجرایی مرجع: https://github.com/HEAVIXIR/z-ai-2/issues/757 .
- هم‌زمان PR #774 برای اصلاح Prisma server_version باز است؛ CI run 51848994506 روی exact head 5f1c3b8efaf8ecfd2095a3eff759c5742aabd60e در آخرین بررسی هنوز در حال اجرا بود. دو job گزارش موفق داشتند، پنج job اصلی دیگر هنوز در حال اجرا و دو gate دستی SKIPPED بودند. بنابراین PR هنوز آمادهٔ merge اعلام نمی‌شود.

**مرز عملیات بخش 16.76:** فقط فایل‌ها و تنظیمات Integration خوانده شدند و وضعیت CI PR #774 بررسی شد. هیچ AI runtime config، dependency، secret، Cloudflare resource، دیتابیس، Preview، Production، Main یا Worker deployment تغییر نکرد.


### 16.77 — تکمیل CI و Merge اصلاح Restore به Integration — 2026-12-26 (version 3.64)

- پس از پایان Workflow run شمارهٔ 51848994506 روی exact PR head برابر 5f1c3b8efaf8ecfd2095a3eff759c5742aabd60e، وضعیت نهایی jobها مستقلاً از GitHub خوانده شد: tls-proof، Workerd runtime smoke، docker-build-proof، verify، audit-transaction، phase-tests و Cloudflare compatibility همگی COMPLETED/SUCCESS شدند. دو job مربوط به Preview read-only paired migration diagnostics و Legacy archive inventory به‌صورت SKIPPED باقی ماندند؛ این دو gate را PASS تلقی نمی‌کنیم و اجرای آن‌ها در این PR برای تغییر تک‌فایلی Restore ضروری نبود.
- وضعیت PR #774 قبل از merge: OPEN، APPROVED، mergeable=true، یک فایل، 3 additions و 3 deletions. Review ثبت‌شده APPROVED بود.
- با CI موفق و approval موجود، PR #774 با روش squash و expected head SHA ثابت 5f1c3b8efaf8ecfd2095a3eff759c5742aabd60e ادغام شد. GitHub پاسخ merged=true داد؛ merge commit برابر 21cecbfa0efd668eef8fc60e36be5844b689cfdc است. وضعیت PR پس از بررسی مستقل: CLOSED و MERGED.
- دامنهٔ تغییر ادغام‌شده فقط scripts/backup/restore-app-preview-offline.ts است: نوع خروجی SHOW server_version و خواندن guard و attestation اکنون از کلید server_version استفاده می‌کنند. هیچ schema، migration، dependency، secret یا تنظیم Worker تغییر نکرد.
- این merge فقط به شاخهٔ integration/preview-readiness-workerd-2026-11-15 انجام شد. هیچ merge یا cherry-pick به main، هیچ Preview/Production/Store deployment و هیچ DB operation انجام نشد.
- توجه: دو job دستی SKIPPED در run یادشده همچنان به‌عنوان gateهای انجام‌نشده ثبت می‌شوند؛ این PR صرفاً با required checks موفق و review approval ادغام شد. اجرای post-merge workflow روی merge commit در زمان ثبت این بخش هنوز در فهرست workflow runs ظاهر نشده بود و باید در ادامه بررسی شود.
- گام بعدی طبق §16.76 و Issue #757: ادامهٔ مهاجرت AI Provider از ZAI به Workers AI با adapter مرکزی، تست تمام consumerها و نگه‌داشتن مسیر image/retrieval به‌صورت مجزا. هیچ حذف SDK یا تغییر secret/config تا زمان اثبات جایگزینی تمام consumerها مجاز نیست.


### 16.78 — ممیزی و همسازی Integration با Main؛ بررسی PRهای #340 و #763 — 2026-12-26 (version 3.65)

- نقطهٔ شروع ممیزی زنده: شاخهٔ Main روی `f5cf6ecb70913f3216429a6801179e72d7e43314` و شاخهٔ Canonical Integration پیش از ثبت این بخش روی `cacf5b2361369333ebeb5e34eb2d000ac946cb5c` قرار داشت. Compare API وضعیت `diverged`، تعداد `ahead_by=2579` و `behind_by=5` و Merge Base برابر `6defbf3beaadce2fce89148a3c97b31dbe554c0a` را گزارش کرد.
- پنج commit موجود در Main و بعد از Merge Base استخراج شدند:
  1. `374d96982a60ba11c2a234c9adf9170c3df44de5` — ثبت workflowهای App Preview backup و Migration Gate v2 (PR #769).
  2. `0f45c4bbb2e3e051179beca35b2a7edb459ad45a` — ثبت guarded Integration Preview workflow روی default branch.
  3. `7ef9cb4c5ec8e11a0a2a266c85c1da425aa78608` — merge PR #771 برای Integration Preview dispatch.
  4. `e6b4cdc1e9db67e9cf8c75b2b8a854acd0e2cae4` — افزودن read-only App Preview backup download workflow.
  5. `f5cf6ecb70913f3216429a6801179e72d7e43314` — merge PR #772 برای همان backup download workflow.
- Compare دقیق Merge Base تا Main فقط چهار فایل workflow را نشان داد؛ هر چهار فایل از قبل در Integration وجود دارند. مقایسهٔ محتوایی نشان داد نسخه‌های Integration با نسخه‌های Main یکسان نیستند و شامل اصلاحات/گسترش‌های مستقل‌اند: `.github/workflows/app-preview-backup-download.yml` در Integration یک خط اضافه برای محیط read-back محافظت‌شده دارد؛ `app-preview-backup.yml` در Integration 462 خط در برابر 388 خط Main دارد و ورودی/کنترل‌های محافظتی آن متفاوت است؛ `app-preview-migration-gate-v2.yml` هر دو 229 خط‌اند و تفاوت concurrency group دارند؛ `heavix-integration-preview.yml` در Integration 538 خط در برابر 535 خط Main دارد و pathهای اضافی برای Wrangler و backup code را پوشش می‌دهد.
- نتیجهٔ مرحلهٔ 1 و 3: هیچ فایل یا قابلیت مفقودی از این پنج commit در Integration شناسایی نشد؛ نسخه‌های Integration به‌عنوان نسخه‌های مستقل و پیشرفته‌تر موجودند. بنابراین cherry-pick یا overwrite از Main انجام نشد. همسازی محتوایی این پنج commit **تأیید شد**، اما همسازی ancestry هنوز انجام نشده و Compare همچنان `behind_by=5` را نشان می‌دهد. ادغام گرافی Main به Integration بدون حل آگاهانهٔ add/add و اختلاف نسخه‌های چهار workflow مجاز نیست.
- PR #340 همچنان OPEN و DRAFT، `mergeable=false` است؛ 1,263 فایل و +167,472/-16,982 خط گزارش شده‌اند. تاریخچهٔ Review شامل یک `CHANGES_REQUESTED` مورخ 2026-12-19 و چند Review از نوع COMMENTED/DISMISSED است؛ هیچ APPROVED معتبر و مستقل برای Head جاری در شواهد بررسی‌شده وجود ندارد. Reviewهای تاریخی علاوه بر وسعت غیرعادی PR، Preview acceptance هم‌شاخه/هم‌SHA، گیت‌های archive/backup/restore و ریسک تغییرات payment/Store/auth/database را از موانع ادغام دانسته‌اند. PR #340 برای Merge به Main **HOLD** باقی می‌ماند.
- PR #763 همچنان OPEN، مقصد Main، و `mergeable=true` است؛ Head branch برابر `ops/expose-app-preview-migration-gate-v2-2026-12-22` و Head SHA برابر `368399720eeed67a5a2112afd63cd750e7b0af3c` است. CI run شمارهٔ `51275158740` روی همین SHA با نتیجهٔ SUCCESS ثبت شده و آخرین Review ثبت‌شده APPROVED در 2026-12-25 است؛ با این حال binding دقیق Review به Head جاری در این بررسی مستقلاً اثبات نشد. PR شامل شش فایل و +5,272/-20 خط است.
- مانع محتوایی PR #763: فایل OPS-001 داخل PR هنوز نسخهٔ 3.46 و 4,264 خط است، درحالی‌که Canonical Integration پیش از این ثبت 3.64 و 4,624 خط داشت. سه workflow موجود در PR نیز نسخه‌های قدیمی‌تر از Integration هستند: App Preview backup (387 خط در PR در برابر 462 خط Integration)، Migration Gate v2 (228 در برابر 229)، و canonical preview deploy (نسخهٔ PR هنوز باید با Integration تطبیق داده شود). بنابراین PR #763 با وجود CI موفق و آخرین Review APPROVED، هنوز از نظر محتوا برای ادغام به Main آماده نیست و باید با نسخه‌های canonical هم‌تراز و سپس CI و Review جدید اخذ شود.
- روی Head جاری Integration پیش از این ثبت، CI run `51850155473` و OpenNext runtime proof `51850155409` هر دو COMPLETED/SUCCESS بودند. CI شامل هفت job اصلی SUCCESS بود؛ دو job دستی `Preview read-only paired migration diagnostics` و `Legacy archive inventory (read-only)` همچنان SKIPPED هستند و PASS محسوب نمی‌شوند. دو run قدیمی‌تر پس از merge PR #774 با شناسه‌های `51850130181` و `51850130150` لغو شده بودند؛ runهای جدیدتر موفق روی Head جاری جایگزین شواهد آن‌ها هستند.
- هیچ تغییری روی Main، Production، Preview، Cloudflare Worker، دیتابیس، migration، seed، secret یا deployment انجام نشد. هیچ PR ادغام یا force-push نشد. تنها اقدام نوشتنی این بخش، به‌روزرسانی همین سند Canonical روی Integration است.
- گام بعدی: PR #763 باید در شاخهٔ خودش با نسخهٔ فعلی canonical workflows و OPS-001 هم‌تراز شود؛ سپس CI و Review تازه لازم است. PR #340 تا زمان ارائهٔ Preview acceptance دقیق روی SHA جاری، تکمیل archive/restore gates و review مستقل جامع همچنان Draft/HOLD می‌ماند. همسازی ancestry Main/Integration باید در یک PR مستقل و پس از حل تعارض‌های چهار workflow انجام شود؛ Main و Production دست‌نخورده باقی می‌مانند.

**مرز عملیات بخش 16.78:** پنج commit عقب‌ماندهٔ Main و چهار فایل متناظر آن با Integration مقایسه شدند؛ نسخه‌های Integration موجود و متفاوت/گسترش‌یافته‌اند، بنابراین هیچ cherry-pick یا overwrite انجام نشد. PR #340 و #763، Reviewها و workflow runs بررسی شدند. فقط سند OPS-001 در شاخهٔ Integration به‌روزرسانی شد؛ هیچ تغییر محیطی یا انتشار انجام نشد.


### 16.79 — هم‌ترازی PR #763 با Canonical Integration و وضعیت CI — 2026-12-26 (version 3.66)

- پس از ممیزی §16.78، شاخهٔ PR #763 با شاخهٔ Canonical Integration فایل‌به‌فایل مقایسه شد. دو فایل `.github/workflows/app-preview-backup.yml` و `.github/workflows/app-preview-migration-gate-v2.yml` قدیمی بودند؛ هر دو با نسخهٔ دقیق Integration جایگزین شدند. فایل OPS-001 نیز از نسخهٔ 3.46 به نسخهٔ canonical منتقل شد.
- سه فایل دیگر از قبل byte-identical بودند و بدون بازنویسی باقی ماندند: `.github/workflows/heavix-canonical-preview-deploy.yml`، `scripts/ops/run-app-preview-migration-gate.sh` و `tests/contract/app-preview-migration-gate-v2-workflow.test.ts`.
- سپس شش فایل PR #763 مجدداً از هر دو شاخه fetch و byte-for-byte مقایسه شدند؛ هر شش مورد یکسان‌اند. Blobهای نهایی مشترک شامل backup workflow `1a97b282206cafdddd8ae475441312bb1b95282f`، migration gate `23eca01d1bcacb6993304bb7d7b6d5c29e643241`، deploy workflow `aad98895a7b9f3ad6038486080bab62dc7fe480d`، runner `841dc046724908766a1de51b36c9973bce5bc26b`، contract test `7c5e6a6783985e87480179716c539f3ac3f51577` و OPS-001 `075d6bb2257edda52407137ae628257853e5a4ed` است.
- سه commit هم‌ترازی روی branch PR #763 ایجاد شد؛ آخرین Head SHA برابر `26fd2a042860d5978a3120639c31b6ee0b8feade` است. متن PR نیز با توضیح نسخهٔ 3.65 و الزام Review/CI تازه به‌روزرسانی شد. PR همچنان OPEN و NOT MERGED است.
- بلافاصله پس از هم‌ترازی، GitHub برای همین Head هیچ workflow run، check-run یا status ثبت نکرد: commit status برابر PENDING با `total_count=0` و check-runs برابر صفر است. PR در بررسی مجدد هنوز `mergeable=false` گزارش شد. بنابراین CI موفق قبلی `51275158740` روی Head قدیمی `368399720eeed67a5a2112afd63cd750e7b0af3c` به Head جدید قابل تعمیم نیست؛ approval قبلی نیز پس از تغییر Head stale تلقی می‌شود. هیچ merge انجام نشود تا CI و Review جدید روی Head نهایی ثبت شوند.
- آخرین CI روی Integration پیش از commit مستندسازی §16.78، روی Head `cacf5b2361369333ebeb5e34eb2d000ac946cb5c` اجرا شده بود: run `51850155473` با هفت job اصلی SUCCESS و دو job دستی SKIPPED؛ OpenNext run `51850155409` نیز SUCCESS. commit مستندسازی پس از آن باید به‌عنوان تغییر docs-only جداگانه شناخته شود؛ CI موفق والد، check موفق روی commit جدید را ثابت نمی‌کند.
- هیچ تغییری روی Main، Production، Preview، Worker، دیتابیس، migration، seed، secret یا deployment انجام نشد. PR #763 صرفاً از نظر محتوا با Integration هم‌تراز شد و برای CI/Review تازه باز ماند.

**مرز عملیات بخش 16.79:** فقط دو workflow و سند OPS-001 روی branch PR #763 به‌روزرسانی شدند؛ سه فایل دیگر از قبل برابر بودند. شش فایل در پایان byte-identical تأیید شدند. هیچ PR ادغام نشد و هیچ محیط یا دیتابیسی تغییر نکرد.


### 16.80 — وضعیت اجرایی پس از هم‌ترازی PR #763 و CI جاری — 2026-12-26 (version 3.67)

- آخرین Canonical Integration Head پیش از این ثبت `1540a74e2927330fe17e9211909eab8d3be0f1ee` بود. پس از ثبت §16.78/§16.79، GitHub دو Workflow جدید را روی همین Head آغاز کرد: CI run `51920793978` و OpenNext runtime proof run `51920793976`.
- در آخرین خواندن jobها، CI هنوز در حال اجرا بود: `tls-proof`، `Workerd runtime smoke (no database)`، `verify`، `phase-tests` و `Cloudflare compatibility (report-only)` در حال اجرا؛ `docker-build-proof` و `audit-transaction` در صف بودند. دو gate دستی Preview read-only paired diagnostics و Legacy archive inventory همچنان SKIPPED بودند. OpenNext real-route smoke نیز IN_PROGRESS بود. بنابراین هیچ‌یک از این دو run هنوز PASS نهایی تلقی نمی‌شوند.
- در PR #763، پس از sync سه فایل و توضیحات PR، سند OPS-001 از نسخهٔ 3.65 به 3.66 همگام شد. Head مشاهده‌شده در آن لحظه `8c2ad6b3c702d7a8697c285cc733b91dbde606f1` بود؛ برای همین Head هیچ run/check/status وجود نداشت. PR همچنان OPEN، NOT MERGED و `mergeable=false` بود. با همگام‌سازی همین سند به نسخهٔ 3.67، Head PR دوباره تغییر می‌کند و لازم است SHA نهایی و CI آن مجدداً بررسی شود؛ هیچ Review قبلی پس از این تغییرات معتبر فرض نمی‌شود.
- وضعیت محتوایی شش فایل PR #763 در پایان بررسی قبلی byte-identical با Integration نسخهٔ 3.65/3.66 تأیید شده بود؛ دو workflow و سند OPS-001 به‌روزرسانی شدند و سه فایل دیگر از قبل برابر بودند. نسخهٔ نهایی OPS-001 باید پس از این ثبت نیز در PR mirror شود تا سند دو شاخه دوباره برابر بماند.
- PR #340 همچنان OPEN/DRAFT و غیرقابل‌ادغام است؛ 1,263 فایل و +167,472/-16,982 خط. پنج commit Main از نظر محتوای چهار workflow در Integration حاضرند، اما ancestry هنوز diverged و پنج commit عقب است. هیچ Merge، cherry-pick، rebase، force-push یا تغییر Main انجام نشده است.
- اقدام بعدی صرفاً مشاهدهٔ پایان دو run جاری Integration و ثبت نتیجهٔ exact-head است؛ سپس اجرای/دریافت CI و Review جدید برای PR #763. PR #340 تا زمان تکمیل Preview acceptance و gateهای archive/restore و Review مستقل در HOLD باقی می‌ماند.
- هیچ Main، Production، Preview، Worker، دیتابیس، migration، seed، secret یا deployment تغییر نکرد.

**مرز عملیات بخش 16.80:** فقط وضعیت workflowها و PRها read-only بررسی شد و این ثبت سندی روی Integration انجام شد؛ هیچ تغییر محیطی یا انتشار صورت نگرفت.



### 16.81 — تکمیل CI و تأیید مستقل PR #775؛ الزام بازاعتبارسنجی پس از همگام‌سازی سند — 2026-12-26 (version 3.68)

- PR #763 به‌عنوان مسیر قدیمی و superseded باقی می‌ماند؛ PR #775 مسیر جایگزین Main-based است. PR #763 ادغام نشده و نباید merge شود.
- PR #775 با عنوان «Add protected App Preview backup and migration gate (clean Main base)» در شاخهٔ `ops/app-preview-migration-gate-v2-main-clean-2026-12-26` و مقصد `main` ایجاد شده است. Base SHA برابر `f5cf6ecb70913f3216429a6801179e72d7e43314` و Head SHA زمان بررسی برابر `b568c7e2549e797826c890f6881fe3ec13ae73aa` است. Compare قبلی Main → PR branch وضعیت `ahead_by=6`، `behind_by=0`، `status=ahead` و merge-base برابر Base SHA را نشان داد.
- Scope PR #775 شش فایل مشخص است: سه workflow مربوط به App Preview backup، migration gate و canonical preview deploy؛ اسکریپت `scripts/ops/run-app-preview-migration-gate.sh`؛ contract test متناظر؛ و همین سند OPS-001. شش فایل در branch PR و Canonical Integration در زمان ایجاد PR byte-for-byte یکسان تأیید شدند. تغییرات PR محدود به همین شش فایل است؛ هیچ کد محصول یا فایل دیگری افزوده نشده است.
- CI روی exact Head `b568c7e2549e797826c890f6881fe3ec13ae73aa` با Run ID `51922088262` اکنون COMPLETED/SUCCESS است. شش Job اجرایی موفق شدند: `audit-transaction`، `phase-tests`، `verify`، `docker-build-proof`، `Cloudflare compatibility (report-only)` و `tls-proof`. Job `Legacy archive inventory (read-only)` با وضعیت SKIPPED باقی ماند؛ این gate PASS محسوب نمی‌شود و باید جداگانه تعیین تکلیف شود. این نتیجه فقط به همان Head مربوط است.
- Review مستقل PR #775 با وضعیت APPROVED توسط حساب `dellk00k` در زمان `2026-12-26T08:37:05Z` ثبت شده است. PR در آخرین fetch باز، ادغام‌نشده، `draft=false` و `mergeable=true` بود. تأیید فوق به Head ثبت‌شده مربوط است و پس از هر تغییر Head باید مجدداً بررسی شود.
- هم‌زمان، Integration CI run `51920867626` با هفت Job اصلی SUCCESS و Integration OpenNext run `51920867610` با نتیجهٔ SUCCESS ثبت شدند؛ دو gate دستی `Preview read-only paired diagnostics` و `Legacy archive inventory` در اجرای Integration نیز SKIPPED بودند و PASS تلقی نمی‌شوند. این نتایج Integration جایگزین CI دقیق PR #775 نیستند.
- PR #340 همچنان مسیر بزرگ و پرریسک همسان‌سازی Main/Integration است و HOLD باقی می‌ماند: آخرین snapshot ثبت‌شده 1,263 فایل، 2 unresolved review threads و ancestry واگرا با Integration حدود 2,582 commit جلو و 5 commit عقب بود. PR #340 با PR #775 یکی نیست و این بخش مجوزی برای ادغام آن ایجاد نمی‌کند.
- برای حفظ سند Canonical، این نسخهٔ 3.68 باید پس از ثبت روی شاخهٔ Integration به شاخهٔ PR #775 mirror شود. این تغییر فایل، Head PR #775 را عوض می‌کند؛ بنابراین CI run `51922088262` و approval ثبت‌شده دیگر برای Head جدید کافی نیستند. پس از mirror باید exact Head، diff شش‌فایلی، CI کامل و تأیید مستقل تازه دوباره بررسی شوند. تا آن زمان PR #775 ادغام نمی‌شود.
- هیچ merge، push به Main، Production/Preview deploy، Worker deployment، DB operation، migration، seed، secret change یا resource change انجام نشده است. PR #775 فقط برای پذیرش احتمالی به Main آماده‌سازی شده؛ هیچ اجرای workflow دارای اثر محیطی dispatch نشده است.

**مرز عملیات بخش 16.81:** وضعیت CI، Review، PR #775 و PRهای مرتبط به‌صورت read-only بررسی شد و فقط همین سند Canonical در شاخهٔ Integration به‌روزرسانی می‌شود. هیچ تغییر Main/Production/Preview/Worker/DB یا انتشار انجام نشده است.

### 16.82 — ادغام کنترل‌شدهٔ PR #775 در Main و بازبینی واگرایی Integration — 2026-12-26 (version 3.69)

- پس از دریافت مجوز صریح مالک برای همسان‌سازی کد با Main (بدون مجوز Deploy، Migration زنده یا تغییر Secret)، PR #775 با Head دقیق `bda0027186b75a8fa53506ed9a50dacc20655654` بررسی و با روش squash ادغام شد. نتیجهٔ GitHub: `merged=true`؛ Merge Commit برابر `8b98d5c014288304134fb600ff2e43383dfeca16` و Main اکنون روی همین SHA است.
- دامنهٔ واقعی PR در زمان ادغام ۷ فایل بود، نه ۶ فایل ذکرشده در توضیح قدیمی PR؛ فایل هفتم `.github/workflows/ci.yml` بود که اصلاحات Docker/Caddy connectivity و paired-backup proof را در CI اعمال می‌کند. بنابراین ادغام دقیقاً با همین دامنهٔ ۷ فایلی ثبت می‌شود و متن قدیمی «شش فایل» نباید به‌عنوان توصیف کامل diff استفاده شود.
- CI روی exact Head ادغام‌شده با Run ID `51925059506` برابر COMPLETED/SUCCESS بود: شش Job اجرایی `docker-build-proof`، `tls-proof`، `audit-transaction`، `phase-tests`، `Cloudflare compatibility (report-only)` و `verify` موفق شدند. `Legacy archive inventory (read-only)` همچنان SKIPPED بود و PASS محسوب نمی‌شود.
- Review مستقل تازه توسط `dellk00k` با وضعیت APPROVED در `2026-12-26T09:12:29Z` ثبت شده بود. Review قدیمی‌تر DISMISSED بود و مبنای ادغام قرار نگرفت.
- پس از ادغام، compare زندهٔ Main با Canonical Integration همچنان `diverged` است: Integration برابر 2,583 commit جلو و 6 commit عقب است؛ merge-base برابر `6defbf3beaadce2fce89148a3c97b31dbe554c0a`. این اختلاف با PR #775 حل نشده است. هیچ merge/rebase/cherry-pick/force-push روی Integration یا Main برای حل ancestry انجام نشد.
- هیچ Workflow عملیاتی dispatch نشد؛ هیچ Preview/Production deployment، Worker تغییر، DB connection/write، migration، seed، secret rotation یا resource mutation انجام نشد. ادغام فقط تغییرات کد و gateهای محافظت‌شده را به Main رساند.
- گام بعدی: شش commit عقب‌ماندهٔ Main باید به‌صورت commit/file-level بازبینی شوند؛ سپس اختلاف‌های محتوایی Integration و Main و scope بزرگ PR #340 با ماتریس دقیق فایل‌ها طبقه‌بندی شوند. تا رفع تعارض‌ها و گذراندن گیت‌های §6، ادغام گستردهٔ Integration به Main ممنوع است.

**مرز عملیات بخش 16.82:** PR #775 با CI موفق روی Head دقیق و Review مستقل تازه squash-merge شد؛ تنها شاخهٔ Main با Merge Commit فوق تغییر کرد. وضعیت Integration صرفاً مقایسه شد؛ هیچ تغییر محیطی یا انتشار صورت نگرفت.

### 16.83 — ادغام PR #776 و اتصال ancestry شاخهٔ Main به Canonical Integration بدون تغییر درخت فایل‌ها — 2026-12-26 (version 3.70)

- PR #776 با عنوان `Fix Integration Docker backup proof port allocation`، تنها با تغییر `.github/workflows/ci.yml`، پس از CI موفق روی exact Head `8e818e9a7ca02d6b3132562793bd64f5ed4747cb` و Review مستقل `APPROVED` توسط `dellk00k` در `2026-12-26T09:24:58Z` squash-merge شد. Merge commit در Canonical Integration برابر `fe9b48798fe0f1b0fa01503bc4ddd31c3def8844` است. CI Run `51926891735`: هفت Job اجرایی SUCCESS؛ دو Job دستی `Legacy archive inventory` و `Preview read-only paired migration diagnostics` SKIPPED باقی ماندند و PASS نیستند.
- اختلاف فایل‌های Main-ahead در compare نه فایل بود. پنج فایل از نه فایل byte-for-byte یکسان بودند: `app-preview-backup.yml`، `app-preview-migration-gate-v2.yml`، `heavix-canonical-preview-deploy.yml`، `run-app-preview-migration-gate.sh` و contract test. چهار فایل اختلاف blob داشتند: `app-preview-backup-download.yml`، `heavix-integration-preview.yml`، OPS-001 و `ci.yml`. برای سه فایل اول، تمام خطوط غیرخالی Main در نسخهٔ Integration موجود بود؛ Integration نسخه‌های توسعه‌یافته/به‌روزتر را نگه می‌دارد. در `ci.yml` نیز تفاوت‌ها به‌صورت موردی بررسی شدند: Integration از PostgreSQL mirror، seedهای دارای guard مخصوص test/preview، artifact actions جدیدتر، browser smoke اضافه و Docker/Caddy paired-backup proof اصلاح‌شده استفاده می‌کند. Main-only artifact uploadها در Integration با artifact uploadهای نسخهٔ جدیدتر پوشش داده شده‌اند. تست Store/Outbox در هر دو موجود است. تست E5 دارای `describe.skipIf(!RUN_TESTS)` است و در Main نیز متغیر `HEAVIX_RUN_E5_REAL_DB_TESTS` در job مربوطه فعال نشده؛ نسخهٔ Integration آن را از glob عمومی exclude می‌کند تا test غیرفعال به‌عنوان suite اجرایی تلقی نشود. هیچ محتوای Main به‌صورت overwrite روی Integration کپی نشد.
- پس از بررسی محتوایی، یک merge commit دووالدی برای ثبت ancestry ساخته شد: `34e57a117103010957059051055a76516134cddd` با والد اول Integration قبلی `fe9b48798fe0f1b0fa01503bc4ddd31c3def8844` و والد دوم Main `8b98d5c014288304134fb600ff2e43383dfeca16`. Tree SHA این commit برابر `db78fb0eacd79565b4005b9a26a1ed6b2cf4cc49` و دقیقاً همان tree Integration قبل از اتصال ancestry است؛ فقط ancestry ثبت شد و هیچ فایل یا محتوای Integration تغییر نکرد.
- GitHub compare پس از ثبت ancestry: وضعیت `ahead`، Integration برابر 2,586 commit جلو و صفر commit عقب؛ merge-base اکنون دقیقاً Main HEAD یعنی `8b98d5c014288304134fb600ff2e43383dfeca16` است. PR #340 روی همین Integration Head باز و Draft است و GitHub آن را mergeable گزارش می‌کند؛ mergeability فنی به معنی پذیرش گیت‌های انتشار نیست.
- Push جدید Integration دو اجرای تازه ایجاد کرد: CI Run `51928225475` و OpenNext runtime proof Run `51928225542`؛ هر دو هنگام ثبت این بخش PENDING هستند و باید روی exact merge commit نهایی شوند.
- گیت‌های انتشار Integration→Main همچنان کامل نیستند. آخرین شواهد Canonical از Preview نشان می‌دهد Store schema/ledger قبلاً PASS شده، اما App Preview schema در برابر ledger با اختلاف FAIL/BLOCKED بوده؛ شش migration ledger discrepancy (سه مورد نیازمند disposition/ledger reconciliation و سه migration واقعاً pending) نیازمند بررسی مستقل‌اند. همچنین پذیرش critical journey مرورگر روی exact final SHA و backup واقعی App Preview همراه ciphertext read-back و offline restore attestation باید تازه و روی SHA نهایی تأیید شوند. اجرای CI این PR جایگزین این گیت‌ها نیست.
- بنابراین ancestry اتصال‌یافته است اما Integration به Main ادغام نشد. PR #340 همچنان HOLD می‌ماند تا CI و OpenNext روی exact merge SHA، Preview acceptance، paired backup/readback/restore، migration disposition، independent review و سایر گیت‌های §6 همگی اثبات شوند. این بخش مجوز Production deploy، Worker deployment، migration/seed زنده، secret change یا resource mutation صادر نمی‌کند.

**مرز عملیات بخش 16.83:** PR #776 در Canonical Integration ادغام شد و Main به‌عنوان والد دوم در یک merge commit با tree کاملاً یکسان با Integration ثبت شد. Main branch تغییر نکرد؛ هیچ Preview/Production deployment، DB write، migration، seed، backup عملیاتی یا secret change انجام نشد.


### 16.84 — پایان کنترل Workflowها روی Integration نهایی و تعیین مانع‌های باقی‌ماندهٔ پذیرش — 2026-12-26 (version 3.71)

- بازبینی از روی Canonical Integration Head دقیق `df833b247c7b925d6bdc6a0e1c4a4f53c13aa51e` انجام شد. CI مربوط به PR #340 با Run ID `51928274017` برابر COMPLETED/SUCCESS است: هفت Job اجرایی `docker-build-proof`، `tls-proof`، `verify`، `audit-transaction`، `Cloudflare compatibility (report-only)`، `phase-tests` و `Workerd runtime smoke (no database)` همگی SUCCESS شدند. دو Job `Preview read-only paired migration diagnostics` و `Legacy archive inventory (read-only)` در همین CI به‌صورت SKIPPED ثبت شدند؛ این دو skip را PASS تلقی نمی‌کنیم.
- OpenNext real-route smoke روی همین Integration SHA با Run ID `51928273978` برابر COMPLETED/SUCCESS است؛ Build Worker، اجرای مسیر واقعی App Router، بارگذاری adapter در Workerd بدون DB credential و audit باندل انجام شد. این اثبات صریحاً بدون DB credential است و جایگزین Preview deployment یا browser acceptance زنده نیست.
- Legacy archive provenance inventory با Run ID `51928273991` برابر COMPLETED/SUCCESS است؛ checkout مخزن هدف و منبع میراثی انجام شد و inventory مسیر/hash تولید و artifact شد، بدون extraction یا اجرای محتوای آرشیو.
- Workflow `Backblaze B2 Archive` با Run ID `51928274012` در بخش static موفق بود: YAML/Bash، رمزنگاری/رمزگشایی Age، tamper rejection و checksum/read-back synthetic test موفق شدند. دو Job عملیاتی `Require Preview identity, archive readiness, and encryption implementation` و `Verify and archive databases and Git history` SKIPPED ماندند. در workflow، متغیر `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` صریحاً gate را fail-closed می‌کند؛ بنابراین هیچ paired DB/Git archive عملیاتی، read-back واقعی یا restore از این Run اثبات نشده و این گیت نباید با تغییر متغیر یا دورزدن guard سبز اعلام شود.
- Compare زندهٔ Main → Integration اکنون `ahead_by=2587` و `behind_by=0` است؛ merge-base دقیقاً Main HEAD برابر `8b98d5c014288304134fb600ff2e43383dfeca16` است. اتصال ancestry کامل است و Main هیچ commit عقب‌افتاده‌ای نسبت به Integration ندارد. این وضعیت فقط graph را اثبات می‌کند، نه پذیرش محصول یا مجوز merge.
- PR #340 هنوز OPEN، DRAFT و ادغام‌نشده است؛ GitHub مقدار `mergeable=true` را گزارش می‌کند، اما این فقط mergeability فنی است. PR در snapshot جاری 1,259 فایل تغییرکرده دارد. دو review thread قدیمی هر دو RESOLVED و OUTDATED هستند؛ اما review مستقل تازه و APPROVED برای Head فعلی ثبت نشده و reviewهای قبلیِ دیده‌شده شامل CHANGES_REQUESTED/COMMENTED/DISMISSED بوده‌اند. Reviewer مستقل `dellk00k` همچنان درخواست شده است.
- گیت Preview هنوز BLOCKED/NOT RUN روی exact SHA است: هیچ Run موفق از `heavix-integration-preview.yml` یا `heavix-canonical-preview-deploy.yml` روی `df833b247c7b925d6bdc6a0e1c4a4f53c13aa51e` در فهرست workflowهای این commit وجود ندارد. OpenNext و Workerd بدون DB، جایگزین deploy به Worker `heavix-preview` و سناریوهای حیاتی مرورگر نیستند. در پیکربندی PR نیز Workers Builds/Previews غیرفعال گزارش شده‌اند و تغییر اتصال یا فعال‌سازی خودکار آن‌ها بدون تأیید مجزای مالک مجاز نیست.
- گیت migration همچنان BLOCKED: آخرین ثبت معتبر سند از اختلاف App Preview schema/ledger و شش مورد discrepancy (سه مورد نیازمند disposition/reconciliation و سه migration واقعاً pending) خبر می‌دهد. CI جاری، diagnostics خواندنی جفت App/Store Preview را اجرا نکرده است. هیچ migration یا seed روی Preview/Production اجرا نشده و از این ثبت نیز مجوزی برای آن صادر نمی‌شود.
- Backup اختصاصی App Preview روی exact SHA جاری نیز هنوز اثبات نشده است. Run تاریخی `51778221055` و Restore آفلاین آن متعلق به Source SHA قدیمی `91d83e7dce0f67c1b753c2165cd7e39e27286ff1` است و نمی‌تواند به‌جای backup/restore تازهٔ متصل به SHA جاری استفاده شود. Workflow `app-preview-backup.yml` یک مسیر مستقل و protected دارد؛ workflow_dispatch آن در این نوبت اجرا نشده است.
- تصمیم: **PR #340 = HOLD / NOT READY FOR MAIN**. گیت‌های باقیمانده: (1) diagnostics read-only exact-SHA برای App/Store و disposition هر شش discrepancy، (2) Preview deploy exact-SHA و پذیرش مرورگر مسیرهای حیاتی، (3) backup واقعی App Preview با B2 ciphertext read-back و offline restore attestation متصل به همان SHA، (4) بستن معماری دسترسی کم‌اختیار برای B2 archive یا disposition رسمی و امن آن، و (5) review مستقل تازه روی Head نهایی. پس از هر تغییر Head، CI و این شواهد باید دوباره روی همان SHA معتبر شوند.
- مرز عملیات این بخش: فقط GitHub workflowها، Jobها، PR، Reviewها، threadها، compare و سند Canonical خوانده شدند/ثبت شدند. هیچ Preview یا Production deployment، DB connection/write، migration، seed، B2 upload عملیاتی، تغییر Secret، Cloudflare setting، Main ref یا resource mutation انجام نشد.

**مرز عملیات بخش 16.84:** CI/OpenNext/Legacy inventory به‌صورت موفق و exact-commit ثبت شدند؛ static B2 checks موفق ولی دو Job عملیاتی SKIPPED باقی ماندند. Main ancestor Integration است، اما گیت‌های Preview، migration، backup/restore و independent review هنوز بازند؛ PR #340 ادغام نشد.

### 16.85 — تأیید exact-head PR #340، بستن PRهای جانبی و اصلاح مرز Backup/Restore — 2026-12-26 (version 3.72)

#### 16.85.1 — وضعیت قطعی شاخه‌ها و PR #340
- PR #340 همچنان مسیر واحد Integration → Main است: OPEN / DRAFT / NOT MERGED؛ Base=main با SHA `8b98d5c014288304134fb600ff2e43383dfeca16` و Head=`integration/preview-readiness-workerd-2026-11-15` با SHA دقیق `dfd6be70fd616b1fa1cb144283149359cd667ba6`.
- GitHub PR metadata مقدار `mergeable=true` را گزارش می‌کند؛ این فقط قابلیت فنی merge است. PR دارای 1,259 فایل تغییرکرده (+161,167 / -16,966) است و به‌دلیل دامنهٔ وسیع، پذیرش Preview و release gateها همچنان الزامی‌اند.
- Compare زندهٔ Main → Integration: `ahead_by=2588`، `behind_by=0`، `status=ahead` و merge-base دقیقاً Main HEAD=`8b98d5c014288304134fb600ff2e43383dfeca16`. اتصال ancestry برقرار است؛ هیچ commit عقب‌افتادهٔ Main وجود ندارد.
- Review مستقل PR #340 اکنون روی همین Head دقیق ثبت شده است: **APPROVED** توسط `dellk00k` در `2026-12-26T11:52:13Z`. این Review به SHA فوق متصل است؛ هر تغییر بعدی Head نیازمند بازاعتبارسنجی CI و Review است.
- دو inline review thread قدیمی در `.github/workflows/app-preview-product-model-attributes-migration.yml` هر دو `RESOLVED` و `OUTDATED` هستند. بنابراین وضعیت قبلی «دو thread باز» دیگر معتبر نیست و نباید تکرار شود.
- CI دقیق PR Head با Run `51942067706` برابر COMPLETED / SUCCESS است: هفت Job اجرایی `verify`، `phase-tests`، `audit-transaction`، `docker-build-proof`، `Cloudflare compatibility (report-only)`، `tls-proof` و `Workerd runtime smoke (no database)` موفق شدند. دو Job `Preview read-only paired migration diagnostics` و `Legacy archive inventory (read-only)` در همین Run SKIPPED هستند و PASS محسوب نمی‌شوند.
- OpenNext real-route smoke روی همان PR Head با Run `51942068059` برابر COMPLETED / SUCCESS است؛ این اثبات Runtime بدون DB credentials است و جایگزین Preview deployment و browser acceptance نیست.
- Legacy archive provenance inventory با Run `51942068060` برابر COMPLETED / SUCCESS است؛ inventory مسیر/hash روی آرشیو انجام شد، بدون اجرای محتوای آرشیو.
- B2 Archive workflow با Run `51942067702`: Job بررسی YAML/Bash و تست‌های ایستای رمزنگاری/تمامیت موفق؛ دو Job عملیاتی `Require Preview identity, archive readiness, and encryption implementation` و `Verify and archive databases and Git history` به‌علت guard محافظ fail-closed برابر SKIPPED هستند. این workflow مستقل از Backup اختصاصی App Preview در Run `51778221055` است و نباید این دو را با هم اشتباه گرفت.
- نتیجهٔ CI/Review روی exact Head: **PASS برای CI اصلی و Review مستقل**؛ Preview acceptance، diagnostics زندهٔ App/Store، و release gateهای عملیاتی هنوز جداگانه بازند.

#### 16.85.2 — تعیین تکلیف قطعی PRهای جانبی
- PR #775 با Merge Commit=`8b98d5c014288304134fb600ff2e43383dfeca16` در Main ادغام شده است. این PR جانشین تمیز و مستقیم PR #763 بود و فایل‌های protected App Preview backup / migration gate را به Main منتقل کرده است.
- PR #763 پس از ثبت کامنت توضیحی در GitHub، در `2026-12-26T11:56:28Z` با وضعیت **CLOSED / NOT MERGED / SUPERSEDED BY #775** بسته شد. هیچ commit آن جداگانه ادغام نمی‌شود.
- محتوای مستنداتی PR #768 شامل checkpointهای 16.62 و 16.63 (نسخهٔ 3.52) از قبل در سند Canonical Integration موجود است؛ این محتوا در نسخهٔ جاری 3.71 و بخش‌های بعدی تا 16.84 حفظ و به‌روزرسانی شده بود. PR #768 با کامنت توضیحی در `2026-12-26T11:56:31Z` با وضعیت **CLOSED / NOT MERGED / SUPERSEDED BY CANONICAL OPS-001 v3.71+** بسته شد. هیچ محتوای یکتای تأییدنشده از شاخهٔ قدیمی روی Canonical overwrite نشد.
- پس از این دو اقدام، تنها PR بازِ موردنظر برای همسان‌سازی Main، PR #340 است؛ PR #763 و #768 نباید بازگشایی یا ادغام شوند مگر با تصمیم معماری/مستندسازی تازه و دلیل مشخص.

#### 16.85.3 — اصلاح صریح وضعیت Backup و Restore
- Backup رمز‌شدهٔ App Preview، B2 ciphertext read-back و صحت‌سنجی Manifest/Provenance در Run `51778221055` روی Source SHA=`91d83e7dce0f67c1b753c2165cd7e39e27286ff1` انجام شده است؛ Restore آفلاین روی PostgreSQL `17.10` disposable با نام `heavix_restore_51778221055`، اعتبارسنجی داده/روابط/شاخص‌ها/sequenceها/ledger و امضای محلی Minisign در §16.74 با `RESTORE_EXIT=0` تکمیل شده است.
- بنابراین **Backup/B2 read-back و Offline Restore تاریخی COMPLETE هستند**؛ تکرار آن‌ها به‌عنوان کار عمومی باقی‌مانده ممنوع است. این نتیجه نباید در گزارش‌های بعدی به‌صورت «Restore هنوز انجام نشده» یا «Backup قبلی بی‌اعتبار است» بازگو شود.
- یک شرط محدود و مستقل باقی می‌ماند: اگر بعداً قرار باشد Migration Gate روی Source SHA جدید اجرا شود، Workflow تک‌Migration v2 به‌طور مشخص Backup تازهٔ متصل به همان SHA (حداکثر 6 ساعت)، B2 read-back و Restore Attestation امضاشده/قابل‌دریافت از B2 را به‌عنوان precondition همان عملیات Migration مطالبه می‌کند. این شرط فقط برای اجرای Migration Gate روی SHA جدید است؛ **پیش‌نیاز عمومی Preview deploy یا browser test نیست**.
- Attestation Restore تاریخی به‌صورت محلی امضا شده و در §16.74 ثبت شده؛ همان بخش می‌گوید فایل Attestation در B2 بارگذاری نشده است. بنابراین برای اجرای Migration Gate جدید، وجود attestation در B2 باید جداگانه احراز شود؛ اما این موضوع دلیل تکرار Restore آفلاین قبلی نیست.
- هیچ Migration، `migrate resolve`، Seed، DDL/DML یا عملیات Store/Production در این checkpoint اجرا نشده و از آن مجوزی صادر نمی‌شود.

#### 16.85.4 — Preview دقیق PR #340 و مرز اقدام بعدی
- Workflow مرجع استقرار Preview، `.github/workflows/heavix-canonical-preview-deploy.yml` است و فقط با `workflow_dispatch` اجرا می‌شود. ورودی آن `pr_number=340` است؛ Workflow شاخهٔ canonical Integration، PR باز با base=main، Head دقیق PR/Integration، base SHA برابر Main و ancestry بدون commit عقب‌افتاده را دوباره بررسی می‌کند.
- این Workflow به Environment محافظت‌شدهٔ `heavix-preview-deploy` نیاز دارد و وجود حداقل یک required reviewer را کنترل می‌کند. پس از تأیید Environment، ابتدا diagnostics جفت App/Store را با TLS و `default_transaction_read_only=on` اجرا می‌کند؛ سپس Worker Preview با نام `heavix-preview` را Build/Deploy می‌کند، Health هر دو DB را می‌سنجد و browser acceptance احرازشدهٔ Listing Wizard را اجرا می‌کند. هیچ Migration یا Seed در این Workflow تعریف نشده است.
- تا لحظهٔ ثبت این بخش، Run موفقی از این Workflow روی SHA=`dfd6be70fd616b1fa1cb144283149359cd667ba6` وجود ندارد؛ بنابراین URL هدف `https://heavix-preview.heavixir.workers.dev` را نباید به‌عنوان Preview مستقرشده روی Head جاری معرفی کرد.
- Workflow `heavix-integration-preview.yml` مسیر جایگزین مناسبی برای این درخواست نیست: علاوه بر Deploy، توکن تشخیصی موقت را به‌صورت Worker Secret تنظیم و سپس حذف می‌کند. این مسیر برای این checkpoint dispatch نشد و هیچ Secret تغییر نکرد.
- Diagnostics read-only در CI اصلی PR #340 به‌صورت SKIPPED ثبت شده است. اختلاف شناخته‌شدهٔ App Preview schema/ledger و شش migration discrepancy همچنان باید در Run محافظت‌شدهٔ read-only به‌روز و روی مقصد دقیق بررسی شود؛ هیچ Ledger write یا migration برای عبور از آن مجاز نیست.
- اقدام عملیاتی بعدی فقط این است: Workflow دستی `HEAVIX Canonical Preview Worker Deploy` با `pr_number=340` روی شاخهٔ canonical Integration dispatch شود؛ Reviewer مجاز، درخواست Environment `heavix-preview-deploy` را بررسی و در صورت تأیید approve کند. اگر diagnostics drift را گزارش کند، Workflow باید fail-closed متوقف شود و نتیجه به‌عنوان BLOCKED ثبت گردد؛ هیچ guard، Secret، Migration یا Seed برای سبزکردن ظاهری دور زده نشود.
- لینک مستقیم Workflow برای اجرای دستی: https://github.com/HEAVIXIR/z-ai-2/actions/workflows/heavix-canonical-preview-deploy.yml

#### 16.85.5 — تصمیم انتشار
- PR #340 از نظر CI اصلی و Review مستقل exact-head آماده است، اما **هنوز برای Main merge-ready نیست**؛ چون Preview deploy و browser acceptance روی همان SHA اجرا نشده، paired Preview diagnostics تازه هنوز PASS نشده و اختلاف‌های App migration نیازمند disposition مستند هستند.
- پس از پذیرش Preview و تکمیل disposition مهاجرت‌ها بدون عملیات نوشتنیِ بدون مجوز، Acceptance Checkpoint نهایی تهیه می‌شود؛ سپس PR #340 به‌عنوان تنها مسیر Integration → Main برای merge بررسی می‌شود.
- پس از انتقال کد به Main، Preview مربوط به Main باید روی SHA نهایی Main جداگانه Build/Deploy و تست شود. این مرحله از Production deploy متمایز است.
- هیچ Production deploy، migration/seed زنده، تغییر Secret، تغییر Cloudflare Workers Builds settings یا resource mutation در این checkpoint انجام نشده است.

**مرز عملیات بخش 16.85:** PRهای #763 و #768 با دلیل و کامنت رسمی بسته شدند؛ PR #340، Reviewها، CI، workflowها و compare به‌صورت read-only بررسی شدند؛ سند Canonical به نسخهٔ 3.72 ارتقا یافت. هیچ Preview deploy/dispatch، Environment approval، DB write، Migration، Seed، Secret change، Main ref change یا Production operation انجام نشد.


### 16.86 — پیش‌فرض ورودی PR #340 برای Canonical Preview Dispatch — 2026-12-26 (version 3.73)

- درخواست مالک این بود که ورودی اجباری `pr_number` در فرم اجرای دستی Workflow از قبل پر شده باشد؛ مقدار صحیح برای مسیر انتشار جاری **340** است.
- در فایل `.github/workflows/heavix-canonical-preview-deploy.yml` فقط ورودی dispatch تغییر کرد: `default: 340` به بخش `on.workflow_dispatch.inputs.pr_number` اضافه شد. نوع ورودی همچنان `number` و `required: true` باقی ماند؛ توضیح ورودی نیز حفظ شد.
- Commit این تغییر روی شاخهٔ canonical Integration: `1dd100577ac59862944fe84f03c62d78ec0da13e`. Blob جدید Workflow: `32456fc604346956497904bc1912f6703b25bc09`.
- این تغییر فرم GitHub Actions را با PR شمارهٔ 340 از پیش پر می‌کند؛ کاربر هنگام بازکردن فرم اجرای دستی دیگر نیاز به تایپ PR number ندارد. شاخهٔ اجرا همچنان باید canonical Integration انتخاب شود.
- این تغییر به‌تنهایی Workflow را dispatch نمی‌کند و هیچ Deploy یا Environment approval را انجام نمی‌دهد. در ابزارهای GitHub متصل در این نشست، عملیات write برای `workflow_dispatch` موجود نیست؛ ابزار جایگزین مرورگر metered است و با سیاست صفرهزینهٔ پروژه استفاده نشد. بنابراین Run ID برای این تغییر وجود ندارد و Preview روی SHA جدید هنوز مستقر/تأیید نشده است.
- Workflow در زمان dispatch، PR باز شمارهٔ 340، base برابر Main، head برابر canonical Integration، SHA دقیق شاخه و ancestry را مجدداً بررسی می‌کند. پس از dispatch موفق، Environment محافظت‌شدهٔ `heavix-preview-deploy` همچنان نیازمند تأیید Reviewer مجاز است؛ diagnostics read-only باید PASS شود و سپس Deploy و browser acceptance انجام می‌شود.
- SHA جدید Integration پس از این commit باید از GitHub دوباره خوانده شود؛ CI و Reviewهای قبلی روی SHA قبلی به‌جای شواهد exact-head استفاده نشوند. هر تغییری که بعد از این سند commit شود نیز CI تازه ایجاد می‌کند.
- هیچ Secret، DB، Migration، Seed، Main ref یا Production resource در این اقدام تغییر نکرد.

**مرز عملیات بخش 16.86:** فقط ورودی Workflow با مقدار پیش‌فرض PR #340 به‌روزرسانی شد و این اقدام در سند Canonical ثبت گردید؛ dispatch و Preview deploy اجرا نشده‌اند.


### 16.87 — وضعیت پس از ادغام PR #340 و ممیزی Runtime مربوط به Preview — 2026-12-26 (version 3.74)

#### 16.87.1 — وضعیت شاخه‌های Canonical پس از Merge

- وضعیت زندهٔ GitHub تأیید کرد PR #340 با وضعیت CLOSED / MERGED در تاریخ `2026-12-26T12:43:21Z` ادغام شده است. Merge commit و Main HEAD برابر `ea0839e5148cb4e7e43a75b3c996197b90612546` است.
- پیش از همسازی، Integration روی `3c85a1aa90d4a3a721c39135ecab5ad559d4bcb7` قرار داشت و Compare زنده `ahead_by=0` و `behind_by=1` را نشان می‌داد. Integration با fast-forward غیر اجباری و expected SHA دقیق به Main منتقل شد؛ force-push انجام نشد.
- پس از fast-forward، Main و Integration هر دو روی `ea0839e5148cb4e7e43a75b3c996197b90612546` قرار گرفتند. این ثبت، وضعیت تاریخی «PR #340 هنوز OPEN/DRAFT است» در §§16.85–16.86 را برای وضعیت جاری supersede می‌کند؛ متن آن بخش‌ها به‌عنوان snapshot تاریخی حفظ می‌شود.
- CI روی Main merge commit با Run ID `51949478211` برابر COMPLETED / SUCCESS است. Jobهای اصلی موفق شدند، اما `Preview read-only paired migration diagnostics` و `Legacy archive inventory (read-only)` در همین Run برابر SKIPPED هستند و PASS محسوب نمی‌شوند. Run مستقل Legacy inventory با ID `51949478103` موفق است؛ این موضوع جایگزین diagnostics دیتابیس Preview نیست.
- هیچ Production deploy، migration، seed یا تغییر Production resource در همسازی شاخه‌ها انجام نشد.

#### 16.87.2 — وضعیت Worker مستقل `heavix-main-preview` و B2

- Worker مستقل `heavix-main-preview` در Account پروژه روی Version `0a3014db-57fe-4490-92a1-06c238969bf7` فعال است؛ Deployment ID برابر `a0641a49-ff87-4d48-b3c9-97de9d0e7b26`، سهم ترافیک Version برابر 100% و زمان Deployment برابر `2026-12-26T18:06:20.614Z` است.
- Annotation انتشار: `Deploy Preview with corrected B2 media Application Key`. کاربر Secretهای `B2_APPLICATION_KEY` و `B2_KEY_ID` را در Cloudflare ذخیره کرده است. مقدار Secretها encrypted است؛ در این بررسی خوانده، چاپ یا در سند ثبت نشده‌اند.
- workers.dev subdomain برای همین Worker فعال است؛ Preview subdomain نیز enabled است. Observability و invocation logs با persist=true و sampling rate برابر 1 فعال‌اند؛ Traces غیرفعال است.
- پس از Deployment، `GET /api/health` با HTTP 200 ثبت شد و درخواست‌های `GET /` نیز HTTP 200 داشتند.
- دو درخواست به رسانهٔ شناخته‌شده `/api/media/e10dda26814df2e1782c2459` پس از Deployment با HTTP 302 ثبت شدند. کد `src/app/api/media/[id]/route.ts` نشان می‌دهد 302 پاسخ مورد انتظار این endpoint برای Redirect به URL امضاشدهٔ B2 است؛ بنابراین این وضعیت دیگر 503 داخلی قبلی نیست. بااین‌حال، telemetry Worker پاسخ نهایی GET روی URL امضاشدهٔ B2 را نشان نمی‌دهد؛ پس دریافت نهایی فایل با HTTP 200 هنوز مستقل تأیید نشده است. هیچ Upload/POST رسانه‌ای در این بررسی اجرا نشده است.
- خطاهای قبلی `B2_HTTP_403_AccessDenied` قبل از Deployment نسخهٔ جدید دیده شده بودند؛ پس از Deployment در رویدادهای Worker، `[media-read-failed]` یا همان classification ثبت نشد. این مشاهده نشانهٔ بهبود مسیر صدور Redirect است، نه اثبات نهایی دریافت بایت‌های فایل از B2.
- خطاهای stack مربوط به `D1NextModeTagCache` در بازهٔ قبل از Deployment دیده شدند و در رویدادهای بعد از Deployment مشاهده نشدند. جدول `revalidations` در D1 database با نام `heavix-main-preview-next-tags` و شناسهٔ `15158668-5859-4d11-915f-9c64ac8ed7c7` به‌صورت read-only بررسی شد؛ جدول و ستون‌های مورد انتظار موجودند. تعداد ردیف‌ها صفر است و هیچ DDL جدیدی در این checkpoint اجرا نشد. DDL قبلی نباید بی‌دلیل تکرار شود.
- این Worker مستقل، جایگزین رسمی Worker مقصد `heavix-preview` در Workflow canonical نیست و نباید این دو محیط با یکدیگر اشتباه شوند.

#### 16.87.3 — ممیزی لاگ‌های ده دقیقه‌ای و رفتار پنل

- در بازهٔ دقیق `2026-12-26T18:16:48.686Z` تا `2026-12-26T18:26:48.686Z`، Query رویدادهای `cloudflare-workers` برای `heavix-main-preview` تعداد صفر Event برگرداند. بنابراین خطای لینک گزارش‌شده در این بازه در telemetry خود Worker ثبت نشده است؛ از این داده به‌تنهایی نمی‌توان DNS، شبکهٔ مرورگر یا علت سمت کلاینت را قطعی تشخیص داد.
- در بازهٔ پس از Deployment تا `2026-12-26T18:27:43Z`، تعداد 118 Event ثبت شد. در این نمونه 77 درخواست `HEAD /`، تعداد 59 هشدار `[homepage-db-query-slow]`، چهار خطای `[homepage-db-query-failed]` برای چیدمان صفحه و دو خطای صریح `Worker exceeded CPU time limit` روی `HEAD /` وجود داشت.
- کد فعلی `src/middleware.ts` در matcher مسیر ریشه `/` را شامل نمی‌کند؛ در نتیجه درخواست‌های `HEAD /` به مسیر رندر صفحهٔ اصلی می‌رسند و Queryهای سنگین Homepage را اجرا می‌کنند. این ارتباط با مشاهدهٔ 77 درخواست HEAD و Queryهای کند هم‌زمان، یک علت مستقیم و با اولویت بالا برای بار اضافی Preview است.
- Queryهای کند مشاهده‌شده شامل `brand.trusted`، `brand.trusted-by-ids`، `listing.latest`، `listing.featured`، `listing.verified-section`، `category.catalog` و `request.active` با زمان‌های حدود 1.8 تا 5.8 ثانیه هستند. رندر صفحهٔ اصلی با وجود این کندی‌ها در نمونه‌های GET پاسخ 200 داده است.
- `GET /admin` پس از Deployment دو بار HTTP 307 برگرداند و `GET /login` با HTTP 200 ثبت شد. این Redirect با نبود نشست معتبر روی همان Preview host سازگار است و به‌تنهایی خرابی پنل را ثابت نمی‌کند. پس از آن هیچ درخواست احرازشدهٔ قابل اتکایی به `/admin/dashboard` در رویدادهای پس از Deployment ثبت نشده است.
- در بازهٔ 60 دقیقه‌ای مورد بررسی، 29 Invocation با outcome برابر `exceededCpu` در مسیرهای مختلف ثبت شد؛ از جمله `/admin/dashboard`، `/admin/matching`، `/admin/resources/disputes`، `/admin/sellers`، `/admin/users`، `/admin/listings`، `/api/admin/navigation`، صفحهٔ اصلی و مسیرهای رسانه/احراز هویت. دو مورد از این خطاها پس از Deployment روی `HEAD /` رخ دادند. بنابراین مشکل CPU محدود به پنل نیست؛ اما صفحات Admin نیز در نمونه‌های پیش از Deployment با 503 مواجه بوده‌اند.
- هیچ آزمون ورود با حساب واقعی، هیچ درخواست احرازشدهٔ Admin و هیچ browser acceptance در این ممیزی اجرا نشد. برای پذیرش پنل باید ورود روی همان Preview host انجام شود و سپس `/admin/dashboard` و مسیرهای اصلی Admin با نشست معتبر تست شوند.

#### 16.87.4 — اختلاف Schema و محدودیت تغییر دیتابیس

- Query `homepage.layout-settings` همچنان با SQLSTATE `42P01` و classification برابر `schema-object-missing / TableDoesNotExist` شکست می‌خورد و fallback صفحهٔ اصلی فعال می‌شود. زمان ثبت‌شده برای این Query حدود 1.2 تا 2.3 ثانیه است.
- مدل `HomepageLayoutSettings` در Prisma schema موجود است، اما جدول متناظر در App Preview در زمان این ممیزی وجود ندارد. Migration مرتبط `20261212120000_add_homepage_layout_settings` در مجموعهٔ شش migration discrepancy ثبت‌شده قرار دارد.
- این خطا را نباید با جدول D1 به نام `revalidations` اشتباه گرفت؛ اولی اختلاف Schema دیتابیس App Preview است و دومی جدول tag-cache در D1 است.
- هیچ Migration، `migrate resolve`، Seed، DDL یا DML روی App Preview، Store Preview یا Production اجرا نشد. شش discrepancy همچنان نیازمند diagnostics جفت App/Store و disposition مستند هستند؛ تا زمان Gate و مجوز جداگانه، اجرای migration ممنوع است.

#### 16.87.5 — ترتیب اقدامات باقی‌مانده با اولویت Preview

1. **P0 — کاهش بار HEAD صفحهٔ اصلی:** یک fast-path مخصوص Preview برای `HEAD /` در Middleware اضافه شود و matcher ریشه را پوشش دهد؛ پاسخ HEAD باید سبک و بدون اجرای رندر Homepage باشد. رفتار GET و Production باید بدون تغییر بماند. تست قراردادی برای اثبات این دو شرط لازم است.
2. **P0 — کاهش کندی Homepage:** مسیرهای cache و fan-out Queryهای برند، آگهی، دسته‌بندی و درخواست‌ها با شواهد همین telemetry بررسی شوند. PRهای بهینه‌سازی تاریخی که قبلاً در Main هستند نباید کورکورانه دوباره اعمال شوند.
3. **P0 — پذیرش Admin با نشست Preview:** ورود فقط روی همان host مربوط به `heavix-main-preview` انجام و سپس Dashboard و API ناوبری تست شوند. اگر 503/CPU پس از ورود تکرار شد، shared admin auth/layout و مسیرهای پرهزینه باید با تست و CI اصلاح شوند.
4. **P1 — تأیید نهایی B2 read:** Redirect امضاشده باید تا پاسخ نهایی فایل از B2 با HTTP 200 دنبال شود. 302 به‌تنهایی PASS نهایی media read نیست؛ مسیر Upload نیز جداگانه و با مجوز مستقل تست شود.
5. **P1 — Preview canonical:** Workflow رسمی `.github/workflows/heavix-canonical-preview-deploy.yml` همچنان به `workflow_dispatch` با `pr_number=340` و تأیید Environment محافظت‌شدهٔ `heavix-preview-deploy` نیاز دارد. ابزار GitHub متصل در این نشست عملیات dispatch ندارد و مرورگر metered با سیاست صفرهزینه استفاده نشد؛ بنابراین این Gate هنوز PASS اعلام نمی‌شود. Worker مستقل `heavix-main-preview` جایگزین این Gate نیست.
6. **P1 — Schema diagnostics:** اجرای diagnostics خواندنی جفت App/Store روی SHA دقیق و تعیین تکلیف هر شش discrepancy باید از مسیر محافظت‌شده انجام شود. هیچ migration یا seed بدون مجوز جداگانه اجرا نشود.
7. **پس از پذیرش Preview:** سند ۲۰۳ و مراحل بعدی آن بررسی شوند؛ تا قبل از تثبیت Preview، اولویت اجرایی با سند ۲۰۳ نیست.

- Backup/B2 ciphertext read-back و Offline Restore تاریخی در §§16.74 و 16.85 COMPLETE ثبت شده‌اند؛ تکرار Backup/Restore به‌عنوان کار عمومی باقی‌مانده ممنوع است. شرط Backup تازه فقط در صورت اجرای Migration Gate روی SHA جدید اعمال می‌شود.
- در این checkpoint هیچ Production deploy، DB migration/seed، تغییر Production Secret، B2 write، ایجاد Branch جدید یا bypass حفاظت شاخه انجام نشد. تغییرات GitHub این checkpoint فقط fast-forward شاخهٔ موجود Integration و ثبت همین سند مرجع است.

**مرز عملیات بخش 16.87:** Integration با fast-forward غیر اجباری به Main merge commit `ea0839e5148cb4e7e43a75b3c996197b90612546` همسان شد؛ Worker `heavix-main-preview`، telemetry، وضعیت B2 redirect، D1 tag table، health و رفتار مسیرهای Homepage/Admin به‌صورت read-only بررسی شدند. هیچ کد برنامه، دیتابیس عملیاتی، Secret، B2 object یا Production resource در این بخش تغییر نکرد.

### 16.88 — اجرای اقدامات باقی‌مانده پس از اصلاح HEAD و بازاعتبارسنجی App/Store Preview — 2026-12-26 (version 3.75)

#### 16.88.1 — اصلاح گزارش اختلال شبکهٔ کاربر
- مالک تصریح کرد که در رخداد ERR_QUIC_PROTOCOL_ERROR / ERR_CONNECTION_RESET هیچ Hotspot یا شبکهٔ جایگزینی استفاده نشده است؛ رایانه و موبایل به همان مودم و همان اینترنت قبلی متصل بودند. ورود به فاصلهٔ چند دقیقه، بدون تغییر شبکه، دوباره ممکن شد.
- بنابراین فرضیهٔ قبلیِ جابه‌جایی به Hotspot یا تغییر مسیر اینترنت رد می‌شود. لاگ‌های موفق بعدی فقط بازیابی اتصال را اثبات می‌کنند؛ علت دقیق اختلال متناوب DNS/QUIC/TLS/مسیر ISP از شواهد موجود قطعی نیست و نباید حدس زده شود.

#### 16.88.2 — وضعیت اصلاح HEAD روی Integration و CI دقیق
- HEAD شاخهٔ canonical Integration در بازخوانی زندهٔ GitHub برابر 5a5970da10cf722528a9c7e07ce72c62df3a4543 است.
- اصلاح Middleware در src/middleware.ts شامل fast-path فقط Preview برای HEAD /، افزودن / به matcher، و عبور عادی Preview GET و تمام Production traffic از مسیر Next است. تست قراردادی چهار حالت matcher، Preview HEAD، Preview GET و Production HEAD را پوشش می‌دهد.
- CI push Run 51990343432 روی همین SHA با نتیجه COMPLETED / SUCCESS است؛ Jobهای verify، phase-tests، audit-transaction، TLS، Docker build proof، Cloudflare compatibility و Workerd runtime smoke موفق شدند. دو Job paired Preview migration diagnostics و legacy archive inventory در این Run SKIPPED هستند و PASS نیستند.
- OpenNext real-route smoke Run 51990343502 روی همین SHA با نتیجه SUCCESS است؛ Artifact با نام heavix-opennext-worker-bundle-audit موجود است.

#### 16.88.3 — مانع استقرار Preview و وضعیت فعلی Worker
- Workflow رسمی .github/workflows/heavix-canonical-preview-deploy.yml به dispatch دستی با PR باز #340، base=main، head=Integration و Integration strictly ahead of Main نیاز دارد. PR #340 ادغام شده و Main و Integration هم‌ترازند؛ بنابراین این workflow در وضعیت جاری به‌طور معتبر قابل dispatch نیست و gate آن PASS نشده است.
- ابزار GitHub متصل در این checkpoint عملیات workflow_dispatch ندارد. هیچ مسیر جایگزین metered یا bypass Environment محافظت‌شده استفاده نشد.
- وضعیت زنده Cloudflare نشان می‌دهد Worker مستقل heavix-main-preview هنوز روی Version 0a3014db-57fe-4490-92a1-06c238969bf7 با 100% ترافیک است؛ این Version پیش از commit اصلاح HEAD ساخته شده است. در نتیجه اصلاح HEAD هنوز deploy نشده و کاهش بار HEAD / و بهبود latency پس از اصلاح هنوز اندازه‌گیری نشده است.
- هیچ source bundle دقیق OpenNext از Artifact به دست نیامد که بتوان بدون workflow رسمی و بدون ساخت مجدد، نسخهٔ exact-SHA را با اطمینان deploy کرد. Upload دستی source یا Worker ناقص ممنوع باقی می‌ماند.

#### 16.88.4 — تشخیص فقط‌خواندنی App/Store Preview و شش Migration
- Prisma workspace فقط‌خواندنی فهرست شد. App Preview شناسه db_ew8d6duermpt125paxaqorr9 در پروژه proj_ixevv7dtzykr8qbj3xdxpcbq و Store Preview شناسه db_cmtgxfrfwxw5mi77020tcnc3 در پروژه proj_ai0qym0x93siv4oeo11bkmuy، هر دو READY و در Frankfurt هستند.
- Ledger App Preview دقیقاً 16 migration موفق دارد و هیچ‌یک از شش migration زیر در Ledger ثبت نشده است؛ صفر unfinished و صفر rolled-back در snapshot قبلی ثبت شده بود. Ledger Store Preview شامل سه migration موفق 0001_init_store_baseline، 0002_add_audit_outbox و 0003_purchase_order_submitter است.
- تطبیق فیزیکی تازهٔ App Preview نشان داد Migrationهای 1 تا 3 از شش مورد، فاقد ledger entry هستند اما پس‌شرط ساختاری اصلی آن‌ها موجود است: SellIn7DaysApplication.attributeValues، SellIn7DaysApplication.listingId، Listing.featuredUntil، Listing.featuredSource، SubscriptionPlan.monthlyOrdinaryListings و جدول ListingQuotaUsage.
- سه Migration واقعاً Pending هستند و ساختار مورد انتظار آن‌ها در App Preview وجود ندارد: (4) 20261210193000_sell7_b2_upload_grants — ستون SellIn7DaysApplication.mediaAssetIds و جدول SellIn7DaysUploadGrant؛ (5) 20261212120000_add_homepage_layout_settings — جدول HomepageLayoutSettings؛ (6) 20261212130000_add_private_auction_invitations — ستون‌های Auction.visibility، sealedBids، sellerDecision، sellerDecisionAt، sellerDecisionById و جدول AuctionInvite.
- نام و ترتیب شش migration: 20261207130000_sell7_dynamic_attributes_listing_link، 20261208190000_monthly_listing_quotas_and_featured_expiry، 20261210120000_add_listing_quota_runtime_schema، 20261210193000_sell7_b2_upload_grants، 20261212120000_add_homepage_layout_settings، 20261212130000_add_private_auction_invitations.
- این تفاوت میان «ساختار موجود بدون سابقهٔ migration» و «ساختار واقعاً غایب» باید حفظ شود. هیچ migrate resolve، Migration، DDL، DML، Seed یا Backup تازه اجرا نشد. سه مورد اول نیز بدون backup تازهٔ مشروط به Gate، بازبینی مستقل و مجوز جداگانه نباید در Ledger ثبت شوند.

#### 16.88.5 — شواهد Performance موجود و محدودیت آن
- Query Insights موجود App Preview فعال است؛ آمار تجمعی آن شامل 44 فراخوانی ppg.verify() با مجموع حدود 18,297 ثانیه و میانگین حدود 416 ثانیه، و چند الگوی lookup تکراری روی AttributeDefinition و CategoryAttribute با 5,485 فراخوانی و میانگین حدود 145ms است. همچنین Queryهای introspection روی information_schema با بیش از 8,500 فراخوانی دیده می‌شوند.
- این آمار تجمعی تا زمان‌های متفاوت (برخی تا 2026-12-15 و بعضی تا 2026-12-26) است و به‌تنهایی به Homepage یا Admin route خاص نسبت داده نمی‌شود. آمار reset یا دوباره فعال نشد.
- هیچ Query Insights تازه و route-correlated برای اثبات کاهش latency پس از اصلاح HEAD وجود ندارد؛ زیرا اصلاح هنوز deploy نشده است. بهینه‌سازی queryهای Homepage بدون trace/telemetry تازه و file-level code review انجام نشود.

#### 16.88.6 — Admin و B2: وضعیت آزمون‌ها
- ورود احرازشده و Dashboard ادمین روی Preview در این checkpoint اجرا نشد؛ credential احرازشدهٔ E2E یا browser session معتبر در اختیار ابزارهای رایگان متصل نبود. HTTP 200 صفحات عمومی و 302 unauthenticated admin، جایگزین پذیرش احرازشده نیست.
- مسیر رسانهٔ شناخته‌شده قبلاً از Worker پاسخ 302 به URL امضاشده داده است، اما دریافت نهایی فایل از B2 با HTTP 200 و خواندن بایت‌ها هنوز تأیید مستقل نشده است. محیط اجرای ابزار شبکهٔ مستقیم به دامنهٔ Worker دسترسی DNS نداشت؛ بنابراین هیچ ادعای GET نهایی موفق ثبت نمی‌شود. هیچ Upload/POST و هیچ B2 write اجرا نشد.
- کلیدهای B2 و تنظیمات Worker فقط از نظر وجود binding بررسی شدند؛ مقادیر Secret خوانده یا چاپ نشدند. Bucket برنامه همچنان heavix-dev-assets و prefix برابر heavix-media/ است.

#### 16.88.7 — اقدام‌های بعدی دقیق و موانع
1. P0: اصلاح workflow canonical release vehicle پس از ادغام #340 به‌نحوی که به PR بسته‌شده و شرط ahead بودن متکی نباشد؛ تغییر باید در Integration، با تست workflow و exact-SHA CI انجام شود. تا آن زمان deploy اصلاح HEAD در heavix-main-preview متوقف است.
2. P0: پس از ایجاد مسیر مجاز exact-SHA Preview deploy، HEAD / و GET / را جداگانه اندازه‌گیری و CPU/latency/DB query fan-out را با telemetry قبل و بعد مقایسه کن.
3. P0: پس از آماده‌شدن نشست E2E مجاز، ورود احرازشده و /admin/dashboard و API navigation را تست کن؛ اگر 503/CPU تکرار شد، shared admin auth/layout را با شواهد route-correlated اصلاح کن.
4. P1: دریافت Redirect امضاشدهٔ B2 را تا HTTP 200 نهایی و خواندن بایت‌ها دنبال کن؛ Upload جداگانه و فقط با مجوز مستقل.
5. P1: اختلاف شش migration را در مسیر protected read-only diagnostics رسمی با identity verification و TLS دوباره ثبت کن؛ نتیجهٔ فعلی Prisma introspection و SELECTها فقط شاهد تشخیصی است و جایگزین آن gate رسمی نیست.
6. P1: برای سه migration دارای ساختار اما فاقد ledger، تصمیم مستقل دربارهٔ ثبت تاریخی/resolve فقط پس از Backup Gate تازه، بررسی SQL/پس‌شرط و مجوز جداگانه؛ برای سه migration واقعاً Pending، فقط پس از diagnostics و مجوز Migration Gate.

**مرز عملیات بخش 16.88:** سند OPS-001 کامل خوانده شد؛ GitHub CI/Artifact/Workflow، Cloudflare Worker configuration/deployment، Prisma project/branch/database inventory، schema introspection، Query Insights و SELECTهای App/Store Preview فقط‌خواندنی بررسی شدند. هیچ کد برنامه، Worker version/deployment، Secret، دیتابیس، B2 object، Production resource یا branch ref تغییر نکرد.

### 16.89 — اصلاح گیت Canonical Preview پس از PR #340 و telemetry تازهٔ HEAD — 2026-12-26 (version 3.76)

#### 16.89.1 — وضعیت PR و مسیر اجرای Workflow
- برای بازگرداندن release vehicle محافظت‌شده پس از ادغام PR #340، بدون ساخت شاخهٔ جدید و بدون تغییر Main، PR #777 از همان شاخهٔ canonical Integration به main باز شد.
- PR #777: https://github.com/HEAVIXIR/z-ai-2/pull/777؛ وضعیت OPEN / UNMERGED، base SHA برابر ea0839e5148cb4e7e43a75b3c996197b90612546 و head SHA هنگام ایجاد برابر 5748179f4f07e76bae276106f2b200bb1dfb5254 بود. PR فقط برای Preview acceptance است و هیچ مجوز Merge به Main ایجاد نمی‌کند.
- Workflow رسمی هنوز ورودی pr_number دارد؛ مقدار پیش‌فرض قدیمی 340 است، اما در dispatch جدید باید صریحاً pr_number=777 انتخاب شود. کد Workflow PR را از نظر open بودن، base=main، head=Integration، head SHA برابر GITHUB_SHA و ahead/behind دقیق بررسی می‌کند؛ سپس Environment محافظت‌شدهٔ heavix-preview-deploy، CI دقیق PR، identity/TLS جفت دیتابیس، diagnostics فقط‌خواندنی، build و deploy فقط Worker canonical Preview را اجرا می‌کند.
- CI PR دقیق Run 51995240949 روی SHA 5748179f4f07e76bae276106f2b200bb1dfb5254 در زمان ثبت این checkpoint IN_PROGRESS است؛ دو Job diagnostics جفت دیتابیس و Legacy inventory در این CI معمولی SKIPPED هستند و باید در Workflow محافظت‌شدهٔ Canonical Preview جداگانه اجرا شوند.
- Runهای push برای همان SHA: CI Run 51995077602 و OpenNext Run 51995077603 در زمان ثبت هنوز IN_PROGRESS بودند؛ نتیجهٔ نهایی آن‌ها باید از GitHub دوباره خوانده شود.
- ابزار GitHub متصل همچنان workflow_dispatch ندارد؛ بنابراین PR و مسیر dispatch آماده‌اند اما خود dispatch، تأیید reviewer و Canonical Preview deployment هنوز انجام نشده‌اند. برای اجرا، branch ورودی Workflow باید Integration و pr_number باید 777 باشد؛ هیچ bypass یا مسیر metered استفاده نشود.

#### 16.89.2 — telemetry تازهٔ Worker فعال پیش از اصلاح
- از Observability API، telemetry فقط‌خواندنی Worker heavix-main-preview در بازهٔ 2026-12-26 18:40:00Z تا 19:15:00Z (22:10 تا 22:45 به وقت تهران) خوانده شد. Worker هنوز Version 0a3014db-57fe-4490-92a1-06c238969bf7 را با 100% ترافیک اجرا می‌کرد؛ بنابراین این داده‌ها baseline پیش از deploy اصلاح HEAD هستند.
- در این بازه 394 رخداد cf-worker-event و 198 رخداد cf-worker در دو dataset ثبت شده است. برای GET /، 22 پاسخ HTTP 200 با میانگین CPU حدود 207ms، p99 CPU حدود 669ms، میانگین wall حدود 2,932ms و p99 wall حدود 6,589ms مشاهده شد.
- برای HEAD /، 17 پاسخ HTTP 200 با میانگین CPU حدود 623ms، p99 CPU حدود 1,378ms، میانگین wall حدود 3,985ms و p99 wall حدود 6,315ms مشاهده شد. این شاهد route-specific مستقیم تأیید می‌کند که HEAD / در نسخهٔ فعلی هنوز Homepage سنگین را اجرا می‌کند؛ اصلاح کد در Integration هنوز روی Worker فعال نیست.
- چهار رخداد با outcome برابر exceededCpu در این بازه دیده شد: یک HEAD / با CPU حدود 1,090ms و wall حدود 4,488ms، و سه درخواست دیگر روی /login (دو مورد) و /api/listings که HTTP 503 برگرداندند. این نمونه، ادامهٔ مشکل CPU را روی Worker فعلی تأیید می‌کند.
- این ارقام صرفاً baseline همین پنجره و همین Version هستند؛ تا زمان deploy نسخهٔ اصلاح‌شده، نتیجهٔ بهبود یا رفع کندی قابل ادعا نیست. پس از Canonical Preview deploy، همین Query با پنجرهٔ هم‌طول و مسیرهای GET/HEAD جداگانه تکرار شود.

#### 16.89.3 — ترتیب اجرایی به‌روزشده
1. P0: CI دقیق PR #777 و OpenNext روی SHA نهایی باید SUCCESS شوند؛ SKIPPEDهای diagnostics در CI معمولی PASS محسوب نمی‌شوند.
2. P0: Workflow رسمی Canonical Preview را روی branch Integration با pr_number=777 به‌صورت دستی dispatch کن؛ reviewer باید از طریق Environment محافظت‌شده تأیید کند. هیچ مسیر جایگزین یا bypass مجاز نیست.
3. P0: فقط پس از تکمیل Workflow و ثبت deployment دقیق SHA، baseline بالا را با همان پنجرهٔ زمانی و همان route breakdown مقایسه کن؛ هدف فوری کاهش HEAD / CPU و wall بدون تغییر GET / و Production است.
4. P0: پس از Preview deploy، ورود احرازشده و /admin/dashboard و API navigation را با E2E نشست معتبر بررسی کن؛ در صورت 503/CPU، shared auth/layout با trace route-correlated اصلاح شود.
5. P1: دریافت Redirect امضاشدهٔ B2 را تا HTTP 200 نهایی و خواندن بایت‌ها دنبال کن؛ Upload جداگانه و فقط با مجوز مستقل.
6. P1: paired read-only diagnostics رسمی روی App و Store را با identity OID/system_identifier و TLS verify-full اجرا کن؛ شش discrepancy را بدون DDL/DML گزارش کن و تا مجوز جداگانه Migration اجرا نشود.

**مرز عملیات بخش 16.89:** PR #777 فقط روی همان شاخهٔ موجود Integration ایجاد شد؛ هیچ Branch جدید، Merge، Main ref، Production، Worker deployment، Secret یا دیتابیس تغییر نکرد. Cloudflare Observability صرفاً خوانده شد؛ هیچ query statistics reset یا تنظیم observability تغییر نکرد.

### 16.90 — هم‌راستاسازی ورودی dispatch با PR محافظت‌شدهٔ جاری — 2026-12-26 (version 3.77)

- پس از ایجاد PR #777، ورودی workflow رسمی .github/workflows/heavix-canonical-preview-deploy.yml از مقدار پیش‌فرض قدیمی 340 به 777 تغییر کرد؛ ورودی همچنان required است و کاربر/اپراتور باید در صورت تغییر release vehicle مقدار PR متناظر را انتخاب کند.
- این تغییر فقط در شاخهٔ canonical Integration انجام شد؛ هیچ PR merge، Main ref، Production Worker، Secret، دیتابیس، Migration یا B2 object تغییر نکرد.
- PR #777 همچنان OPEN / UNMERGED و تنها release vehicle فعلی برای اجرای Preview است. Dispatch باید روی branch Integration و با pr_number=777 انجام شود؛ required reviewer در Environment محافظت‌شدهٔ heavix-preview-deploy همچنان اجباری است.
- تغییر default به‌تنهایی Workflow را اجرا نمی‌کند. ابزار متصل GitHub در این نشست workflow_dispatch ندارد؛ بنابراین استقرار Canonical Preview، paired diagnostics رسمی و authenticated E2E تا اجرای dispatch و تأیید Environment هنوز NOT RUN هستند.
- CI دقیق push و pull_request باید روی head نهایی پس از این تغییر و ثبت این checkpoint دوباره تأیید شود. Runهای مربوط به headهای قبلی که به‌دلیل superseding commit لغو شده‌اند، PASS محسوب نمی‌شوند.

**مرز عملیات بخش 16.90:** فقط default ورودی dispatch در Workflow موجود Integration از 340 به 777 تغییر کرد و همین تصمیم در OPS-001 ثبت شد؛ هیچ Workflow dispatch، deployment، merge یا تغییر داده‌ای انجام نشد.

### 16.91 — نتیجهٔ اجرای Canonical Preview Workflow و تثبیت اختلاف App Schema — 2026-12-26 (version 3.78)

#### 16.91.1 — خلاصهٔ Workflow Run
- Run 51996098656 در تاریخ 2026-12-26T19:19:47Z با event=workflow_dispatch روی branch canonical Integration و commit دقیق 0d976f7a9dcf01917e476be2ee283848208a7c12 برای PR #777 اجرا شد و در 2026-12-26T19:24:17Z با conclusion=failure پایان یافت.
- Job deploy-preview-only شکست خورد؛ اما مراحل Resolve/validate target PR head، Checkout exact commit، required protected Environment، Preview-only guard، انتظار برای exact-PR-head CI، Bun setup، cache، locked dependency install و Generate هر دو Prisma client همگی SUCCESS شدند.
- در مرحلهٔ Read-only paired Preview migration diagnostics، TLS با PGSSLMODE=verify-full و هویت هر دو دیتابیس App و Store بر اساس database OID و system_identifier مورد انتظار تأیید شد. Ledger App برابر 16 migration successful، صفر unfinished و صفر rolled-back است؛ Store برابر 3 successful، صفر unfinished و صفر rolled-back است.
- Script .github/scripts/preview-schema-reconciliation.sql فقط خوانده شد و این شواهد را ثبت کرد: چهار جدول inventory شامل AuctionInvite=f، HomepageLayoutSettings=f، ListingQuotaUsage=t، SellIn7DaysUploadGrant=f؛ ستون‌های Auction.visibility، sealedBids، sellerDecision، sellerDecisionAt و sellerDecisionById غایب؛ SellIn7DaysApplication.mediaAssetIds غایب؛ ستون‌های سه migration نخست شامل attributeValues، listingId، featuredUntil، featuredSource و monthlyOrdinaryListings حاضر؛ quota table و indexهای مرتبط موجود؛ quota evidence دارای 9 row و zero current-month ordinary listings missing usage؛ legacy featured rows=8 و featured rows still marked NONE=0.
- Migration-ledger-vs-repository شش Migration را برای App به‌صورت PENDING IN DATABASE فهرست کرد؛ این عبارت به معنی «هنوز در دیتابیس اجرا/ثبت نشده» است و هیچ‌یک به‌صورت خودکار اجرا یا resolve نشدند.
- App schema parity با prisma migrate diff --from-url ... --to-schema-datamodel prisma/schema.prisma --exit-code اختلاف ساختاری مورد انتظار را گزارش کرد و با exit 2 متوقف شد: جدول‌های AuctionInvite، HomepageLayoutSettings و SellIn7DaysUploadGrant؛ ستون‌های Auction؛ ستون SellIn7DaysApplication.mediaAssetIds؛ indexها و foreign-keyهای مربوط. Store schema parity موفق بود: No difference detected.
- به علت fail شدن paired diagnostics، مراحل Build OpenNext، dry-run deploy، deploy Worker canonical، health verification و authenticated listing-wizard Playwright acceptance همگی SKIPPED شدند. هیچ Preview Workerی در این Run deploy نشد؛ هیچ DB migration، DDL، DML، Seed، Production deploy یا Secret change انجام نشد. نبود artifact گزارش Playwright نتیجهٔ همین skip است.
- این Run failure یک Gate تشخیصی واقعی و موفق از نظر کشف drift است، اما PASS deployment نیست. باید به‌عنوان BLOCKED_SCHEMA_DRIFT طبقه‌بندی شود، نه مشکل TLS، هویت دیتابیس، Secret، Workflow access یا Worker build.

#### 16.91.2 — طبقه‌بندی و ترتیب اصلاح
1. P0: سه Migration اول (20261207130000_sell7_dynamic_attributes_listing_link، 20261208190000_monthly_listing_quotas_and_featured_expiry، 20261210120000_add_listing_quota_runtime_schema) دارای ساختار فیزیکی عمده و evidence داده هستند اما ledger فاقد رکورد موفق است. پیش از هر migrate resolve باید SQL کامل، migration postconditions، تمام objectها/index/FK، اثرات/backfill و سابقهٔ واقعی اجرا با identity تأییدشده بررسی شوند. Backup Gate تازه و مجوز جداگانه لازم است؛ هیچ resolve در این checkpoint انجام نشد.
2. P0: سه Migration آخر (20261210193000_sell7_b2_upload_grants، 20261212120000_add_homepage_layout_settings، 20261212130000_add_private_auction_invitations) ساختارهای اصلی خود را ندارند. این‌ها Migration واقعی Pending هستند؛ قبل از اجرای هرکدام باید SQL و پیش‌شرط‌ها، داده‌های فعلی، foreign keyها، uniqueness و ریسک تداخل بررسی شود. اجرای آن‌ها نیازمند Backup Gate، Migration Gate و مجوز صریح جداگانه است.
3. P0: Workflow فعلی diagnostics را به‌عنوان gate سخت‌گیرانه اجرا می‌کند و deploy را پس از هرگونه App schema parity drift متوقف می‌کند. این رفتار فعلاً درست و fail-closed است؛ gate را bypass نکنید و diagnostics را report-only نکنید.
4. P0: اصلاح HEAD / تا زمان حل و پذیرش رسمی Schema و اجرای مجدد Canonical Preview Workflow deploy نشده است؛ baseline قبل از deploy همچنان معتبر است. بعد از Gate موفق، HEAD/GET performance و authenticated Admin acceptance لازم است.
5. P1: دریافت نهایی فایل B2 از redirect امضاشده تا HTTP 200 و خواندن بایت‌ها هنوز تأیید نشده است؛ Upload جداگانه و با مجوز مستقل.

#### 16.91.3 — مرز ایمنی
- Run 51996098656 با هویت و TLS معتبر به هر دو Preview DB متصل شد؛ تمام عملیات SQL فقط SELECT/read-only و Prisma migrate diff بود.
- هیچ migration یا migrate resolve، DDL/DML، seed، data rewrite، B2 write، Worker deployment، Production deploy، Production secret change، branch creation یا bypass branch/environment protection انجام نشد.
- هیچ ادعای success برای Preview deploy، Homepage fast-path در runtime، authenticated Admin، Listing wizard E2E یا B2 final GET ثبت نشود.

**مرز عملیات بخش 16.91:** فقط GitHub Run و Job steps/logs خوانده شدند و شواهد App/Store Preview از protected workflow رسمی بررسی شد؛ این بخش هیچ منبع اجرایی را تغییر نداد.

### 16.92 — اقدام بعدی برای رفع Schema Drift بدون تغییر دیتابیس — 2026-12-26 (version 3.79)

- پیش از هر عملیات repository در این checkpoint، OPS-001 از ابتدا تا انتهای snapshot زنده خوانده شد؛ 4949 خط، blob=a16e13b7e84364801f855d5686778ee2f4c58cbc.
- شش فایل Migration و schema.prisma باید در برابر diagnostics واقعی Run 51996098656 بررسی شوند. سه Migration نخست را صرفاً به‌خاطر وجود ستون/جدول‌های اصلی «حل‌شده» تلقی نکنید؛ migration diff کامل، constraints، indexes و اثر داده/backfill تعیین‌کننده‌اند. سه Migration بعدی ساختارهای اصلی غایب دارند.
- اقدام repository مجاز بعدی، تهیهٔ یک disposition manifest فقط در OPS-001 برای هر Migration است: preconditions، objectهای قبل/بعد، data mutation/backfill، reversibility، verification SELECTها، و تصمیم Pending-vs-Already-Applied. هیچ SQL migration یا دستور resolve در این مرحله اجرا نشود.
- برای شروع این بررسی، SQL شش Migration و مدل‌های مرتبط از repository باید روی SHA فعلی با OPS-001 دوباره تطبیق داده شوند؛ چون پس از Run #51996098656، head Integration جلو رفته است، تشخیص و gate قدیمی فقط تاریخی است و برای deploy جدید باید در exact SHA جدید تکرار شود.
- اجرای migrate resolve برای سه مورد اول یا اجرای واقعی سه مورد آخر مستلزم Backup Gate تازه و مجوز صریح جداگانه است؛ درخواست «بررسی و اقدام» به‌تنهایی مجوز نوشتن روی دیتابیس نیست.
- پس از تثبیت disposition، فقط با workflow محافظت‌شده و read-only diagnostics روی exact SHA می‌توان gate را دوباره اجرا کرد؛ تا PASS شدن App و Store parity هیچ build/deploy canonical انجام نشود.

**مرز عملیات بخش 16.92:** فقط وضعیت کار بعدی و کنترل‌های ایمنی در OPS-001 ثبت شد؛ هیچ Migration، دیتابیس، Worker، Secret، B2، Main یا Production تغییر نکرد.

### 16.93 — ممیزی SQL شش Migration و Disposition Manifest اولیه — 2026-12-26 (version 3.80)

#### 16.93.1 — مبنای ممیزی و Exact SHA
- OPS-001 پیش از این عملیات به‌طور کامل از ابتدا تا انتها خوانده شد: 4960 خط، blob SHA برابر `8ddd057fdc8110e59236344d54c78642d0a437cb`.
- PR #777 همچنان OPEN / UNMERGED است و head دقیق Integration هنگام ممیزی برابر `0e5cecda1bbb570a3d63a5178dcfba55d2f32d1d` بود. این SHA پس از Run تشخیصی #51996098656 قرار دارد؛ بنابراین نتیجهٔ Schema diagnostics آن Run فقط به‌عنوان شاهد ثبت‌شده برای همان snapshot تاریخی استفاده می‌شود، نه ادعای اجرای diagnostics روی SHA جدید.
- هر شش فایل Migration و `prisma/schema.prisma` روی همین SHA خوانده شدند. Blobهای Migration به‌ترتیب: `2ddfe95e3d67a488e1ae827250ec02e814b97f33`، `4446c060e69a868b27e421217397eda8fe883f8b`، `14134d1aaca9446b676b1016e56caf592123700d`، `c5f1202c15f14be90bad0b5b2308797dc847c125`، `5a86f3cc45faf5b6a5906e1e93fd48a405cfaed9` و `46af319e52ff89bcda9b13cd1922adff9e02a0e2`. Blob مربوط به schema برابر `6208b1f08c2e985ff3df81f9b99a8b46aab6a9f3` است.
- لاگ کامل Job مربوط به Run #51996098656 مجدداً بررسی شد. تمام شواهد دیتابیس در آن Run فقط‌خواندنی بودند؛ paired identity/TLS تأیید شده بود؛ Store parity برابر `No difference detected` بود و App parity به‌علت سه Migration آخر fail-closed متوقف شد.

#### 16.93.2 — Disposition اولیهٔ Migrationهای 1 تا 3
این سه مورد در App Preview فاقد ledger entry هستند، اما تمام postconditionهای ساختاری گزارش‌شده برای آن‌ها در snapshot تشخیصی حاضر بوده و Prisma diff نیز هیچ اختلافی برای این سه حوزه گزارش نکرده است. این وضعیت فقط «ساختار/دادهٔ مورد انتظار موجود، provenance اجرای تاریخی نامعلوم» را ثابت می‌کند؛ به‌تنهایی اثبات نمی‌کند که دقیقاً فایل Migration از مسیر رسمی اجرا شده است.

1. `20261207130000_sell7_dynamic_attributes_listing_link` — **PHYSICAL_POSTCONDITIONS_MATCH / LEDGER_MISSING**:
   - SQL دو ستون nullable شامل `SellIn7DaysApplication.attributeValues JSONB` و `listingId TEXT`، ایندکس `SellIn7DaysApplication_listingId_idx` و FK با رفتار `ON DELETE SET NULL ON UPDATE CASCADE` را اضافه می‌کند؛ هیچ DML یا backfill ندارد.
   - Diagnostics وجود و نوع هر دو ستون، ایندکس و FK را تأیید کرد؛ Prisma schema نیز همین Json?/String? و relation/index را تعریف می‌کند و diff موردی برای این Migration گزارش نشد.
   - Disposition: کاندیدای «ساختار کامل و فاقد اثر داده‌ای باقی‌مانده»؛ پیش از هر `migrate resolve --applied`، تعریف دقیق FK/index از catalog و checksum/provenance اجرایی موجود باید بررسی و Backup Gate تازه و مجوز جداگانه اخذ شود.

2. `20261208190000_monthly_listing_quotas_and_featured_expiry` — **PHYSICAL_AND_DATA_POSTCONDITIONS_MATCH / LEDGER_MISSING**:
   - SQL ستون `SubscriptionPlan.monthlyOrdinaryListings`، ستون‌های `Listing.featuredUntil` و `featuredSource`، جدول `ListingQuotaUsage` و دو index آن را ایجاد می‌کند؛ سپس مقادیر quota و featured credits پلن‌های BASIC/PRO/PREMIUM را به‌روزرسانی می‌کند.
   - Diagnostics وجود ستون‌ها با نوع/nullability/default مورد انتظار، جدول و هر دو index را تأیید کرد. دادهٔ پلن‌ها دقیقاً BASIC=(2,0)، PRO=(2,4)، PREMIUM=(4,8) برای (monthlyOrdinaryListings, featuredCredits) بود.
   - SQL این Migration به‌تنهایی FK برای `ListingQuotaUsage.listingId` ایجاد نمی‌کند و schema نیز عمداً نبود FK آبشاری را مستند می‌کند؛ بنابراین نبود چنین FK در این جدول اختلاف تلقی نمی‌شود.
   - Disposition: postconditionهای ساختاری و مقادیر plan در snapshot موجودند؛ ledger مفقود است و provenance نامعلوم. قبل از resolve باید تعریف catalog جدول/indexها و مقادیر تمام planهای مشمول/خارج از دامنه با دقت بررسی شوند؛ اجرای دوبارهٔ SQL خام به‌دلیل CREATE/ALTER غیر-idempotent ممنوع است.

3. `20261210120000_add_listing_quota_runtime_schema` — **PHYSICAL_AND_BACKFILL_POSTCONDITIONS_MATCH / LEDGER_MISSING**:
   - SQL از `IF NOT EXISTS` برای ستون‌ها، جدول و indexها استفاده می‌کند؛ سپس featuredهای قدیمی را از `NONE` به `ADMIN` تبدیل و برای آگهی‌های عادی ماه جاری، usage row فاقد قبلی را درج می‌کند.
   - Diagnostics وجود تمام objectهای مشترک با Migration قبلی را تأیید کرد؛ 9 ردیف در `ListingQuotaUsage`، چهار ردیف با quotaType برابر FEATURED، صفر ردیف بدون listing link، صفر آگهی عادی ماه جاریِ فاقد usage، صفر listingId تکراری در usage و 8 ردیف featured با source=ADMIN و صفر featured با source=NONE گزارش شد.
   - Disposition: شواهد پس‌شرط backfill با نتیجهٔ مورد انتظار سازگار است و DML ظاهراً به postcondition نهایی رسیده؛ اما ledger و provenance اجرای تاریخی همچنان نامعلوم است. پیش از resolve باید دامنهٔ زمانی UTC، فهرست دقیق رکوردهای affected و semantics جلوگیری از duplicate در شرایط concurrency بازبینی شود. اجرای مجدد صرفاً به‌دلیل وجود `IF NOT EXISTS` بی‌خطر فرض نشود؛ بخش DML باید جداگانه ارزیابی شود.

#### 16.93.3 — Disposition اولیهٔ Migrationهای 4 تا 6
این سه مورد در Run #51996098656 واقعاً Pending بودند و objectهای اصلی‌شان غایب بود؛ هیچ شاهدی برای `migrate resolve` یا اجرای قبلی آن‌ها وجود ندارد.

4. `20261210193000_sell7_b2_upload_grants` — **REAL_PENDING_SCHEMA_DRIFT**:
   - `SellIn7DaysApplication.mediaAssetIds` غایب است؛ جدول `SellIn7DaysUploadGrant`، سه index (دو unique روی tokenHash/applicationId و یک index روی expiresAt/consumedAt) و FK به SellIn7DaysApplication نیز غایب‌اند.
   - Migration ستون nullable JSONB و جدول grant با PK، defaultهای maxUploads/uploadCount/createdAt، unique tokenHash، unique nullable applicationId و FK با SetNull/Cascade می‌سازد؛ backfill صریحی ندارد.
   - پیش‌شرط‌ها: تأیید PK/نوع شناسهٔ SellIn7DaysApplication، catalog کامل objectهای هم‌نام، و بررسی مسیرهای تولید/مصرف grant و محدودیت‌های token/application. تا مجوز مستقل، اجرا نشود.

5. `20261212120000_add_homepage_layout_settings` — **REAL_PENDING_SCHEMA_DRIFT**:
   - جدول `HomepageLayoutSettings` وجود ندارد؛ Prisma مدل، شش مقدار nullable برای padding و singleton id پیش‌فرض `main` را تعریف می‌کند.
   - SQL جدول را با PK و CHECK برابر `id='main'` می‌سازد و یک ردیف اولیهٔ `main` با paddingهای صفر درج می‌کند؛ INSERT یک data write واقعی است، هرچند `ON CONFLICT DO NOTHING` دارد.
   - پیش‌شرط‌ها: بررسی تمام مصرف‌کنندگان runtime و fallback، تأیید اینکه صفرها مقدار مطلوب آغازین‌اند، و تأیید عدم وجود object هم‌نام/ناسازگار. تا مجوز مستقل، اجرا نشود.

6. `20261212130000_add_private_auction_invitations` — **REAL_PENDING_SCHEMA_DRIFT**:
   - پنج ستون Auction شامل visibility، sealedBids، sellerDecision، sellerDecisionAt و sellerDecisionById، ایندکس Auction_visibility_status_endDate_idx، جدول AuctionInvite، سه index آن و سه FK مربوط به Auction/User/Company همگی در diagnostics غایب‌اند.
   - SQL ستون‌های non-null را با defaultهای PUBLIC، false و PENDING اضافه می‌کند؛ جدول دعوت با PK، unique(auctionId,userId)، دو index و FKهای CASCADE/SET NULL ایجاد می‌شود. هیچ INSERT backfill صریحی ندارد؛ defaultهای ستون‌ها روی ردیف‌های Auction موجود اعمال می‌شوند.
   - پیش‌شرط‌ها: شمارش و ارزیابی Auctionهای موجود، تأیید معنای defaultهای visibility/sealedBids/sellerDecision، تأیید PKهای مقصد User/Company/Auction و بررسی اثر index/lock روی جدول موجود. تا مجوز مستقل، اجرا نشود.

#### 16.93.4 — تصمیم اجرایی و Gate بعدی
- هیچ‌یک از شش Migration اجرا یا resolve نشدند. برچسب‌های سه مورد اول صرفاً «postcondition match / ledger missing / provenance unknown» هستند؛ هنوز مجوز یا دستور اجرای `migrate resolve` نیستند.
- سه Migration آخر به‌عنوان schema drift واقعی باقی می‌مانند. ترتیب پیشنهادی بررسی بعدی: تکمیل catalog-level parity و provenance برای Migrationهای 1 تا 3؛ سپس آماده‌سازی Backup Gate تازه و اخذ مجوز جداگانه برای تصمیم ledger؛ برای Migrationهای 4 تا 6، بررسی اثرات/پیش‌شرط‌ها و سپس Migration Gate مستقل.
- پیش از هر اقدام دیتابیسی، diagnostics رسمی read-only باید روی exact SHA همان اقدام دوباره اجرا شود؛ نتیجهٔ Run #51996098656 به SHA بعدی قابل تعمیم خودکار نیست.
- پس از هر تصمیم ledger یا Migration که جداگانه مجاز و انجام شد، paired App/Store schema parity باید PASS شود. تا آن زمان Workflow fail-closed باقی می‌ماند و Build/Deploy canonical، Preview acceptance و ادعای رفع کندی runtime مجاز نیست.
- هیچ‌یک از این موارد مجوز Backup تکراری عمومی، تغییر Secret، B2 write، Production، Main، merge PR #777 یا ایجاد Branch جدید نیست.

**مرز عملیات بخش 16.93:** OPS-001 و هفت فایل SQL/schema روی exact head خوانده شدند؛ لاگ‌های Run #51996098656 فقط‌خواندنی بازبینی شدند و Disposition Manifest اولیه در همین سند ثبت شد. فقط فایل OPS-001 در شاخهٔ موجود Integration به‌روزرسانی شد؛ هیچ Migration، `migrate resolve`، DB DDL/DML، Seed، Backup/Restore، Worker deployment، Secret، B2 object، Main ref، Production resource، PR merge یا Branch creation انجام نشد.



### 16.94 — نتیجهٔ CI/OpenNext روی Exact Integration Head و بازبینی زندهٔ App Preview — 2026-12-26 (version 3.81)

#### 16.94.1 — وضعیت Git و Workflowها
- شاخهٔ canonical Integration در زمان این بررسی روی SHA دقیق `1066f8a0efddbfb3c1cb71030e676216b6a1cc83` بود؛ ref مربوط به Main همچنان `ea0839e5148cb4e7e43a75b3c996197b90612546` است.
- PR #777 با base=`main` و head=`integration/preview-readiness-workerd-2026-11-15` همچنان OPEN / UNMERGED است و head SHA آن با Integration برابر است. هیچ Merge یا تغییر Main انجام نشد.
- CI روی event=push با Run #51998313243 و روی event=pull_request با Run #51998320288 برای SHA جاری، هر دو با conclusion=SUCCESS پایان یافتند.
- در PR CI، Jobهای `verify`، `phase-tests`، `audit-transaction`، `tls-proof`، `docker-build-proof` و `Workerd runtime smoke` همگی SUCCESS شدند. Job مربوط به Cloudflare compatibility صرفاً report-only بود و موفق شد.
- OpenNext runtime integration proof در Run #51998313461 با conclusion=SUCCESS پایان یافت؛ Job واقعی OpenNext real-route smoke و مراحل build/route smoke همگی SUCCESS بودند.
- دو Job مربوط به `Preview read-only paired migration diagnostics` و `Legacy archive inventory` در CI جاری SKIPPED بودند؛ SKIPPED به‌معنی PASS یا تأیید Schema نیست.
- برای exact SHA جاری، هیچ Run از نوع `workflow_dispatch` یافت نشد. بنابراین Canonical Preview deploy، paired diagnostics محافظت‌شده، Worker health check و authenticated listing-wizard acceptance روی این SHA هنوز NOT RUN هستند.
- Run تاریخی #51996098656 فقط روی SHA قدیمی‌تر `0d976f7a9dcf01917e476be2ee283848208a7c12` اجرا شده و App schema parity در آن FAIL شده بود؛ نتیجهٔ آن Run به‌عنوان Workflow جاری یا deploy فعلی معرفی نمی‌شود.

#### 16.94.2 — بازبینی read-only زندهٔ Preview Migration Ledger
- پس از پایان Workflowها، Ledger هر دو Preview DB با SELECT مستقیم خوانده شد؛ هیچ دستور Migration یا write اجرا نشد.
- App Preview دارای 16 migration موفق، صفر unfinished و صفر rolled-back است. Store Preview دارای 3 migration موفق است. شش Migration مورد اختلاف App در Ledger فعلی entry ندارند.
- این شمارش به‌تنهایی وضعیت Schema را اثبات نمی‌کند؛ به همین دلیل catalog و data postconditionهای App نیز جداگانه با SELECT بررسی شدند.

#### 16.94.3 — شواهد فیزیکی App Preview روی وضعیت فعلی
**Migrationهای 1 تا 3 — postconditionها در snapshot فعلی حاضرند، اما provenance/ledger همچنان حل‌نشده است:**
- Migration 1: ستون‌های `SellIn7DaysApplication.attributeValues JSONB NULL` و `listingId TEXT NULL`، index مربوط و FK دقیق `ON UPDATE CASCADE ON DELETE SET NULL` موجودند.
- Migration 2: ستون `SubscriptionPlan.monthlyOrdinaryListings INTEGER NOT NULL DEFAULT 0`، ستون‌های `Listing.featuredUntil TIMESTAMP(3) NULL` و `featuredSource TEXT NOT NULL DEFAULT 'NONE'`، جدول `ListingQuotaUsage` و هر دو index آن موجودند.
- مقادیر فعلی پلن‌ها دقیقاً BASIC=(2 ordinary, 0 featured)، PRO=(2,4) و PREMIUM=(4,8) هستند.
- Migration 3: شمارش `ListingQuotaUsage` برابر 9 ردیف (5 ORDINARY و 4 FEATURED) است؛ صفر ردیف بدون listingId، صفر listingId تکراری، صفر آگهی عادی ماه جاریِ فاقد usage، 8 آگهی featured با source=ADMIN و صفر featured با source=NONE مشاهده شد.
- جدول `SellIn7DaysApplication` یک ردیف دارد؛ هیچ نتیجه‌ای دربارهٔ منشأ تاریخی DML یا اینکه دقیقاً همان migration از مسیر رسمی اجرا شده باشد، از این شواهد به‌تنهایی گرفته نمی‌شود.

**Migrationهای 4 تا 6 — Schema drift واقعی همچنان حاضر است:**
- Migration 4: ستون `SellIn7DaysApplication.mediaAssetIds`، جدول `SellIn7DaysUploadGrant`، سه index آن و FK آن وجود ندارند.
- Migration 5: جدول `HomepageLayoutSettings` و singleton آن وجود ندارند؛ SQL این Migration یک INSERT اولیه برای `id='main'` با paddingهای صفر دارد.
- Migration 6: پنج ستون جدید Auction، index مربوط، جدول `AuctionInvite`، سه index و سه FK آن وجود ندارند.
- دادهٔ فعلی برای ارزیابی دامنهٔ اثر: `Auction=0`، `User=4`، `Company=0` و `SellIn7DaysApplication=1`. شناسه‌های PK در جدول‌های Auction، User، Company و SellIn7DaysApplication از نوع TEXT هستند. این اعداد فقط snapshot فعلی‌اند و جایگزین بررسی مصرف‌کنندگان، قیود و رفتار runtime نمی‌شوند.
- نام هیچ‌یک از سه جدول هدف غایب در catalog موجود نبود؛ FK فعلی Migration 1 به‌صورت دقیق با رفتار SET NULL/CASCADE تأیید شد.

#### 16.94.4 — تصمیم اجرایی بعدی
1. CI و OpenNext روی exact head جاری PASS هستند؛ اجرای دوبارهٔ همان CI بدون تغییر کد لازم نیست.
2. Canonical Preview workflow را هنوز dispatch نکنید: شواهد read-only جاری نشان می‌دهد App schema parity هنوز به PASS نرسیده و workflow طبق طراحی fail-closed خواهد ماند؛ dispatch مجدد بدون رفع drift فقط همان Gate را دوباره متوقف می‌کند.
3. برای Migrationهای 1 تا 3، بررسی catalog/provenance و postconditionها تکمیل‌تر شده، اما Ledger entry مفقود است. هر تصمیم `migrate resolve --applied` یک write مستقل است و همچنان به Backup Gate تازه، بازبینی نهایی و مجوز صریح جداگانه نیاز دارد.
4. برای Migrationهای 4 تا 6، باید طرح اجرای دقیق و ترتیب migration با بررسی مصرف‌کنندگان runtime، defaults، uniqueness، FKها و اثرات lock آماده شود؛ اجرای واقعی فقط پس از Backup Gate و مجوز صریح جداگانه مجاز است.
5. پس از تصمیم مجاز دربارهٔ هر شش Migration، paired read-only diagnostics باید روی exact SHA همان اقدام اجرا شود؛ فقط پس از PASS شدن App و Store parity، Canonical Preview workflow، Worker deploy، health/E2E و سپس مقایسهٔ latency مجاز است.
6. هیچ Production deployment، Main change، PR merge، Secret/B2 write، Backup/Restore تکراری یا Branch جدید در این checkpoint مجاز یا انجام نشده است.

**مرز عملیات بخش 16.94:** OPS-001 و Migration SQLهای شش‌گانه و reconciliation SQL روی exact Integration head خوانده شدند؛ GitHub Workflowها و PR/refs فقط‌خواندنی بررسی شدند؛ App و Store migration ledger و catalog/data postconditionهای App فقط با SELECT خوانده شدند. هیچ DDL، DML، `migrate resolve`، Migration، Seed، Backup/Restore، Worker deployment، Secret change، B2 write، Production operation، Main ref change، PR merge یا Branch creation انجام نشد.


### 16.95 — تأیید پایان Workflowهای پس از ثبت بخش 16.94 و Gate اجرایی بعدی — 2026-12-26 (version 3.82)

#### 16.95.1 — Workflowهای commit مستندسازی
- commit هدف: `4b77b089daf041a15ea43f997ede36f1681936b0` روی شاخهٔ canonical Integration.
- CI مربوط به push، Run #51999874843، با conclusion=SUCCESS پایان یافت.
- CI مربوط به pull_request، Run #51999881127، با conclusion=SUCCESS پایان یافت.
- OpenNext runtime integration proof مربوط به push، Run #51999874997، با conclusion=SUCCESS پایان یافت.
- در هر دو CI، Jobهای `verify`، `phase-tests`، `audit-transaction`، `tls-proof`، `docker-build-proof` و `Workerd runtime smoke (no database)` موفق شدند؛ Cloudflare compatibility گزارش report-only موفق داشت.
- Jobهای `Preview read-only paired migration diagnostics` و `Legacy archive inventory (read-only)` در هر دو CI با وضعیت SKIPPED خاتمه یافتند؛ این وضعیت را نباید PASS یا اجرای diagnostics تلقی کرد.
- در OpenNext proof، Job `OpenNext real-route smoke (no DB credentials)` موفق شد.
- برای commit فوق هیچ Run از نوع `workflow_dispatch` یافت نشد؛ بنابراین Canonical Preview deploy، paired live Preview diagnostics، Worker deploy، health checks و authenticated listing-wizard acceptance روی این commit اجرا نشده‌اند.

#### 16.95.2 — وضعیت و مرز اقدام
- این نتایج تأیید می‌کنند CI و OpenNext روی commit مستندسازی موفق‌اند؛ اما هیچ تغییری در نتیجهٔ Schema drift ثبت‌شده در §16.94 ایجاد نمی‌کنند.
- وضعیت App Preview همچنان شامل postconditionهای موجود ولی ledger نامعلوم برای Migrationهای 1 تا 3 و Schema drift واقعی برای Migrationهای 4 تا 6 است؛ Store parity در Runهای اخیر دوباره اجرا نشده، چون Jobهای paired diagnostics SKIPPED بوده‌اند.
- بنابراین گام بعدی فنی، اجرای Migration یا dispatch کورکورانهٔ Canonical Preview نیست؛ بلکه تکمیل پروندهٔ اجرایی هر Migration، آماده‌سازی Backup Gate مختص تغییر دیتابیس و اخذ مجوز مستقل برای هر write است.
- برای Migrationهای 1 تا 3، پیش از هر `migrate resolve --applied` باید provenance و تمام postconditionهای SQL به‌صورت مستقل و بدون ابهام تأیید شوند. برای Migrationهای 4 تا 6 باید مصرف‌کنندگان runtime، defaults، constraints، FK targets و lock/impact بررسی شوند.
- پس از مجوز و اجرای مجاز هر مرحله، paired App/Store diagnostics باید روی exact SHA همان مرحله PASS شود؛ تنها بعد از آن Canonical Preview deploy و آزمون‌های end-to-end و latency قابل انجام‌اند.
- هیچ Migration، `migrate resolve`، DDL/DML، Seed، Backup/Restore، Worker deployment، Secret/B2 write، Production operation، Main change، PR merge یا Branch creation در این checkpoint انجام نشد.

**مرز عملیات بخش 16.95:** OPS-001 کامل خوانده شد؛ سه Workflow Run و Jobهایشان فقط‌خواندنی بررسی شدند؛ فقط همین سند روی Integration به‌روزرسانی شد. هیچ دیتابیس یا محیط اجرایی تغییر نکرد.


### 16.96 — تکمیل بررسی forensic شش Migration در App Preview و آماده‌سازی Backup Gate — 2026-12-26 (version 3.83)

#### 16.96.1 — مرجع کد و صحت فایل‌های Migration
- شاخهٔ canonical Integration در شروع این checkpoint روی SHA 3e1ad246542529f05de8795383b81c8362b7cb26 بود.
- هر شش فایل migration.sql و .github/scripts/preview-schema-reconciliation.sql از همین ref خوانده شدند؛ فایل‌ها در این بررسی تغییر نکردند.
- Blob SHA فایل‌های Migration به‌ترتیب:
  1. 20261207130000_sell7_dynamic_attributes_listing_link: 2ddfe95e3d67a488e1ae827250ec02e814b97f33
  2. 20261208190000_monthly_listing_quotas_and_featured_expiry: 4446c060e69a868b27e421217397eda8fe883f8b
  3. 20261210120000_add_listing_quota_runtime_schema: 14134d1aaca9446b676b1016e56caf592123700d
  4. 20261210193000_sell7_b2_upload_grants: c5f1202c15f14be90bad0b5b2308797dc847c125
  5. 20261212120000_add_homepage_layout_settings: 5a86f3cc45faf5b6a5906e1e93fd48a405cfaed9
  6. 20261212130000_add_private_auction_invitations: 46af319e52ff89bcda9b13cd1922adff9e02a0e2
- Blob SHA اسکریپت diagnostics: 3bca73f87dbdfd93d376f834fa001ad609b3ad5b. Blob SHA prisma/schema.prisma: 6208b1f08c2e985ff3df81f9b99a8b46aab6a9f3.

#### 16.96.2 — Ledger و منشأ تاریخی Migrationهای 1 تا 3
- App Preview ledger دوباره مستقیماً با SELECT خوانده شد: 16 Migration موفق، صفر unfinished و صفر rolled-back. هر شش Migration موضوع این reconciliation در Ledger فاقد entry هستند.
- Store Preview ledger: سه Migration موفق، صفر unfinished و صفر rolled-back.
- Git history زمان ورود فایل‌های 1 تا 3 را نشان می‌دهد: Migration 1 در commit bdfce52f711b07d29997ba37d4b55469c024f901، Migration 2 در 96e43a524fb0147de578fc4118d8444792f93871 و Migration 3 در 3a71e952ccf4e52bbd7c1083b7a9f886b540f888.
- Migrationهای 4 و 6 در commit 5c9610b46a6cd6983682d1e6ad5d6d6d9dd22062 و Migration 5 در e8667094ba92b57750bdb681a19cf7e787c49948 ثبت شده‌اند.
- دو Migration جدیدتر 15 دسامبر در App ledger با موفقیت ثبت شده‌اند: 20261215120000_marketplace_manual_and_configurable_zarinpal و 20261215150000_listing_campaign_and_terms_consent. در Git tree commitهای افزودن این دو فایل جدیدتر، مسیرهای هر شش Migration قدیمی نیز موجود بوده‌اند.
- این توالی Git/ledger منشأ اجرای واقعی شش Migration قدیمی روی همین App Preview DB را اثبات نمی‌کند؛ اجرای یکپارچهٔ migrate deploy روی tree حاوی همهٔ این فایل‌ها نیز با وضعیت فعلی Ledger قابل استنتاج نیست. علت دقیق اختلاف—اجرای SQL از مسیر دیگر، اجرای روی tree/هدف متفاوت یا تغییر تاریخی Ledger—از شواهد موجود قابل تعیین نیست.
- Disposition: provenance هر سه Migration اول همچنان UNKNOWN است. وجود postcondition فیزیکی به‌تنهایی مجوز migrate resolve --applied نیست. تا ارائهٔ شاهد مستقل provenance و تأیید کامل postconditionها، هیچ Ledger write انجام نشود.

#### 16.96.3 — تطبیق دقیق postconditionهای Migrationهای 1 تا 3
1. Migration 1 — ساختار حاضر / Ledger مفقود / provenance نامعلوم
   - SellIn7DaysApplication.attributeValues JSONB NULL و listingId TEXT NULL حاضرند؛ index با تعریف مورد انتظار موجود است.
   - FK دقیق موجود: ON UPDATE CASCADE ON DELETE SET NULL.
   - یک SellIn7DaysApplication در DB وجود دارد؛ در snapshot فعلی هیچ‌یک از دو فیلد مقدار غیر NULL ندارد و orphan listing link مشاهده نشد.
   - این شواهد physical parity را تأیید می‌کنند، نه اینکه همین Migration از مسیر رسمی اجرا شده باشد.

2. Migration 2 — ساختار و مقادیر پلن حاضر / Ledger مفقود / provenance نامعلوم
   - ستون SubscriptionPlan.monthlyOrdinaryListings INTEGER NOT NULL DEFAULT 0، ستون‌های Listing.featuredUntil TIMESTAMP(3) NULL و featuredSource TEXT NOT NULL DEFAULT 'NONE'، جدول ListingQuotaUsage، PK و هر دو index حاضرند.
   - نبود FK از ListingQuotaUsage.listingId عمدی و مطابق Prisma schema است؛ حذف آگهی نباید سهمیه را refund کند.
   - مقادیر پلن‌ها دقیقاً BASIC=(2 ordinary,0 featured)، PRO=(2,4)، PREMIUM=(4,8) هستند.
   - SQL این Migration دو UPDATE داده‌ای روی SubscriptionPlan دارد؛ مقادیر فعلی مطابق postcondition هستند، ولی منشأ تاریخی UPDATEها از وضعیت فعلی قابل اثبات نیست.

3. Migration 3 — postconditionهای ساختار/backfill عمدتاً سازگار / Ledger مفقود / provenance نامعلوم
   - ListingQuotaUsage دارای 9 ردیف (5 ORDINARY و 4 FEATURED)، صفر listingId تهی و صفر listingId تکراری است.
   - هر 5 ردیف ORDINARY دارای sellerId و periodStart سازگار با seller و ماه UTC تاریخ ایجاد Listing متناظر هستند. یک ردیف به Listingای متصل است که اکنون featured=true و featuredSource=ADMIN دارد؛ زمان ثبت usage حدود 25ms پس از ایجاد Listing است. این وضعیت می‌تواند ناشی از تغییر وضعیت بعد از ایجاد آگهی باشد و به‌تنهایی خطای backfill را اثبات نمی‌کند.
   - شمارش سادهٔ فعلی 4 آگهی عادی ماه جاری در برابر 5 ردیف ORDINARY می‌دهد؛ اختلاف یک‌ردیفی به همان Listing فعلیِ featured متصل است. این اختلاف باید در تحلیل رفتار quota و lifecycle حفظ شود و نباید به‌عنوان رکورد اضافی حذف شود.
   - 8 Listing ویژه با source=ADMIN و صفر Listing ویژه با source=NONE مشاهده شد. 4 ردیف FEATURED نیز به Listingهای فعلی featured متصل‌اند.
   - شواهد با وضعیت داده سازگارند، اما اجرای تاریخی دقیق DML این Migration و provenance آن را ثابت نمی‌کنند.

#### 16.96.4 — Migrationهای 4 تا 6: اثر، مصرف‌کنندگان و پیش‌شرط‌ها
4. Migration 4 — sell7_b2_upload_grants / REAL_PENDING_SCHEMA_DRIFT
   - ستون SellIn7DaysApplication.mediaAssetIds و جدول SellIn7DaysUploadGrant همراه سه index و FK آن غایب‌اند.
   - مصرف‌کنندگان مستقیم بررسی شدند: upload-intent رکورد grant ایجاد می‌کند؛ uploads با tokenHash جست‌وجو و uploadCount را به‌صورت شرطی افزایش/کاهش می‌دهد؛ مسیر admin media، mediaAssetIds و رابطهٔ uploadGrant را می‌خواند.
   - یک application موجود است؛ Migration ستون nullable اضافه می‌کند و backfill ندارد، پس رکورد موجود بدون mediaAssetIds باقی می‌ماند.
   - جدول جدید خالی ایجاد خواهد شد؛ tokenHash unique، applicationId nullable و unique، index روی (expiresAt, consumedAt) و FK با ON DELETE SET NULL ON UPDATE CASCADE لازم‌اند. updatedAt در SQL default ندارد و Prisma هنگام ایجاد grant مقدار آن را مدیریت می‌کند.
   - اجرای این Migration برای فعال‌شدن مسیر grant/upload لازم است؛ بدون آن مسیرهای مذکور می‌توانند با 503 مواجه شوند.

5. Migration 5 — add_homepage_layout_settings / REAL_PENDING_SCHEMA_DRIFT
   - جدول HomepageLayoutSettings وجود ندارد.
   - API مدیریت spacing در GET نبود رکورد را با شش مقدار NULL بازمی‌گرداند؛ PUT از upsert روی id=main استفاده می‌کند.
   - SQL جدول singleton با CHECK برابر id=main می‌سازد و یک INSERT اولیه با شش padding برابر صفر انجام می‌دهد؛ ON CONFLICT DO NOTHING فقط تکرار همان singleton را بی‌اثر می‌کند.
   - این Migration یک data write مشخص دارد. پیش از اجرا، مقدار اولیهٔ صفر باید در پذیرش بصری Preview کنترل شود؛ هیچ رکورد تنظیمات قبلی برای حفظ/انتقال در DB فعلی وجود ندارد.

6. Migration 6 — add_private_auction_invitations / REAL_PENDING_SCHEMA_DRIFT
   - پنج ستون Auction (visibility, sealedBids, sellerDecision, sellerDecisionAt, sellerDecisionById)، index مربوط و جدول AuctionInvite با سه index و سه FK غایب‌اند.
   - مصرف‌کنندگان runtime بررسی شدند: ایجاد/ویرایش Auction، کنترل bid خصوصی/sealed، انتخاب و ارسال invitation، و تصمیم نهایی فروشنده از این ستون‌ها/جدول استفاده می‌کنند.
   - Auction فعلی صفر ردیف دارد؛ User چهار و Company صفر ردیف دارند. PK هر سه جدول Auction/User/Company از نوع TEXT و دارای PK است؛ SellIn7DaysApplication نیز TEXT PK دارد.
   - defaultهای ستون‌های non-null به‌ترتیب PUBLIC، false و PENDING هستند؛ چون Auction فعلی خالی است، backfill ردیف موجود در snapshot فعلی نداریم.
   - FKهای AuctionInvite به Auction و User با CASCADE و به Company با SET NULL تعریف شده‌اند. invitedById و sellerDecisionById در Prisma schema relation/FK ندارند و Migration نیز برایشان FK نمی‌سازد.
   - پیش از اجرا، catalog target keys و قفل‌های فعال دوباره بررسی شوند؛ CREATE INDEX و ALTER TABLE نیازمند lock هستند، هرچند اندازهٔ فعلی Auction حدود 24KB است.

#### 16.96.5 — Backup Gate اختصاصی این Migration batch
- فهرست automated backupهای Prisma برای App Preview در زمان بررسی خالی بود.
- PITR برای App Preview در دسترس بود: windowHours=12، retentionDays=0، بازهٔ گزارش‌شده 2026-12-26T08:09:53.249Z تا 2026-12-26T19:59:53.249Z.
- Backup/Restore عمومی قبلی تکرار نشد. هیچ backup، restore یا recovery database جدیدی در این checkpoint ساخته نشد.
- Gate لازم پیش از نخستین write دیتابیس: زمان newest PITR و قابلیت restore دقیقاً قبل از عملیات دوباره خوانده شود؛ سپس یا recovery copy اختصاصی از همان App Preview DB در مقصد ایزوله ساخته و قابل‌خواندن بودن آن تأیید شود، یا backup قبلی فقط در صورتی پذیرفته شود که تعلق آن به همین DB و تازگی آن نسبت به دادهٔ فعلی اثبات شده باشد. این recovery copy یک عملیات مستقل و نیازمند مجوز صریح است.
- پیش از DDL، snapshot خواندنی از Ledger، ستون‌ها، indexها، constraintها، row countها و داده‌های حساس به backfill ثبت شود. پس از هر Migration، diagnostics و row-count/postcondition مقایسه شوند.
- به‌دلیل نبود automated backup در فهرست فعلی، صرفاً به PITR window یا backup آفلاین قدیمی بدون تطبیق timestamp/DB identity تکیه نشود.

#### 16.96.6 — ترتیب اجرایی و توقف ایمن
1. Migrationهای 1 تا 3: هیچ migrate resolve انجام نشود تا provenance و postconditionهای دقیق با شاهد مستقل حل شوند؛ SQL خام آن‌ها نیز دوباره اجرا نشود.
2. Migrationهای 4 تا 6: پس از Backup Gate و مجوز مستقل، به‌ترتیب timestamp و با کنترل locks/constraints اجرا شوند.
3. پس از هر write، paired App/Store schema diagnostics روی exact SHA همان مرحله اجرا شود؛ SKIPPED معادل PASS نیست.
4. فقط پس از PASS شدن paired diagnostics، Canonical Preview workflow و deploy محافظت‌شده مجاز است؛ سپس health/E2E پنل، upload و Sell7، homepage spacing، auction invitation و listing wizard و در پایان latency مقایسه‌ای اجرا شوند.
5. PR #777 همچنان protected acceptance vehicle است و بدون مجوز جداگانه merge نمی‌شود. Main، Production، secrets و B2 در دامنهٔ این کار نیستند.

مرز عملیات بخش 16.96: OPS-001، شش فایل Migration، reconciliation SQL، Prisma schema و مصرف‌کنندگان runtime روی Integration فقط‌خواندنی بررسی شدند؛ App و Store ledger، catalog، constraints، row counts و postconditionها فقط با SELECT خوانده شدند؛ وضعیت PITR و automated backups فقط خوانده شد. فقط OPS-001 در شاخهٔ موجود Integration به‌روزرسانی شد. هیچ migrate resolve، DDL/DML، Migration، Seed، Backup/Restore، recovery database، Worker deployment، Secret/B2 write، Production operation، Main change، PR merge یا Branch creation انجام نشد.


## 16.97 — تکمیل Recovery Copy مستقل و اعتبارسنجی paired App Preview — 2026-12-27

### 16.97.1 — مشخصات Recovery Copy و PITR

- منبع: App Preview، database ID `db_ew8d6duermpt125paxaqorr9` در پروژهٔ `heavix-app-preview` (`proj_ixevv7dtzykr8qbj3xdxpcbq`).
- نقطهٔ بازیابی انتخاب‌شده از PITR: `2026-12-26T20:10:49.896Z`.
- Recovery Copy مستقل: `heavix-app-preview-recovery-20261226-2010z`، database ID `db_su9s4t203ehxbfexq1ykurnh`، همان پروژه و منطقهٔ Europe (Frankfurt / eu-central-1).
- زمان ایجاد گزارش‌شده: `2026-12-26T20:20:30.690Z`.
- وضعیت ابتدا در حال بازیابی بود و در بررسی بعدی به `ready` رسید. فقط پس از مشاهدهٔ READY، اتصال و بررسی SQL فقط‌خواندنی انجام شد.
- این Recovery Copy از PITR ساخته شده و backup عمومی یا automated backup جدیدی نیست؛ وضعیت خالی فهرست automated backupها و `retentionDays=0` که در بخش 16.96 ثبت شده بود، به‌عنوان واقعیت تاریخی حفظ می‌شود.

### 16.97.2 — نتیجهٔ مقایسهٔ فقط‌خواندنی منبع و Recovery Copy

در هر دو دیتابیس، در queryهای مقایسه‌ای یکسان و فقط‌خواندنی، موارد زیر یکسان به‌دست آمد:

- `_prisma_migrations`: تعداد 16 ردیف؛ هر 16 دارای `finished_at`، بدون rollback و بدون migration نیمه‌تمام.
- شش Migration مورد بررسی بخش 16.96 همچنان در Ledger غایب‌اند.
- `ListingQuotaUsage`: تعداد 9 ردیف؛ 5 مورد `ORDINARY` و 4 مورد `FEATURED`.
- `SellIn7DaysApplication`: یک ردیف؛ `Auction`: صفر؛ `User`: چهار؛ `Company`: صفر؛ `Listing`: هجده.
- مقادیر `monthlyOrdinaryListings`: BASIC=2، PRO=2 و PREMIUM=4.
- فهرست indexهای موجود و ساختار فیزیکی مورد بررسی نیز در دو طرف همسان بود.

### 16.97.3 — تأیید postconditionهای موجود و مرز Migrationهای 4 تا 6

- آثار فیزیکی Migrationهای 1 تا 3 در Recovery Copy حاضرند: ستون‌های `attributeValues` و `listingId`، ایندکس و FK مربوط با `ON UPDATE CASCADE ON DELETE SET NULL`؛ ستون `monthlyOrdinaryListings`، `featuredUntil` و `featuredSource`؛ جدول و ایندکس‌های `ListingQuotaUsage` و مقادیر فعلی طرح‌های اشتراک.
- این تطبیق فقط وجود postconditionهای فعلی را ثابت می‌کند؛ provenance تاریخی اجرای Migrationهای 1 تا 3، اجرای UPDATEهای تاریخی یا زمان ایجاد داده‌ها را ثابت نمی‌کند. بنابراین ابهام provenance باز است و هیچ `migrate resolve --applied` یا اجرای مجدد SQL برای Migrationهای 1 تا 3 مجاز/انجام‌شده تلقی نمی‌شود.
- Migration 4 هنوز اجرا نشده است: `mediaAssetIds` و جدول `SellIn7DaysUploadGrant` در هر دو طرف غایب‌اند.
- Migration 5 هنوز اجرا نشده است: جدول `HomepageLayoutSettings` در هر دو طرف غایب است.
- Migration 6 هنوز اجرا نشده است: پنج ستون جدید Auction و جدول `AuctionInvite` در هر دو طرف غایب‌اند.

### 16.97.4 — تصمیم Gate و اقدامات بعدی

- **Recovery Copy sub-gate: PASS**؛ Recovery Copy مستقل به READY رسید و queryهای ساختار، Ledger، شمارش‌ها و داده‌های حساس به reconciliation با App Preview منبع همسان بودند.
- **Migration write gate: NOT GRANTED**؛ این PASS مجوز اجرای Migration، تغییر Ledger، DDL/DML، Seed یا deploy نیست. پیش از هر write واقعی باید PITR point و قابلیت بازیابی در همان زمان دوباره بررسی، lock/constraintها کنترل و snapshot نهایی همان لحظه ثبت شود.
- گام بعدی فقط ادامهٔ بررسی forensic منشأ Migrationهای 1 تا 3 و آماده‌سازی اجرای کنترل‌شدهٔ Migrationهای 4 تا 6 است؛ اجرای Migrationهای 4 تا 6 نیازمند مجوز صریح جداگانه است.
- Recovery Copy و منبع با SELECT بررسی شدند؛ هیچ داده‌ای در هیچ‌یک تغییر نکرد. هیچ Migration، `migrate resolve`، DDL، DML، Seed، Worker deploy، Secret/B2 write، Production operation، Main change، PR merge یا Branch creation انجام نشد.

مرز ثبت بخش 16.97: یک Recovery Copy مستقل از PITR ساخته شد؛ وضعیت آن تا READY پیگیری شد؛ فقط SELECT روی Recovery Copy و App Preview منبع اجرا شد؛ فقط OPS-001 در شاخهٔ canonical Integration به‌روزرسانی می‌شود. هیچ تغییر دیتابیس یا انتشار برنامه انجام نشد.


## 16.98 — تکمیل forensic تاریخچهٔ Migrationها و ممیزی Migration Gate v2 — 2026-12-27

### 16.98.1 — بررسی اجرای Preview در زمان معرفی شش Migration

- GitHub Actions Run `47830020355` در 2026-12-07 روی commit `bdfce52f711b07d29997ba37d4b55469c024f901`، یعنی commit معرفی Migration اول، با موفقیت Worker Preview را build/deploy کرد. جمع‌بندی همان اجرا صریحاً ثبت کرده است: `Database migrations/seeds: not invoked`. این اجرا شاهد اجرای Migration اول روی دیتابیس نیست.
- GitHub Actions Run `48156534991` در 2026-12-08 روی commit `96e43a524fb0147de578fc4118d8444792f93871` در بررسی مسیر جزئیات آگهی شکست خورد. فهرست مراحل آن شامل اجرای Migration نیست و مرحلهٔ B2 diagnostic نیز skipped شد؛ بنابراین شاهد اجرای Migration دوم نیست.
- برای بازهٔ 2026-12-07 تا 2026-12-12، پرس‌وجوی GitHub Actions هیچ run با event برابر `workflow_dispatch` برنگرداند. این فقط وضعیت تاریخچهٔ Actions را توصیف می‌کند و اجرای دستی خارج از GitHub Actions یا SQL مستقیم را رد نمی‌کند.
- نتیجهٔ محدود و معتبر: دو اجرای Preview بررسی‌شده، علت وجود postconditionهای Migrationهای 1 تا 3 را توضیح نمی‌دهند. منشأ واقعی ایجاد این ساختارها همچنان نامعلوم است؛ هیچ فرضی دربارهٔ اجرای دستی، `db push` یا SQL مستقیم به‌عنوان واقعیت ثبت نمی‌شود.

### 16.98.2 — Run #5 تشخیصی 2026-12-19 و علت شکست آن

- GitHub Actions Run `50532981777` روی commit `8ca3f207f4635b3ca78ded9b1c2cb89080c36d3d`، workflow برابر `.github/workflows/heavix-preview-readonly-reconciliation.yml`، در مرحلهٔ «Compare both Preview schemas with Prisma models» شکست خورد.
- کنترل هویت دقیق App و Store Preview و TLS موفق بود؛ بررسی Ledger فقط‌خواندنی 16 Migration موفق در App و 3 Migration موفق در Store را نشان داد. هر شش Migration مورد بررسی در Ledger ثبت نشده بودند.
- خروجی schema reconciliation نشان داد postconditionهای فیزیکی Migrationهای 1 تا 3 موجودند و اشیای Migrationهای 4 تا 6 غایب‌اند. خروجی Prisma diff در App سه جدول `AuctionInvite`، `HomepageLayoutSettings` و `SellIn7DaysUploadGrant)، پنج ستون جدید Auction، ستون `mediaAssetIds)، indexها و FKهای مربوط را به‌عنوان تفاوت نشان داد. Store diff برابر «No difference detected» بود.
- همان diff یک اختلاف مستقل دیگر نیز نشان داد: default دیتابیس برای `BuyRequestAttributeValue.updatedAt` برابر `CURRENT_TIMESTAMP` بود، در حالی که Prisma schema آن زمان default نداشت.
- این workflow فقط‌خواندنی بود و در لاگ صریحاً اعلام کرد: `Read-only Preview reconciliation found drift. No database changes were made.` بنابراین Run #5 هیچ Migration یا اصلاح دیتابیسی انجام نداده است.

### 16.98.3 — رفع اختلاف تاریخی BuyRequestAttributeValue.updatedAt

- Commit `3703d9aabdf6c6623a84b5fe166f1cb17221e4f8` در 2026-12-22، مدل `BuyRequestAttributeValue.updatedAt` را از `DateTime @updatedAt` به `DateTime @default(now()) @updatedAt` تغییر داد تا با Migration موجود همسو شود.
- در بررسی فقط‌خواندنی 2026-12-27، هم App Preview منبع و هم Recovery Copy مقدار دیتابیسی `CURRENT_TIMESTAMP` را برای همین ستون گزارش کردند؛ بنابراین آن اختلاف تاریخیِ مشخص در کد فعلی اصلاح شده است.
- هنوز `prisma migrate diff` کامل روی exact SHA فعلی اجرا نشده است؛ پس این اصلاح را نباید معادل PASS کامل Schema parity دانست. تفاوت‌های مربوط به Migrationهای 4 تا 6 همچنان عمداً باقی‌اند.

### 16.98.4 — ممیزی کد Migration Gate v2

- Workflow موجود: `.github/workflows/app-preview-migration-gate-v2.yml`؛ validator: `scripts/ops/validate-app-preview-migration-gate.mjs`؛ runner: `scripts/ops/run-app-preview-migration-gate.sh`.
- Validator، شاخهٔ canonical Integration، برابری source SHA با GitHub SHA، فهرست دقیق 22 پوشهٔ Migration و SHA-256 دقیق SQL انتخاب‌شده را کنترل می‌کند.
- Migrationهای 1 تا 3 فقط با عملیات `RECONCILE_ALREADY_PRESENT` پذیرفته می‌شوند و runner پیش از عملیات، postcondition فیزیکی اختصاصی را بررسی می‌کند؛ سپس عملیات آن‌ها `prisma migrate resolve --applied` است، نه اجرای SQL تاریخی.
- Migrationهای 4 تا 6 فقط با عملیات `APPLY_ONE_PENDING` پذیرفته می‌شوند؛ runner ابتدا نبودن اشیای هدف را کنترل می‌کند و سپس فقط همان Migration انتخاب‌شده را از طریق `prisma migrate deploy` اجرا می‌کند. پوشه‌های پنج Migration دیگر برای محدود کردن discovery موقتاً quarantine می‌شوند.
- پیش از مرحلهٔ اجرا، workflow v2 یک backup رمزگذاری‌شدهٔ App Preview از همان exact SHA می‌خواهد: run موفق و مشخص، read-back شیء B2 و checksum، provenance امضاشده، manifest مقید به database identity و migration operation، و attestation بازیابی آفلاین روی PostgreSQL موقت. backup باید حداکثر شش ساعت عمر داشته باشد. اجرای عملیات در Environment محافظت‌شدهٔ `heavix-preview-deploy` قرار دارد.
- PITR Recovery Copy ثبت‌شده در بخش 16.97 به‌تنهایی جایگزین این مدرک B2 و attestation مورد انتظار workflow v2 نیست. backupهای موفق قدیمی نیز به‌دلیل عدم تطبیق exact SHA و/یا عمر بیش از شش ساعت قابل استفاده برای این Gate نیستند.
- در فهرست 818 اجرای GitHub Actions از 2026-12-21 تا 2026-12-27، هیچ اجرای workflow با نام Migration Gate v2 پیدا نشد. بنابراین این Gate هنوز در Actions اجرا و اثبات نشده است.

### 16.98.5 — تصمیم اجرایی و توقف ایمن

- منشأ تاریخی Migrationهای 1 تا 3 همچنان **UNKNOWN** است. postconditionهای موجود برای تصمیم فنی مهم‌اند، اما به‌تنهایی ثابت نمی‌کنند SQL همان Migrationها چه زمانی یا با چه ابزار/فرآیندی اجرا شده است. `migrate resolve --applied` همچنان نیازمند تصمیم و مجوز صریح جداگانه است.
- برای Migrationهای 4 تا 6، Gate v2 از نظر کد مسیر اجرای تک‌Migration با precondition/backup/restore evidence را تعریف کرده است؛ اما نه backup B2 تازه و مقید به exact SHA نهایی این سند ایجاد شده و نه خود Gate v2 اجرا شده است.
- این به‌روزرسانی فقط forensic تاریخچه، workflowها، commitها و لاگ‌ها را ثبت می‌کند. هیچ backup یا B2 write، Migration، `migrate resolve`، DDL/DML، Seed، Worker deploy، Secret change، Production operation، Main change، PR merge یا Branch creation انجام نشده است.
- گام بعدی مجاز بدون تغییر دیتابیس: تکمیل تطبیق exact-SHA و آماده‌سازی مدرک backup موردنیاز Gate. ایجاد backup B2 و اجرای هر عملیات Migration، مجوزهای جداگانه می‌خواهند.

مرز ثبت بخش 16.98: GitHub Actions logs و commit history فقط‌خواندنی بررسی شدند؛ App Preview و Recovery Copy فقط با SELECT بررسی شدند؛ کد Gate v2 فقط خوانده شد؛ هیچ دیتابیس یا منبع ذخیره‌سازی تغییر نکرد.


## 16.99 — بازسازی مسیر محتمل schema push و Seed سهمیه در App Preview — 2026-12-27

### 16.99.1 — تطبیق دقیق Preview schema با وضعیت فیزیکی دیتابیس

- در commit `17c51b3a8c415c0767b58921b95ee49ebed4281b` (2026-12-10 09:44:34Z)، فایل `prisma/preview-schema.prisma` شامل این ساختارها بود: `SellIn7DaysApplication.attributeValues`، `listingId)، `SubscriptionPlan.monthlyOrdinaryListings`، `Listing.featuredUntil)، `featuredSource` و جدول `ListingQuotaUsage`.
- همان فایل در آن commit هنوز `mediaAssetIds)، `SellIn7DaysUploadGrant)، `HomepageLayoutSettings)، `AuctionInvite) یا ستون‌های Auction مربوط به Migration 6 را نداشت.
- وضعیت فیزیکی App Preview در بررسی 2026-12-27 دقیقاً همین مرز را نشان می‌دهد: ساختارهای Migrationهای 1 و 2 موجود و ساختارهای Migrationهای 4 تا 6 غایب‌اند. Migration 3 در این بازه ساختار جدیدی فراتر از ساختار Migration 2 اضافه نمی‌کند؛ SQL آن عمدتاً idempotent است و علاوه بر کنترل/تکمیل ستون‌ها و جدول، عملیات داده‌ای backfill دارد.
- تاریخچهٔ تغییرات `preview-schema.prisma` این تطبیق را تقویت می‌کند: Migration 1 در commit `bdfce52f711b07d29997ba37d4b55469c024f901` (2026-12-07) به Preview schema اضافه شد؛ Migration 2 در `96e43a524fb0147de578fc4118d8444792f93871` (2026-12-08) اضافه شد؛ اشیای Migration 4 و 6 در `5c9610b46a6cd6983682d1e6ad5d6d6d9dd22062` (2026-12-12) و جدول Migration 5 در `e8667094ba92b57750bdb681a19cf7e787c49948` (2026-12-12) به Preview schema افزوده شدند. دیتابیس فعلی اشیای افزوده‌شده در 12 دسامبر را ندارد.

### 16.99.2 — مسیر db:push:preview به‌عنوان توضیح اصلی Ledger gap

- `package.json` در commit `17c51b3...` دارای script زیر بود: `db:push:preview = prisma db push --skip-generate --schema=prisma/preview-schema.prisma`. این script از حداقل commit `1286eb6c1bd954a27b3c1f0847a4fec8cefad692` در 2026-11-15 وجود داشته و در آن commit گزینهٔ `--accept-data-loss` از آن حذف شده بود.
- `prisma db push` ساختار فیزیکی را با Prisma schema همگام می‌کند، اما رکوردهای اجرای Migration در `_prisma_migrations` ایجاد نمی‌کند. بنابراین این مسیر می‌تواند به‌تنهایی وضعیت «ساختار موجود، Ledger فاقد Migration» را ایجاد کند.
- تطبیق فعلی دیتابیس با نسخهٔ Preview schema در 2026-12-10، همراه با غیبت اشیای افزوده‌شده در 2026-12-12، با این سناریو سازگار است که `db:push:preview` در بازهٔ 7 تا 10 دسامبر اجرا شده باشد و پس از افزوده‌شدن Migrationهای 4 تا 6 دوباره اجرا نشده باشد.
- هیچ لاگ مستقیم از اجرای `db:push:preview` در Actions یا خروجی shell در دست نیست. اجرای موفق Preview در 7 دسامبر و اجرای موفق Preview در 10 دسامبر هر دو صریحاً اعلام کرده‌اند Migration/Seed را اجرا نکرده‌اند. بنابراین منشأ out-of-band محتمل است، اما فرمان دقیق، زمان دقیق و اجراکننده **اثبات نشده‌اند**.
- **نتیجهٔ forensic:** `db:push:preview` محتمل‌ترین توضیح برای ساختارهای فیزیکی Migrationهای 1 و 2 بدون Ledger است؛ این نتیجه فرضیهٔ قوی است، نه سند اجرای قطعی. این script نباید اکنون روی App Preview اجرا شود؛ مسیر مجاز فعلی همان Migration Gate v2 و backup/restore محافظت‌شدهٔ بخش 16.98 است.

### 16.99.3 — شواهد اجرای Seed مستقل SubscriptionPlan

- فایل `prisma/seed-listing-quota-plans.ts` در commit `e3fcd7e5ed6aa5bae9a9dcd37c66071bee40cbf4` (09:42:20Z) اضافه و در `17c51b3a8c415c0767b58921b95ee49ebed4281b` (09:44:34Z) اصلاح شد.
- این Seed قبل از نوشتن، App Preview را با database OID و system identifier کنترل می‌کند و صریحاً وجود `ListingQuotaUsage` و ستون `SubscriptionPlan.monthlyOrdinaryListings` را شرط می‌گذارد. سپس سه طرح BASIC/PRO/PREMIUM را upsert می‌کند.
- در `pg_stat_statements` منبع App Preview، آمار reset از `2026-11-06T07:49:47.830Z` بود و `track=top` و `track_utility=on` گزارش شد. یک statement با امضای SQL متناظر با upsert سه‌ردیفی `SubscriptionPlan` ثبت شده است: `calls=1)، `rows=3)، `stats_since=2026-12-10T09:44:45.756Z`. این signature و زمان ثبت آماری با فایل Seed و commit آن تطابق قوی دارد؛ `stats_since` زمان آغاز ثبت آمار آن statement است و نباید بدون لاگ مستقل به‌عنوان timestamp قطعی اجرای فرمان تفسیر شود.
- در query آماری جداگانه در 2026-12-09، خواندن `SubscriptionPlan` صفر ردیف برگردانده بود؛ پس از statement سه‌ردیفی 2026-12-10، query خواندن planها سه ردیف برگرداند. این شواهد نشان می‌دهد سه طرح در این بازه با یک عملیات Seed/upsert ایجاد یا به‌روزرسانی شده‌اند.
- GitHub Actions Run `48517695717` روی همان commit در 09:44:37Z آغاز شد و موفق بود؛ summary آن صریحاً می‌گوید `Database migrations/seeds: not invoked`. پس این Seed از آن workflow اجرا نشده است. منبع اجرای دقیق/اجراکننده مشخص نیست و به‌احتمال زیاد یک اجرای out-of-band بوده است.
- این Seed فقط طرح‌های اشتراک را upsert می‌کند؛ schema نمی‌سازد و اجرای Migration 2 یا DMLهای Migration 3 را ثابت نمی‌کند. در نتیجه مقادیر فعلی BASIC/PRO/PREMIUM دیگر شاهدی برای اجرای UPDATEهای Migration 2 محسوب نمی‌شوند؛ plan rowها در query قبلی خالی بوده و سپس Seed آن‌ها را ساخته/به‌روزرسانی کرده است.

### 16.99.4 — مرز دانسته‌ها دربارهٔ Migration 3

- Migration 3 از نظر ساختار با Migration 2 هم‌پوشانی دارد و به‌صورت `IF NOT EXISTS` نوشته شده است. بخش داده‌ای آن شامل تبدیل Featuredهای legacy به `featuredSource='ADMIN'` و backfill ردیف‌های `ORDINARY` در `ListingQuotaUsage` است.
- 9 ردیف فعلی `ListingQuotaUsage` و مقادیر فعلی `featuredSource` با postconditionهای مورد انتظار سازگارند؛ اما هیچ شاهد مستقیم و مستقل پیدا نشد که این ردیف‌ها و updateها را به اجرای Migration 3 متصل کند. آن‌ها ممکن است از backfill، runtime یا مسیر داده‌ای دیگری آمده باشند.
- query-history موجود برای اثبات قطعی اجرای SQL Migration 3 کافی نیست. بنابراین provenance داده‌ای Migration 3 همچنان **UNKNOWN** می‌ماند؛ نه اجرای آن تأیید می‌شود و نه عدم اجرای آن.
- برای Migrationهای 1 و 2 نیز تطبیق schema و مسیر محتمل db push، منشأ قطعی ایجاد DDL را مشخص نمی‌کند. هیچ `migrate resolve --applied` مجاز یا انجام‌شده نیست.

### 16.99.5 — تصمیم اجرایی

- فرضیهٔ `db:push:preview` در بخش 16.100 رد شده است؛ مسیر دقیق ایجاد ساختارهای فیزیکی بدون Ledger هنوز اثبات نشده است. شواهد اجرای Seed مستقل plan در 10 دسامبر همچنان معتبر و جدا از schema provenance است.
- این نتیجه مجوز اجرای `db:push:preview`، `migrate resolve)، Migration، DDL/DML یا Seed جدید نیست.
- Migration 3 به‌علت ابهام در provenance backfill همچنان نیازمند بررسی جداگانه است. Migrationهای 4 تا 6 نیز همچنان pending هستند و اجرای آن‌ها فقط از مسیر Gate v2، پس از backup B2 تازه و attestation بازیابی روی exact SHA نهایی و مجوز صریح جداگانه مجاز خواهد بود.
- در این بررسی هیچ تغییری در دیتابیس، Ledger، B2، Worker، Secret، Main یا PR ایجاد نشد.

مرز ثبت بخش 16.99: فقط source history، commit diffs، package scripts، Preview schema snapshots، Actions logs و pg_stat_statements به‌صورت read-only بررسی شدند. هیچ دستور db push یا Migration/Seed اجرا نشد.


## 16.100 — اصلاح فرضیهٔ schema push و تعیین مرز مسیر PostgreSQL — 2026-12-27

### 16.100.1 — رد فرضیهٔ db:push:preview

- بررسی دقیق datasource فایل `prisma/preview-schema.prisma` نشان داد provider آن `sqlite` است، نه PostgreSQL؛ این فایل از `PREVIEW_DATABASE_URL` استفاده می‌کند.
- `db:push:preview` در `package.json` برابر `prisma db push --skip-generate --schema=prisma/preview-schema.prisma` است.
- `.zscripts/database-runtime-build.sh` این فرمان را با `PREVIEW_DATABASE_URL=file:$TARGET_DB_PATH` اجرا می‌کند تا فقط فایل SQLite داخل build artifact را مقداردهی کند. تست `tests/database-runtime-build.sh` نیز تصریح می‌کند که فقط build artifact تغییر کند و source project دست‌نخورده بماند.
- GitHub CI در مرحلهٔ «Validate and exercise the Preview SQLite schema» مقدار `PREVIEW_DATABASE_URL=file:/tmp/heavix-preview-schema-validation.db` می‌دهد و همان مسیر SQLite را اجرا می‌کند.
- بنابراین همسانی بخشی از مدل‌های `preview-schema.prisma` در commit 2026-12-10 با وضعیت PostgreSQL App Preview صرفاً تطبیق محتوای مدل‌هاست؛ این تطبیق **هیچ شاهدی** برای اجرای `db:push:preview` روی App Preview PostgreSQL نیست.
- فرضیهٔ بخش 16.99.2 مبنی بر اینکه `db:push:preview` علت Ledger gap بوده، صریحاً **WITHDRAWN / ردشده** است.

### 16.100.2 — مسیر PostgreSQL محتمل، اما اثبات‌نشده

- `prisma/schema.prisma` در commit 2026-12-10 از provider برابر `postgresql` و `DATABASE_URL` استفاده می‌کرد.
- script اصلی `db:push` در `package.json` برابر `prisma db push --schema=prisma/schema.prisma` است. این مسیر برخلاف `db:push:preview` از نظر فنی می‌تواند روی PostgreSQL اجرا شود و ساختار فیزیکی بسازد، بدون آنکه رکورد موفق در `_prisma_migrations` درج کند.
- فایل `.zscripts/dev.sh` در startup محلی، `bun run db:push` را اجرا می‌کند و پیش از آن target identity guard اختصاصی App Preview ندارد. اگر محیط اجرای آن به‌اشتباه یا عمداً `DATABASE_URL` را به App Preview متصل کرده باشد، این مسیر می‌توانسته schema را بدون Ledger همگام کند.
- با این حال، هیچ log یا command transcript از اجرای `db:push` اصلی روی App Preview پیدا نشد. GitHub CI فرمان‌های db push را با URLهای localhost/دیتابیس‌های موقت اجرا می‌کند؛ Preview deployment workflow نیز Migration/Seed را اجرا نکرده است. پس اجرای `db:push` اصلی روی App Preview فقط یک مسیر فنی ممکن است، نه واقعیت اثبات‌شده.
- توضیح‌های باقی‌مانده شامل اجرای out-of-band `db:push` اصلی با `DATABASE_URL` متصل به App Preview یا اجرای مستقیم DDL/SQL هستند. شواهد موجود بین این گزینه‌ها تمایز قطعی ایجاد نمی‌کند.

### 16.100.3 — جمع‌بندی اصلاح‌شدهٔ provenance

- Migration 1: postconditionهای فیزیکی در App Preview وجود دارند و در query-history از 2026-12-07 به بعد بررسی شده‌اند؛ ابزار/فرمان ایجاد آن‌ها مشخص نیست.
- Migration 2: ساختار فیزیکی شامل ستون‌ها و جدول سهمیه وجود دارد؛ query-history اجرای Seed مستقل طرح‌ها را پشتیبانی می‌کند، اما منشأ DDL Migration 2 را ثابت نمی‌کند.
- Migration 3: عملیات داده‌ای backfill همچنان UNKNOWN است؛ 9 ردیف quota و مقادیر `featuredSource` با postcondition سازگارند ولی منشأ آن‌ها ثابت نشده است.
- Migrationهای 4 تا 6: ساختارهای هدف همچنان در دیتابیس غایب‌اند و در Ledger نیز ثبت نشده‌اند.
- بنابراین عبارت دقیق وضعیت این است: **physical schema present without migration ledger; exact DDL provenance unknown**. نه `db:push:preview` و نه `db:push` اصلی به‌عنوان فرمان اجراشده ثبت نمی‌شوند.

### 16.100.4 — تصمیم ایمن

- هیچ `db:push:preview`، `db:push`، SQL مستقیم، Migration، `migrate resolve`، Seed، DDL یا DML در این بررسی اجرا نشد.
- هیچ‌یک از سه Migration اول تا زمان ارائهٔ شاهد provenance یا تصمیم صریح دربارهٔ پذیرش reconciliation با provenance نامعلوم، به Ledger افزوده نمی‌شود.
- مسیر عملیاتی فعلی برای Migrationهای 4 تا 6 همچنان Gate v2، backup رمزگذاری‌شدهٔ B2 تازه و مقید به exact SHA، attestation بازیابی آفلاین و مجوز صریح جداگانه است.

مرز ثبت بخش 16.100: بررسی datasource و package scripts، local dev shell، CI configuration و test harness فقط‌خواندنی بود؛ هیچ دستور schema push یا تغییر دیتابیس اجرا نشد.


## 16.101 — ارزیابی readiness و توقف ایمن Backup B2 پس از تأیید مالک — 2026-12-27

### 16.101.1 — دامنهٔ مجوز و مرز عملیات

- مالک برای «Backup جدید B2 و Restore Attestation» تأیید داد. این مجوز فقط به آماده‌سازی/اجرای backup و read-back و مسیر Restore آفلاین مربوط است؛ شامل Migration، `migrate resolve)، DDL/DML، Seed، اجرای Migration Gate v2، تغییر Worker flags/secrets یا Production نیست.
- پیش از هر تغییر سند، کل OPS-001 از ابتدا تا انتها خوانده شد: نسخهٔ 3.87، blob SHA `43ce6046b4502b91824d5166f672f95915cc0957`، 5,326 خط. HEAD شاخهٔ canonical Integration در زمان بررسی `5adc41a20054e333ab0b43c5e41a0d4f00d1d294` بود.
- Recovery Copy مستقل بخش 16.97 همچنان READY و sub-gate آن PASS است؛ این Recovery Copy PITR به‌تنهایی backup B2 تازه و مقید به exact SHA یا Restore Attestation مورد انتظار Gate v2 محسوب نمی‌شود.

### 16.101.2 — بررسی Workflow و وضعیت عملیاتی

- Workflow تولید backup: `.github/workflows/app-preview-backup.yml`، blob `1a97b282206cafdddd8ae475441312bb1b95282f`، فقط `workflow_dispatch` روی canonical Integration و ورودی‌های operation/migration مشخص.
- Workflow شامل Export رمزگذاری‌شده با Age v1.4.0، B2 upload در bucket اختصاصی `heavix-db-backups`، manifest و Sigstore provenance و Job مستقل B2 read-back/checksum است. این بررسی فقط کد Workflow را خواند؛ هیچ Jobی اجرا نشد.
- تنظیمات زندهٔ Worker `heavix-preview` فقط از نظر binding names و دو flag عمومی بررسی شد. هر دو `HEAVIX_BACKUP_EXECUTION_ENABLED` و `HEAVIX_APP_PREVIEW_EXPORT_ENABLED` موجود و مقدارشان `false` بود. این مقادیر عمداً fail-closed هستند.
- نام bindingهای identity/audience نیز موجود بود؛ مقدار Secret مربوط به database OID خوانده نشد. مقدار عمومی audience و وجود system-identifier pin بررسی شد؛ هیچ مقدار محرمانه یا شناسهٔ حساس در این سند ثبت نمی‌شود.
- Workflow علاوه بر flagهای Worker به GitHub Environmentهای محافظت‌شدهٔ `app-preview-backup` و `app-preview-backup-readback` و secret/variableهای مشخص نیاز دارد. وجود و صحت تمام protected environment values از ابزار متصل قابل اثبات نبود؛ هیچ Secret value خوانده یا تغییر داده نشد.
- GitHub Actions ابزار خواندن Workflow/Run/Logs را در اتصال حاضر دارد، اما عملیات `workflow_dispatch` در ابزارهای نوشتن موجود نیست. هیچ API یا ابزار جایگزین غیرمجاز استفاده نشد و هیچ workflow اجرا نشد.

### 16.101.3 — نتیجه و گام بعدی

- **Backup B2 dispatch: BLOCKED / NOT RUN.** دو flag ضروری Worker خاموش‌اند و dispatch مستقیم GitHub Actions نیز از اتصال حاضر پشتیبانی نمی‌شود. اجرای backup با این وضعیت به شکست preflight یا دورزدن guardها منتهی می‌شد؛ بنابراین هیچ تلاش اجرایی انجام نشد.
- **B2 upload/read-back: NOT RUN.** هیچ شیء جدیدی در B2 نوشته یا خوانده نشد.
- **Offline decrypt/Restore/Minisign attestation: NOT RUN.** کلید خصوصی Age و کلید خصوصی Minisign باید فقط نزد مالک و در محیط آفلاین باقی بمانند؛ این محیط و کلیدها در اختیار ابزارهای این نشست نیستند. هیچ درخواست کلید یا افشای credential انجام نشد.
- **Migration Gate v2: NOT RUN.** هیچ migration، resolve، DB write، Worker flag/secret change، Production operation، Main change یا PR merge انجام نشد.
- گام اجرایی بعدی: مالک باید در محیط امن خودش، پس از بازبینی مستقل و مجوز جداگانه برای فعال‌سازی موقت flagهای لازم، اجرای backup workflow را از رابط GitHub Actions روی همین exact SHA آغاز کند؛ سپس ciphertext/manifest/provenance را read-back کند و فایل‌های موردنیاز Restore را به‌صورت امن در محیط آفلاین خودش تحویل بگیرد. پس از Restore موفق PostgreSQL 17 و امضای attestation محلی، فقط read-back مدرک در B2 و بررسی read-only Gate v2 انجام می‌شود. هیچ‌یک از این مراحل مجوز اجرای Job `migrate-one` را ایجاد نمی‌کند.
- برای جلوگیری از اشتباه عملیاتی، flagها در این checkpoint خاموش باقی ماندند؛ روشن‌کردن آن‌ها خود یک تغییر امنیتی مستقل است و در مجوز فعلی منظور نشده بود.

مرز ثبت بخش 16.101: OPS-001 کامل خوانده شد؛ وضعیت دیتابیس‌ها و bucket inventory فقط‌خواندنی بررسی شد؛ فایل‌های Backup و Migration Gate v2 فقط خوانده شدند؛ تنظیمات Worker فقط GET شدند و فقط نام bindingها و دو flag عمومی گزارش شدند. فقط همین سند در شاخهٔ موجود Integration به‌روزرسانی شد. هیچ Backup، B2 transfer، Restore، attestation، Worker flag/secret change، Migration، DB write، Main change، PR merge یا Branch creation انجام نشد.


## 16.102 — پروتکل اجباری راهنمایی مالک برای Workflow Dispatch — 2026-12-30

### 16.102.1 — قاعدهٔ الزام‌آور

از این تاریخ، هرگاه اجرای یک GitHub Actions Workflow به `workflow_dispatch` نیاز داشته باشد و دستیار نتواند Dispatch را مستقیماً از ابزار متصل انجام دهد، گفتن عبارت کلی «لطفاً Workflow را Dispatch کن» یا «به Actions برو و اجرا کن» ممنوع است. دستیار باید دستورالعمل کامل، مشخص و قابل‌اجرا را در همان پاسخ ارائه کند؛ به‌نحوی که مالک مجبور به حدس‌زدن نام Workflow، شاخه، ورودی‌ها، Environment یا تنظیمات نباشد.

این الزام برای تمام Workflowهای App، Store، Preview، Backup/Restore، Migration، Diagnostics، Deployment و سایر عملیات پروژه برقرار است.

### 16.102.2 — اطلاعات اجباری پیش از درخواست Dispatch

دستیار باید قبل از درخواست اقدام مالک، موارد زیر را از فایل Workflow و اسناد عملیاتی همان نسخهٔ مخزن استخراج و اعلام کند:

1. **نام دقیق Workflow:** عنوان نمایشی `name:` و نام دقیق فایل YAML.
2. **لینک مستقیم اجرا:** لینک مستقیم فرم همان Workflow، با قالب:
   `https://github.com/HEAVIXIR/z-ai-2/actions/workflows/<workflow-file-name.yml>`
   لینک عمومی صفحهٔ Actions یا صفحهٔ فهرست Workflowها به‌تنهایی کافی نیست.
3. **شاخهٔ دقیق اجرا:** نام کامل Branch که باید در فهرست `Use workflow from` انتخاب شود؛ انتخاب شاخه نباید به حدس مالک واگذار شود.
4. **ورودی‌ها:** نام تک‌تک ورودی‌ها، مقدار دقیق موردنیاز، نوع/قالب، مقدار پیش‌فرض معتبر، اجباری یا اختیاری بودن و هر محدودیت مهم. اگر ورودی باید خالی بماند، صریحاً گفته شود. هیچ مقدار یا SHA نباید حدس زده شود.
5. **تنظیمات اجرای خاص:** هر گزینهٔ لازم مانند `operation`، `migration_name`، `pr_number`، `target_sha`، `PREVIEW_ONLY` یا گزینه‌های مشابه، دقیقاً مطابق قرارداد همان Workflow.
6. **Environment و Approval:** نام دقیق GitHub Environment محافظت‌شده، مرحله‌ای که Approval در آن ظاهر می‌شود، نقش/Reviewer مجاز در صورت مشخص بودن، و اینکه آیا تأیید Environment پس از Dispatch لازم است یا پیش از شروع Job.
7. **پیش‌نیازها و اثر عملیات:** Secrets/Variables موردنیاز فقط با نامشان (هرگز مقدارشان)، پیش‌شرط‌های Gate، دامنهٔ اثر، محیط هدف و کارهایی که Workflow انجام می‌دهد یا انجام نمی‌دهد.
8. **انتظار پس از اجرا:** وضعیت‌ها/Jobهای مهمی که باید بررسی شوند، نشانهٔ موفقیت و شکست، و اینکه مالک باید لینک Run یا خروجی مشخصی را برای ادامه ارائه کند.

اگر هر یک از این جزئیات از Workflow یا سند معتبر قابل اثبات نیست، باید صریحاً «نامشخص/نیازمند بررسی» اعلام شود؛ تکمیل آن با حدس ممنوع است.

### 16.102.3 — دستورالعملی که به مالک ارائه می‌شود

راهنمای Dispatch باید به‌ترتیب زیر و با مقادیر واقعی همان عملیات نوشته شود:

1. لینک مستقیم Workflow را به‌صورت قابل کلیک ارائه کن.
2. دقیقاً بگو پس از بازشدن صفحه، کدام دکمهٔ **Run workflow** انتخاب شود.
3. نام دقیق شاخه‌ای را که باید در `Use workflow from` انتخاب شود، اعلام کن.
4. هر ورودی فرم را جداگانه با مقدار دقیق آن بنویس؛ ورودی‌های بدون مقدار را نیز مشخص کن.
5. تنظیمات/گزینه‌های اضافی لازم را با مقدارشان مشخص کن.
6. اگر اجرای Job منتظر Environment approval می‌ماند، نام Environment و اقدام دقیق Reviewer را توضیح بده.
7. از مالک بخواه پس از Dispatch، لینک مستقیم Run را ارسال کند؛ سپس دستیار باید Run، Jobها، Stepها و Logهای لازم را بررسی کند و نتیجه را با شواهد گزارش دهد.

عبارت‌هایی مانند «تنظیمات مناسب را انتخاب کن»، «مقادیر لازم را وارد کن» یا «Workflow مربوطه را اجرا کن» بدون ذکر مقادیر و تنظیمات واقعی، راهنمای قابل‌قبول محسوب نمی‌شوند.

### 16.102.4 — اگر Workflow در صفحهٔ Actions دیده نشود یا Run workflow وجود نداشته باشد

- ابتدا باید وجود فایل Workflow در Branch و ثبت‌شدن آن در شاخهٔ پیش‌فرض مخزن، وضعیت `on.workflow_dispatch`، فعال/غیرفعال بودن Workflow و محدودیت‌های ثبت GitHub Actions بررسی شود.
- سپس باید دقیقاً توضیح داده شود مشکل از کدام شرط است و مالک باید به کدام لینک/شاخه برود.
- اگر Workflow فقط در شاخه‌ای غیر از default branch وجود دارد و GitHub آن را برای Dispatch ثبت نکرده است، این محدودیت باید روشن بیان شود.
- کپی‌کردن Workflow به `main`، تغییر default branch، تغییر Branch protection یا دورزدن Environment approval راه‌حل خودکار نیست؛ هرکدام نیازمند بررسی و مجوز مستقل است.
- در صورت نبود مسیر مجاز Dispatch، وضعیت باید `BLOCKED` ثبت شود و مسیر رفع مانع با PR/Commit مشخص ارائه گردد؛ نباید مالک را به جست‌وجوی دستی یا آزمون شاخه‌های مختلف وادار کرد.

### 16.102.5 — محدودیت امنیتی و شواهد

- هیچ Secret، Token، Private Key، Passphrase یا مقدار محرمانه‌ای نباید در چت درخواست یا نمایش داده شود. فقط نام Secret/Variable و محل تنظیم آن اعلام شود.
- Dispatch با Approval یکسان نیست؛ شروع Workflow، تأیید Environment، موفقیت Jobها و تأیید نتیجه چهار رویداد جداگانه‌اند و نباید با یکدیگر اشتباه شوند.
- پس از دریافت لینک Run، دستیار باید نتیجهٔ واقعی را از GitHub بررسی کند. گزارش مالک دربارهٔ اتمام Workflow قابل ثبت به‌عنوان گزارش مالک است، اما جایگزین شواهد Run/Job نیست.
- اگر دستیار Dispatch را از ابزار متصل انجام داده است، باید لینک Run و تنظیمات اعمال‌شده را گزارش کند و نباید از مالک بخواهد همان کار را دوباره انجام دهد.
- این پروتکل به‌خودی‌خود مجوز Migration، Seed، DB write، تغییر Worker، Secret، Backup flag، Deployment یا Production operation ایجاد نمی‌کند؛ مجوزهای اختصاصی هر عملیات همچنان لازم‌اند.

### 16.102.6 — ثبت این اصلاح

این قاعده در پی درخواست صریح مالک در تاریخ 2026-12-30 افزوده شد. از این پس کیفیت راهنمایی Dispatch بخشی از Definition of Done عملیات است: **لینک مستقیم + Branch دقیق + تمام Inputs + Environment/Approval + پیش‌نیازها + انتظار پس از اجرا** باید پیش از واگذاری اقدام به مالک ارائه شود.

مرز ثبت بخش 16.102: فقط پروتکل مستندسازی و راهنمایی عملیات Dispatch به OPS-001 افزوده می‌شود؛ این بخش هیچ Workflow را اجرا نمی‌کند و هیچ Database، Secret، Worker، Backup، Migration، Seed، Deployment یا Production resource را تغییر نمی‌دهد.


## 16.103 — ثبت Restore آفلاین محلی و تأیید مستقل Attestation — 2026-12-31

### 16.103.1 — دامنه و تفکیک از Backup Gateهای قبلی
- این checkpoint نتیجهٔ یک اجرای مستقل و محلی Restore با شناسهٔ `52716559746` را ثبت می‌کند؛ این اجرا روی دیتابیس disposable ویندوزی انجام شده است.
- این ثبت، وضعیت fail-closed و عدم اجرای Backup B2/Workflow در §16.101 را بازنویسی نمی‌کند. در این checkpoint هیچ B2 upload/read-back تازه‌ای انجام نشد و ادعایی دربارهٔ B2 ciphertext read-back یا Backup متصل به exact SHA جاری مطرح نیست.
- همچنین این Restore محلی به‌تنهایی شرط اختصاصی Migration Gate v2 برای Backup تازه، B2 read-back و attestation قابل‌دریافت از B2 را برآورده نمی‌کند.
- هدف این عملیات صرفاً اثبات امکان Restore آفلاین از artefactهای محلی در محیط disposable و اعتبارسنجی امضای محلی بود؛ هیچ مقصد Production یا Preview زنده تغییر نکرد.

### 16.103.2 — منشأ، محیط و رفع مانع checksum
- Worktree اجرا: `C:\Users\ahmadzia\heavix-restore-worktree-52064191868`
- HEAD ثبت‌شدهٔ Worktree: `31e7e7936cf610d4f756c51fada9c3001f697d19`
- شناسهٔ اجرای Restore: `52716559746`
- مسیر artefactهای محلی Backup: `C:\Users\ahmadzia\heavix-backup\app-preview-run-52716559746`
- دیتابیس مقصد disposable: `heavix_restore_52716559746` روی PostgreSQL `17.10` در `127.0.0.1:5432`.
- اسکریپت رسمی اجراشده: `scripts/backup/restore-app-preview-offline.sh`.
- مانع checksum اولیه ناشی از تفاوت line ending بود: نسخهٔ محلی CRLF و نسخهٔ مرجع LF. محتوای migration از commit مرجع `bdfce52f711b07d29997ba37d4b55469c024f901` بازیابی شد.
- SHA-256 فایل migration پس از بازیابی دقیق بایت‌ها: `10f9ff52adf3c65093c4eb3a76a9e0fe7c87fc240a0512e5ac461ca1328ed82b`؛ با هش مورد انتظار تطبیق داشت و `git diff` در برابر فایل همان commit اختلاف محتوایی نشان نداد.
- نسخهٔ پیش از اصلاح در مسیر موقت `C:\Users\ahmadzia\AppData\Local\Temp\heavix-migration-before-lf.sql` نگهداری شد. هشدار Git دربارهٔ تبدیل احتمالی LF/CRLF در لمس بعدی باقی است؛ از دست‌کاری مجدد فایل تا تعیین سیاست line-ending خودداری شود.

### 16.103.3 — نتیجهٔ اجرای رسمی Restore
- Wrapper رسمی با `RESTORE_EXIT_CODE=0` پایان یافت.
- هر ۱۹ migration با موفقیت اعمال شدند؛ پیام Prisma: `All migrations have been successfully applied.`
- Wrapper پیام‌های موفقیت مستقل offline restore و تولید attestation محلی را گزارش کرد.
- نسخهٔ Python در اجرای موفق: `3.14.6`.
- دیتابیس مقصد فقط همان دیتابیس disposable محلی بود؛ هیچ Production/Preview database هدف قرار نگرفت.

### 16.103.4 — ممیزی read-only پس از Restore
- هویت دیتابیس با query مستقیم تأیید شد: `heavix_restore_52716559746`، کاربر `postgres`، PostgreSQL `17.10`.
- شمار migrationهای ثبت‌شده: `19`.
- شمار migrationهای موفق و نهایی: `19`.
- شمار جدول‌های پایه در schema عمومی: `130`.
- این شمارش‌ها ساختار و ledger migration را تأیید می‌کنند؛ به‌تنهایی صحت تمام داده‌های کسب‌وکار، media، روابط دامنه‌ای یا رفتار Runtime را اثبات نمی‌کنند. چنین ادعایی فقط پس از اجرای کنترل‌های داده و smoke tests مستقل مجاز است.

### 16.103.5 — Attestation و تأیید امضای Minisign
- فایل گواهی محلی: `C:\Users\ahmadzia\AppData\Local\Temp\heavix-restore-output-52716559746\restore-attestation.json`.
- فایل امضای detached: `restore-attestation.json.minisig` در همان پوشه.
- اندازه‌های ثبت‌شده: JSON برابر 17,111 bytes و signature برابر 10,693 bytes.
- JSON با `jq` به‌عنوان object معتبر parse شد.
- امضا با کلید عمومی `C:\Users\ahmadzia\heavix-offline-keys\heavix-backup.pub` و دستور Minisign با مسیر امضای صریح بررسی شد.
- خروجی نهایی: `Signature and comment signature verified`.
- کلید خصوصی و passphrase در سند ثبت نشده‌اند و نباید در چت، مخزن یا گزارش‌ها افشا شوند.
- این امضا اعتبار فایل attestation محلی را نسبت به کلید عمومی بررسی‌شده تأیید می‌کند؛ به‌تنهایی اثبات‌کنندهٔ provenance بیرونی تازه یا B2 read-back نیست.

### 16.103.6 — وضعیت و کارهای بعدی
- **محلی:** Offline Restore روی دیتابیس disposable COMPLETE؛ 19/19 migration موفق؛ 130 جدول مشاهده‌شده؛ JSON معتبر؛ امضای Minisign معتبر.
- **خارج از دامنه/اثبات‌نشده در این اجرا:** B2 upload/read-back، Backup تازهٔ متصل به exact SHA جاری Integration، B2-hosted attestation، paired App/Store Preview diagnostics، Preview deployment، browser acceptance، migration اجرای زنده، Production deploy و Main synchronization.
- کار بعدی برای بستن پروندهٔ محلی: تحلیل claimها و digestهای attestation و تطبیق آن‌ها با manifest/artefactهای محلی Backup؛ سپس کنترل‌های read-only یکپارچگی داده، foreign-key/orphan checks، شمارش رکوردهای دامنه‌ای در برابر manifest (اگر manifest مرجع دارد)، و smoke test اپلیکیشن روی همین دیتابیس disposable.
- پس از تکمیل کنترل‌های محلی، گیت‌های باز §16.101 و Migration Gate v2 فقط طبق preconditionهای همان بخش و با مجوز مستقل دنبال شوند. این checkpoint هیچ guard، flag، Secret، Environment approval یا مجوز Migration را تغییر نمی‌دهد.

**مرز عملیات بخش 16.103:** فقط migration SQL محلی از commit مرجع بازیابی شد؛ اسکریپت رسمی Restore روی دیتابیس disposable اجرا شد؛ queryهای read-only پس از Restore و اعتبارسنجی JSON/امضای محلی انجام شدند؛ این سند روی شاخهٔ canonical Integration به‌روزرسانی می‌شود. هیچ B2 transfer، Preview/Production DB write، migration زنده، seed، Worker/Cloudflare setting، Secret، Main ref، PR merge یا Production operation انجام نشد.

## 16.104 — تأیید Sigstore provenance برای App Preview Backup و مجوز read-back فقط‌خواندنی B2 — 2027-01-01

### 16.104.1 — دامنه و Artifactهای محلی
- اجرای مورد بررسی: GitHub Actions run ID برابر `52716559746`، attempt برابر `1`.
- مخزن: `HEAVIXIR/z-ai-2`، repository ID برابر `1384356443`.
- Workflow امضاکننده: `.github/workflows/app-preview-backup.yml`.
- شاخهٔ مبدأ: `refs/heads/integration/preview-readiness-workerd-2026-11-15`.
- commit مبدأ ثبت‌شده در provenance: `31e7e7936cf610d4f756c51fada9c3001f697d19`.
- پوشهٔ محلی Artifactها: `C:\Users\ahmadzia\heavix-backup\app-preview-run-52716559746`.
- Bundle: `backup-provenance.sigstore.json`؛ SHA-256 برابر `a44a55706ff32f440f3592de43818e06d564d6480a61bdf0031deb70e591cbf1`.
- Manifest: `manifest.json`؛ SHA-256 برابر `7167b6dff4bfac757c0dbdf99c3f185492612a81b4c698575d730c757fe054f3`.
- Ciphertext: `app-preview.ndjson.age`؛ SHA-256 برابر `1aa8993c9342530e02666d0ad58ce7ab9d0bf283934965f5bb85d4fbc74ed2e3`؛ اندازهٔ ثبت‌شده `3,589,449` بایت.
- Subjectهای DSSE provenance دقیقاً هر دو نام و digest بالا را ثبت کرده‌اند؛ predicate برابر `https://slsa.dev/provenance/v1` است.

### 16.104.2 — بازیابی و اعتبارسنجی Sigstore trust root
- bootstrap root رسمی `10.root.json` از مخزن رسمی Sigstore root-signing دریافت و با نسخهٔ mirror بررسی شد؛ SHA-256 هر دو نسخه برابر `836BFF947925EDFC23EB9CE17AF66FB1E43BB5E2BDD240520985AE52B585EAE9` بود.
- فایل bootstrap در مسیر محلی `heavix-backup\sigstore-trust\official-10.root.json` استفاده شد.
- فرمان `gh attestation trusted-root --tuf-url https://sigstore.github.io/root-signing --tuf-root <official-10.root.json> --verify-only` با پیام `Local TUF repository ... updated and verified` و Exit Code برابر `0` پایان یافت.
- سپس `trusted_root.jsonl` از همان TUF repository تولید شد؛ فایل غیرخالی با اندازهٔ `5,748` بایت و media type مربوط به Sigstore Trusted Root v0.1 تأیید شد.
- فایل JSON bootstrap به‌عنوان trusted-root ورودی verifier استفاده نشد؛ verifier از قالب صحیح JSONL استفاده کرد.

### 16.104.3 — نتیجهٔ تأیید Manifest
- فرمان `gh attestation verify manifest.json` با همان Bundle و `trusted_root.jsonl` و policyهای صریح repo، signer workflow، source ref و source digest اجرا شد.
- تمام معیارهای policy موفق بودند: SLSA provenance v1، مالک `https://github.com/HEAVIXIR`، مخزن `https://github.com/HEAVIXIR/z-ai-2`، commit دقیق `31e7e7936cf610d4f756c51fada9c3001f697d19`، شاخهٔ دقیق Integration، SAN مربوط به Workflow مورد انتظار و OIDC issuer برابر `https://token.actions.githubusercontent.com`.
- خروجی: `Verification succeeded!` و `MANIFEST_ATTESTATION_EXIT=0`.
- Verified identity خروجی، Workflow، repository ID، ref، digest و invocation URI اجرای `52716559746/attempts/1` را نشان داد.

### 16.104.4 — نتیجهٔ تأیید ciphertext
- فرمان مستقل `gh attestation verify app-preview.ndjson.age` با همان Bundle، trusted root و policyهای بالا اجرا شد.
- digest بارگذاری‌شده توسط verifier با SHA-256 ثبت‌شده در manifest و DSSE subject برابر بود: `1aa8993c9342530e02666d0ad58ce7ab9d0bf283934965f5bb85d4fbc74ed2e3`.
- خروجی: `Verification succeeded!`؛ یک attestation با policy criteria منطبق شد؛ signer repo و Workflow همان `HEAVIXIR/z-ai-2/.github/workflows/app-preview-backup.yml` روی شاخهٔ دقیق Integration بود؛ `ENCRYPTED_BACKUP_ATTESTATION_EXIT=0`.
- در نتیجه، امضای provenance و هویت سازنده برای هر دو Artifact محلی تأیید شد. این نتیجه با A2 local hash/size cross-check و checkpoint آفلاین Restore §16.103 سازگار است.

### 16.104.5 — وضعیت اثبات و مرز ادعا
- **PASS:** TUF trust-root verification؛ تولید trusted_root.jsonl؛ Sigstore verification برای Manifest؛ Sigstore verification برای ciphertext؛ تطبیق signer/workflow/repository/ref/commit؛ تطبیق digestهای Subject با فایل‌های محلی.
- **NOT PROVEN:** خواندن مجدد object از Backblaze B2 در این checkpoint انجام نشد؛ بنابراین تطبیق byte-for-byte نسخهٔ Remote با نسخهٔ محلی هنوز اثبات نشده است.
- این بررسی هیچ B2 upload، overwrite، delete، secret read/change، Worker setting، database write، migration، seed، Preview/Production deploy، Main ref update یا PR merge انجام نداد.

### 16.104.6 — مجوز گام بعدی و ترتیب اجرا
- مالک در تاریخ 2027-01-01 صریحاً با ادامهٔ **B2 read-back فقط‌خواندنی** موافقت کرد.
- دامنهٔ مجاز: شناسایی object دقیق از روی manifest و metadata موجود، دریافت همان object از B2 در مسیر موقت محلی، سپس محاسبهٔ SHA-256 و اندازه و مقایسه با manifest و Artifact محلی.
- این موافقت صرفاً مجوز read-only برای object موجود است؛ مجوز upload، overwrite، delete، تغییر bucket/key/secret، تغییر Worker، migration، seed، Preview/Production database write یا Production action نیست.
- اگر دسترسی read-only موجود نباشد یا object identity با manifest دقیقاً منطبق نباشد، عملیات باید متوقف و BLOCKED گزارش شود؛ هیچ credential جدید یا دسترسی read-write ساخته نشود.
- معیار PASS: object key مطابق manifest، read-back موفق، SHA-256 برابر `1aa8993c9342530e02666d0ad58ce7ab9d0bf283934965f5bb85d4fbc74ed2e3` و byte length برابر `3,589,449`. هر اختلاف، FAIL/BLOCKED است و مجوز اصلاح یا overwrite ایجاد نمی‌کند.

**مرز عملیات بخش 16.104:** فقط TUF trust-root verification و دو فرمان Sigstore verify روی فایل‌های محلی انجام شد؛ این بخش نتیجهٔ آن‌ها و موافقت مالک با read-back فقط‌خواندنی B2 را ثبت می‌کند. هیچ object در B2 تغییر نکرد و هنوز read-back تازه‌ای در این checkpoint انجام نشده است.

## 16.105 — اصلاحیه: B2 read-back در همان Backup Run با موفقیت انجام شده است — 2027-01-01

### 16.105.1 — منشأ شواهد و وضعیت واقعی Workflow
- این بخش، عبارت `NOT PROVEN` در §16.104.5 و عبارت «هنوز read-back تازه‌ای انجام نشده» در §16.104.6 را فقط از حیث B2 read-back تصحیح می‌کند؛ بقیهٔ نتایج Sigstore در §16.104 بدون تغییر معتبر می‌مانند.
- Workflow: `HEAVIX App Preview encrypted backup`، فایل `.github/workflows/app-preview-backup.yml`.
- Run: [#52716559746](https://github.com/HEAVIXIR/z-ai-2/actions/runs/52716559746)، run number `29`، attempt `1`، event برابر `workflow_dispatch`.
- زمان اجرا: `2026-12-30T08:58:45Z` تا `2026-12-30T09:02:03Z`.
- نتیجهٔ کلی Run: `completed / success`.
- source branch: `integration/preview-readiness-workerd-2026-11-15`.
- exact source SHA: `31e7e7936cf610d4f756c51fada9c3001f697d19`.

### 16.105.2 — Job تأیید مستقل B2 read-back
- Job دقیق: `Verify B2 ciphertext read-back`؛ Job ID برابر `163153012175`؛ نتیجهٔ `completed / success`.
- هر پنج Step موفق شدند: Set up job؛ Download non-secret read-back metadata؛ Install AWS CLI؛ Verify exact B2 manifest and ciphertext read-back؛ Complete job.
- Step عملیاتی `Verify exact B2 manifest and ciphertext read-back` نیز موفق شد.
- Job در GitHub Environment محافظت‌شدهٔ `app-preview-backup-readback` و با credentialهای اختصاصی read-only اجرا شد؛ این credentialها در log یا سند افشا نشده‌اند.
- Log نهایی Job صریحاً اعلام می‌کند: `PASS: exact App Preview ciphertext, manifest and Sigstore provenance bundle were read back from B2 and SHA-256 verified.`

### 16.105.3 — کنترل‌های اجراشده و نتیجه
- Metadata غیرمحرمانهٔ read-back از Artifact همان Run دریافت شد.
- object key باید زیر prefix دقیق `heavix-migration-backups/app-preview/runs/52716559746/` قرار می‌گرفت؛ کنترل prefix در script وجود داشت و Job موفق شد.
- فایل‌های `manifest.json` و `backup-provenance.sigstore.json` از B2 با `get-object` دریافت شدند.
- manifest از نظر migration، operation، export plan و migration historyهای ثبت‌شده بررسی شد.
- برای ciphertext، `head-object` اجرا و `ContentLength` با اندازهٔ مورد انتظار مقایسه شد؛ سپس خود ciphertext با `get-object` از B2 دریافت شد.
- SHA-256 ciphertext، manifest و provenance bundle دریافت‌شده از B2 با digestهای handoff metadata مقایسه شدند؛ تمام assertionها در Job موفق شدند.
- کنترل‌های manifest همچنین source SHA، backup/workflow run ID و attempt، export format، مدل/ردیف‌های export، App Preview database identity شامل database OID و system identifier، object key، ciphertext SHA/bytes، encrypted بودن، Age `v1.4.0` و `post_quantum=true` را بررسی کردند.
- Bucket و endpoint طبق Workflow: `heavix-db-backups` و `https://s3.us-east-005.backblazeb2.com`.
- Ciphertext مورد انتظار همان SHA-256 ثبت‌شده در §16.104 است: `1aa8993c9342530e02666d0ad58ce7ab9d0bf283934965f5bb85d4fbc74ed2e3` و اندازهٔ محلی `3,589,449` بایت. Manifest SHA-256 برابر `7167b6dff4bfac757c0dbdf99c3f185492612a81b4c698575d730c757fe054f3` است.
- نتیجه: **B2 ciphertext + manifest + Sigstore provenance read-back = PASS** برای همان Run و همان exact source SHA.

### 16.105.4 — تصمیم و مرز مجوز
- درخواست مالک برای read-back فقط‌خواندنی ثبت شده بود؛ بررسی شواهد GitHub نشان داد این عملیات از قبل در همان Backup Run و با Job محافظت‌شدهٔ read-only کامل شده است. بنابراین برای همین Run نیازی به read-back محلی تکراری نیست.
- موافقت مالک با read-only read-back به‌عنوان مجوز محدود ثبت می‌شود؛ این موافقت و نتیجهٔ موفق Job هیچ مجوزی برای upload، overwrite، delete، ایجاد/تغییر key یا secret، Worker change، database write، migration، seed، Preview/Production deployment، Main ref update یا PR merge ایجاد نمی‌کند.
- این نتیجه فقط Backup artifactهای همین Run، exact SHA و App Preview identity ثبت‌شده را پوشش می‌دهد؛ برای Backup دیگری یا SHA دیگر باید evidence مستقل همان Run بررسی شود.
- این B2 read-back به‌همراه Sigstore verification هر دو Subject در §16.104 و Restore آفلاین محلی/Minisign در §16.103 ثبت می‌شود؛ بااین‌حال صحت تمام داده‌های دامنه‌ای یا Runtime acceptance محصول را به‌تنهایی اثبات نمی‌کند.

**مرز عملیات بخش 16.105:** فقط GitHub Actions Run metadata، Job list و log مربوط به Job read-back به‌صورت read-only بررسی شد؛ هیچ درخواست جدیدی به B2 برای upload/download صادر نشد و هیچ object، credential، database، Worker، branch Main یا Production resource تغییر نکرد.


## 16.106 — بازخوانی کامل سند، تثبیت وضعیت exact Integration و برنامهٔ تکمیل — 2027-01-01 (version 3.92)

### 16.106.1 — روش و مرجع شواهد
- کل سند OPS-001 نسخهٔ 3.91 از ابتدا تا انتها از شاخهٔ canonical Integration خوانده شد: 5,554 خط، با آخرین بخش اجرایی 16.105. این نسخهٔ 3.92 ادامهٔ همان سند واحد است؛ سند موازی جایگزین ایجاد نمی‌شود.
- Repository: `HEAVIXIR/z-ai-2`.
- شاخهٔ canonical Integration: `integration/preview-readiness-workerd-2026-11-15`.
- exact Integration HEAD در GitHub: `636b7e11836e626cdcfad46be5f4e7e04405bf3b`؛ commit message: `docs(ops): correct and record successful B2 read-back evidence`؛ تاریخ commit: 2026-12-31T20:58:03Z.
- Main: `ea0839e5148cb4e7e43a75b3c996197b90612546` و protected=true.
- Git compare: Integration نسبت به Main دقیقاً 25 commit جلو و صفر commit عقب است؛ merge-base برابر Main است. این فقط وضعیت ancestry است، نه مجوز ادغام.
- مالک در PowerShell محلی تأیید کرد working tree تمیز است، شاخهٔ canonical فعال است و HEAD محلی و `origin/integration/preview-readiness-workerd-2026-11-15` هر دو برابر `636b7e11836e626cdcfad46be5f4e7e04405bf3b` هستند.
- PR #777 تنها release/Preview acceptance vehicle جاری است: OPEN / UNMERGED، base=`main`، head=canonical Integration، head SHA=`636b7e11836e626cdcfad46be5f4e7e04405bf3b`، base SHA برابر Main فعلی. هیچ Review ثبت‌شده‌ای برای PR #777 در زمان این ممیزی دیده نشد.
- متن PR #777 هنوز یک خط قدیمی دارد که Integration HEAD را `0d976f7a9dcf01917e476be2ee283848208a7c12` معرفی می‌کند. این عبارت برای HEAD فعلی منسوخ است و باید پیش از Dispatch اصلاح شود؛ منبع معتبر SHA، branch ref و PR head فعلی GitHub است.
- PR #781 با head=`cda065d173daa32f4135c8098bf73e4618ef688c` و base قدیمی `31e7e7936cf610d4f756c51fada9c3001f697d19` همچنان OPEN است. Compare با Integration فعلی نشان می‌دهد دو تاریخچه divergent هستند: 3 commit جلو و 3 commit عقب، merge-base=`31e7e7936cf610d4f756c51fada9c3001f697d19`. فقط دو فایل Workflow Backup و OPS-001 را تغییر می‌دهد؛ ادغام یا cherry-pick کورکورانه ممنوع است. تغییرات آن باید با Integration فعلی تطبیق و در صورت نیاز به‌صورت patch مستقل بازبینی شوند.

### 16.106.2 — CI و وضعیت Preview روی exact SHA
- PR CI Run [53037239556](https://github.com/HEAVIXIR/z-ai-2/actions/runs/53037239556) روی exact SHA=`636b7e11836e626cdcfad46be5f4e7e04405bf3b` با conclusion=SUCCESS پایان یافت.
- Jobهای `verify`، `phase-tests`، `audit-transaction`، `tls-proof`، `docker-build-proof`، `Workerd runtime smoke (no database)` و Cloudflare compatibility (report-only) موفق شدند.
- `Preview read-only paired migration diagnostics` و `Legacy archive inventory (read-only)` در این CI با وضعیت SKIPPED خاتمه یافتند؛ SKIPPED به‌هیچ‌وجه PASS یا اجرای diagnostics نیست.
- OpenNext runtime integration proof در Run [53037234235](https://github.com/HEAVIXIR/z-ai-2/actions/runs/53037234235) روی همان exact SHA موفق شد.
- برای exact SHA فعلی، هیچ اجرای جدیدی از `heavix-canonical-preview-deploy.yml` / event=`workflow_dispatch` در شواهد این ممیزی دیده نشد. بنابراین canonical Preview deploy، paired live App/Store diagnostics، Worker health verification و authenticated Playwright listing-wizard acceptance روی SHA فعلی **NOT RUN** هستند.
- آخرین Canonical Preview diagnostics تاریخی، Run `51996098656` روی SHA قدیمی‌تر `0d976f7a9dcf01917e476be2ee283848208a7c12` بود: TLS و هویت App/Store بر اساس OID و system identifier موفق شدند؛ Store schema parity موفق بود؛ App schema parity به‌علت drift مربوط به Migrationهای 4 تا 6 شکست خورد. مراحل Build، deploy، health و Playwright در آن Run SKIPPED شدند. این نتیجه تاریخی است و به SHA فعلی قابل تعمیم خودکار نیست.
- فایل `.github/workflows/heavix-canonical-preview-deploy.yml` در Integration موجود است. ورودی دقیق آن `pr_number` و مقدار release vehicle فعلی `777` است؛ باید روی شاخهٔ canonical Integration Dispatch شود. Environment محافظت‌شدهٔ `heavix-preview-deploy` و Required Reviewer اجباری است.
- **هشدار اثر عملیات:** این Workflow صرفاً diagnostics نیست. ابتدا exact PR/head، CI و paired App/Store DB identity/TLS/ledger/schema parity را بررسی می‌کند؛ اگر diagnostics PASS شود، سپس OpenNext build، dry-run و Deploy به Worker `heavix-preview`، health check و authenticated Playwright listing-wizard acceptance را اجرا می‌کند. اگر diagnostics fail شود، Workflow باید fail-closed بماند و مراحل build/deploy بعدی اجرا نشوند. این Workflow هیچ Migration یا Seed اجرا نمی‌کند و Production را هدف نمی‌گیرد.
- با توجه به Schema drift ثبت‌شده در Run تاریخی و نبود تصمیم نهایی دربارهٔ Ledger/Migrationهای شش‌گانه، Dispatch مجدد فقط برای تکرار شکست توصیه نمی‌شود. ابتدا باید disposition شش Migration و Backup/Restore gates تکمیل شوند؛ سپس diagnostics روی exact SHA جدید اجرا شود.

### 16.106.3 — Backup، Restore و Attestation: تفکیک PASS از موارد باز
- App Preview encrypted backup Run [52716559746](https://github.com/HEAVIXIR/z-ai-2/actions/runs/52716559746)، attempt 1، source SHA=`31e7e7936cf610d4f756c51fada9c3001f697d19`، branch canonical Integration، با conclusion=SUCCESS ثبت شده است.
- Sigstore TUF trust-root verification و Sigstore verification برای Manifest و ciphertext با policyهای repo/workflow/ref/source SHA موفق شدند؛ digestهای محلی با DSSE subjects تطبیق داده شدند.
- Job محافظت‌شدهٔ `Verify B2 ciphertext read-back` در همان Run با conclusion=SUCCESS تمام شد. Ciphertext، Manifest و Sigstore provenance bundle از B2 read-back شدند و SHA-256/size assertions موفق بودند. Ciphertext SHA-256 برابر `1aa8993c9342530e02666d0ad58ce7ab9d0bf283934965f5bb85d4fbc74ed2e3` و size برابر `3,589,449` bytes؛ Manifest SHA-256 برابر `7167b6dff4bfac757c0dbdf99c3f185492612a81b4c698575d730c757fe054f3`.
- Offline Restore محلی از artefactهای همان Run روی دیتابیس disposable `heavix_restore_52716559746` با PostgreSQL 17.10 و wrapper رسمی `scripts/backup/restore-app-preview-offline.sh` با exit code صفر انجام شد؛ 19/19 migration موفق، 130 جدول مشاهده‌شده، JSON attestation معتبر و امضای Minisign معتبر ثبت شده است.
- **محدودیت حیاتی:** Backup و B2 read-back فوق به source SHA قدیمی `31e7e793...` مقید است، نه Integration HEAD فعلی `636b7e11...`. این شواهد برای همان Run معتبرند و به SHA جدید تعمیم داده نمی‌شوند.
- **Restore attestation transport:** در §16.103 attestation و امضای Minisign محلی تأیید شدند؛ §16.105 فقط B2 read-back ciphertext، manifest و Sigstore provenance bundle را اثبات می‌کند. وجود `restore-attestation.json` و `restore-attestation.json.minisig` در prefix B2 برای Run 52716559746 هنوز در این ممیزی اثبات نشده است. بنابراین قرارداد کامل `app-preview-migration-gate-v2.yml` که این دو فایل را از B2 می‌خواند، هنوز PASS نیست.
- Backup انجام‌شده App-only است؛ paired App + Store backup/restore evidence برای همین exact SHA فعلی اثبات نشده است.
- در سند، §16.101 دربارهٔ عدم dispatch قدیمی Backup به‌وسیلهٔ شواهد §16.103 تا §16.105 از حیث Restore محلی، Sigstore و B2 read-back اصلاح شده است؛ اما این اصلاح، Backup exact-SHA جاری، B2-hosted restore attestation، paired App/Store restore یا مجوز Migration را ایجاد نمی‌کند.
- Run `52718894485` برای درخواست Migration 4 در Ledger preflight متوقف شد؛ هیچ export یا DB write انجام نداد. این توقف را شکست Backup موفق Run 52716559746 تلقی نکنید و آن را مجوز Retry یا Migration ندانید.

### 16.106.4 — وضعیت Migration Ledger و Schema Drift
- آخرین بررسی forensic ثبت‌شده برای App Preview نشان می‌دهد 16 migration موفق در Ledger، صفر unfinished و صفر rolled-back؛ Store Preview سه migration موفق داشته است. این counts تاریخی‌اند و برای SHA فعلی باید در diagnostics محافظت‌شده دوباره خوانده شوند.
- Migrationهای App شمارهٔ 1 تا 3:
  - `20261207130000_sell7_dynamic_attributes_listing_link`
  - `20261208190000_monthly_listing_quotas_and_featured_expiry`
  - `20261210120000_add_listing_quota_runtime_schema`
  postconditionهای فیزیکی اصلی و بخشی از data postconditionها با انتظار سازگارند، اما Ledger entry ندارند و provenance اجرای تاریخی DDL/DML آن‌ها **UNKNOWN** است. `migrate resolve --applied` یا اجرای دوبارهٔ SQL خام مجاز نیست.
- Migrationهای App شمارهٔ 4 تا 6:
  - `20261210193000_sell7_b2_upload_grants`
  - `20261212120000_add_homepage_layout_settings`
  - `20261212130000_add_private_auction_invitations`
  در آخرین diagnostics تاریخی، objectهای اصلی آن‌ها غایب و به‌عنوان REAL_PENDING_SCHEMA_DRIFT طبقه‌بندی شدند.
- Schema drift شناخته‌شده شامل SellIn7DaysUploadGrant/mediaAssetIds، HomepageLayoutSettings و AuctionInvite/ستون‌ها/index/FKهای دعوت خصوصی است. App schema parity در آخرین Run تاریخی fail-closed بود؛ Store parity در همان Run PASS بود.
- هیچ Migration، `migrate resolve`، DDL/DML، Seed یا DB write در این checkpoint اجرا نشد. هیچ‌یک از سه Migration اول به Ledger افزوده نشدند و Migrationهای 4 تا 6 اجرا نشدند.
- هر تصمیم برای پذیرش provenance نامعلوم Migrationهای 1 تا 3 یا اجرای هر یک از Migrationهای 4 تا 6 نیازمند بررسی کامل SQL، precondition/postcondition، data/backfill، constraints/index/FK، Backup تازه و مجوز صریح و مستقل مالک است.

### 16.106.5 — ترتیب اولویت کارهای باقی‌مانده
1. **P0 — بستن کنترل‌های محلی Restore:** روی artefactهای محلی Run 52716559746، claims/digests داخل `restore-attestation.json` را با manifest، ciphertext hash و provenance همان Run تطبیق بده؛ سپس فقط روی دیتابیس disposable، foreign-key/orphan checks، row-count reconciliation در حد دادهٔ manifest، index/constraint/sequence checks و smoke test اپلیکیشن را انجام بده. هیچ query یا script نباید به Preview/Production متصل شود.
2. **P0 — تکمیل evidence transport و freshness:** روشن کن آیا attestation محلی به B2 منتقل شده است یا نه؛ اگر خیر، فقط طراحی/آماده‌سازی مسیر مجاز را ثبت کن. برای Migration Gate v2، backup باید exact-SHA، تازه، App Preview identity-bound و دارای B2 read-back برای ciphertext/manifest/provenance و attestation امضاشدهٔ قابل‌دریافت از B2 باشد. هیچ upload جدید بدون مجوز مستقل انجام نشود.
3. **P0 — تکمیل disposition شش Migration:** برای Migrationهای 1 تا 3 provenance و تمام postconditionها را بررسی کن؛ برای Migrationهای 4 تا 6 اجرای یک‌به‌یک و ترتیب وابستگی را تحلیل کن. تا اخذ مجوز مستقل، هیچ `migrate resolve`، Migration، db push، SQL write یا Seed اجرا نشود.
4. **P0 — paired App/Store readiness:** پس از تعیین تکلیف Migrationها، backup/restore و diagnostics هر دو دیتابیس Preview را روی exact SHA جاری انجام بده؛ identity/OID/system identifier، TLS، migration ledger و schema parity هر دو باید PASS شوند.
5. **P1 — Preview acceptance:** متن PR #777 را از SHA قدیمی به exact Integration HEAD فعلی اصلاح کن؛ سپس فقط پس از رفع drift و عبور backup/restore gates، Workflow `heavix-canonical-preview-deploy.yml` را با `pr_number=777` و Environment approval اجرا کن. خروجی مورد انتظار: canonical Preview health، App/Store DB up، و authenticated listing wizard Playwright acceptance. این گام Preview-only است و پس از diagnostics موفق Worker را deploy می‌کند.
6. **P1 — بازبینی PR #781:** سه commit divergent آن را با Integration فعلی تطبیق بده؛ فقط patchهای diagnostic-only که هنوز لازم‌اند با PR تازه و base=Integration منتقل شوند. PR #781 را مستقیم merge یا force-update نکن.
7. **P1 — فروشنده و رسانه:** مسیر upload واقعی Seller را از UI تا API، permission، B2 object write/read/delete، attachment به Listing و cleanup ممیزی کن. وجود `src/lib/b2-media-storage.ts` یا تست unit به‌تنهایی اثبات Runtime و Seller acceptance نیست. Backblaze B2 تنها مقصد مصوب است؛ R2 خارج از معماری است.
8. **P2 — parity محصول با Legacy و Benchmark:** ماتریس 22 حوزه و 17 بخش Homepage را بر اساس benchmark 2026-11-11 و Legacy inventory ادامه بده؛ 8 کامپوننت متفاوت را به‌صورت موردی بررسی کن. route/file parity به‌تنهایی جایگزین visual/runtime acceptance نیست.
9. **P2 — Admin/SEO/UX/Quality:** owner login و RBAC، کنترل پنل قابل مدیریت، Search/filter/brand/model/attribute flows، SEO، موبایل، performance، accessibility و security acceptance را با شواهد end-to-end تکمیل کن.
10. **P3 — AI و Intelligence:** فقط پس از تثبیت داده و Preview، AI Gateway و source/evidence registry را با providerهای مجاز و quota guard پیاده کن. هیچ سرویس پولی، top-up یا DeepSeek paid usage بدون مجوز جداگانه فعال نشود.

### 16.106.6 — اسناد و وضعیت‌های منسوخ/تاریخی
- `docs/operations/HEAVIX-CURRENT-STATE.json` در شاخهٔ جاری هنوز `updated_at_utc=2026-11-23` دارد؛ بنابراین از نظر تاریخ و بسیاری از فیلدهای عملیاتی stale است. تا بازنویسی کنترل‌شده، فقط سند OPS-001 نسخهٔ 3.92 و شواهد exact-SHA GitHub مرجع وضعیت جاری هستند. داده‌های JSON قدیمی نباید برای ادعای OID mismatch، Worker version، PR state یا readiness فعلی استفاده شوند.
- اسناد benchmark و Legacy parity مورخ 2026-11-11 همچنان منابع طراحی/مقایسه‌اند؛ آن‌ها خودشان اثبات اجرای زندهٔ قابلیت‌ها نیستند.
- گزارش‌های Phase 0–11 که در اسناد قدیمی با PASS/COMPLETE برچسب خورده‌اند، به‌عنوان وضعیت گزارش‌شدهٔ تاریخی حفظ می‌شوند؛ این checkpoint آن‌ها را دوباره تأیید مستقل نمی‌کند.

### 16.106.7 — مرز ایمنی و اقدام انجام‌شده
- این checkpoint فقط وضعیت GitHub، commit/branch/PR/CI، فایل‌های Workflow و سند OPS-001 را read-only بررسی و در همین سند واحد ثبت می‌کند.
- هیچ Main ref، PR merge، Worker/Cloudflare setting، Secret/Environment، B2 object، database، Migration، Seed، DDL/DML، Production resource یا DNS تغییر نکرد.
- شاخهٔ مستندات مستقل از exact Integration HEAD `636b7e11836e626cdcfad46be5f4e7e04405bf3b` ساخته می‌شود و تغییر این سند باید از مسیر PR به canonical Integration برگردد؛ Main و PR #777 به‌صورت خودکار تغییر نمی‌کنند.

**نتیجهٔ بخش 16.106:** Backup run قبلی از نظر Sigstore، B2 ciphertext/manifest/provenance read-back و Restore محلی PASS است، اما به SHA قدیمی مقید است؛ migration ledger/schema reconciliation و Preview acceptance همچنان باز هستند. اولویت فوری، تکمیل read-only integrity و smoke checks روی دیتابیس disposable و سپس تعیین تکلیف دقیق شش Migration و evidence gates است؛ نه اجرای Migration یا Deploy شتاب‌زده.
