/**
 * نصوص المنيو بلغة الزبون — **مصدر واحد** لسؤالٍ يتكرّر في كل شاشة يراها
 * الزبون: «أي الاسمين أعرض؟».
 *
 * ═══ لماذا مستقلّة ═══
 *
 * كانت هذه الدوال داخل `MenuPage.tsx`، فلمّا احتاجتها السلّة كُتب المنطق
 * فيها مرّة ثانية سطراً بسطر (`en && d.name_en ? d.name_en : d.name`). ونسختان
 * تعنيان أن إضافة لغة ثالثة أو تغيير قاعدة السقوط إلى العربية يُصلح إحداهما
 * وينسى الأخرى — فيقرأ الزبون بطاقةً بالإنجليزية وسلّةً بالعربية.
 *
 * كلّها **خالصة**: بلا حالة ولا شبكة ولا DOM.
 */
import { ALLERGENS, displayAllergens } from "@/lib/allergens";
import { aliasType } from "@/lib/starterMenus";
import type { Dish, RestaurantI18n } from "@/lib/types";
import { L, getMenuLang } from "@/lib/menuLang";
import { parseOptions } from "@/lib/options";
import { categoryLabel as canonLabel } from "@/lib/categories";

/**
 * ترجمة الطبق باللغة الحالية للمنيو — أو `null` إن كانت العربية أو لم تُترجَم.
 *
 * الإنجليزية القديمة (`name_en`) تُقرأ إن لم يكن في `i18n.en` شيء — صفوفٌ
 * لم تمرّ بها الهجرة بعد لا تفقد إنجليزيتها.
 */
function tr(d: Dish): { name?: string; description?: string | null; options?: string[] } | null {
  const lang = getMenuLang();
  if (lang === "ar") return null;
  const t = d.i18n?.[lang];
  if (t?.name) return t;
  if (lang === "en" && d.name_en) return { name: d.name_en, description: d.description_en };
  return null;
}

/**
 * الاسم المعروض. **السقوط مقصود**: لغةٌ مفعّلة لا تعني أن كل طبق تُرجم بعد
 * (الترجمة تعمل بعد الحفظ بثوانٍ). فبلا ترجمةٍ بلغته يرى الزبون الإنجليزية إن
 * وُجدت، وإلا العربية — والاسم العربي أنفع له من فراغ.
 */
export function dishName(d: Dish, en: boolean): string {
  if (!en) return d.name;
  return tr(d)?.name ?? d.i18n?.en?.name ?? d.name_en ?? d.name;
}

/** الوصف المعروض — نفس قاعدة السقوط، و`null` إن لم يكتب التاجر وصفاً. */
export function dishDesc(d: Dish, en: boolean): string | null {
  if (!en || !d.description) return d.description;
  const t = tr(d);
  if (t?.name) return t.description ?? d.description;
  return d.i18n?.en?.description ?? d.description_en ?? d.description;
}

/**
 * اسم الإضافة رقم `index` (موضعها في `dishes.options` — معرّفها في الطلب)
 * بلغة الزبون. الترجمة تُقبل فقط إن طابق عددها عدد الإضافات (`menu-translate`
 * تُسقطها غير ذلك) — فلا يُعرض اسمٌ لإضافةٍ أخرى.
 */
export function optionLabel(d: Dish, index: number, en: boolean): string | null {
  const opts = parseOptions(d.options);
  const ar = opts[index]?.name ?? null;
  if (!en || !ar) return ar;
  const t = tr(d)?.options;
  return t && t.length === opts.length ? (t[index] ?? ar) : ar;
}

/**
 * اسم القسم بلغة الزبون: ترجمة المطعم (`restaurants.i18n`) بلغته، ثم
 * الإنجليزية، ثم الاسم القياسيّ الإنجليزي من قاموس الأقسام (`categories.ts`)،
 * ثم كما كتبه التاجر.
 */
export function sectionLabel(
  r: { i18n?: RestaurantI18n | null } | null | undefined,
  cat: string,
  en: boolean
): string {
  if (!en) return cat;
  const lang = getMenuLang();
  return r?.i18n?.[lang]?.categories?.[cat] ?? r?.i18n?.en?.categories?.[cat] ?? L(canonLabel(cat, true));
}

/** نصّ الحساسية الحرّ الذي كتبه التاجر بلغة الزبون. */
export function allergensTextLabel(
  r: { allergens_text?: string | null; i18n?: RestaurantI18n | null } | null | undefined,
  en: boolean
): string | null {
  const ar = r?.allergens_text ?? null;
  if (!en || !ar) return ar;
  return r?.i18n?.[getMenuLang()]?.allergens_text ?? ar;
}

/** اسم المسبّب بلغة الزبون — من نفس مصدر `ALLERGENS` فلا يتباعد الاسمان. */
export function allergenLabel(id: string, en: boolean): string {
  const a = ALLERGENS.find((x) => x.id === id);
  return a ? (en ? L(a.en) : a.ar) : id;
}

/**
 * نوع النشاط كما **يُعرَض للزبون**.
 *
 * ═══ العطل الذي أوجدها ═══
 *
 * `restaurants.type` حقلٌ حرّ، وفيه قيم قديمة بالإنجليزية من نسخة سابقة —
 * `general` لأربعة عشر مطعماً من تسعة عشر. وكانت تُطبع كما هي تحت اسم المطعم
 * في ترويسة منيوه، وتُرسَل في `servesCuisine` داخل JSON-LD الذي يقرؤه قوقل.
 * أي أن زبون «القرموشي» كان يقرأ كلمة **general** تحت اسم مطعمه.
 *
 * القاعدة: كلمات التاجر العربية تُعرض كما كتبها — «مأكولات سعودية وعالمية»
 * أنفع من أي تصنيف نختاره له. وما لا حرف عربي فيه يُترجَم عبر `aliasType`
 * (نفس القاموس الذي يختار قالب قائمة البداية، فلا مفردتان لشيء واحد).
 */
export function restaurantTypeLabel(type: string | null | undefined): string | null {
  const v = (type ?? "").trim();
  if (!v) return null;
  return /[؀-ۿ]/.test(v) ? v : aliasType(v);
}

/** فهرس «مسبب → الأطباق التي تحتويه» لصفحة المسببات، الأكثر شيوعاً أوّلاً. */
export function buildAllergenIndex(dishes: Dish[], en: boolean) {
  const map = new Map<string, { label: string; emoji: string; dishes: string[] }>();
  for (const d of dishes) {
    for (const a of displayAllergens(d.allergens, en)) {
      const entry = map.get(a.key) ?? { label: a.label, emoji: a.emoji, dishes: [] };
      entry.dishes.push(dishName(d, en));
      map.set(a.key, entry);
    }
  }
  return [...map.values()].sort((x, y) => y.dishes.length - x.dishes.length);
}
