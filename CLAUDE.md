# CLAUDE.md — CloudMenu (كلاود منيو)

منيو رقمي QR للمطاعم السعودية. هذا الملفّ **المرجع الإلزامي**: القواعد التي
يُكسَر المنتج بكسرها. وما وراءها من تفصيل في `docs/` — انظر الخريطة أدناه.

---

## الخريطة — أين تجد الباقي

هذا الملفّ **القواعد**: ما يجب أن تعرفه قبل أن تلمس سطراً. والتفصيل — لماذا
اتُّخذ كل قرار، وأي عطل أدّى إليه — في `docs/`. **الأرقام لم تتغيّر**: ستّة
وأربعون تعليقاً في الشيفرة تشير إلى «§18» و«§21» وأخواتها، فبقيت كما هي أينما
سكنت.

| الملفّ | الأقسام |
|---|---|
| `docs/founder.md` | §10 دخول لوحة المؤسّس · §11 أقسامها · §12 الدخول كتاجر |
| `docs/payments.md` | §4 التسعير · §13 سلّة الزبون · §21 اشتراك PayLink |
| `docs/api.md` | §14 واجهة API · §15 بكسلات التتبّع · §16 الويبهوكات |
| `docs/design.md` | §17 بطاقات الكاشير · §18 الطوابع · §20 التصنيفات والأيقونات · §22 اللاندنق |
| `docs/security.md` | §8 وضع الكاشير · §9 التجربة المجانية · §24 التصلّب الأمني |
| `docs/rounds.md` | §19 لوحة التاجر · §23 جاهزية الإطلاق · §25 الحمولة والمدونة |
| `docs/compliance.md` | §26 الحاسبة والامتثال والمطبوع · §27 لغة التصميم «ملصقٌ وسدو» وصفحة الهبوط |
| `LAUNCH.md` | ما يبقى على المالك — بكل بند: لماذا · كيف · كيف تتأكّد |
| `company/` | **الفريق** (اختاره المالك ٢٠٢٦/١١/٠٦): تسعة موظّفين في `.claude/agents/cm-*.md` — مهندس ومصمّم (يُدمج عملهما إذا الفحوص خضراء) · مراجع جودة قبل كل دمج · أمن · قوقل والمدونة · إعلانات · سوشال · سوق · نجاح عملاء — **بطلب المالك وحده** عبر مهارة `pm`، وكلّهم على Opus باختياره. الميثاق والقائمة الحمراء في `README.md`، ودليل البيع في `sales/`، والفريق القديم في `archive/` |

---

## الثوابت التي لا تُكسر

سبعة أشياء إن كُسر أحدها ظهر الضرر عند تاجر لا عندك. الفحوص في
`app/tests/` تحرس أوّلها بصوت عالٍ؛ والباقي يحتاج انتباهك.

> ⚠️ **اقرأ شرطها قبل أن تخافها.** كُتب بعضها بحجّة «١٨ مطعماً حقيقياً عليها»،
> وتلك أرقام المشروع القديم (`wjqpsbpebpntpeinqccl`) ولم تنتقل: القاعدة الحيّة
> اليوم فيها **٣ مطاعم وصفر اشتراك مدفوع** (٢٣ أغسطس ٢٠٢٦).
>
> فالقاعدة الصحيحة: هذه ثوابت **بعد أوّل تاجر مدفوع**. وقبله هي *تفضيلات
> قويّة* — تُكسر بقرارٍ مكتوب لا بسهو، ويُحدَّث فحصها معها. وأن تُعامَل قبل
> ذلك معاملةَ عقدٍ مع جمهورٍ غير موجود يشتري لك جموداً بلا مقابل.
>
> والاستثناء الحقيقي الذي يبقى قبل أوّل تاجر: **كل ما دخل مطبوعاً** — روابط
> المنيو وأكواد QR والبطاقات. المطبوع لا يُحدَّث.

| الثابت | لماذا | أين تفصيله |
|---|---|---|
| **قيم ألوان الطوابع لا تتغيّر** | `dark-gold` شكلُ المنتج لمن لم يختر — والبصمة تمنع انحرافاً صامتاً. والطوابع **تسعة وأربعون** منذ ٢٠٢٦/١١/١٥ (العاشر «محمصة»، ثم «دكّان» و«عسير»، ثم «مرفأ» و«حلواني» و«عصّارة»، ثم «صاج» للبرجر، ثم «فرن» و«فوّال»، ثم «جمر» للمشاوي و«ريحان» للبيتزا، ثم «دلّة» و«باريستا» للقهوة، ثم «كرك» و«سماور» للشاي، ثم اثنا عشر باختيار المالك: «تقطير» و«لاتيه» و«مطحنة» و«درايف» للقهوة، و«حطب» و«علبة» و«شريحة» و«نابولي» للبيتزا، و«شاورما» للمشاوي (ومعها «ستيك» و«أوجاق» و«مدخنة» — حذفها المالك ٢٠٢٦/١١/١١ وتُردّ إلى «جمر» بلونها)، ثم خمسة باختياره: «سطل» للبروست و«سماش» للبرجر و«مغرفة» للآيسكريم و«عيدان» للسوشي و«زعتر» للمناقيش، ثم أحد عشر «توقيعاً» بطلبه ٢٠٢٦/١١/١٥ — لكلّ قسمٍ منيو «كأنه فعلي» وهو أوّل قسمه: «سبّورة» للمقاهي · «فتلة» للشاي · «وصفة» للمخابز · «صباح الخير» للفطور · «لوحة مضيئة» للوجبات السريعة · «لفّة ورق» للبيتزا · «وَسْم» للمشاوي · «قائمة زمان» للشعبي · «بسطة» للبحري · «صندوق فواكه» للعصائر · «دعوة» للراقي) — **كلّها** ببنيةٍ خاصّة منذ رفع «عصري» و«فاخر» (`design.skin` ⇐ `menu-skins.css`؛ و`store` بقيت لـ«لون علامتي» `custom:` وحده)، والمحذوف منها يُردّ بلونه (`LEGACY`) | §18 · `invariants.test.ts` (بصمة **مجمّدة للتسعة** + بصمةٌ لكلّ طابعٍ يُضاف + ردّ المحذوف + التباين + لكلّ خامةٍ CSS) |
| **لا `select=*` على استعلام عامّ** | صلاحيات `anon` على مستوى العمود؛ عمود واحد بلا منح يُطفئ منيوهات الجميع | القاعدة (و) أدناه |
| **الأعمدة المحسوبة لا تُرسَل** | Postgres يرفض الطلب كاملاً | القاعدة (د) أدناه |
| **الكتابة بقوائم بيضاء** | المفتاح غير المذكور يُسقَط بصمت | القاعدة (أ) أدناه |
| **`_shared` ونظائرها متطابقة** | معرّف الإضافة موضعٌ في مصفوفة؛ التباعد يُحصّل خطأً | `parity.test.ts` |
| **الباقة الواحدة `standard` — والسعر من `_shared/plans.ts` وحده** | ثلاث نسخ من الجدول تباعدت فعلاً: دالّتان كانتا تنتظران ٩٩ والموقع يعرض ٥٩، ففحص المبلغ يرفض كل دفعة صحيحة. **والسعر اليوم ٩٩ شهرياً / ٥٩٩ سنوياً** | §4 · `parity.test.ts` (لا سعر برقم خارج المصدر) |
| **قفل النشر يبدأ مطفأً** | تشغيله يُطفئ منيو كل تاجر بلا اشتراك نشط | §21 · `LAUNCH.md` |
| **رابط المنيو لا يُبنى بيد** | `location.origin` مضيف اللوحة لا مضيف المنيو، والرابط يدخل كود QR **مطبوعاً** | `shared/menu-url.mjs` |
| **تغيير رابط بلا تسجيل القديم بديلاً** | يُطفئ منيو مطعم عامل — الكود المطبوع لا يُحدَّث | `change_restaurant_slug` |

---

## 1. البنية

**نسخة واحدة فقط:** `app/` — Vite 6 + React 18 + TypeScript + Tailwind v4، SPA عربية RTL.
البناء يخرج إلى `deploy/` — و**لا يُلتزَم في git**: Netlify يبني من المستودع
(`netlify.toml`) وينشر الناتج. وفي الجذر أيضاً `netlify/edge-functions/` (حقن
وسوم المشاركة) و`shared/` (شيفرة خالصة تقرؤها الحافة والسكربتات والاختبارات).

```
app/src/
  main.tsx              نقطة الدخول (خطوط، ثيم، service worker)
  App.tsx               الراوتر + AuthProvider + ToastProvider + ErrorBoundary
  pages/
    Landing.tsx         صفحة الهبوط (الأقسام والحركة)
    MenuPage.tsx        المنيو العام /:slug — أهم صفحة في المنتج
    Restaurants.tsx     دليل المطاعم العام /restaurants
    Segment.tsx         صفحات الشرائح /for/<slug> (كافيه مختصّ · شعبي · عربات) — المحتوى
                        في `lib/segments.ts` ولكل وعدٍ دليلٌ في الشيفرة (`segments.test.ts`)،
                        والأسماء وحدها في `lib/segmentLinks.ts` (يقرؤها الذيل)؛ و`/for` وحدها **غير** محجوزة — تبقى لمسار المنيو
    OrderStatus.tsx     متابعة الطلب /o/:id
    Demo.tsx            منيو تجريبي حي /demo (بيانات محلية، بدون شبكة) — `?kind=cafe|shaabi|truck|seafood|sweets|juice|burger|bakery|breakfast|grill|pizza|qahwa|espresso|karak|teahouse|broast|icecream|sushi|manakish` منيو كل نوع من `lib/demoMenus.ts`، و`?theme=` وحده يفتح منيو عالم الطابع؛ وفوقه شريط الأقسام (`DemoPicker`)
    CalorieTool.tsx     حاسبة السعرات مجاناً بلا تسجيل /tools/calorie-calculator — مقطعان فلا تصطدم برابط مطعم ولا تحتاج حجزاً
    Login.tsx  ResetPassword.tsx  Stamp.tsx (وضع الكاشير العام)
    Blog.tsx  BlogPost.tsx  Help.tsx  ApiDocs.tsx  NotFound.tsx
                        (المدونة: الثابتة من `content/` + مسوّدات `blog_posts` معاً)
    About.tsx           «من نحن» — قصّة المنتج (فيها `OWNER_STORY_TODO`)
    Legal.tsx           الخصوصية والشروط (فيها `IDENTITY_TODO` — انظر LAUNCH.md)
    dashboard/          Dashboard(shell) Overview Dishes Menus Orders Design Cards Qr
                        Analytics Loyalty Billing Settings Tabs
                        Kitchen (شاشة الكاشير `/dashboard/kitchen` — بلا غلاف، لوح الكاونتر)
                        PrintKit («عدّة الطباعة» `/dashboard/kit`: ستاند A5 · ملصقات QR · كاونتر بطابع المنيو — **التنزيل والطباعة مطفآن قبل النطاق**، §17)
                        Setup + setup/ («إعداد منيوك» `/dashboard/setup` بعد إنشاء المطعم:
                        أصناف ⇐ طابع ⇐ شعار ⇐ نشر — المنطق خالص في `lib/setup.ts`)
                        Nutrition (الامتثال، §26) · PrintMenu (المنيو المطبوع A4 + CSV، §26)
    founder/            «لوحتي» (v2 ٢٠٢٦/١١/٢٦، §10–١١): Founder (قشرة + بوّابة `is_founder()` لا
                        `founder-admin` + تنقّل بأربع مجموعات) · Today · Tasks · Merchants MerchantDetail ·
                        Subscriptions · Orders · Support · Money (+BillingConsole، §21) · Marketing (+Comms) ·
                        Tech (+Health) · parts/ (Bars · Funnel · PromoCodes · MerchantSearch)
  components/
    ui.tsx              نظام التصميم: Button Card Badge Field Input Modal Toast…
    site.tsx            Logo / Navbar / Footer / PreviewMenuButton
    menu/MenuHeader.tsx  واجهة المتجر: غلاف بلون العلامة + الشعار (أو حرف الاسم) + الحالة والروابط
    menu/SkinHeads.tsx   ترويسات الطوابع ذات البنية الخاصّة (فاتورة · لوحة حروف · ملصقات · نيون · مجلّة · روشان · بيت طين نجدي · كيس محمصة · دفتر جلد «فاخر» · شبكة «عصري») + ذيل الفاتورة
    menu/heads/          ترويسة وعنوان قسم لكلّ طابعٍ جديد في ملفّه (دكّان · عسير · مرفأ · حلواني · عصّارة · صاج · فرن · فوّال · جمر · ريحان · دلّة · باريستا · كرك · سماور · تقطير · لاتيه · مطحنة · درايف · حطب · علبة · شريحة · نابولي · شاورما · سطل · سماش · مغرفة · عيدان · زعتر · والأحد عشر «توقيعاً»: سبّورة · قائمة زمان · دعوة · فتلة · وصفة · صباح الخير · لوحة مضيئة · لفّة ورق · وَسْم · بسطة · صندوق فواكه) — يُعاد تصديرها من SkinHeads
    menu/previews/       المعاينات المصغّرة لطوابع الموجات (CoffeeMinis · PizzaMinis · GrillMinis · FastMinis · TreatMinis · SignatureMinis) — يقرؤها ThemePreview
    menu/LogoMark.tsx    الشعار أو حرف الاسم (`monogramOf`) — تحمله كل الترويسات
    menu/SectionHeading.tsx عنوان القسم بشكل كل طابع + غلافه من صور أطباقه (`sectionCover`) وعدد أصنافه
    menu/DishCard.tsx    بطاقة الطبق بأربعة تخطيطات (شبكة/قائمة/عرض/سحب أفقي)
    menu/DishOfTheDay.tsx بطاقة «طبق اليوم» للطبق المميّز الأول
    menu/ThemePreview.tsx معاينة الطابع المصغّرة في اللوحة
    menu/chrome.tsx      قِطَع المنيو الصغيرة: Chip · MenuSheet · SectionHeading · mFont
    menu/DishModal.tsx   نافذة الطبق — **نقطة اختيار الإضافات الوحيدة**
    menu/LoyaltyCard.tsx بطاقة الولاء داخل المنيو (تُحفظ محلياً)
    menu/LoyaltyProgress.tsx شريط تقدّم الأختام
    menu/PixelConsent.tsx سؤال الزبون قبل بكسلات التاجر — لا يُحمَّل بكسل قبل «موافق» (§15)
    menu/DishArtwork.tsx رسمٌ مشتقّ من اسم الطبق حين لا صورة (FNV-1a)
    menu/Cart.tsx        السلّة نفسها: useCart · CartBar · AddToCartButton (§13)
    menu/CartReview.tsx  شاشة المراجعة والدفع (§13)
    menu/PickupTicket.tsx تذكرة الاستلام بعد الدفع (§13)
    landing/LiveMenu.tsx بطل الهبوط: منيو الزائر نفسه (`/demo` في إطار) باسمه وشعاره ولونه وطابعه (§22) — وعلى شاشات اللمس ضغطته تفتح `/demo` بملء الشاشة (`tapHref`)
    landing/StoryPhone.tsx قصّة الهبوط بأربع محطّات من قطع المنيو الحقيقية (لا إطار ثانٍ) — جوّالٌ ثابت على الحاسوب، و**شاشةٌ تحت كلّ محطّة على الجوّال بلا التصاق** (§22)
    landing/BeforeAfter.tsx «قبل وبعد»: PDF مقابل المنيو الحيّ بمنزلق · landing/ThemeGallery.tsx معرض الطوابع: رفّ النوع و«شوف الكلّ»
    landing/HeroCalculator.tsx قسم الحاسبة في الهبوط بلا تسجيل (lazy، §27)
    landing/PricingCards.tsx بطاقات الأسعار — أرقامها من lib/plans لا من نصّ
    landing/Reveal.tsx  كشف الأقسام عند التمرير
    MenuScan.tsx        قراءة المنيو من صورة (تنادي دالّة `menu-scan`)
    TrialBar.tsx        شريط أيام التجربة المتبقّية
    ThemeCategoryTabs.tsx شريط أقسام الطوابع (tablist، ≥44px) — «التصميم» و«إعداد منيوك» والهبوط و`/demo`
    DemoPicker.tsx      شريط `/demo`: القسم ⇐ منيو نوعه ⇐ طوابعه؛ يكتب `?kind=`/`?theme=` نفسيهما، ويُطوى، ولا يُرسم في الإطار (`?embed=1`)
    ThemeSuggest.tsx    شارة «يناسب نوع نشاطك» وسؤال «مختصّ أم شعبي؟» — لـ«التصميم» و«إعداد منيوك»
    LayoutOptions.tsx   خيارات شكل عرض الأطباق ورسمها — «التصميم» وحده (كانت نسخةٌ منه في «القوائم» وأُزيلت ٢٠٢٦/١٢/٠٥: شكل المنيو يُضبط في مكانٍ واحد)
    ImageUploader.tsx   رفع صورة واحدة (يستورد الضغط من lib/image)
    BulkImages.tsx      رفع صور متعدد + ربط كل صورة بطبقها
    MenuLanguagesCard.tsx «لغات المنيو» في الإعدادات: اختيار اللغات · كم طبقاً تُرجم بكل لغة · «ترجم الآن»
    DishTranslations.tsx «الترجمات» في محرّر الطبق: الطبق بكل لغة بحالته، والتصحيح يُحفظ يدوياً (`manual`)
    PhotoRun.tsx        «صوّر أطباقك»: طبقٌ طبق بالكاميرا (`capture`)، كلّ صورة تُحفظ فور رفعها، والطابور الأهمّ فالأهمّ (`lib/photoRun.ts`)
    DishImport.tsx      استيراد أصناف (لصق نص أو CSV) + جدول مراجعة
    StarterMenu.tsx     قائمة بداية جاهزة حسب نوع المطعم
    CategoryManager.tsx ترتيب التصنيفات + إعادة التسمية والدمج
    Reorder.tsx         ReorderList — سحب HTML5 + أزرار ▲▼ (بلا مكتبة)
    CashierCard.tsx     توليد رمز الكاشير + رابط /stamp وQR
    Insights.tsx        بطاقة «ماذا أفعل الآن؟»
    SupportWhatsApp.tsx زر واتساب الدعم (رقمه من site_settings)
    ShareMenu.tsx       مشاركة رابط المنيو (واتساب/نسخ/مشاركة النظام)
    OptionsEditor.tsx   الإضافات (صفوف اسم+سعر)
    AllergenPicker.tsx  مسببات الحساسية (اختيار بالضغط)
    HoursEditor.tsx     ساعات العمل يوماً بيوم
    SupportBox.tsx      الدعم الفني ← لوحة المؤسس
    AnnouncementBar.tsx إعلانات المؤسس داخل لوحة التاجر (§11)
    OrderAlerts.tsx     جرس الطلبات للّوحة كلّها: استطلاع · شارة «الطلبات» · عنوان التبويب · رنّة · إشعار النظام
    PaymentSettingsCard.tsx ربط بوابة PayLink للتاجر — المفتاح كتابةً فقط (§13)
    ApiKeysCard.tsx     مفاتيح API للتاجر — السرّ يُعرض مرة واحدة (§14)
    WebhooksCard.tsx    وجهات الويبهوك + سجل التسليم (§16)
    ErrorBoundary.tsx   يمنع الشاشة البيضاء
    NutritionLabel.tsx  ملصق القيم الغذائية بنمط الهيئة — الأرقام تقفز حين تتغيّر (§26)
    RecipeCalculator.tsx حاسبة الوصفة: نصّ ← ما فهمناه ← ملصق حيّ (§26)
  lib/
    api.ts              rest() restCount() uploadImage() founderAdmin() ApiError
    data.ts             كل الاستعلامات + whitelists الكتابة
    session.ts auth.tsx GoTrue بدون SDK + سياق React (+ استعادة كلمة المرور)
    config.ts plans.ts entitlements.ts themes.ts types.ts utils.ts
    themeCategories.ts  أقسام الطوابع حسب نوع المطعم (أحد عشر: عشرة اختارها المالك ٢٠٢٦/١١/٠٧، و«شاي» أُضيف معها مع «كرك» و«سماور») — مصدرٌ واحد للوحة والهبوط و`/demo`: طوابع كلّ قسمٍ بالترتيب و`kind` منيوه، وقسم التاجر من `suggestionKey` نفسه (`categoryForType`) — **طابعٌ جديد بلا قسمٍ يُسقط `theme-categories.test.ts`**
    themeSuggest.ts     ترتيب مُنتقي الطوابع حسب نوع النشاط (`aliasType` + `cafeFlavor` + صفوفٌ فرعية من نصّ النوع: مخبز · فطور · مشاوي وشاورما · بيتزا · قهوة عربية · قهوة مختصّة · بيت شاي) — **يرتّب ولا يطبّق**. **الحدّ أربعة** (`ROW_SIZE`): كلّ صفٍّ أربعة، والشارة تعني «بين الأربعة الأولى»، ولا يحمل شارةَ نوعٍ أكثرُ من أربعة (فحصٌ يسمّي النوع الممتلئ). و**«شارة بتخصّصه»** (قرار المالك ٢٠٢٦/١١/٠٩): الطابع المتخصّص يحمل اسم صفّه الفرعي (`SPECIALTY_BADGES`: بيتزا · شاورما · بروست · برجر · آيسكريم · سوشي · فطائر · قهوة مقطّرة…) والصفوف العامّة للطوابع العامّة؛ ولكلّ طابعٍ شارةٌ أو اثنتان. و«شاي» نوعٌ تاسع في `aliasType` بكلماتٍ كاملة (`STARTERS` فيه قائمة بدايته)
    allergens.ts hours.ts nutrition.ts options.ts
    ingredients.ts      ١٦١ مكوّناً بقيم USDA لكل ١٠٠غ — جدول الحاسبة (§26)
    recipe.ts           محلّل الوصفة + الحساب — دوالّ خالصة بلا شبكة (§26)
    recipeExamples.ts   أمثلة البطل والحاسبة — تُفهم كاملة أو يسقط الفحص
    sfdaChecklist.ts    «لو دخل المفتّش اليوم»: بنود الاشتراط بحالتها وطريق إكمالها — خالص (`components/SfdaChecklist.tsx` يعرضه في الامتثال، وسطرٌ منه في الرئيسية)
    demoMenus.ts        المنيو التجريبي لكل نوع نشاط (الديوان · مقهى · شعبي · عربة · أسماك · حلويات · عصير · برجر · مخبز · فطور · مشاوي · بيتزا · قهوة سعودية · إسبريسو · كشك كرك · بيت شاي · بروست · آيسكريم · سوشي · مناقيش) — أرقامها معقولة عمداً
    patterns.ts         زخارف SVG (سدو، مشربية، جيري CC0، نخيل، أهلّة، قطّ عسيري، نجمة)
    fonts.ts            تحميل خطوط الطوابع عند الطلب (§18)
    skinMotion.ts       طبقة تفاعل الطوابع (`useSkinMotion` في `MenuPage`): `--m-scroll` على `.m-nav` و`--m-scroll-y` على `header` **وحدهما** (متغيّرٌ يُكتب على الجذر كلّ إطار كلّف ٣–٥ ثوانٍ مهامّ طويلة)، و`data-m-scrolling` و`data-m-added` (١٢٠٠ms) على الجذر و`data-m-in` على كلّ قسم — مستمعٌ واحد ومراقبٌ واحد وبلا state؛ والحركة CSS وحدها داخل `no-preference` (`skin-motion.test.ts`). طابعٌ يتحرّك = سطرٌ في `MOTION_SKINS`
    tasting.ts          بطاقة التذوّق في «تقطير»: المنشأ والنكهات من اسم الصنف ووصفه — لا عمود في القاعدة، وما لا يذكره التاجر لا يُعرض
    icons.tsx           ٧٤ أيقونة مرسومة يدوياً — مسارات واحدة للـDOM وللـcanvas (§20)
    seasons.ts          الزينة الموسمية (رمضان/الوطني/التأسيس)
    categories.ts       قاموس CANON + توحيد أسماء التصنيفات وترتيبها (§20)
    image.ts            ضغط الصور (مشترك بين الرافعَين)
    import.ts           محلّل النص/CSV → DishPayload
    insights.ts         التوصيات من التحليلات
    nextStep.ts         سلّم «خطوتك التالية» فوق insights (§19)
    setup.ts            «إعداد منيوك»: الخطوات والاستئناف والتخطّي ومراجعة الأصناف — دوالّ خالصة
    scan.ts             قبل `menu-scan` وبعده: بصمة الصورة (لا قراءة ثانية لها) وفشلٌ عربيٌّ بقرار الإعادة
    orderAlerts.ts      منطق «طلب جديد»: رنّة واحدة لكل طلب · شارة حتى يُرى — دالّة خالصة (`reconcile`)
    orderFlow.ts        حالات الطلب وأزرارها — **جدول واحد** للطلبات وشاشة الكاشير، مطابق لمراحل الزبون
    poll.ts             `usePolling`: كل ٢٠ث والتبويب ظاهر، وتراجعٌ عند الفشل حتى ٥ دقائق
    chime.ts            الرنّة بلا ملفّ صوت — سياق صوت واحد يفتحه زرّ «شغّل صوت الطلبات»
    starterMenus.ts     قوائم البداية حسب نوع المطعم
    founder.ts          استعلامات لوحة المؤسس + سجل التدقيق (rest() لا founderAdmin)
    founderGate.ts      بوّابة لوحة المؤسّس: تصنيف فشل الدخول · `checkFounder` · سطور SQL لتغيير إيميل المؤسّس
    founderToday.ts     «ينتظرك» في «اليوم» — دالّة خالصة · ownerTasks.ts «مهامي» (المنجز في `site_settings.founder_todo`)
    founderInsights.ts  لوحتي v2: أيام الرياض · شرائح التسويق ورسائل واتساب · حالة الاشتراك · ملخّص الطلبات · «آخر ما حصل» — خالص
    storage.ts          مفاتيح localStorage/sessionStorage الموحّدة (K)
    pixels.ts           حقن بكسلات التتبّع في صفحة المنيو (§15)
    apiKeys.ts          توليد مفاتيح API في المتصفح + هاشها (§14)
    menuUrl.ts          واجهة مُنمَّطة لـshared/menu-url.mjs — **كل رابط منيو منها**
    menuText.ts         نصوص المنيو بلغة الزبون — **مصدر واحد** لاسم الطبق ووصفه وإضافاته وقسمه (`dishName` · `dishDesc` · `optionLabel` · `sectionLabel`): لغته ⇐ الإنجليزية ⇐ العربية
    menuLang.ts         لغات المنيو العشر (`LANG_INFO`: الاسم بلغتها · الاتجاه · المحلّية) · `pickLang` (الرابط ⇐ اختيار الزبون ⇐ لغة الجوال، بين ما فعّله المطعم) · `L()`: **كل فرعٍ إنجليزيّ في المنيو يمرّ بها** فيصير بلغة الزبون — `en` في المنيو تعني «غير العربية» منذ ٢٠٢٦/١٢/٠٤
    menuLangDict/<l>.ts قاموس النصوص الثابتة لكل لغة، مفتاحه الإنجليزية — يُحمَّل عند الطلب (`loadMenuDict`)؛ و`menu-lang.test.ts` يُسقط أيّ `L("…")` جديد بلا ترجمته في الثماني
    i18nSrc.ts translate.ts بصمة العربي (نظير الحافة) · نداء `menu-translate` مؤجّلاً بعد كل حفظ نصٍّ يراه الزبون (`onMenuTextChanged` في `data.ts`) وحفظ اللغات
    billing.ts          مفاتيح التحصيل + بدء الاشتراك — **المحلّل الوحيد** لها
    legal.ts            هويّة المنشأة (`LEGAL`) وجملة الضريبة وخصم السنوي — **مصدر واحد** لكل نصّ نظامي
    arabic.ts           `normalizeAr` — توحيد الكتابة للبحث (قهوه=قهوة · حمّص=حمص)
    cards.ts            رسم بطاقات الكاشير (§17) — حزمة مستقلّة، لا تُستورد في الهبوط
    printKit.ts         عدّة الطباعة: `printGate` (لا طباعة قبل النطاق) · `kitPalette` (الطابع محلولَ التباين على أرضية الورق) · القطع — خالص
    printMotifs.ts      «حافّة» كلّ طابع على الورق (دفتر جلد · فاتورة · نيون · شُرفات نجدية…) — في حزامٍ لا يبلغه نصّ
    qr.ts               توليد كود QR (مشترك بين الاستوديو وصفحة الأكواد)
    facts.ts            أرقام المنتج المعروضة (طوابع · قياسات · DPI)
    nav.ts              عناصر قائمة اللوحة — وعلى الجوال شريطٌ سفلي بأربعة + «المزيد» (`splitMobileNav`: لا يُسقط عنصراً، وشارة المخفيّ على «المزيد»)
    chunkReload.ts      بعد كل نشر: قطعةٌ قديمة ⇐ تحديثٌ واحد للصفحة لا «حدث خطأ» (`vite:preloadError` + `ErrorBoundary`، حارس دقيقة في `cm2_chunk_reload`)
    seo.ts · ogImage.ts وسوم الصفحات وصورة المشاركة
    routeSeo.ts         عناوين الصفحات الثابتة وأوصافها — **مصدر واحد** للصفحة وللتوليد المسبق
    prerender.ts        التوليد المسبق: `<المسار>.html` لكل صفحة عامّة بوسومها ونصّها (`scripts/prerender.ts` بعد البناء)؛ `index.html` لا يُمسّ
    articles.ts         مقالات المدونة الثابتة: بياناتها، وتحميل النصّ كسولاً، ودمجها بمقالات القاعدة
    track.ts · reveal.ts · password.ts أدوات مساعدة
  content/
    articles.json       بيانات المقالات (slug · عنوان · ملخّص · تاريخ) — يقرؤها `sitemap.mjs` أيضاً
    articles/<slug>.html نصّ كل مقال — يمرّ على `sanitizeHtml`، وصوره في `public/blog/<slug>/`
```

> **المقال الثابت ثلاثة ملفّات يجمعها الـslug**: سطرٌ في `articles.json`، ونصٌّ
> في `articles/`، وغلاف `public/blog/<slug>/cover.webp`. `articles.test.ts`
> يحرس تطابقها، وأن كل صورة ورابطٍ داخلي موجود، وأن المنقّي لا يُسقط وسماً.

اللغة: عربية RTL. الخطوط ذاتية الاستضافة عبر `@fontsource` (لا Google Fonts).
**المنصّة** بـ**Almarai** (المراعي) عرضاً و**Tajawal** نصّاً — خطّان يعرفهما
القارئ السعودي (كانا IBM Plex وReem Kufi حتى ٢٠٢٦/١٠/١٦؛ §27). و**المنيو
مثبَّت على Tajawal** في جذر `MenuPage` كي لا يرث خطّ المنصّة إن تبدّل ثانيةً.
والحركة كلّها داخل `prefers-reduced-motion: no-preference`، و`motion` في
`components/landing/` وحدها (`bundle-isolation.test.ts`).
الثيم: رموز دلالية في `styles/global.css`. **الفاتح هو الأساس** — يعيش على
`:root`، و`data-theme="dark"` هو الاستثناء المخزَّن في `cm2_theme`. (كان
العكس حتى ٢٠٢٦/٠٨/٢٢.) وقيم اللوحة الفاتحة **محلولة بتباين فعلي** لا مُقدَّرة،
وأشدّ سطحٍ تُحسب عليه هو الرقعة المصبوغة (`bg-gold/10`) لا الورق — التفصيل
فوق الرموز نفسها.

> ⚠️ **ولا علاقة لهذا بطوابع المنيو.** منيو الزبون يُرسم بمتغيّرات `--m-*`
> التي يختارها التاجر (§18)، لا بهذه الرموز. `dark-gold` يبقى شكل المنتج لمن
> لم يختر، وقيمه ثابتٌ محروس ببصمة. وملمس الطوابع وحركتها (ورق الفاتورة، لبّاد
> لوحة الحروف، طوب النيون…) في `styles/menu-skins.css` وحده، تقرؤه أصناف `m-skin-*` — والطوابع الجديدة في `styles/skins/<id>.css` مستورَدةً من **رأسه** (`@import` في الذيل يُسقطه البناء بصمت).

---

## 2. الـBackend — Supabase

Project ref: `wxrukupcyfypnqnotmxv` (اسمه «claudmenu» · سنغافورة) · URL في
`app/src/lib/config.ts`.
**لا يوجد SDK** — كل شيء عبر `fetch` مباشرة إلى PostgREST، ويمر من دالة واحدة:
`rest<T>()` في `app/src/lib/api.ts`. لا تنادِ `fetch` مباشرة من صفحة.

> ⚠️ **المشروع انتقل (٢٠٢٦/٠٨/٢٢).** كان `wjqpsbpebpntpeinqccl` — ويسكنه
> منتج آخر (عشرات دوالّ `sahse_*` وجدولها)، وهو سبب النقل: مشروع لمنتج
> واحد. أي توثيق أو سكربت يذكر المعرّف القديم **قديم**، والسجلّ الكامل
> للنقل — وما بقي على المالك ضبطه من اللوحة — في
> `supabase/migrations/20260822_project_move_claudmenu.sql`.
>
> ولا يُنقَل شيء إلى القديم بعد اليوم؛ يبقى حيّاً كطريق رجوع لا أكثر.

**الجداول:** `restaurants` `menus` `dishes` `analytics` `subscriptions`
`revenue_log` `support_tickets` `site_settings` `blog_posts` `loyalty_customers`
`promo_codes` `announcements` `survey_responses` `restaurant_payment_settings`
`staff_pins` `founder_audit` `api_keys` `api_usage` `webhooks` `webhook_events`
`internal_secrets` `client_errors` `restaurant_slug_aliases`.

> ⚠️ **`survey_responses` غير مستعمَل**: صفر صفّ و**صفر سطر شيفرة** يقرؤه أو
> يكتب فيه. بقايا استطلاع رضا لم يُبنَ. لم يُحذف الجدول (حذفٌ بلا مكسب، وله
> سياسات وحدّ معدّل مضبوطة)، لكن لا تبنِ عليه شيئاً ظنّاً أنه مسار قائم —
> إمّا يُبنى الاستطلاع أو يُسقَط بقرار.
>
> و**`client_errors`** جديد: انهيارات الواجهة يرسلها `ErrorBoundary`. إدراج
> `anon` فقط، والقراءة للمؤسّس، والتوقيع يحسبه التريجر لا العميل.

**Edge Functions الحيّة** (مؤكَّدة من المشروع لا من الذاكرة):
`founder-admin` · `moyasar-webhook` · `notify-support` ·
`payments` · `paylink-create` · `paylink-webhook` ·
`paylink-order-create` · `order-verify` (§13) · `api` (§14) ·
`webhook-dispatch` (§16) · `billing-admin` · `menu-scan` (قراءة المنيو من صورة) ·
`menu-translate` (الترجمة التلقائية — Gemini بمفتاح `menu-scan` نفسه، يترجم المتغيّر وحده ببصمة النصّ).

> ⚠️ **صُحّح ٢٠٢٦/٠٩/١١**: كان هذا السطر يعدّ `dynamic-task` بين الحيّة ويقول
> إن `ai-proxy` «موجودة ولم تُعد الواجهة تستدعيها» — بينما الفقرة بعده بأربعة
> أسطر تعدّهما **مُقبَرتين**. والقياس الحيّ يحسمها: الاثنتان منشورتان وتردّان
> **٤١٠**، أي مُقبَرتان فعلاً. فالوصف الأوّل كان الخطأ.
>
> ولا تُقرأ «منشورة» على أنها «حيّة»: دالّةٌ مقبورة تبقى منشورة حتى يحذفها
> المالك من اللوحة.

> ⚠️ **`verify_jwt: true` لا تعني «مستخدم مسجَّل».** تعني «أي JWT موقَّع بمفتاح
> المشروع» — و**مفتاح `anon` منها**، وهو منشور في حزمة جافاسكربت التي ينزّلها
> كل زائر. فكل دالّة تحتاج هويةً حقيقية **تفحصها بنفسها**: ترفض
> `token === ANON` ثم تسأل `/auth/v1/user` (كما تفعل `menu-scan`)، أو تحرس
> نفسها بسرّ مشترك (كما تفعل `webhook-dispatch` و`notify-support`).
>
> أربع نقاط مكشوفة في فحص ٢٠٢٦/٠٨/٢٢ أصلُها هذا الظنّ وحده — أخطرها وسيط
> OpenAI مفتوح لكل زائر على فاتورة المالك.

> **ستّ دوالّ مُقبَرة** تردّ 410 ولا تفعل شيئاً: `ai-proxy` · `dynamic-task` ·
> `OpenAI` · `openai-proxy` · `generate-article` · `migrate-images`. مصادرها
> الأصلية في `supabase/functions/_archive/` وشواهدها في `_tombstones/`،
> والسبب في `_archive/README.md`. ✅ للمالك حذفها نهائياً من اللوحة.
>
> ⚠️ وكانت `_tombstones/` تحمل **أربعاً** لا ستّاً: `ai-proxy` و`dynamic-task`
> منشورتان حيّتان وتردّان ٤١٠، **بلا مصدر في المستودع**. فإعادة نشر من الكود
> كانت تسقطهما بصمت. أُضيفت شاهدتاهما (٢٠٢٦/٠٩/١١).

> `founder-admin` **موجود ونشط**. (توثيق قديم في `web/MIGRATION.md` كان يقول
> غير ذلك — كان خطأً، والمجلد حُذف.)
> `paylink-order-create` **موصولة الآن بالواجهة** (سلة الزبون — انظر §13).
> ⚠️ **ومسار الاشتراك الحيّ صار PayLink لا Moyasar** (`paylink-create` ⇐
> `paylink-webhook`) — نموذج Moyasar المضمَّن حُذف من `Billing.tsx` ومن CSP.
> و`payments`/`moyasar-webhook` بقيّتان تُبقيان لطلبٍ قديم قيد الطريق.

**Storage buckets** (موجودة، عامة للقراءة، الكتابة لـ `authenticated`):
`dish-images` · `menu-images` · `restaurant-images`.

**دوال RPC مُضافة:** `increment_dish_views` (زيادة ذرّية؛ سياسة `dishes_update`
تمنع الزائر المجهول من PATCH مباشر) · `is_menu_published` (بوليان لقفل النشر) ·
`track_view` (عدّاد المشاهدة الذرّي بالساعة وبتوقيت الرياض — الواجهة
تناديه لكل فتح منيو، ويحفظ لغة الزبون من العشر كما هي منذ ٢٠٢٦/١٢/٠٥) · `track_menu_view` (غلاف قديم عليه، غير مستخدَم) ·
`place_order` · `mark_order_paid` (**وتختم بطاقة الولاء على انتقال الطلب إلى مدفوع** — متكافئة، والختم داخل كتلة استثناء فلا يُسقط دفعة) · `order_public_status` · `popular_dishes`
(منظومة الطلبات، §13 — والثلاث الأولى **لـservice_role وحده**) ·
`trial_days` · `abuse_hit` ·
`staff_stamp` و `set_staff_pin` (وضع الكاشير، انظر §8) ·
`founder_email` (بريد المؤسس — مصدر واحد، انظر §10) ·
`notify_support_ticket` (تريجر `AFTER INSERT` على `support_tickets` يوقظ
`notify-support` بـ`pg_net` — التوصيل من الهجرات لا من لوحة Supabase، فلا
يضيع عند النقل التالي) ·
`founder_overview` · `founder_merchants` · `founder_funnel` ·
`founder_revenue_monthly` · `founder_revenue_orphans` · `founder_health`
(لوحة المؤسس، انظر §11) · `api_rate_hit` (حدّ معدّل الـAPI، انظر §14) ·
`apply_dish_i18n` (كتابة ترجمات الأطباق دفعةً — لـservice_role وحده، تناديها `menu-translate`).

**`is_founder()` صارت `SECURITY DEFINER`** لتقرأ `founder_email()` المحجوبة عن
`anon` و`authenticated`. لا تُرجعها إلى SQL عادية إلا مع منح EXECUTE على
`founder_email()` — وإلا انهارت ٤٨ سياسة RLS تعتمد عليها دفعةً واحدة.

**تريجر `guard_client_subscription`** على `subscriptions BEFORE INSERT`:
يقصر ما يُدرجه العميل على صف `plan_id='trial'` واحد مدى الحياة، لنفسه، بحد ١٥
يوماً. **يمرّ منه اثنان بلا فحص**: نداء service-role (`auth.uid()` فارغ —
`moyasar-webhook` و`payments`)، و**المؤسس** (يمنح الاشتراكات يدوياً من لوحته
لغيره، فكان التريجر يردّه بـ«لا يمكن إنشاء اشتراك لمستخدم آخر»).

> ⚠️ **درس محفور**: سياسة `subscriptions_insert` كانت تشترط `is_founder()`
> وحدها، فكان `startTrial` يفشل لكل تاجر — و`Dashboard.tsx` يبتلع الفشل بـ
> `.catch(() => {})`. النتيجة: ١٩ مطعماً بلا صف اشتراك، وكانت منيوهاتهم
> ستنطفئ جميعاً لحظة التحويل إلى `pk_live` (لأن `is_menu_published` تشترط
> اشتراكاً نشطاً). السياسة الآن `is_founder() OR auth.uid() = user_id`
> والتريجر هو الحارس. **لا تغلق سياسة كتابة يعتمد عليها مسار صامت الفشل.**

**صيغ مخزَّنة في أعمدة نصّية** — احترمها ولا تكتب فوقها نصاً حراً:
- `restaurants.working_hours` → JSON `{"sat":{"open","from","to"},…}`
  (بيانات إنتاج فعلية) · القارئ في `lib/hours.ts` يتسامح مع النص الحر.
- `restaurants.category_order` → JSON `["مشاوي","مقبلات",…]` · `lib/categories.ts`.
- `menus.theme` → مقاطع مفصولة بـ`:` في عمود نصّي واحد (**لا عمود جديد**):
  `طابع` · `طابع:#RRGGBB` (لون العلامة) · `طابع:grid|list|showcase|deck` (شكل عرض
  الأطباق) · `طابع:#RRGGBB:grid` · و`custom:#RRGGBB` صيغة قديمة تبقى تعمل ·
  وطابعٌ خرج من القائمة (`royal`…) يُردّ إلى أقرب باقٍ **بلونه القديم** (`LEGACY`) ·
  `splitThemeId`/`themeIdOf`/`getTheme` في `lib/themes.ts`. التحليل **غير مرتبط
  بالترتيب**: المقطع الذي يصلح لوناً لون، والمطابق لتخطيط تخطيط، والباقي يُتجاهل
  بلا انهيار. الطابع **ليس لوناً**: يحمل زخرفة وشكل ترويسة وخطاً وإيقاع مسافات؛
  و`design.layout` فيه **افتراض** يتجاوزه اختيار التاجر لا قيد.
- `restaurants.season` → `ramadan` | `national` | `founding` | null · `lib/seasons.ts`.
- `menus.window_from` / `window_to` → `HH:MM` بتوقيت الرياض (نافذة ظهور
  القائمة، تدعم تجاوز منتصف الليل) · `inTimeWindow` في `lib/hours.ts`.
- `dishes.options` → JSON `[{name,price?,kcal?}]` · `lib/options.ts`. (`kcal` سعرات
  الإضافة للزبون وحده — الخادم لا يقرؤه ولا يحتاجه.) **معرّف الإضافة في
  الطلب هو موضعها في هذه المصفوفة** — `paylink-order-create` تُكرّر منطق
  `parseOptions` حرفياً، فأي تغيير في التحليل هنا يوجب تغييراً مطابقاً هناك وإلا
  أشار الرقم إلى إضافة أخرى. (النسخة الأولى من الدالة افترضت شكلاً مُجمَّعاً
  `[{items:[{id,…}]}]` لا يكتبه أحد، فكان **كل** طلب بإضافة يُرفض.)
- `dishes.allergens` → `text[]` بمعرّفات `lib/allergens.ts` (مع مرادفات عربية
  للصفوف القديمة).
- **الترجمة التلقائية (٢٠٢٦/١٢/٠٤)** — التاجر يكتب بالعربية وحدها:
  `restaurants.menu_languages` → `text[]` من `en ur hi bn tl id tr fr zh` (قيدٌ في
  القاعدة؛ العربية ضمنية) · `dishes.i18n` → `{"<lang>": {name, description,
  options[], src, manual?}}` · `restaurants.i18n` → `{"<lang>": {categories:
  {"<عربي>": "<ترجمة>"}, allergens_text, allergens_src}}`. **`src` بصمة العربي**
  (`lib/i18nSrc.ts` ⟷ `_shared/i18n-src.ts`، `menu-lang.test.ts` يحرس تطابقهما):
  تغيّر العربي ⇐ يُعاد الطبق وحده. و`manual` تصحيح التاجر — لا يُكتب فوقه ما
  دام العربي لم يتغيّر. `name_en`/`description_en` القديمان باقيان ويُقرآن
  إنجليزيةً احتياطاً (`menuText.dishName`).

---

## 3. القواعد الإلزامية

### (أ) الحقل الجديد لازم يمر بثلاثة أماكن
الكتابة تتم بكائن payload صريح (whitelist)، وأي مفتاح غير مذكور **يُسقَط بصمت**.
في v2 هذا مفروض هيكلياً عبر نوعين في `app/src/lib/data.ts`:

- `DishPayload` — يستخدمه `createDish` و `updateDish` معاً.
- `RestaurantSettingsPayload` — يستخدمه `updateRestaurant`.

لإضافة حقل: (1) عمود في Supabase → (2) الحقل في `types.ts` → (3) الحقل في
الـPayload المناسب → (4) الحقل في الفورم. **وإن كان يُعرض للزبون: أضِف عرضه في
`MenuPage.tsx` أيضاً** — حفظه لا يكفي.

### (ب) فحص الأنواع بعد كل تعديل
```bash
cd app && npm run typecheck
```
`npm run build` يشغّل `tsc --noEmit` قبل `vite build`، فأي خطأ نوع يوقف النشر.
`tsconfig.json` يفعّل `strict` و `noUnusedLocals` و `noUnusedParameters`.

### (ج) لا تكسر حالات التحميل
كل قائمة تُجلب من الشبكة تستخدم `null` كإشارة «يُحمَّل الآن» و`[]` كإشارة «فارغ
فعلاً». خلط الاثنين يعرض «لا توجد بيانات» للمستخدم أثناء التحميل. الصلاحيات
(`entitlements`) لها `ent.loading` — لا تعرض جدار ترقية قبل أن تُحسم.

### (د) الأعمدة المحسوبة — لا تُرسل لها قيمة أبداً
ثلاثة أعمدة في `dishes` هي `GENERATED ALWAYS AS … STORED`؛ إرسال أي قيمة لها
يجعل Postgres يرفض الطلب كاملاً («cannot insert a non-DEFAULT value…»):

| العمود | يُحسب من |
|---|---|
| `burn_minutes` | `round(calories / 4)` |
| `is_high_sodium` | `sodium_mg > 2000` — حدّ لائحة الهيئة (٥ غ ملح)، كان ٦٠٠ حتى ٢٠٢٦/١١/٠٧ |
| `sfda_compliant` | `calories IS NOT NULL AND sodium_mg IS NOT NULL` |

اعرضها للتاجر عبر `lib/nutrition.ts` (يُكرّر التعبيرات حرفياً) ولا تطلبها منه.
كان `burn_minutes` مُدرجاً في `DishPayload` فكان **كل** حفظ طبق يفشل.

### (و) ⚠️ الاستعلامات العامة: لا `select=*` أبداً
صلاحيات `anon` على `restaurants` و`menus` و`dishes` ممنوحة **على مستوى الأعمدة**
لا الجدول (لإخفاء `user_id` عن الزوّار). و`select=*` في PostgREST يتوسّع إلى كل
الأعمدة، فأي عمود جديد بلا `GRANT SELECT (col) … TO anon` يجعل الطلب كله يفشل بـ
«permission denied for table …» — أي أن **إضافة عمود واحد تُطفئ منيوهات كل
المطاعم دفعة واحدة**. حدث هذا فعلاً بعد إضافة أعمدة الضريبة والترتيب.

لذلك القوائم الصريحة `PUBLIC_RESTAURANT_COLS` / `PUBLIC_MENU_COLS` /
`PUBLIC_DISH_COLS` في `lib/data.ts`. **عند إضافة عمود يراه الزبون:**
1. `grant select (العمود) on public.<الجدول> to anon;`
2. أضِفه إلى قائمة الأعمدة العامة المناسبة.

بدون (١) يفشل الطلب، وبدون (٢) لا يصل العمود للصفحة. والقائمة الصريحة تعني أن
عموداً حسّاساً جديداً لن يتسرّب للزبون تلقائياً.

> `analytics.user_id` يملؤه تريجر `analytics_fill_owner` من مالك القائمة، فلا
> يحتاج الزائر المجهول قراءة `restaurants.user_id` إطلاقاً.

### (ز) تباين الألوان في الطوابع
لون النص فوق لون التمييز يُختار بـ`bestOnAccent()` في `lib/themes.ts` — **بمقارنة
تباين فعلية** لا بعتبة سطوع. العتبة الثابتة كانت تختار أبيض على المرجاني
`#e07a5f` بتباين 2.95:1، دون حدّ WCAG AA. أي لون تمييز جديد (ثابت أو من لون
علامة التاجر) يجب أن يمرّ بهذه الدالة.

### (هـ) أعمدة عمداً **خارج** الـwhitelists
ليست سهواً: كل منها يُكتب من شاشة أخرى، وإدراجه في الـpayload كان سيوجب حمله
في كل حفظ فيدهس ما ضبطه التاجر لتوّه. لكل واحد دالة مستقلّة في `lib/data.ts`:

| العمود | الدالة | لماذا |
|---|---|---|
| `restaurants.cover_color` | `updateBrandColor` | يُحرَّر مع الثيم في صفحة القوائم |
| `restaurants.category_order` | `updateCategoryOrder` | يُضبط بالسحب في مدير التصنيفات |
| `dishes.image` | `setDishImage` | يُكتب من الربط الدفعي للصور |
| `dishes.sort_order` | `reorderDishes` | يُضبط بالسحب لا من فورم الطبق |
| `dishes.available` | `toggleDishAvailability` | مفتاح سريع في القائمة |
| `dishes.price` | `updateDishPrice` | يُعدَّل من صفّ القائمة مباشرة |
| `restaurants.online_payment_enabled` | `updateOnlinePayment` | يُحفظ من بطاقة «الدفع الإلكتروني» مع بيانات البوابة |
| `dishes.i18n` | `updateDishI18n` | تكتبه `menu-translate` من الحافة، ويصحّحه التاجر من «الترجمات» في المحرّر — حملُه في كل حفظ طبقٍ كان سيدهس ترجمةً وصلت للتوّ |
| `dishes.calories` · `sodium_mg` · `caffeine_mg` · `allergens` | `updateDishNutrition` | تُكتب من الحاسبة في شاشة الامتثال بلا فورم الطبق — **وهي في `DishPayload` أيضاً**: هذه الدالّة لا تُخرجها منه، بل تكتب الأربعة وحدها (§26) |

---

## 5. التخزين المحلي

مفاتيح موحّدة في `app/src/lib/storage.ts` (استخدم `K` ولا تكتب المفتاح نصاً):

| المفتاح | المخزن | الغرض |
|---|---|---|
| `cm2_session` | localStorage | الجلسة (GoTrue) |
| `cm2_theme` | localStorage | الوضع — `dark` وحدها تُغيّر شيئاً (الفاتح أساس) |
| `cm_fsecret` | sessionStorage | سر المؤسس الاحتياطي — **لا يُضمَّن في الكود أبداً** (§10) |
| `cm2_chunk_reload` | sessionStorage | وقت آخر تحديثٍ تلقائيّ بعد قطعةٍ قديمة — يمنع حلقة تحديث (`lib/chunkReload.ts`) |
| `cm2_menu_lang` | localStorage | لغة المنيو التي اختارها الزبون آخر مرّة (`lib/menuLang.ts`) |
| `cm_table` | sessionStorage | رقم الطاولة من `?table=` |
| `cm_staff` | sessionStorage | رمز الكاشير + slug مطعمه (لا يبقى على جهاز مشترك) |
| `cm2_loyalty_<id>` | localStorage | بطاقة ولاء الزبون محلياً |
| `cm2_recipe_<id>` | localStorage | نصّ وصفة الطبق في الحاسبة — **على هذا الجهاز وحده** (§26) |
| `cm2_pixel_consent` | localStorage | موافقة زبون المنيو على بكسلات التاجر — `yes`/`no` |
| `cm2_order_sound` | localStorage | صوت الطلبات في اللوحة — `on`/`off` (تفضيل جهاز) |
| `cm2_order_alerts_<id>` | localStorage | معرّفات طلبات رُنّ لها/رُئيت — بلا اسم ولا جوال (`lib/orderAlerts.ts`) |
| `cm2_setup_<id>` | localStorage | أين توقّف التاجر في «إعداد منيوك» (`lib/setup.ts`) — كل خطوة تكتب نتيجتها في القاعدة فوراً، فالمحلّي «أين كنت» وحده |
| `cm2_setup_rows_<id>` | localStorage | مسوّدة الأصناف قبل حفظها — حصيلة `menu-scan` المدفوعة لا تضيع بالمغادرة؛ تُمسح عند الحفظ |
| `cm2_menu_cache_<slug>` | localStorage | آخر منيو حمّله الزبون بنجاح — يُعرض عند فشل الشبكة مع «قد يكون قديماً»، وبلا نسخة تبقى حالة الفشل (القاعدة ج). عامٌّ وحده: لا يُحفظ ما جُلب بجلسة المالك، ويُمسح إن صار المطعم غير موجود أو غير منشور (`lib/menuCache.ts`) |

---

## 6. سير العمل قبل أي push

1. نفّذ التعديل في `app/src`.
2. `cd app && npm run typecheck` — صفر أخطاء.
3. `npm test` — صفر فشل. (فحوص التكافؤ تسقط عند أي تباعد بين نسختين مكتوبتين
   بيد، ولها تاريخ أعطال حقيقي.)
3ب. `npm run e2e` — ٢٦ حالة في كروميوم (حاسوباً وجوالاً): الصفحات العامّة،
   و**حاسبة البطل** للزائر بلا تسجيل (`e2e/landing.spec.ts`)، و**شاشات اللوحة**
   (الامتثال · الحاسبة · المطبوع · **والطباعة نفسها**) بجلسة مزروعة وشبكة
   مُحاكاة — `e2e/dashboard.spec.ts`. **هذه وحدها تفتح
   متصفّحاً**: الثلاث خطوات فوقها كلّها على دوالّ خالصة، وعطل `React #310`
   الذي أطفأ كل منيو مرّ منها جميعاً.
4. إن أضفت حقلاً: طبّق القاعدة (أ) كاملة. وإن كان يراه الزبون: القاعدة (و)
   بشقّيها معاً.
5. `npm run build` — يتحقّق من الأنواع ثم يبني.
6. commit + push على الفرع المخصّص.

**CI يعيد ٢ و٣ و٣ب و٥ على كل دفعة** (`.github/workflows/ci.yml`) — فالخطوات
أعلاه سرعةٌ لك لا حارسٌ وحيد. وفوقها **نبضة** كل نصف ساعة
(`.github/workflows/canary.yml`) تفحص المنتج **حيّاً**: الموقع، ثم `/demo`،
ثم استعلامٌ عامّ حقيقي — وهذا الأخير يمسك عموداً بلا `grant select` قبل أن
يمسكه تاجر (القاعدة «و»). وبلاغها **واحدٌ يُحدَّث نصّه** لا تعليقٌ لكل سقوط،
ويُغلق تلقائياً عند أوّل نبضة خضراء.

والإجراءات في سير العمل **مثبّتة بالـSHA** لا بالوسم، و`netlify-cli` بنسخة
محدّدة؛ والترقية دفعةٌ مستقلّة. وقالب طلب الدمج (`.github/pull_request_template.md`)
هو قائمة هذا القسم نفسها.

> ⚠️ `deploy/` **لم يعد يُلتزَم**: Netlify يبني من المستودع. لا تعِده إلى git
> إلا إن عدتَ إلى النشر اليدوي بالسحب — وحينها أعِد سطره في `.gitignore`.

---

## 7. ملاحظات وتحذيرات

- **لا تكشف** `cm_fsecret` في logs أو commits. مفتاح Supabase anon عام بطبيعته
  (محمي بـRLS)، لكن سر المؤسس ليس كذلك.
- عند لمس المدفوعات/الجلسة/سر المؤسس: راجع المالك قبل الدفع.
- `deploy/` يُعاد توليده بالكامل عند كل بناء (`emptyOutDir`)، فتوقّع diff كبيراً
  بأسماء ملفات مُهشَّرة جديدة. هذا طبيعي.
- **لا حدود عددية أصلاً**: `maxDishes` و`maxMenus` قيمتهما `null` في الطبقتين
  (`FREE_LIMITS` و`ALL_FEATURES`) — أي أن فحص العميل في `Dishes.tsx`/`Menus.tsx`
  لا يمنع شيئاً اليوم. المقابل **أدوات لا أعداد**.
  وأيّ حدٍّ عدديّ يُضاف مستقبلاً يجب أن يُفرض في القاعدة (تريجر) لا في الفورم.
- ✅ **وواجهة API صارت تفحص الاشتراك من الخادم** (٢٣ أغسطس): كانت تفحص المفتاح
  وحدّ المعدّل فقط، فمفتاحٌ أُصدر في التجربة يعمل بعدها إلى الأبد. الآن ٤٠٢
  بلا اشتراك نشط — وهي أوّل ميزة مدفوعة تُحرَس خارج المتصفّح.
- **استعادة كلمة المرور تحتاج إعداداً خارج الكود**: أضِف
  `<origin>/reset-password` إلى Redirect URLs في Supabase → Authentication →
  URL Configuration، وإلا رفض GoTrue إعادة التوجيه ولن يعمل الرابط.
- `Leaked Password Protection` معطّلة في إعدادات Auth (تحذير advisor). تفعيلها
  قرار مالك، ويستحق مع وجود استعادة كلمة المرور الآن.
- **زخارف `lib/patterns.ts`**: `girih` مشتقّة من ملف **CC0** من OpenClipart
  (الرابط والرخصة في رأس الملف)، والستّ الباقيات (`sadu` · `mashrabiya` ·
  `palm` · `crescent` · `qatt` · `najma`) إنشاء أصلي موثَّق فوق كل دالة. أي
  زخرفة جديدة تحمل مصدرها ورخصتها فوق دالتها — ولا تُضاف زخرفة برخصة عدوى
  (CC BY-SA) في منتج تجاري مغلق.
- **`sadu` أُعيد نسجه**: المعيّنات كانت متباعدة فتُقرأ **سهاماً** لا نسيجاً،
  وظهر ذلك صارخاً على البطاقة المطبوعة حيث تكبر البلاطة. السدو الحقيقي محكم
  النسج: الأشكال تتلامس عند رؤوسها وتفصلها خيوط سداة رفيعة.
- **`najma`**: ضلعا المربّعين **متساويان أو لا تكون نجمة** — أول محاولة أعطت
  المُدار قطراً ٥٨ والقائم ضلعاً ٤٥٫٣ فخرج شكل مائل لا نجمة منتظمة.

---

## graphify

This project has a graphify knowledge graph at .graphify/.

Rules:
- For codebase or architecture questions, when `.graphify/graph.json` exists, first run `graphify query "<question>"` (or `graphify path "<A>" "<B>"` / `graphify explain "<concept>"`); these return a scoped subgraph, usually much smaller than `GRAPH_REPORT.md` or raw grep output
- If .graphify/wiki/index.md exists, navigate it instead of reading raw files
- If .graphify/graph.json is missing but graphify-out/graph.json exists, run `graphify migrate-state --dry-run` first; if tracked legacy artifacts are reported, ask before using the recommended `git mv -f graphify-out .graphify` and commit message
- If .graphify/needs_update exists or .graphify/branch.json has stale=true, warn before relying on semantic results and run /graphify . --update when appropriate
- Before proposing or committing .graphify artifacts, run `graphify portable-check .graphify`; commit-safe graph artifacts must use repo-relative paths, and never commit .graphify/branch.json, .graphify/worktree.json, .graphify/needs_update, or .graphify/cache/. If a repo already tracks any of them, first add them to .gitignore, then propose `git rm --cached .graphify/branch.json .graphify/worktree.json .graphify/needs_update` and `git rm -r --cached .graphify/cache`; never mutate git state without asking
- Before deep graph traversal, prefer `graphify summary --graph .graphify/graph.json` for compact first-hop orientation
- For review impact on changed files, use `graphify review-delta --graph .graphify/graph.json` instead of generic traversal
- Read `.graphify/GRAPH_REPORT.md` only for broad architecture review or when `query` / `path` / `explain` do not surface enough context
- After modifying code files in this session, run `npx graphify hook-rebuild` to keep the graph current
