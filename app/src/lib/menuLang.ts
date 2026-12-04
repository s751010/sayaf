/**
 * لغات المنيو — أيّها يراه الزبون، وباتجاه أيّ، وبنصوص أيّ.
 *
 * ═══ الفكرة (طلب المالك ٢٠٢٦/١٢/٠٤) ═══
 *
 * التاجر يكتب بالعربية وحدها، ويختار لغاتٍ إضافية في «الإعدادات». ودالّة
 * `menu-translate` تترجم أطباقه وأقسامه إليها (`dishes.i18n` ·
 * `restaurants.i18n`). والزبون يفتح المنيو **بلغة جواله** إن كانت مفعّلة،
 * ويبدّلها من زرّ اللغة.
 *
 * ═══ كيف تصل الترجمة إلى ١٧٠ نصّاً ثابتاً في المنيو ═══
 *
 * كل شاشات المنيو مكتوبة بفرعين: `en ? "English" : "عربي"`. فبدل إعادة كتابة
 * كل شاشة، صار `en` يعني «غير العربية»، وفرعه الإنجليزي يمرّ بـ`L()` التي
 * تعيده بلغة الزبون من `menuLangDict/<lang>.ts` (والإنجليزية إن لم يوجد).
 *
 * والقاموس **يُحمَّل عند الطلب** (`loadMenuDict`) — منيو عربيّ وحده لا ينزّل
 * بايتاً منه، والزبون الأردي ينزّل الأردية وحدها.
 * واللغة الحالية **حالةُ وحدة** يضبطها `MenuPage` أثناء الرسم قبل أبنائه —
 * المنيو صفحة واحدة بلغة واحدة، فلا يتعارض اثنان.
 *
 * و`menu-lang.test.ts` يحرس أن لكل نصٍّ يمرّ بـ`L()` ترجمته في كل لغة.
 */

export const MENU_LANGS = ["ar", "en", "ur", "hi", "bn", "tl", "id", "tr", "fr", "zh"] as const;
export type MenuLang = (typeof MENU_LANGS)[number];
/** ما يُترجَم إليه — نظير `TRANSLATABLE` في `_shared/menu-langs.ts`. */
export const TRANSLATABLE = MENU_LANGS.filter((l) => l !== "ar") as Exclude<MenuLang, "ar">[];
export type TargetLang = (typeof TRANSLATABLE)[number];

export interface LangInfo {
  code: MenuLang;
  /** اسمها بلغتها — ما يقرؤه الزبون في زرّ اللغة. */
  native: string;
  /** اسمها بالعربية — ما يقرؤه التاجر في الإعدادات. */
  ar: string;
  /** من يتكلّمها عادةً في المطاعم السعودية — سطرٌ يساعد التاجر يختار. */
  who: string;
  dir: "rtl" | "ltr";
  /** وسم `lang` ولغة تنسيق الأرقام والتواريخ. */
  locale: string;
}

export const LANG_INFO: Record<MenuLang, LangInfo> = {
  ar: { code: "ar", native: "العربية", ar: "العربية", who: "الأصل", dir: "rtl", locale: "ar-SA" },
  en: { code: "en", native: "English", ar: "الإنجليزية", who: "السيّاح وأغلب المقيمين", dir: "ltr", locale: "en-GB" },
  ur: { code: "ur", native: "اردو", ar: "الأردية", who: "الجالية الباكستانية", dir: "rtl", locale: "ur-PK" },
  hi: { code: "hi", native: "हिन्दी", ar: "الهندية", who: "الجالية الهندية", dir: "ltr", locale: "hi-IN" },
  bn: { code: "bn", native: "বাংলা", ar: "البنغالية", who: "الجالية البنغلاديشية", dir: "ltr", locale: "bn-BD" },
  tl: { code: "tl", native: "Filipino", ar: "الفلبينية", who: "الجالية الفلبينية", dir: "ltr", locale: "fil-PH" },
  id: { code: "id", native: "Bahasa Indonesia", ar: "الإندونيسية", who: "الجالية الإندونيسية والمعتمرون", dir: "ltr", locale: "id-ID" },
  tr: { code: "tr", native: "Türkçe", ar: "التركية", who: "الزوّار الأتراك", dir: "ltr", locale: "tr-TR" },
  fr: { code: "fr", native: "Français", ar: "الفرنسية", who: "زوّار أفريقيا وأوروبا", dir: "ltr", locale: "fr-FR" },
  zh: { code: "zh", native: "中文", ar: "الصينية", who: "الزوّار الصينيون", dir: "ltr", locale: "zh-CN" },
};

export function isMenuLang(x: unknown): x is MenuLang {
  return typeof x === "string" && (MENU_LANGS as readonly string[]).includes(x);
}

/**
 * لغات المطعم المفعّلة — العربية أوّلاً دائماً، ثم ما اختاره بترتيب `MENU_LANGS`.
 * `english_enabled` القديم يُقرأ إنجليزيةً كي لا ينطفئ زرّ EN عند أحد قبل أن
 * يفتح إعداداته.
 */
export function menuLangsOf(r: { menu_languages?: string[] | null; english_enabled?: boolean | null } | null | undefined): MenuLang[] {
  const set = new Set<string>(r?.menu_languages ?? []);
  if (r?.english_enabled) set.add("en");
  return MENU_LANGS.filter((l) => l === "ar" || set.has(l));
}

/** `fil` و`in` صيغتان قديمتان لرمزَي الفلبينية والإندونيسية في بعض الأجهزة. */
const ALIAS: Record<string, MenuLang> = { fil: "tl", in: "id" };

/**
 * أيّ لغة يُفتح بها المنيو: رابطٌ صريح (`?lang=`) ثم اختيار الزبون السابق ثم
 * لغات جواله بترتيبها — وأوّل ما يكون مفعّلاً عند المطعم يفوز. وإلا العربية.
 */
export function pickLang(
  available: readonly MenuLang[],
  opts: { param?: string | null; saved?: string | null; device?: readonly string[] }
): MenuLang {
  const ok = (x: string | null | undefined): MenuLang | null => {
    if (!x) return null;
    const base = x.toLowerCase().split(/[-_]/)[0];
    const code = ALIAS[base] ?? base;
    return isMenuLang(code) && available.includes(code) ? code : null;
  };
  return ok(opts.param) ?? ok(opts.saved) ?? opts.device?.map(ok).find(Boolean) ?? "ar";
}

/* ── اللغة الحالية للمنيو (حالة وحدة — انظر الرأس) ─────────────────── */

let current: MenuLang = "ar";

export function setMenuLang(l: MenuLang): void {
  current = l;
}
export function getMenuLang(): MenuLang {
  return current;
}
export function menuDir(l: MenuLang = current): "rtl" | "ltr" {
  return LANG_INFO[l].dir;
}
export function menuLocale(l: MenuLang = current): string {
  return LANG_INFO[l].locale;
}

/* ── القواميس (عند الطلب) ─────────────────────────────────────────── */

const DICTS: Partial<Record<MenuLang, Record<string, string>>> = {};
const LOADERS = import.meta.glob<{ default: Record<string, string> }>("./menuLangDict/*.ts");

/** هل قاموس اللغة جاهز؟ العربية والإنجليزية لا قاموس لهما. */
export function hasMenuDict(l: MenuLang): boolean {
  return l === "ar" || l === "en" || !!DICTS[l];
}

/** يحمّل قاموس اللغة مرّة واحدة. فشلُه يُبقي الإنجليزية — لا يكسر المنيو. */
export async function loadMenuDict(l: MenuLang): Promise<void> {
  if (hasMenuDict(l)) return;
  const load = LOADERS[`./menuLangDict/${l}.ts`];
  if (!load) return;
  DICTS[l] = (await load()).default;
}

/**
 * النصّ الإنجليزي بلغة الزبون الحالية. `{name}` في النصّ تُستبدل بـ`vars`.
 * العربية لا تمرّ من هنا أصلاً (فرعها في الشيفرة)، والإنجليزية تعود كما هي،
 * وما لم يُحمَّل قاموسه بعد يظهر بالإنجليزية لحظةً ثم يُستبدل.
 */
export function L(en: string, vars?: Record<string, string | number>): string {
  const out = DICTS[current]?.[en] ?? en;
  if (!vars) return out;
  return out.replace(/\{(\w+)\}/g, (m: string, k: string) => (k in vars ? String(vars[k]) : m));
}
