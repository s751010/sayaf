/**
 * صفحة المنيو العامة `/:slug` — قلب المنتج (ما يفتحه الزبون من كود QR).
 * تُلوَّن بالكامل بثيم القائمة عبر متغيرات `--m-*` (انظر lib/themes).
 */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Logo } from "@/components/site";
import { Skeleton } from "@/components/ui";
import { MenuHeader } from "@/components/menu/MenuHeader";
import { ReceiptEnd } from "@/components/menu/SkinHeads";
// خامات الطوابع وحركاتها — ملفٌّ مستقلّ عن `global.css` لأنها للمنيو وحده.
import "@/styles/menu-skins.css";
import { DishCard } from "@/components/menu/DishCard";
import { DishOfTheDay } from "@/components/menu/DishOfTheDay";
import {
  AddToCartButton,
  ActiveOrderStrip,
  CartBar,
  PickupBanner,
  unitPrice,
  useCart,
} from "@/components/menu/Cart";
import { CartReview } from "@/components/menu/CartReview";
import { PickupTicket } from "@/components/menu/PickupTicket";
import { allergenLabel, allergensTextLabel, buildAllergenIndex, dishName, restaurantTypeLabel, sectionLabel } from "@/lib/menuText";
import { Chip, LangToggle, LAYOUT_CLASS, MenuSheet, sectionReserve } from "@/components/menu/chrome";
import { SectionHeading, sectionCover } from "@/components/menu/SectionHeading";
import { SECTIONS_SHEET_MIN, SectionsSheet } from "@/components/menu/SectionsSheet";
import { inFrame } from "@/lib/useDialog";
import { chargesVatOnTop } from "@/lib/vat";
import { normalizeAr } from "@/lib/arabic";
import { isSoldOut, orderableById, soldOutLast } from "@/lib/soldOut";
import { isVatNumber } from "@/lib/legal";
import { DishModal } from "@/components/menu/DishModal";
import { useSkinMotion } from "@/lib/skinMotion";
import { LoyaltyCard } from "@/components/menu/LoyaltyCard";
import {
  DAYS,
  openState,
  parseWeek,
  riyadhTodayId,
  weekSummary,
} from "@/lib/hours";
import {
  getActiveMenus,
  getRestaurantDishes,
  getRestaurantBySlug,
  isMenuPublished,
  trackDishView,
  trackMenuView,
  getPopularDishes,
  reportSilentFailure,
} from "@/lib/data";
import { categoryIcon, parseCategoryOrder, sortCategories } from "@/lib/categories";
import { ALLERGENS } from "@/lib/allergens";

import {
  entranceClass,
  getTheme,
  RHYTHM,
  skinClass,
} from "@/lib/themes";
import { patternImage, PATTERN_SIZE } from "@/lib/patterns";
import { loadThemeFont } from "@/lib/fonts";
import { getSeason } from "@/lib/seasons";
import { hasPixels, installPixels } from "@/lib/pixels";
import { PixelConsent } from "@/components/menu/PixelConsent";
import { DAILY_CAFFEINE_MAX_MG, DAILY_KCAL } from "@/lib/nutrition";
import {
  MORE_INFO_STATEMENT,
  SALT_STATEMENT,
  needsMoreInfoStatement,
  needsSaltStatement,
  statementText,
} from "@/lib/sfdaStatements";
import { loadSession } from "@/lib/session";
import { getBillingSettings } from "@/lib/billing";
import { absoluteUrl, dietOf, priceRangeOf, schemaHours, useJsonLd, useSeo } from "@/lib/seo";
import { K, getItem, getJSON, setItem } from "@/lib/storage";
import { clearMenuCache, readMenuCache, saveMenuCache, visibleMenu } from "@/lib/menuCache";
import { menuManifest, swapManifest } from "@/lib/menuManifest";
import { categoryId, cn, httpUrl, whatsappUrl } from "@/lib/utils";
import type { Dish, Menu, Restaurant } from "@/lib/types";
import { Icon, type IconName } from "@/lib/icons";
import { menuUrl, slugFromRequest } from "@/lib/menuUrl";
import { L, hasMenuDict, loadMenuDict, menuDir, menuLangsOf, pickLang, setMenuLang, type MenuLang } from "@/lib/menuLang";

/** «سلس» إلا لمن طلب من نظامه تقليل الحركة — التمرير المتحرّك حركةٌ أيضاً. */
const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

type LoadState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error" }
  /** المطعم موجود لكن صاحبه غير مشترك — المنيو غير منشور. */
  | { status: "unpublished"; name: string }
  /**
   * ‏`savedAt` = هذه نسخةٌ محفوظة على الجهاز (`lib/menuCache.ts`) لأن الشبكة
   * فشلت، ومتى حُمّلت آخر مرّة. غيابها = بياناتٌ حيّة من الخادم الآن.
   */
  | { status: "ready"; restaurant: Restaurant; menus: Menu[]; dishes: Dish[]; savedAt?: number };

/** بيانات جاهزة تتخطّى الشبكة — تستخدمها صفحة الديمو (/demo). */
export type MenuData = { restaurant: Restaurant; menus: Menu[]; dishes: Dish[] };

export default function MenuPage({ demo }: { demo?: MenuData } = {}) {
  /**
   * ⚠️ **المضيف أولاً ثم المسار.**
   *
   * في وضع النطاق الفرعي عنوان المنيو هو `aldiwan.cloudmenu.sa/` — أي أن
   * المسار `/` والـslug في اسم المضيف. و`useParams()` وحدها كانت ستعطي
   * فراغاً فتُعرض «المطعم غير موجود» على منيو يعمل.
   */
  const { slug: pathSlug = "" } = useParams();
  const slug =
    (typeof window !== "undefined"
      ? slugFromRequest(window.location.host, window.location.pathname)
      : null) ?? pathSlug;
  const [params] = useSearchParams();
  const [state, setState] = useState<LoadState>(
    demo ? { status: "ready", ...demo } : { status: "loading" }
  );
  /**
   * اختيار الزبون للّغة — `null` = لم يختر بعد، فتُحسم من الرابط (`?lang=ur`)
   * ثم اختياره السابق ثم لغات جواله (`pickLang`)، بين ما فعّله المطعم وحده.
   */
  const [chosenLang, setChosenLang] = useState<MenuLang | null>(null);
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sectionsOpen, setSectionsOpen] = useState(false);
  /**
   * استبعاد مسبّبات الحساسية.
   *
   * ⚠️ **استبعاد لا اختيار**: الزبون هنا يقول «لا أستطيع أكل هذا»، لا «أريد
   * هذا». والفرق ليس لفظياً — طبق **بلا** قائمة حساسية يبقى ظاهراً، لأن
   * غياب البيانات ليس إثبات خلوّ، وإخفاؤه يوحي بأن الظاهر آمن وهو ادّعاء
   * قد يصل مصاباً. فالتصفية تُخفي **ما ثبت** أنه يحتويه فقط.
   */
  const [avoid, setAvoid] = useState<Set<string>>(() => new Set());
  const [avoidOpen, setAvoidOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const catRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  /** ارتفاع الشريط اللاصق الفعلي — يُستخدم لهامش التمرير ولمنطقة المراقبة. */
  const [navHeight, setNavHeight] = useState(48);
  const [openDish, setOpenDish] = useState<Dish | null>(null);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [allergensOpen, setAllergensOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  /** عودة الزبون من بوابة الدفع — `?order=paid|cancelled` تبنيهما دالة الحافة. */
  const orderParam = params.get("order");
  const [orderResult, setOrderResult] = useState<"paid" | "cancelled" | null>(
    orderParam === "paid" || orderParam === "cancelled" ? orderParam : null
  );
  /**
   * معرّف الطلب العائد من البوّابة (`?o=`)، ومعه احتياطٌ محلّي.
   *
   * بعض بوّابات الدفع تقصّ معاملات رابط العودة، وبعض الزبائن يفتحون الرابط في
   * تبويب آخر. ومن دفع يستحقّ أن يجد رقم استلامه في الحالتين — فالمعرّف يُحفظ
   * محلياً لحظة بدء الدفع ويُقرأ من هنا إن غاب عن الرابط.
   */
  const orderId = params.get("o") || getJSON<string>(K.LAST_ORDER) || null;
  const tracked = useRef(false);
  /**
   * وضع المعاينة: التاجر يفتح منيوه من اللوحة قبل الطباعة.
   * النيّة (`?preview=1`) لا تكفي — تُمنح فقط بعد التأكد أن الجلسة تخصّ صاحب
   * المطعم، وإلا صار المعامل مفتاحاً عاماً يفتح كل منيو مقفل.
   */
  const wantsPreview = params.get("preview") === "1";
  const [preview, setPreview] = useState(false);
  // يتحدّث كل دقيقة كي لا تتجمّد حالة «مفتوح الآن» على شاشة مفتوحة طويلاً.
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNowTick(Date.now()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  // رقم الطاولة من ?table= → sessionStorage (نفس مفتاح النسخة الأصلية).
  const table = params.get("table") ?? getItem(K.TABLE, true);
  useEffect(() => {
    const t = params.get("table");
    if (t) setItem(K.TABLE, t, true);
  }, [params]);

  useEffect(() => {
    // وضع الديمو: البيانات محقونة، فلا شبكة ولا تتبّع مشاهدات.
    if (demo) {
      // تُحدَّث مع البيانات لا عند التركيب وحده: معاينة الهبوط تبدّل الاسم
      // واللون والشعار والزائر يكتب.
      setState({ status: "ready", ...demo });
      document.title = `${demo.restaurant.name} — منيو تجريبي`;
      return;
    }
    let cancelled = false;
    setState({ status: "loading" });
    (async () => {
      try {
        // `user_id` محجوب عن الزائر المجهول، فالتحقّق من الملكية يتطلّب جلب
        // الصف بجلسة المستخدم — ولا نفعل ذلك إلا حين تُطلب المعاينة فعلاً.
        const session = loadSession();
        const tryOwner = wantsPreview && !!session;

        /**
         * ═══ الجولة الأولى: المطعم وإعدادات الفوترة **معاً** ═══
         *
         * كان هذا متسلسلاً بلا سبب: `getBillingSettings()` تقرأ
         * `site_settings?key=eq.billing` ولا تعرف شيئاً عن المطعم ولا تحتاجه.
         * وانتظارُها دورَ المطعم كان يضيف رحلة كاملة إلى **طوكيو** لكل زبون
         * يمسح كوداً على طاولة.
         */
        const [restaurant, billing] = await Promise.all([
          tryOwner
            ? getRestaurantBySlug(slug, { asOwner: true }).catch(() =>
                getRestaurantBySlug(slug)
              )
            : getRestaurantBySlug(slug),
          // تسقط إلى «مفتوح» عند أي فشل، فعطلٌ عابر عندنا لا يُطفئ منيو تاجر
          // (انظر `lib/billing.ts`) — ولهذا لا تُسقط `Promise.all`.
          getBillingSettings(),
        ]);
        if (cancelled) return;
        if (!restaurant) {
          // رابطٌ تغيّر أو مطعمٌ حُذف: نسخته المحفوظة لا تُعرض بعد اليوم.
          clearMenuCache(slug);
          return setState({ status: "notfound" });
        }
        const previewing =
          tryOwner && !!restaurant.user_id && session!.user.id === restaurant.user_id;
        setPreview(previewing);

        /**
         * ═══ الجولة الثانية: القوائم والأطباق معاً ═══
         *
         * الأطباق تُجلب بـ`restaurant_id` لا بمعرّفات القوائم، فلا تنتظرها.
         * والترشيح بالقوائم ينتقل إلى المتصفّح حيث لا يكلّف رحلة.
         *
         * ⚠️ قفل النشر يُفحص **بعد** انطلاق الجولة لا قبلها: هو مطفأ افتراضياً
         * (`enforce_publishing=false`)، فجعلُه بوّابةً متسلسلة كان يكلّف كل
         * زبون رحلةً ثالثة من أجل حالة نادرة. وإن كان القفل مشتغلاً ولم يكن
         * المنيو منشوراً، نخرج قبل عرض شيء — والطلبان الجاريان يُهمَلان.
         */
        const [active, allDishes, published] = await Promise.all([
          getActiveMenus(restaurant.id),
          getRestaurantDishes(restaurant.id),
          billing.enforce_publishing && !previewing
            ? isMenuPublished(slug).catch(() => true)
            : Promise.resolve(true),
        ]);
        if (cancelled) return;
        if (!published) {
          // وإلا عاد المنيو المقفل من الجهاز عند أوّل انقطاع.
          clearMenuCache(slug);
          document.title = `${restaurant.name} — كلاود منيو`;
          return setState({ status: "unpublished", name: restaurant.name });
        }
        // نافذة العرض وترشيح الأطباق بقوائمها — انظر `visibleMenu`: الشرط نفسه
        // يُطبَّق على النسخة المحفوظة حين تُعرض، فلا يتباعد الحيّ والمحفوظ.
        const { menus, dishes } = visibleMenu(active, allDishes);
        /**
         * آخر منيو ناجح على الجهاز — لما يراه الزائر المجهول وحده: ما جُلب
         * بجلسة المالك (`select=*`) لا يُخزَّن في متصفّحٍ قد يكون مشتركاً.
         */
        if (!tryOwner) saveMenuCache(slug, { restaurant, menus: active, dishes: allDishes });
        document.title = `${restaurant.name} — المنيو`;
        setState({ status: "ready", restaurant, menus, dishes });
        // معاينات التاجر لا تُحتسب مشاهدات، وإلا لوّثت تحليلاته بنفسه.
        if (!tracked.current && menus[0] && !previewing) {
          tracked.current = true;
          trackMenuView(menus[0].id, restaurant.user_id, { table, lang });
        }
      } catch {
        if (cancelled) return;
        /**
         * فشلت الشبكة: آخر منيو ناجح على هذا الجهاز مع «قد يكون قديماً» — وإلا
         * فحالة الفشل كما هي. ⚠️ الفشل ≠ الفارغ (القاعدة «ج»): لا منيو فارغ
         * مكان «تعذّر التحميل» حين لا نسخة.
         */
        const cached = readMenuCache(slug);
        if (!cached) return setState({ status: "error" });
        try {
          const { menus, dishes } = visibleMenu(cached.menus, cached.dishes);
          document.title = `${cached.restaurant.name} — المنيو`;
          setState({ status: "ready", restaurant: cached.restaurant, menus, dishes, savedAt: cached.savedAt });
        } catch {
          // نسخةٌ لا تُقرأ لا تُبقي الزبون على هيكل التحميل إلى الأبد.
          setState({ status: "error" });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug, demo, wantsPreview]);

  // مذكَّر على النصّ المخزَّن: `getTheme` يبني كائناً جديداً في كل نداء، و`theme.vars`
  // مفتاح تأثير الخطوط تحته — فبلا هذا يُعاد التأثير مع كل إعادة رسم.
  /**
   * «عاينه على منيوك» من صفحة التصميم: طابعٌ يُجرَّب على أصناف التاجر الحقيقية
   * قبل أن يطبّقه. **للمالك وحده** (`preview` لا يُمنح إلا بعد مطابقة الجلسة)،
   * ولا يُكتب شيء — والزائر الذي يضيف `?theme=` إلى رابطٍ عام لا يغيّر شيئاً.
   */
  const tryTheme = preview ? params.get("theme")?.trim() || null : null;
  const themeId = tryTheme ?? (state.status === "ready" ? state.menus.find((m) => m.theme)?.theme : null);
  const theme = useMemo(() => getTheme(themeId), [themeId]);
  const design = theme.design;
  const rhythm = RHYTHM[design.density];
  /** لونا الطابع الفعليّان لزخارف العناوين المرسومة (سدو · مشربية) — صورٌ لا تقرأ `var()`. */
  const headingPalette = {
    accent: theme.vars["--m-accent"] ?? "#d4a843",
    onAccent: theme.vars["--m-on-accent"] ?? "#141210",
  };

  /**
   * خطّ الطابع يُطلب هنا لا في `main.tsx`.
   *
   * لا يُنتظَر ولا يُحبس عليه العرض: الصفحة تظهر بخطّ احتياطي ثم تُبدَّل الحروف
   * عند وصوله (`font-display: swap` في حزم @fontsource). منيو محبوس على تنزيل
   * خطّ أسوأ من منيو يُقرأ بخطّ آخر لجزء من الثانية.
   */
  useEffect(() => {
    // الاثنان: خطّ النصّ وخطّ العناوين. طلبُ الأول وحده يترك عناوين الطابع
    // المقترن تُرسم بخطّ احتياطي بينما أسماء أطباقه سليمة — وهو أسوأ من
    // الاثنين احتياطيين لأنه يبدو خطأً لا اختياراً.
    void loadThemeFont(theme.vars["--m-font"]);
    void loadThemeFont(theme.vars["--m-display"]);
  }, [theme.vars]);
  /**
   * وسوم الصفحة وبياناتها المنظّمة.
   *
   * ⚠️ **المعاينة والديمو لا يُفهرَسان**: الأولى نسخة التاجر من منيوه، والثاني
   * مطعم لا وجود له. فهرستهما تنافس منيو التاجر الحقيقي على كلماته نفسها.
   */
  const seoRestaurant = state.status === "ready" ? state.restaurant : null;
  useSeo(
    seoRestaurant
      ? {
          title: demo
            ? `${seoRestaurant.name} — منيو تجريبي`
            : `منيو ${seoRestaurant.name}`,
          description: demo
            ? "جرّب منيو كلاود منيو الرقمي كما يراه زبونك تماماً."
            : [
                `منيو ${seoRestaurant.name} الرقمي`,
                restaurantTypeLabel(seoRestaurant.type),
                seoRestaurant.address,
              ]
                .filter(Boolean)
                .join(" · ") +
              ". تصفّح الأصناف والأسعار والمعلومات الغذائية من جوّالك مباشرة.",
          path: demo ? undefined : `/${slug ?? ""}`,
          url: demo ? undefined : (menuUrl(slug) ?? undefined),
          type: "restaurant",
          noindex: !!demo || preview,
        }
      : state.status === "notfound" || state.status === "error"
        ? // صفحةٌ تقول «غير موجود» لا تُفهرَس — وإلا ورث قوقل لها عنوان الصفحة الرئيسية.
          { title: state.status === "notfound" ? "المطعم غير موجود" : "تعذّر تحميل المنيو", noindex: true }
        : null
  );

  /**
   * `Restaurant` + `Menu` — وهو ما يفتح النتيجة الغنيّة للمطاعم في قوقل.
   *
   * الأصناف تُبثّ **بأسمائها وأسعارها الحقيقية** لا بعيّنة: هذا ما يجعل قوقل
   * يعرض «يقدّم: كبسة لحم · ٩٥ ر.س». و`prune` في `lib/seo.ts` يحذف كل حقل
   * لا نملك قيمته، فلا يخرج مخطّط نصفه فراغ.
   */
  useJsonLd(
    "restaurant",
    seoRestaurant && !demo && !preview && state.status === "ready"
      ? {
          "@context": "https://schema.org",
          "@type": "Restaurant",
          name: seoRestaurant.name,
          url: absoluteUrl(`/${slug ?? ""}`),
          image: seoRestaurant.logo_image || seoRestaurant.banner_image || undefined,
          servesCuisine: restaurantTypeLabel(seoRestaurant.type) || undefined,
          telephone: seoRestaurant.phone || undefined,
          address: seoRestaurant.address
            ? { "@type": "PostalAddress", addressCountry: "SA", streetAddress: seoRestaurant.address }
            : undefined,
          // العملة صريحة: رقمٌ بلا عملة لا يُقرأ سعراً.
          currenciesAccepted: "SAR",
          /**
           * ساعات العمل — تُظهر «مفتوح الآن / يغلق ١١ م» في نتيجة قوقل، وهي
           * أكثر ما يبحث عنه من يقرّر أين يأكل الآن. الصيغة `Sa 08:00-23:00`
           * هي ما يفهمه schema.org، ونبنيها من نفس الجدول الذي تعرضه الترويسة.
           */
          openingHours: schemaHours(seoRestaurant.working_hours),
          /**
           * نطاق السعر من الأسعار الحقيقية لا تخميناً: علامات الريال في نتيجة
           * البحث إشارةٌ يقرؤها الباحث قبل أن يفتح الرابط.
           */
          priceRange: priceRangeOf(state.dishes),
          /**
           * ⚠️ يُبثّ **فقط** لمن فتح الطلب فعلاً. إعلان قدرة طلبٍ لا وجود لها
           * يجعل قوقل يعرض زرّاً يقود إلى صفحة بلا سلّة — وعدٌ لا يُوفى أسوأ
           * من غيابه.
           */
          potentialAction:
            state.restaurant.online_payment_enabled === true &&
            state.restaurant.accepting_orders !== false
              ? {
                  "@type": "OrderAction",
                  target: {
                    "@type": "EntryPoint",
                    urlTemplate: absoluteUrl(`/${slug ?? ""}`),
                    inLanguage: "ar",
                    actionPlatform: [
                      "http://schema.org/DesktopWebPlatform",
                      "http://schema.org/MobileWebPlatform",
                    ],
                  },
                  deliveryMethod: "http://purl.org/goodrelations/v1#PickUp",
                }
              : undefined,
          hasMenu: {
            "@type": "Menu",
            name: state.menus[0]?.name || "المنيو",
            inLanguage: "ar",
            hasMenuSection: Object.entries(
              state.dishes.reduce<Record<string, typeof state.dishes>>((acc, d) => {
                const key = d.category?.trim() || "أصناف";
                (acc[key] ??= []).push(d);
                return acc;
              }, {})
            ).map(([section, items]) => ({
              "@type": "MenuSection",
              name: section,
              hasMenuItem: items.map((d) => ({
                "@type": "MenuItem",
                name: d.name,
                description: d.description || undefined,
                offers: {
                  "@type": "Offer",
                  price: d.price,
                  priceCurrency: "SAR",
                  // صنفٌ نفد يُعلَن نافداً: قوقل يخفيه بدل أن يرسل باحثاً إليه.
                  availability:
                    d.available === false
                      ? "https://schema.org/OutOfStock"
                      : "https://schema.org/InStock",
                },
                suitableForDiet: dietOf(d),
                nutrition:
                  d.calories != null
                    ? { "@type": "NutritionInformation", calories: `${d.calories} calories` }
                    : undefined,
              })),
            })),
          },
        }
      : null
  );

  const season = getSeason(state.status === "ready" ? state.restaurant.season : null);
  // الزينة تُبدّل الزخرفة ولون التمييز الثانوي فقط — الخلفية والنص يبقيان
  // كما ضبطهما الطابع، فلا ينكسر التباين مهما اختار التاجر.
  const pagePattern = season?.pattern ?? design.pattern;

  /**
   * اللغة المعروضة: ما اختاره الزبون إن كان مفعّلاً عند المطعم، وإلا ما تحسمه
   * `pickLang`. و`en` تعني «غير العربية» منذ ٢٠٢٦/١٢/٠٤ — كلّ فرعٍ إنجليزيّ
   * في المنيو يمرّ بـ`L()` فيصير بلغة الزبون (`lib/menuLang.ts`).
   */
  const availableLangs = menuLangsOf(state.status === "ready" ? state.restaurant : null);
  const lang: MenuLang =
    chosenLang && availableLangs.includes(chosenLang)
      ? chosenLang
      : pickLang(availableLangs, {
          param: params.get("lang"),
          saved: getItem(K.MENU_LANG),
          device: typeof navigator !== "undefined" ? navigator.languages : [],
        });
  const en = lang !== "ar";
  // قبل أن يُرسم أيّ ابن: كل `L()` تحته تقرأ هذه اللغة.
  setMenuLang(lang);
  const setLang = (l: MenuLang) => {
    setChosenLang(l);
    setItem(K.MENU_LANG, l);
  };
  // قاموس اللغة يُحمَّل عند أوّل حاجة (`loadMenuDict`) ثم تُعاد الصفحة لترسم
  // به — وحتى ذلك الحين تظهر النصوص الثابتة بالإنجليزية لحظة.
  const [, setDictReady] = useState(0);
  useEffect(() => {
    if (hasMenuDict(lang)) return;
    let alive = true;
    loadMenuDict(lang)
      .then(() => alive && setDictReady((n) => n + 1))
      .catch((e) => reportSilentFailure("loadMenuDict", e));
    return () => {
      alive = false;
    };
  }, [lang]);

  /**
   * لغة الصفحة واتجاهها يتبعان المنيو: `<html lang="ar" dir="rtl">` ثابتاً كان
   * يجعل قارئ الشاشة ينطق الإنجليزية بصوتٍ عربي. ويُعادان عند الخروج.
   */
  useEffect(() => {
    if (demo || preview) return;
    const root = document.documentElement;
    const prev = { lang: root.lang, dir: root.dir };
    root.lang = lang;
    root.dir = menuDir(lang);
    return () => {
      root.lang = prev.lang;
      root.dir = prev.dir;
    };
  }, [lang, demo, preview]);

  /**
   * لون شريط المتصفّح وخلفية الصفحة من الطابع: كانا كريميّين ثابتين، فيظهر
   * شريطٌ كريميّ فوق منيو أسود على أندرويد، ويلمع الكريمي عند السحب في iOS.
   */
  const pageBg = theme.vars["--m-page"] ?? theme.vars["--m-bg"];
  useEffect(() => {
    if (!pageBg || preview) return;
    const tag = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const prevTag = tag?.content;
    const prevBody = document.body.style.backgroundColor;
    if (tag) tag.content = pageBg;
    document.body.style.backgroundColor = pageBg;
    return () => {
      if (tag && prevTag) tag.content = prevTag;
      document.body.style.backgroundColor = prevBody;
    };
  }, [pageBg, preview]);

  /**
   * «أضف إلى الشاشة الرئيسية» يفتح المطعم لا المنصّة — بيانٌ باسم المطعم ولون
   * طابعه و`start_url` رابطه (`lib/menuManifest.ts`)، ويُعاد الأصلي عند المغادرة.
   * لا للديمو ولا للمعاينة: الأوّل مطعمٌ لا وجود له، والثانية نسخة التاجر.
   */
  const manifestName = state.status === "ready" && !demo && !preview ? state.restaurant.name : null;
  const manifestStart = manifestName ? menuUrl(slug) : null;
  useEffect(() => {
    if (!manifestName || !manifestStart || !pageBg) return;
    return swapManifest(
      menuManifest({
        name: manifestName,
        startUrl: manifestStart,
        color: pageBg,
        origin: window.location.origin,
      })
    );
  }, [manifestName, manifestStart, pageBg]);

  /**
   * السلة تُستدعى بلا شرط (قاعدة الخطّافات) وتبقى معطّلة حتى يفتح التاجر الدفع
   * الإلكتروني — والغالبية العظمى من المنيوهات لن تراها إطلاقاً.
   */
  const paymentOn =
    state.status === "ready" && state.restaurant.online_payment_enabled === true;
  /**
   * المسار الثاني: الطلب نصّاً على واتساب المطعم.
   *
   * شرطان معاً — المفتاح مُشغَّل **ورقم محفوظ**. مفتاحٌ بلا رقم يعرض زرّاً
   * يفتح فراغاً، وهذا أسوأ من غياب الميزة.
   */
  const waNumber =
    state.status === "ready" &&
    state.restaurant.whatsapp_orders_enabled === true &&
    state.restaurant.social_whatsapp?.trim()
      ? state.restaurant.social_whatsapp.trim()
      : null;
  const cart = useCart(
    state.status === "ready" ? state.restaurant.id : "",
    paymentOn || waNumber !== null
  );
  const cartOn = cart.enabled;

  // ⚠️ السلة لم تعد تُفرَّغ بمجرّد رؤية `?order=paid` في الرابط: الرابط نيّة
  // لا إثبات، ومن يكتبه بيده كان يفقد سلّته بلا دفع. التفريغ الآن من
  // `PickupTicket` بعد أن تؤكّد PayLink الدفعة فعلاً (`onConfirmed`).
  // والإلغاء لا يمسّ السلة أصلاً: الزبون قد يعيد المحاولة.

  /**
   * بكسلات التاجر — في صفحة المنيو وحدها، وبعد استقرار البيانات.
   *
   * تُستثنى المعاينة والديمو: التاجر يتصفّح منيوه فلا يجوز أن يُحسب زبوناً في
   * إحصاءات إعلانه، تماماً كما لا يُحسب في مشاهداته (`trackMenuView`).
   */
  const pixelIds =
    state.status === "ready"
      ? {
          meta: state.restaurant.meta_pixel_id?.trim() || null,
          ga: state.restaurant.ga_measurement_id?.trim() || null,
          snap: state.restaurant.snap_pixel_id?.trim() || null,
        }
      : null;
  const pixelsWanted = !!pixelIds && !demo && !preview && hasPixels(pixelIds);
  // موافقة الزبون قبل أي بكسل — انظر `PixelConsent`. تُقرأ مرة عند التحميل.
  const [pixelConsent, setPixelConsent] = useState(() => getItem(K.PIXEL_CONSENT));
  useEffect(() => {
    if (!pixelsWanted || pixelConsent !== "yes" || !pixelIds) return;
    installPixels(pixelIds);
    // `pixelIds` كائنٌ جديد كل رسم ومصدره `state` — فالاعتماد على `state` نفسه.
  }, [pixelsWanted, pixelConsent, state]);
  const answerPixels = (yes: boolean) => {
    const v = yes ? "yes" : "no";
    setItem(K.PIXEL_CONSENT, v);
    setPixelConsent(v);
  };

  const dishById = useMemo(
    () =>
      new Map(
        state.status === "ready" ? state.dishes.map((d) => [d.id, d] as const) : []
      ),
    [state]
  );
  /**
   * ما **يُطلب** وحده — للسلّة لا للعرض. `dishById` يبقى كاملاً كي يفتح رابط
   * `?dish=` طبقاً نافداً (يُرى ولا يُطلب)، وهذه تُخرج النافد فيظهر سطره
   * المحفوظ في السلّة «لم يعد متاحاً» ويُحجب الإرسال (انظر `lib/soldOut.ts`).
   */
  const orderable = useMemo(
    () => orderableById(state.status === "ready" ? state.dishes : []),
    [state]
  );
  const cartTotal = cart.lines.reduce((sum, l) => {
    const dish = orderable.get(l.dish_id);
    return dish ? sum + unitPrice(dish, l.option_ids) * l.qty : sum;
  }, 0);

  /**
   * نافذة الطبق في سجلّ المتصفّح: `?dish=<id>`.
   *
   * كان زرّ «رجوع» في أندرويد يُخرج الزبون من المنيو كلّه بدل أن يغلق النافذة،
   * ولم يكن للطبق رابطٌ يُشارَك. فالفتح يضيف مدخلاً للسجلّ، والرجوع يغلقه، ورابطٌ
   * يحمل `?dish=` يفتح الطبق عند الوصول.
   *
   * ⚠️ **داخل إطارٍ** بلا سجلّ: الديمو يسكن إطاراً في صفحة الهبوط، ومدخلٌ في
   * سجلّه يجعل «رجوع» الزائر يغلق نافذةً لا يراها بدل أن يرجع. أمّا `/demo`
   * مفتوحاً وحده (من إعلانٍ أو رابط) فله سجلّه — كان «رجوع» فيه يُخرج الزائر من
   * المنيو كلّه (تدقيق ٢٠٢٦/١١/٠٩، البند ١). والعدّاد للمنيو الحقيقي وحده.
   */
  const historyOn = !inFrame();
  const openDishView = (d: Dish) => {
    setOpenDish(d);
    if (!demo && !preview) trackDishView(d, { table, lang });
    if (historyOn) {
      const url = new URL(window.location.href);
      url.searchParams.set("dish", d.id);
      window.history.pushState({ ...window.history.state, cmDish: d.id }, "", url);
    }
  };
  const closeDishView = () => {
    if (historyOn && window.history.state?.cmDish) window.history.back();
    else {
      setOpenDish(null);
      if (historyOn && new URL(window.location.href).searchParams.has("dish")) {
        // وصل من رابطٍ فيه `?dish=` — لا مدخل قبله نرجع إليه، فيُنظَّف الرابط.
        const url = new URL(window.location.href);
        url.searchParams.delete("dish");
        window.history.replaceState(window.history.state, "", url);
      }
    }
  };
  useEffect(() => {
    if (!historyOn || state.status !== "ready") return;
    const sync = () => {
      const id = new URL(window.location.href).searchParams.get("dish");
      setOpenDish(id ? (dishById.get(id) ?? null) : null);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [historyOn, state.status, dishById]);

  const { featured, categories, tags } = useMemo(() => {
    if (state.status !== "ready") return { featured: [], categories: [] as { name: string; dishes: Dish[] }[], tags: [] };
    const q = normalizeAr(search);
    const matchesSearch = (d: Dish) =>
      !q ||
      // البحث يجد الطبق بأيّ لغةٍ تُرجم إليها — الزبون يكتب بلغته.
      [d.name, d.name_en, d.description, d.description_en, d.category,
        ...Object.values(d.i18n ?? {}).flatMap((t) => [t?.name, t?.description])]
        .filter(Boolean)
        .some((s) => normalizeAr(s!).includes(q));
    // الطبق يُخفى إن حمل **صراحةً** أحد ما يتجنّبه الزبون. وبلا قائمة يبقى.
    const passesAvoid = (d: Dish) =>
      avoid.size === 0 || !(d.allergens ?? []).some((a) => avoid.has(a));
    const visible = state.dishes.filter((d) => matchesSearch(d) && passesAvoid(d));
    const byCat = new Map<string, Dish[]>();
    for (const d of visible) {
      const cat = d.category?.trim() || (en ? L("Other") : "أخرى");
      byCat.set(cat, [...(byCat.get(cat) ?? []), d]);
    }
    // النافد إلى آخر قسمه، والباقي بترتيب التاجر — بعد البحث والاستبعاد لا
    // قبلهما، فالنافد يُبحث عنه ويُستبعد بحساسيته كأيّ طبق (يُرى ولا يُطلب).
    for (const [cat, list] of byCat) byCat.set(cat, soldOutLast(list));
    // ترتيب التاجر لا ترتيب أول ظهور لطبق (كان «الحلويات» قد تسبق «المقبلات»
    // لمجرّد أن أول طبق مضاف كان حلوى).
    const order = parseCategoryOrder(state.restaurant.category_order);
    // كلّ الأقسام لا الظاهرة منها: شريط الملصقات الجاري لا يتقلّص والزبون يبحث.
    const all = new Set(state.dishes.map((d) => d.category?.trim() || (en ? L("Other") : "أخرى")));
    return {
      // «طبق اليوم» دعوةٌ للطلب — فلا يكونها طبقٌ نفد، ويتقدّم المميّز التالي.
      featured: q || avoid.size > 0 ? [] : visible.filter((d) => d.featured && !isSoldOut(d)),
      categories: sortCategories([...byCat.keys()], order).map((name) => ({
        name,
        dishes: byCat.get(name)!,
      })),
      tags: sortCategories([...all], order),
    };
  }, [state, search, en, avoid]);

  /**
   * تتبّع القسم الظاهر أثناء التمرير.
   *
   * كان `activeCat` يُضبط عند الضغط فقط، فيبرز الشريط قسماً لا يقف عنده الزبون
   * — أوضح سبب للإحساس بالضياع في منيو طويل. الهامش العلوي بقدر ارتفاع الشريط
   * كي يتبدّل القسم عند وصوله للشريط لا عند خروجه من الشاشة.
   */
  const catNames = categories.map((c) => c.name).join("|");
  useEffect(() => {
    if (!catNames) return;
    const navH = navRef.current?.offsetHeight ?? 48;
    setNavHeight(navH);
    const sections = catNames
      .split("|")
      .map((n) => document.getElementById(categoryId(n)))
      .filter((el): el is HTMLElement => !!el);
    if (!sections.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        // أعلى قسم متقاطع مع منطقة الرؤية تحت الشريط هو القسم الحالي.
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible?.target.id) {
          const name = sections.find((s) => s.id === visible.target.id)?.dataset.cat;
          if (name) setActiveCat(name);
        }
      },
      { rootMargin: `-${navH + 8}px 0px -70% 0px`, threshold: 0 }
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [catNames]);

  /**
   * طبقة التفاعل المشتركة (`lib/skinMotion.ts`): التمرير والإضافة ودخول الأقسام إشاراتٌ على
   * الجذر يقرؤها CSS الطابع — بلا حالة React ولا إعادة رسم. فوق العوائد المبكّرة كبقيّة
   * الخطّافات (React #310)، والجذر يُركَّب في رسمة الجاهز فيتغيّر `key` معه.
   */
  const menuRoot = useRef<HTMLDivElement | null>(null);
  const skinMotion = useSkinMotion(menuRoot, design.skin, `${state.status}|${catNames}`);

  /** الشريحة النشطة تُمرَّر إلى داخل الرؤية — في منيو بعشرة أقسام تكون خارجها. */
  useEffect(() => {
    if (!activeCat) return;
    catRefs.current[activeCat]?.scrollIntoView({
      behavior: scrollBehavior(),
      inline: "nearest",
      block: "nearest",
    });
  }, [activeCat]);

  /** زر «لأعلى» بعد شاشتين — منيو بستة أقسام يحتاجه. */
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > window.innerHeight * 2);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /**
   * ⚠️ **هذه الثلاثة فوق العوائد المبكّرة عمداً — ولا تُنقل تحتها أبداً.**
   *
   * الصفحة تعود مبكّراً في `loading` و`unpublished` و`notfound`. وخطّافٌ
   * تحت ذلك يعمل في الرسمة الجاهزة ولا يعمل في رسمة التحميل، فيتغيّر عدد
   * الخطّافات بين الرسمتين ⇒ **React #310 وشاشة الاعتذار على كل منيو**.
   * وقع هذا فعلاً: نُقلت تحت العوائد لإرضاء `tsc` (كانت تقرأ `restaurant`
   * قبل تعريفه)، فرضي المترجم وسقط المنتج. الحلّ أن يُشتقّ المعرّف بأمان
   * من `state` — لا أن يهبط الخطّاف إلى حيث يصير الشرط مضموناً.
   */
  const readyRestaurantId = state.status === "ready" ? state.restaurant.id : null;

  /**
   * مسبّبات الحساسية الموجودة **في هذا المنيو** لا القائمة الكاملة.
   *
   * عرض أربعة عشر مسبّباً على منيو قهوة يجعل الزبون يبحث وسط ما لا يعنيه.
   * فتُبنى من أطباق المطعم نفسه، وتختفي الميزة كلّها إن لم يسجّل التاجر شيئاً.
   */
  const allergensInMenu = useMemo(() => {
    if (state.status !== "ready") return [] as string[];
    const seen = new Set<string>();
    for (const d of state.dishes) for (const a of d.allergens ?? []) seen.add(a);
    return ALLERGENS.filter((a) => seen.has(a.id)).map((a) => a.id);
  }, [state]);

  /**
   * الأطباق الأكثر طلباً — تُجلب **بعد** المنيو لا معه.
   *
   * الشارة زينة والمنيو أصل: تأخيرُ ظهور الطبق حتى يعود عدّادٌ تسويقي يعاقب
   * الزبون على ميزة لا تخصّه. فتصل متأخّرة وتظهر بلا إزعاج، وفشلها صامت.
   */
  const [popularIds, setPopularIds] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (!readyRestaurantId || demo || preview) return;
    let alive = true;
    getPopularDishes(readyRestaurantId).then((ids) => alive && setPopularIds(ids));
    return () => {
      alive = false;
    };
  }, [readyRestaurantId, demo, preview]);

  /* حالات غير جاهزة */
  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Skeleton className="mx-auto h-40 max-w-md rounded-3xl" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[...Array(9)].map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      </div>
    );
  }

  // المطعم موجود لكن الاشتراك غير نشط — رسالة محترمة للزبون، ودعوة للتاجر.
  if (state.status === "unpublished") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
        <span className="text-6xl">🔒</span>
        <h1 className="font-display text-2xl font-black text-ink">{state.name}</h1>
        <p className="max-w-sm text-sm text-dim">
          هذا المنيو غير متاح حالياً. إن كنت صاحب المطعم، فعّل اشتراكك ليعود
          المنيو للعمل فوراً.
        </p>
        <Link
          to="/login"
          className="mt-1 rounded-xl bg-gold px-5 py-2.5 text-sm font-bold text-on-gold"
        >
          دخول التجّار
        </Link>
        <Link to="/" className="text-sm font-bold text-gold hover:underline">
          → كلاود منيو
        </Link>
      </div>
    );
  }

  if (state.status !== "ready") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
        <span className="text-6xl">{state.status === "notfound" ? "🍽️" : "📡"}</span>
        <h1 className="font-display text-2xl font-black text-ink">
          {state.status === "notfound" ? "هذا المطعم غير موجود" : "تعذّر تحميل المنيو"}
        </h1>
        <p className="max-w-sm text-sm text-dim">
          {state.status === "notfound"
            ? "تأكد من الرابط المطبوع على كود QR، أو اسأل موظف المطعم."
            : "تحقق من اتصالك بالإنترنت ثم أعد المحاولة."}
        </p>
        {state.status !== "notfound" && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-1 min-h-11 rounded-xl bg-gold px-5 text-sm font-bold text-on-gold"
          >
            أعد المحاولة
          </button>
        )}
        <Link to="/" className="mt-2 text-sm font-bold text-gold hover:underline">
          → كلاود منيو
        </Link>
      </div>
    );
  }

  const { restaurant } = state;
  /**
   * «نستقبل الآن» غير «البوّابة مربوطة». مطعمٌ مربوط وبابه مغلق كان سيعرض
   * زرّ طلبٍ يقبض ثمنه ولا يحضّره. الافتراض `true` كي لا يُغلق مطعمٌ لم
   * يُحدَّث صفّه بعد.
   */
  const acceptingOrders = restaurant.accepting_orders !== false;
  const prepMinutes = restaurant.prep_minutes ?? null;
  const minOrder = Number(restaurant.min_order_amount ?? 0);


  /**
   * التقييم والموقع يصعدان أعلى الصفحة.
   *
   * كانا في الذيل بعد الأطباق كلها، والزبون يغادر قبل أن يصل إليه — وتقييم
   * قوقل أرخص قناة نمو للمطعم. وهما محذوفان من `socials` أدناه كي لا يتكرّرا.
   */
  const primaryLinks = [
    // `reviews_enabled !== false` لا `=== true`: الصفوف القديمة تحمل `null`
    // والافتراضي في القاعدة `true` — فمن لم يلمس المفتاح قطّ يبقى زرّه ظاهراً
    // كما كان. تشديدُها إلى `=== true` كان سيُطفئ الزرّ عن كل من سبق.
    restaurant.reviews_enabled !== false &&
      restaurant.google_review_url && {
      icon: "star" as const,
      label: en ? L("Rate us on Google") : "قيّمنا على قوقل",
      url: httpUrl(restaurant.google_review_url),
    },
    restaurant.social_maps && {
      icon: "pin" as const,
      label: en ? L("Find us") : "موقعنا",
      url: httpUrl(restaurant.social_maps),
    },
  ].filter(Boolean) as { icon: IconName; label: string; url: string }[];

  /**
   * ⚠️ شعارات المنصّات تبقى إيموجي عمداً: هي **علامات تجارية** يعرفها الزبون
   * بشكلها، ورسمُ تقريبٍ لها يجعلها أسوأ لا أفضل.
   */
  const socials = [
    restaurant.social_whatsapp && { icon: "💬", label: en ? "WhatsApp" : "واتساب", url: whatsappUrl(restaurant.social_whatsapp) },
    restaurant.social_instagram && { icon: "📸", label: en ? "Instagram" : "إنستغرام", url: httpUrl(restaurant.social_instagram) },
    restaurant.social_twitter && { icon: "𝕏", label: en ? "X (Twitter)" : "تويتر", url: httpUrl(restaurant.social_twitter) },
    restaurant.social_tiktok && { icon: "🎵", label: en ? "TikTok" : "تيك توك", url: httpUrl(restaurant.social_tiktok) },
    restaurant.social_snapchat && { icon: "👻", label: en ? "Snapchat" : "سناب شات", url: httpUrl(restaurant.social_snapchat) },
  ].filter(Boolean) as { icon: string; label: string; url: string }[];

  // كل المسببات الموجودة في المنيو، مع أطباق كل مسبب.
  const allergenIndex = buildAllergenIndex(state.dishes, en);

  // ساعات العمل: جدول مهيكل إن وُجد، وإلا نصّ حر يُعرض كما هو.
  const week = parseWeek(restaurant.working_hours);
  const live = week ? openState(week, en, new Date(nowTick)) : null;
  const todayId = riyadhTodayId(new Date(nowTick));

  /**
   * الطلب مفتوح بشرطين معاً: مفتاح التاجر **وساعات عمله**.
   *
   * كان الشرط الأول وحده، والترويسة تعرض «يفتح ١٣:٠٠» بينما الشريط أسفلها
   * يعرض «ادفع واطلب» فوق وعدٍ نصّه «يجهز خلال ٢٠ دقيقة». أي أن زبوناً في
   * الثالثة فجراً يدفع لمطعم لا أحد فيه — وأسوأ ما في المنتج أن يأخذ مالاً
   * مقابل شيء لن يحدث.
   *
   * ⚠️ **الفشل مفتوح**: `?? true`. `live` تكون `null` إن لم يضبط التاجر
   * ساعاته أو كان النصّ غير مقروء — وأكثر المطاعم كذلك. فإغلاق الطلب عند
   * الشكّ كان يُطفئ الميزة لمن لم يملأ حقلاً.
   */
  const withinHours = live?.open ?? true;
  const ordersOpen = acceptingOrders && withinHours;
  /** سبب الإغلاق بلغة الزبون — نفس نصّ الترويسة فلا يتناقض الاثنان. */
  const closedLabel = !acceptingOrders ? null : (live?.label ?? null);
  /**
   * زرّ الإضافة — شرطٌ واحد لبطاقة الطبق وزرّها ونافذته، كي لا يتباعد ثلاثتها.
   * ⚠️ `ordersOpen` لا `cartOn` وحده: زرُّ إضافةٍ على منيو مغلق يملأ سلّةً لا
   * مخرج لها. والنافد لا زرّ له: شارته في مكانه (`DishCard`).
   */
  const canAdd = (d: Dish) =>
    cartOn && ordersOpen && Number(d.price ?? 0) > 0 && !isSoldOut(d);
  /** السلّة نفسها للنافذة، وإضافتها تُعلم الطابع («أُضيف» على الجذر) كزرّ البطاقة. */
  const cartWithSignal: typeof cart = {
    ...cart,
    add: (...args: Parameters<typeof cart.add>) => {
      cart.add(...args);
      skinMotion.added();
    },
  };

  /**
   * شريحةٌ واحدة لكل ما تحت الاسم — كانت خمسة أشكال (شريحة · زرّان ممتلئان
   * بعرض الشاشة · شريط · مبدّل) فتقرأ العين خمسة أنظمة لا واجهةً واحدة.
   */
  // ‏`m-hit`: الشريحة ٣٦ شكلاً و٤٤ لمساً (`menu-skins.css`) — صفّ الشرائح
  // بفجوة ٨ فلا يتداخل امتداد صفٍّ بصفّ.
  const pill = "m-hit inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold transition-opacity hover:opacity-85";
  const pillQuiet: CSSProperties = {
    background: "var(--m-surface)",
    color: "var(--m-text)",
    boxShadow: "inset 0 0 0 1px var(--m-border)",
  };

  return (
    <div
      ref={menuRoot}
      dir={menuDir(lang)}
      // أصناف الخامة: العمق واللمعة والحافة تُشتقّ في CSS من `--m-*` نفسها.
      className={cn("min-h-dvh pb-16", skinClass(design))}
      style={
        {
          ...theme.vars,
          ...(season ? { "--m-accent-2": season.tint } : {}),
          // زخرفة الطابع تسري على الصفحة كلها بشفافية منخفضة — حضور بلا مزاحمة
          // للنص. `background-attachment: fixed` يجعلها تبدو نسيجاً لا خلفية.
          // ‏`--m-page` للفاتورة وحدها: الطاولة تحت الورقة. والباقي أرضيّته صفحته.
          backgroundColor: "var(--m-page, var(--m-bg))",
          // بلا زخرفة ⇒ بلا `backgroundImage` أصلاً: القيمة `none` المضمَّنة كانت
          // ستغلب ملمس الطابع في `menu-skins.css` (غبار الطباشير، حبر الورق).
          ...(pagePattern === "none"
            ? {}
            : {
                backgroundImage: patternImage(
                  pagePattern,
                  season?.tint ?? theme.vars["--m-accent"],
                  Math.max(design.patternOpacity, season ? 0.05 : 0)
                ),
                backgroundSize: PATTERN_SIZE[pagePattern],
                backgroundAttachment: "fixed",
              }),
          color: "var(--m-text)",
          // ⚠️ المنيو مثبَّت على خطّه قبل إعادة تصميم المنصّة: كان يرث خطّ
          // `body`، و`body` صار خطّ المنصّة. فبلا هذا السطر كان كل نصٍّ لا
          // يحمل `--m-font` في ٢١ طابعاً سيتغيّر شكله بصمت (§18).
          fontFamily: "var(--font-tajawal)",
        } as CSSProperties
      }
    >
      {/* شريط المعاينة — يظهر لصاحب المطعم وحده، ولا يُحتسب في التحليلات.
          غير لاصق عمداً: شريط التصنيفات لاصق على top-0 أيضاً فيتراكبان. */}
      {preview && (
        <div
          dir="rtl"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-xs font-black"
          style={{ background: "var(--m-accent)", color: "var(--m-on-accent)" }}
        >
          <span className="inline-flex items-center gap-1.5"><Icon name="eye" size={14} /> معاينة — هذا ما يراه الزبون. لا تُحتسب في مشاهداتك.</span>
          <Link to="/dashboard" className="underline underline-offset-2">
            ← عُد للوحة
          </Link>
        </div>
      )}

      {/* نسخةٌ محفوظة على الجهاز لأن الشبكة فشلت (`lib/menuCache.ts`). يقولها
          صراحةً: سعرٌ تغيّر أو صنفٌ نفد بعد الحفظ لا يُعرض كأنه الآن.
          غير لاصق كشريط المعاينة، وبألوان الطابع لا بلون تحذير يصرخ. */}
      {state.savedAt != null && (
        <div
          role="status"
          data-stale-menu
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-xs font-bold"
          style={{ background: "var(--m-bg-2)", color: "var(--m-text)", borderBottom: "1px solid var(--m-border)" }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Icon name="warn" size={14} />
            {en ? L("May be out of date — no connection right now") : "قد يكون قديماً — لا اتصال الآن"}
          </span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="m-hit min-h-8 rounded-full px-3 font-black underline underline-offset-2"
            style={{ color: "var(--m-accent-ink, var(--m-accent))" }}
          >
            {en ? L("Retry") : "أعد المحاولة"}
          </button>
        </div>
      )}

      {/* تهنئة الموسم — لمسة يضبطها التاجر، فوق الترويسة مباشرة. */}
      {season && (
        <div
          className="px-4 py-2 text-center text-sm font-black"
          style={{ background: "var(--m-bg-2)", color: season.tint }}
        >
          {season.emoji} {en ? season.greetingEn : season.greeting}
        </div>
      )}

      {/* ‏`m-paper` غلافٌ بلا أثر إلا في الفاتورة: هناك هو الورقة نفسها —
          ضيّقةٌ في الوسط بحافّتين ممزّقتين، والصفحة تحتها طاولة. */}
      <div className="m-paper">
        <MenuHeader
          restaurant={restaurant}
          theme={theme}
          en={en}
          tags={tags}
          // مبدّل اللغة في زاوية الترويسة لا بين الشرائح — حيث يبحث عنه الزبون.
          corner={availableLangs.length > 1 ? <LangToggle langs={availableLangs} lang={lang} onChange={setLang} /> : null}
        >
          {table && (
            <span className={pill} style={{ background: "var(--m-accent)", color: "var(--m-on-accent)" }}>
              <Icon name="tag" size={14} /> {en ? L("Table") : "طاولة"} {table}
            </span>
          )}
          {/* ساعات العمل: **شريحة واحدة** تحمل الحالة الحيّة وتفتح جدول الأسبوع.
              كانت شريحتين («مفتوح الآن» + ملخّص الأسبوع) تزدحمان بلا داعٍ —
              الملخّص انتقل إلى داخل اللوح. */}
          {week ? (
            <button onClick={() => setHoursOpen(true)} className={pill} style={pillQuiet}>
              {/* النقطة خضراء للمفتوح في كل الطوابع: لونٌ يعرفه الزبون من كل تطبيق،
                  ولون التمييز قد يكون أحمر أو برتقالياً فيُقرأ «مغلق». */}
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{ background: live?.open ? "#22c55e" : "var(--m-muted)" }}
              />
              {live?.label}
              {live?.open && live.until ? (
                <span style={{ color: "var(--m-muted)" }}>· {en ? L("until") : "حتى"} {live.until}</span>
              ) : null}
            </button>
          ) : (
            restaurant.working_hours && (
              <button onClick={() => setHoursOpen(true)} className={pill} style={pillQuiet}>
                <Icon name="clock" size={14} /> {restaurant.working_hours}
              </button>
            )
          )}
          {/* التقييم والموقع شريحتان بين الشرائح — كانا زرّين ممتلئين بعرض الشاشة
              يدفعان المنيو تحت أوّل شاشة. */}
          {primaryLinks.map((s) => (
            <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer" className={pill} style={pillQuiet}>
              <Icon name={s.icon} size={14} /> {s.label}
            </a>
          ))}
        </MenuHeader>

        {cartOn && <ActiveOrderStrip en={en} />}

        {cartOn && (
          <PickupBanner
            open={ordersOpen}
            prepMinutes={prepMinutes}
            minOrder={minOrder}
            en={en}
          />
        )}

        {/* ⚠️ **الحشوة تتبع ظهور الشريط لا امتلاء السلّة.**

            `CartBar` يُركَّب متى كان `cartOn`، ويظهر **فارغاً** بنصّ «اطلب
            واستلم من الفرع» — أي أنه ثابت أسفل الشاشة لكل زائر أوّل مرّة، قبل
            أن يضيف صنفاً واحداً. وكانت الحشوة مشروطة بـ`cart.count > 0`، فكان
            الشريط يغطّي آخر ما في الصفحة لكل زائر **لم يطلب بعد** — وهو الحال
            الغالب. رُصد في لقطة الصفحة الرئيسية: الشريط فوق سعر «طبق اليوم». */}
        <main className={cn("m-main mx-auto max-w-3xl px-4", cartOn && "pb-24")}>
          {/* عودة الزبون من بوابة الدفع — أعلى شيء يراه، قبل الأطباق. */}
          {orderResult && (
            <PickupTicket
              orderId={orderId}
              status={orderResult}
              en={en}
              vatNumber={restaurant.vat_number}
              reviewUrl={primaryLinks.find((l) => l.icon === "star")?.url ?? null}
              onDismiss={() => setOrderResult(null)}
              onConfirmed={cart.clear}
            />
          )}

          {/* طبق اليوم — بطاقة واحدة كاملة بدل شريط بطاقات مقطوعة عند الحافة. */}
          {featured[0] && (
            <div className={rhythm.block}>
              <DishOfTheDay
                dish={featured[0]}
                en={en}
                onOpen={() => openDishView(featured[0])}
              />
            </div>
          )}

          {/* شريط التصنيفات + البحث في صف واحد لاصق.
              البحث كان يحتلّ صفاً كاملاً في الأعلى ويختفي عند التمرير؛ هنا يبقى
              في متناول اليد **أثناء التصفّح** ويوفّر كتلة كاملة قبل الأكل. */}
          {(categories.length > 1 || search) && (
            <nav
              ref={navRef}
              className={cn(
                "m-nav sticky top-0 z-30 -mx-4 flex items-center gap-2 px-4 py-2.5",
                rhythm.block
              )}
              style={{
                // خلفية معتمة لا ضبابية وحدها: الضبابية فوق نقش السدو تُنتج طمشاً.
                background: "var(--m-bg)",
                borderBottom: "1px solid var(--m-border)",
              }}
            >
              {/* تلاشٍ عند الحافّة التي يُمرَّر إليها: تصنيفٌ مقطوعٌ بحدٍّ حادّ يُقرأ
                  خللاً في الرسم، والمتلاشي يُقرأ «هناك المزيد». */}
              {/* ‏`py-0.5 -my-0.5`: الشريط المتمرِّر يقصّ ما يخرج منه، فحشوته تترك
                  لامتداد اللمس (`m-hit`) مكانه، والهامش السالب يبقي ارتفاعه كما كان. */}
              <div
                className="-my-0.5 flex flex-1 gap-2 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                style={{
                  maskImage: `linear-gradient(to ${en ? L("left") : "right"}, transparent 0, #000 28px)`,
                  WebkitMaskImage: `linear-gradient(to ${en ? L("left") : "right"}, transparent 0, #000 28px)`,
                }}
              >
                {categories.map((c) => (
                  <a
                    key={c.name}
                    href={`#${categoryId(c.name)}`}
                    ref={(el) => { catRefs.current[c.name] = el; }}
                    aria-current={activeCat === c.name ? "true" : undefined}
                    className="m-tab m-hit flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold transition-colors"
                    // متغيّراتٌ لا ألوانٌ صريحة: الطابع يعيد رسم التبويب النشط بلا
                    // `!important` (المجلّة خطٌّ تحته، ولوحة الحروف حروفٌ ملوّنة).
                    style={
                      activeCat === c.name
                        ? { background: "var(--m-tab-on, var(--m-accent))", color: "var(--m-tab-on-ink, var(--m-on-accent))" }
                        : { color: "var(--m-tab-ink, var(--m-muted))" }
                    }
                  >
                    {/* الرمز يرث لون الشريحة عبر `currentColor` — وهذا ما لا
                        يفعله الإيموجي: كان `💛` أصفر فوق كل طابع. */}
                    <Icon name={categoryIcon(c.name)} size={15} />
                    {sectionLabel(restaurant, c.name, en)}
                  </a>
                ))}
              </div>

              {/* «كل الأقسام»: الشريط يُمرَّر أفقياً فلا يرى الزبون إلا ثلاثة أقسام؛
                  الشبكة تعرضها كلّها بغلافها وعدد أصنافها. */}
              {categories.length >= SECTIONS_SHEET_MIN && !searchOpen && !search && (
                <button
                  type="button"
                  onClick={() => setSectionsOpen(true)}
                  aria-label={en ? L("All sections") : "كل الأقسام"}
                  aria-haspopup="dialog"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border"
                  style={{ borderColor: "var(--m-border)", color: "var(--m-muted)" }}
                >
                  <Icon name="grid" size={16} />
                </button>
              )}

              {searchOpen || search ? (
                <input
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onBlur={() => !search && setSearchOpen(false)}
                  placeholder={en ? L("Search…") : "ابحث…"}
                  aria-label={en ? L("Search the menu") : "ابحث في المنيو"}
                  className="min-h-11 w-28 shrink-0 rounded-full border bg-transparent px-3 py-1.5 text-sm sm:w-40"
                  style={{
                    borderColor: "var(--m-border)",
                    background: "var(--m-surface)",
                    color: "var(--m-text)",
                  }}
                />
              ) : (
                <button
                  onClick={() => setSearchOpen(true)}
                  aria-label={en ? L("Search the menu") : "ابحث في المنيو"}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border"
                  style={{ borderColor: "var(--m-border)", color: "var(--m-muted)" }}
                >
                  <Icon name="search" size={16} />
                </button>
              )}

              {/* زرّ استبعاد الحساسية — يظهر فقط إن سجّل التاجر حساسياتٍ فعلاً.
                  زرٌّ يفتح قائمة فارغة أسوأ من غيابه. */}
              {allergensInMenu.length > 0 && (
                <button
                  onClick={() => setAvoidOpen(true)}
                  aria-label={en ? L("Dietary filter") : "استبعاد مسبّبات الحساسية"}
                  className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border"
                  style={
                    avoid.size > 0
                      ? { background: "var(--m-accent)", color: "var(--m-on-accent)", borderColor: "transparent" }
                      : { borderColor: "var(--m-border)", color: "var(--m-muted)" }
                  }
                >
                  <Icon name="sliders" size={16} />
                  {avoid.size > 0 && (
                    <span
                      className="absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-black"
                      style={{ background: "var(--m-text)", color: "var(--m-bg)" }}
                    >
                      {avoid.size}
                    </span>
                  )}
                </button>
              )}
            </nav>
          )}

          {/* شريط يوضّح أن ما يراه مُصفّى — الزبون لا يجب أن يظنّ المنيو ناقصاً. */}
          {avoid.size > 0 && (
            <div
              className="mx-auto mt-3 flex max-w-md items-center justify-between gap-3 px-4 py-2.5 text-xs font-bold"
              style={{
                background: "var(--m-surface)",
                border: "1px solid var(--m-accent)",
                borderRadius: "var(--m-radius)",
                color: "var(--m-text)",
              }}
            >
              <span className="min-w-0 truncate">
                {en
                  ? L("Hiding dishes with: {list}", { list: [...avoid].map((id) => allergenLabel(id, en)).join(", ") })
                  : `مخفيّ ما يحتوي: ${[...avoid].map((id) => allergenLabel(id, en)).join("، ")}`}
              </span>
              <button
                onClick={() => setAvoid(new Set())}
                className="shrink-0 underline underline-offset-2"
                style={{ color: "var(--m-accent-ink, var(--m-accent))" }}
              >
                {en ? L("Clear") : "إلغاء"}
              </button>
            </div>
          )}

          {/* الأقسام */}
          {categories.length === 0 ? (
            <div
              className={cn(rhythm.section, "mx-auto max-w-sm border px-5 py-10 text-center")}
              style={{
                borderColor: "var(--m-border)",
                background: "var(--m-surface)",
                borderRadius: "var(--m-radius)",
              }}
            >
              <Icon name={search ? "search" : "plate"} size={34} className="mx-auto" strokeWidth={1.4} />
              <p className="mt-2 text-sm font-bold" style={{ color: "var(--m-text)" }}>
                {search
                  ? en
                    ? L("No results for your search.")
                    : "لا نتائج لبحثك."
                  : en
                    ? L("No items available yet.")
                    : "لا توجد أصناف متاحة حالياً."}
              </p>
              {search && (
                <button
                  onClick={() => {
                    setSearch("");
                    setSearchOpen(false);
                  }}
                  className="mt-3 rounded-full px-4 py-1.5 text-xs font-black"
                  style={{ background: "var(--m-accent)", color: "var(--m-on-accent)" }}
                >
                  {en ? L("Clear search") : "امسح البحث"}
                </button>
              )}
            </div>
          ) : (
            categories.map((cat, ci) => (
              <section
                key={cat.name}
                id={categoryId(cat.name)}
                data-cat={cat.name}
                className={cn("m-sec", rhythm.section)}
                // هامش تمرير مربوط بارتفاع الشريط الفعلي — كان ثابتاً (scroll-mt-20)
                // بينما ارتفاع الشريط يتغيّر، فيختفي عنوان القسم خلفه عند الضغط.
                style={{ scrollMarginTop: `${navHeight + 12}px` }}
              >
                <SectionHeading
                  name={sectionLabel(restaurant, cat.name, en)}
                  style={design.heading}
                  index={ci}
                  icon={categoryIcon(cat.name)}
                  cover={sectionCover(cat.dishes, en)}
                  count={cat.dishes.length}
                  palette={headingPalette}
                  en={en}
                />
                <div className={cn(LAYOUT_CLASS[design.layout], rhythm.gap)}>
                  {cat.dishes.map((d, di) => (
                    /* الغلاف `relative` موجود دائماً كي لا يتغيّر شكل الشبكة بين
                       مطعم فتح الدفع ومطعم لم يفتحه — والزر وحده هو المشروط.
                       و`--i` ترتيب البطاقة في قسمها: منه يأتي تدرّج الدخول، بلا
                       حالة React ولا مراقب تقاطع. يُحدّ بستّة كي لا يتأخّر آخر
                       صنف في قسم من ثلاثين صنفاً ثانيةً كاملة. */
                    /* ‏`deck` بلا دخول التمرير الرأسي: لبطاقاته حركتها الأفقية (تكبر
                       حين تتوسّط)، واجتماع الاثنين على عنصرٍ واحد يُسقط أحدهما. */
                    <div
                      key={d.id}
                      className={cn("relative", design.layout !== "deck" && entranceClass(design))}
                      style={{ "--i": Math.min(di, 6) } as CSSProperties}
                    >
                      <DishCard
                        dish={d}
                        en={en}
                        design={design}
                        reserve={sectionReserve(cat.dishes, en)}
                        popular={popularIds.has(d.id)}
                        addSlot={canAdd(d)}
                        onOpen={() => openDishView(d)}
                      />
                      {canAdd(d) && (
                        <AddToCartButton
                          label={en ? L("Add {name}", { name: dishName(d, en) }) : `أضِف ${d.name}`}
                          onAdd={(from) => {
                            cart.add(d.id);
                            skinMotion.added(from?.parentElement ?? null);
                          }}
                          className={design.layout === "list" ? "bottom-3 end-0" : "top-2 end-2"}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}

          {/* ذيل الفاتورة: عدد الأصناف والشكر وباركودٌ من رابط المطعم. */}
          {design.skin === "receipt" && categories.length > 0 && (
            <ReceiptEnd
              count={categories.reduce((n, c) => n + c.dishes.length, 0)}
              code={restaurant.slug ?? restaurant.name}
              en={en}
            />
          )}

          {/* ── التذييل ككتلة واحدة ─────────────────────────────────────
              كانت ست كتل متتالية بمحاذاات مختلفة تطفو بلا علاقة بينها.
              الآن تسلسل واحد بفواصل رفيعة وإيقاع `RHYTHM` نفسه. */}
          <div
            className={cn(rhythm.section, "border-t")}
            style={{ borderColor: "var(--m-border)" }}
          >
            {allergenIndex.length > 0 && (
              <button
                onClick={() => setAllergensOpen(true)}
                className={cn(
                  rhythm.block,
                  "mx-auto flex w-full max-w-md items-center justify-between gap-3 border px-4 py-3 text-start transition-transform hover:scale-[1.01]"
                )}
                style={{
                  borderColor: "var(--m-border)",
                  background: "var(--m-surface)",
                  borderRadius: "var(--m-radius)",
                }}
              >
                <span>
                  <span
                    className="flex items-center gap-1.5 text-sm font-black"
                    style={{ color: "var(--m-text)" }}
                  >
                    <Icon name="warn" size={15} />
                    {en ? L("Allergen guide") : "دليل مسببات الحساسية"}
                  </span>
                  <span className="mt-0.5 block text-xs" style={{ color: "var(--m-muted)" }}>
                    {en
                      ? L("{n} allergens across the menu", { n: allergenIndex.length })
                      : `${allergenIndex.length} مسبباً في هذا المنيو — اعرف أي طبق يحتويه`}
                  </span>
                </span>
                <span style={{ color: "var(--m-accent-ink, var(--m-accent))" }}>›</span>
              </button>
            )}

            {restaurant.loyalty_enabled && <LoyaltyCard restaurant={restaurant} en={en} />}

            {socials.length > 0 && (
              <div className={cn(rhythm.block, "flex flex-wrap items-center justify-center gap-2")}>
                {socials.map((s) => (
                  <Chip key={s.label} href={s.url}>
                    {s.icon} {s.label}
                  </Chip>
                ))}
              </div>
            )}

            {/* معلومات المطعم والضريبة — نصّ واحد متّسق بدل ثلاث كتل. */}
            <div
              className={cn(rhythm.block, "space-y-1 text-center text-xs leading-relaxed")}
              style={{ color: "var(--m-muted)" }}
            >
              {restaurant.address && (
                <p className="inline-flex items-center gap-1.5">
                  <Icon name="pin" size={13} /> {restaurant.address}
                </p>
              )}
              {restaurant.phone && <p dir="ltr">📞 {restaurant.phone}</p>}
              {restaurant.allergens_text && <p>⚠️ {allergensTextLabel(restaurant, en)}</p>}
              {/* أرقام غربية و«%» — نفس اتفاقية formatPrice ونِسب التحليلات،
                  وتتفادى إعادة ترتيب «٪» داخل نص RTL. */}
              {/* عبارات الهيئة على المنيو الرقمي كما على المطبوع (`PrintMenu`):
                  تظهر متى عرض المنيو سعرات أو كافيين أو علامة ملح — العبارة تصاحب
                  الرقم. ونصّ العبارتين الجديدتين وشرطهما في `lib/sfdaStatements.ts`. */}
              {state.dishes.some((d) => d.calories != null) && (
                <p className="font-bold" style={{ color: "var(--m-text)" }}>
                  {en
                    ? L("Adults need on average {n} calories a day.", { n: DAILY_KCAL.toLocaleString("en-US") })
                    : `يحتاج البالغ في المتوسّط إلى ${DAILY_KCAL.toLocaleString("ar-SA-u-nu-latn")} سعرة حرارية يومياً.`}
                </p>
              )}
              {needsMoreInfoStatement(state.dishes) && (
                <p className="font-bold" style={{ color: "var(--m-text)" }}>
                  {statementText(MORE_INFO_STATEMENT, en)}
                </p>
              )}
              {state.dishes.some((d) => (d.caffeine_mg ?? 0) > 0) && (
                <p className="font-bold" style={{ color: "var(--m-text)" }}>
                  {en
                    ? L("Maximum daily caffeine for adults is {n} mg.", { n: DAILY_CAFFEINE_MAX_MG })
                    : `الحدّ الأعلى اليومي من الكافيين للبالغ ${DAILY_CAFFEINE_MAX_MG} ملغم.`}
                </p>
              )}
              {/* لائحة الملح: العبارة بجانب أيقونة العلامة نفسها التي في نافذة
                  الطبق (`DishModal`: «warn» بلون التمييز) — فيقرأ الزبون الرمز
                  ومعناه معاً. */}
              {needsSaltStatement(state.dishes) && (
                <p
                  data-salt-statement
                  className="flex items-start justify-center gap-1.5 font-bold"
                  style={{ color: "var(--m-text)" }}
                >
                  <span className="mt-0.5 shrink-0" style={{ color: "var(--m-accent-ink, var(--m-accent))" }}>
                    <Icon name="warn" size={13} />
                  </span>
                  <span>{statementText(SALT_STATEMENT, en)}</span>
                </p>
              )}
              {/* ⚠️ «شامل الضريبة» ادّعاءٌ بضريبة: مطعمٌ غير مسجّل لا يجوز أن
                  يقولها. فالعبارة تظهر حين يكون للمطعم رقم ضريبي، أو حين تُضاف
                  الضريبة فعلاً عند الدفع (فالزبون يحتاج أن يعرف قبل السلّة). */}
              {chargesVatOnTop(restaurant.prices_include_vat, restaurant.vat_number) ? (
                <p>
                  {en
                    ? L("Prices exclude 15% VAT — it is added at checkout.")
                    : "الأسعار غير شاملة ضريبة القيمة المضافة (تُضاف 15% عند الدفع)."}
                </p>
              ) : (
                isVatNumber(restaurant.vat_number) && (
                  <p>{en ? L("All prices include 15% VAT.") : "جميع الأسعار شاملة ضريبة القيمة المضافة 15%."}</p>
                )
              )}
              {restaurant.vat_number && (
                <p>
                  {en ? L("VAT number") : "الرقم الضريبي"}:{" "}
                  <span dir="ltr">{restaurant.vat_number}</span>
                </p>
              )}
            </div>
          </div>

          {/* توقيع المنصة */}
          <footer className={cn(rhythm.section, "flex flex-col items-center gap-2 opacity-70")}>
            {/* التصغير على المحتوى لا على الرابط: `scale-90` على الرابط نفسه
                يصغّر منطقة اللمس معه (٤٤ ⇐ ٤٠). */}
            <Link to="/" className="inline-flex min-h-11 items-center">
              <span className="scale-90">
                {/* ‏`tone="menu"`: بلون الطابع لا بلون المنصّة — `text-ink` الفاتح كان
                    يكتب «كلاود» بتباين 1.01 على «فاخر» و1.04 على «نيون». */}
                <Logo tone="menu" />
              </span>
            </Link>
          </footer>
        </main>
      </div>

      {/* «لأعلى» — منيو بستة أقسام يحتاجه؛ يظهر بعد شاشتين فقط.
          يرتفع فوق شريط السلة حين تكون مشغولة كي لا يتراكبا. */}
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior() })}
          aria-label={en ? L("Back to top") : "العودة لأعلى"}
          className={cn(
            "fixed end-5 z-40 flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition-transform hover:scale-105",
            // الشريط يظهر متى فُتحت السلّة ولو فارغة — كان الشرط `cart.count`
            // فيختبئ الزرّ خلف شريطٍ فارغ.
            cartOn ? "bottom-24" : "bottom-5"
          )}
          style={{ background: "var(--m-accent)", color: "var(--m-on-accent)" }}
        >
          ↑
        </button>
      )}

      {pixelsWanted && pixelConsent === null && (
        <PixelConsent en={en} raised={cartOn} onAnswer={answerPixels} />
      )}

      {cartOn && (
        <CartBar
          count={cart.count}
          total={cartTotal}
          en={en}
          onOpen={() => setCartOpen(true)}
          open={ordersOpen}
          closedLabel={closedLabel}
          prepMinutes={prepMinutes}
        />
      )}

      {sectionsOpen && (
        <SectionsSheet
          restaurant={restaurant}
          categories={categories}
          active={activeCat}
          en={en}
          onClose={() => setSectionsOpen(false)}
          onPick={(name) => {
            setSectionsOpen(false);
            // ⚠️ **بعد رجوع السجلّ لا قبله**: إغلاق النافذة يسحب إدخالها من السجلّ
            // (`useDialog`)، والمتصفّح قد يستعيد موضع التمرير مع الرجوع فيُلغي
            // القفزة. فننتظر `popstate`، ومهلةٌ احتياطاً (في الإطار لا سجلّ).
            let done = false;
            const go = () => {
              if (done) return;
              done = true;
              setActiveCat(name);
              document.getElementById(categoryId(name))?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
            };
            window.addEventListener("popstate", () => requestAnimationFrame(go), { once: true });
            window.setTimeout(go, 350);
          }}
        />
      )}

      {avoidOpen && (
        <MenuSheet
          title={en ? L("Dietary filter") : "استبعاد مسبّبات الحساسية"}
          onClose={() => setAvoidOpen(false)}
        >
          <div className="flex flex-col gap-3">
            <p className="text-xs leading-relaxed" style={{ color: "var(--m-muted)" }}>
              {en
                ? L("We hide dishes the restaurant marked as containing these. A dish with no allergen data stays visible — missing data isn't proof it's free of them.")
                : "نُخفي ما وسمه المطعم بأنه يحتوي عليها. والطبق الذي لم يسجّل المطعم حساسياته يبقى ظاهراً — غياب البيانات ليس إثبات خلوّ، فتأكّد بالسؤال."}
            </p>
            <div className="flex flex-wrap gap-2">
              {allergensInMenu.map((id) => {
                const on = avoid.has(id);
                const a = ALLERGENS.find((x) => x.id === id);
                return (
                  <button
                    key={id}
                    onClick={() =>
                      setAvoid((prev) => {
                        const next = new Set(prev);
                        if (next.has(id)) next.delete(id);
                        else next.add(id);
                        return next;
                      })
                    }
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors"
                    style={
                      on
                        ? { background: "var(--m-accent)", color: "var(--m-on-accent)" }
                        : {
                            border: "1px solid var(--m-border)",
                            color: "var(--m-text)",
                            background: "var(--m-surface)",
                          }
                    }
                  >
                    <span aria-hidden="true">{a?.emoji}</span>
                    {allergenLabel(id, en)}
                    {on && <span aria-hidden="true">✕</span>}
                  </button>
                );
              })}
            </div>
            <div className="mt-1 flex items-center justify-between gap-3">
              <button
                onClick={() => setAvoid(new Set())}
                className="text-xs font-bold underline underline-offset-2"
                style={{ color: "var(--m-muted)" }}
              >
                {en ? L("Clear all") : "إلغاء الكل"}
              </button>
              <button
                onClick={() => setAvoidOpen(false)}
                className="min-h-11 rounded-full px-5 text-sm font-black"
                style={{ background: "var(--m-accent)", color: "var(--m-on-accent)" }}
              >
                {en ? L("Show results") : "اعرض النتائج"}
              </button>
            </div>
          </div>
        </MenuSheet>
      )}

      {cartOpen && (
        <MenuSheet title={en ? L("Your order") : "طلبك"} onClose={() => setCartOpen(false)}>
          <CartReview
            cart={cart}
            dishById={orderable}
            en={en}
            restaurantId={restaurant.id}
            restaurantName={restaurant.name}
            payOn={paymentOn}
            whatsapp={waNumber}
            table={table}
            acceptingOrders={ordersOpen}
            prepMinutes={prepMinutes}
            minOrder={minOrder}
            // الخادم لا يضيف ١٥٪ بلا رقمٍ ضريبي صالح — فالسلّة تعرض ما سيُحصَّل فعلاً.
            vatIncluded={!chargesVatOnTop(restaurant.prices_include_vat, restaurant.vat_number)}
            vatNumber={restaurant.vat_number}
            onClose={() => setCartOpen(false)}
          />
        </MenuSheet>
      )}

      {openDish && (
        <DishModal
          dish={openDish}
          en={en}
          // النافد يُفتح ليُقرأ (مكوّناته وحساسيته) ولا يُطلب: بلا سلّة لا زرّ إضافة.
          cart={cartOn && ordersOpen && !isSoldOut(openDish) ? cartWithSignal : null}
          popular={popularIds.has(openDish.id)}
          priceStyle={design.priceStyle}
          onClose={closeDishView}
        />
      )}

      {hoursOpen && (
        <MenuSheet
          title={en ? L("Opening hours") : "ساعات العمل"}
          onClose={() => setHoursOpen(false)}
        >
          {/* ملخّص الأسبوع انتقل إلى هنا من شريحة ثانية كانت تزدحم في الترويسة. */}
          {week && (
            <p className="mb-3 text-center text-sm font-bold" style={{ color: "var(--m-accent-ink, var(--m-accent))" }}>
              {weekSummary(week, en)}
            </p>
          )}
          {!week && (
            <p className="text-center text-sm leading-relaxed" style={{ color: "var(--m-text)" }}>
              {restaurant.working_hours}
            </p>
          )}
          <ul className={week ? "flex flex-col gap-1.5" : "hidden"}>
            {DAYS.map((d) => {
              if (!week) return null;
              const day = week[d.id];
              const isToday = d.id === todayId;
              return (
                <li
                  key={d.id}
                  className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm"
                  style={{
                    borderColor: isToday ? "var(--m-accent)" : "var(--m-border)",
                    background: isToday ? "var(--m-surface)" : "transparent",
                    color: "var(--m-text)",
                  }}
                >
                  <span className="font-bold">
                    {en ? L(d.en) : d.ar}
                    {isToday && (
                      <span style={{ color: "var(--m-accent-ink, var(--m-accent))" }}> · {en ? L("today") : "اليوم"}</span>
                    )}
                  </span>
                  <span dir="ltr" style={{ color: day.open ? "var(--m-text)" : "var(--m-muted)" }}>
                    {day.open ? `${day.from} – ${day.to}` : en ? L("Closed") : "إجازة"}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-center text-xs" style={{ color: "var(--m-muted)" }}>
            {en ? L("Riyadh time") : "بتوقيت الرياض"}
          </p>
        </MenuSheet>
      )}

      {allergensOpen && (
        <MenuSheet
          title={en ? L("Allergen guide") : "دليل مسببات الحساسية"}
          onClose={() => setAllergensOpen(false)}
        >
          <p className="mb-3 text-xs leading-relaxed" style={{ color: "var(--m-muted)" }}>
            {en
              ? L("Allergens declared by the restaurant for each dish. If you have a severe allergy, please tell the staff.")
              : "المسببات كما أعلنها المطعم لكل طبق. إن كانت حساسيتك شديدة فأخبر موظف المطعم قبل الطلب."}
          </p>
          <ul className="flex flex-col gap-2">
            {allergenIndex.map((a) => (
              <li
                key={a.label}
                className="rounded-xl border px-3 py-2.5"
                style={{ borderColor: "var(--m-border)", background: "var(--m-surface)" }}
              >
                <p className="text-sm font-black" style={{ color: "var(--m-text)" }}>
                  {a.emoji} {a.label}
                  <span className="font-normal" style={{ color: "var(--m-muted)" }}>
                    {" "}
                    · {a.dishes.length} {en ? L("dishes") : "طبقاً"}
                  </span>
                </p>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--m-muted)" }}>
                  {a.dishes.join(" · ")}
                </p>
              </li>
            ))}
          </ul>
          {restaurant.allergens_text && (
            <p className="mt-4 text-center text-xs" style={{ color: "var(--m-muted)" }}>
              ⚠️ {allergensTextLabel(restaurant, en)}
            </p>
          )}
        </MenuSheet>
      )}
    </div>
  );
}
