/**
 * بطاقة الطبق بثلاثة تخطيطات — هذا ما يجعل الفرق بين الطوابع **يُرى** لا يُقرأ.
 *
 * - `grid`     الشبكة الأصلية (عمودان/ثلاثة).
 * - `list`     صف بعرض الشاشة مع خط نقطي يقود إلى السعر، كمنيوهات المطاعم
 *              الراقية. بلا صورة ⇒ بلا مربّع فارغ: منيو التاجر الذي لم يرفع
 *              صوراً يبدو أنيقاً لا ناقصاً.
 * - `showcase` عمود واحد بصورة كبيرة — للكافيهات التي تبيع بالصورة.
 * - `deck`     البطاقة نفسها بصورتها الكبيرة، في صفٍّ يُسحب أفقياً لكل قسم
 *              (العرض والتمركز في `menu-skins.css`).
 *
 * والأصناف `m-card` · `m-img` · `m-name` · `m-desc` · `m-price` · `m-foot` **خطاطيف
 * لا أنماط**: لا تفعل شيئاً إلا في طابعٍ يقرؤها (`m-skin-*`).
 *
 * رموز مسببات الحساسية والسعرات موجودة في التخطيطات الثلاثة: ميزة قائمة لا
 * يجوز أن تختفي لأن التاجر بدّل شكل منيوه. وكذلك **علامة الملح** (`SaltMark`)
 * في أوّل الاسم في التخطيطات الأربعة — وسمٌ نظاميّ لا زينة.
 *
 * والطبق **النافد** (`available === false`) يُرسم في التخطيطات كلّها: شارة
 * «نفد اليوم» بشكل الطابع (`.m-soldout`)، وصورته وحدها باهتة (`[data-soldout]
 * .m-img`) — الاسم والسعر بتباينهما الكامل، فالباهت كلّه كان سيُسقطهما تحت AA.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { SafeImage } from "@/components/ui";
import { displayAllergens } from "@/lib/allergens";
import type { ImageShape, MenuDesign, PriceStyle } from "@/lib/themes";
import type { Dish } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";
import { Icon } from "@/lib/icons";
import { isSoldOut, soldOutLabel } from "@/lib/soldOut";
import { isHighSodium } from "@/lib/nutrition";
import { hasTasting, tastingOf, type Tasting } from "@/lib/tasting";
import { DishArtwork } from "./DishArtwork";
// ⚠️ يُستورد لا يُكتب: كان معرَّفاً هنا نسخةً ثانية من ثابت `chrome.tsx` نفسه.
import { nameFont } from "./chrome";
import { L } from "@/lib/menuLang";
import { dishName, dishDesc } from "@/lib/menuText";

/**
 * قوس نافذة روشان: نصف دائرةٍ فوق مستطيل. نصف القطر الأفقي نصف العرض، والرأسي
 * ٤٠٪ من الارتفاع — وفي صورةٍ ٤:٥ يتساويان فيخرج القوس دائرياً لا بيضاوياً.
 */
const ARCH = "50% 50% calc(var(--m-radius) * .5) calc(var(--m-radius) * .5) / 40% 40% calc(var(--m-radius) * .5) calc(var(--m-radius) * .5)";

/** نصف قطر صورة الطبق حسب شكل الطابع. */
function imageRadius(shape: ImageShape): string {
  if (shape === "square") return "0";
  if (shape === "circle") return "9999px";
  if (shape === "arch") return ARCH;
  return "var(--m-radius)";
}

/** نسبة صورة الشبكة: الدائرة مربّعة، والقوس نافذةٌ أطول، والباقي ٤:٣. */
function gridAspect(shape: ImageShape): string {
  if (shape === "circle") return "aspect-square";
  if (shape === "arch") return "aspect-[4/5]";
  return "aspect-[4/3]";
}

function name(d: Dish, en: boolean): string {
  return dishName(d, en);
}

/**
 * الاسم ونجمة «المميّز» — **النجمة مربوطةٌ بآخر كلمة**.
 *
 * كانت رمزاً مضمَّناً بعد النصّ، فإذا امتلأ السطر انكسرت وحدها إلى سطرٍ ثانٍ
 * («ستيك واقيو مشوي» ثم ☆ وحدها تحته — ظهر في «فاخر» على 390). فآخر كلمةٍ
 * والنجمة في `nowrap` واحد: إن انكسرا انكسرا معاً.
 */
function NameText({ dish, en, star, className }: { dish: Dish; en: boolean; star: boolean; className: string }) {
  const text = name(dish, en);
  if (!star) return <>{text}</>;
  const cut = text.trimEnd().lastIndexOf(" ");
  const head = cut > 0 ? text.slice(0, cut + 1) : "";
  const last = cut > 0 ? text.slice(cut + 1) : text;
  return (
    <>
      {head}
      <span className="whitespace-nowrap">
        {last}
        <Icon name="star" size={12} className={className} />
      </span>
    </>
  );
}
function desc(d: Dish, en: boolean): string | null {
  return dishDesc(d, en);
}

/**
 * علامة الملح على البطاقة — لائحة الهيئة: «يُوضع الوسم واضحًا بحجم ولون بارز
 * بجانب الأصناف التي تتجاوز كمية الملح فيها 5 جرام (ما يعادل 2000 ملليجرام
 * صوديوم)» (https://www.sfda.gov.sa/ar/regulations/19819).
 *
 * كانت في نافذة الطبق وحدها، وعبارتها في ذيل المنيو بجانب أيقونتها — فيقرأ
 * الزبون العبارة ولا يجد العلامة على صنف.
 *
 * - **الشرط** `isHighSodium(sodium_mg)` — شرط عبارة الذيل نفسه
 *   (`needsSaltStatement`): لا عبارة بلا صنفٍ موسوم، ولا صنفٌ موسوم بلا عبارة.
 * - **الأيقونة** `warn` نفسها التي بجانب العبارة وفي النافذة، فيربطها الزبون بها.
 * - **في أوّل الاسم لا آخره**: `line-clamp-2` يقصّ آخر الاسم الطويل، فعلامةٌ بعده
 *   تُقصّ معه — والنجمة تحتمل ذلك، والوسم النظامي لا. وأوّل الاسم أوّل ما يُقرأ.
 * - **اللون** حبّةٌ بـ`--m-accent` وأيقونتها بـ`--m-on-accent`: الزوج الذي يحرس
 *   `invariants.test.ts` تباينه ≥ ٤٫٥ في كل طابع، ويحلّه `bestOnAccent` للون علامة
 *   التاجر (القاعدة ز). لا لون مضمَّن غيرهما، فتعمل على الطوابع كلّها بلا سطر CSS.
 * - **بالـem**: أكبر من حرف الاسم بنحو ثلثه أيّاً كان خطّ الطابع وحجمه، وأصغر من
 *   سطره (`1lh` = ‎1.375em) فلا تطول بطاقةٌ موسومة عن جاراتها.
 * - ⚠️ **`align-top` في وسط السطر، لا `align-middle`**: «الوسط» يُحسب من خطّ القاعدة
 *   وارتفاع حرف الخطّ، فكانت تعلو سطرها ١٫٦px بخطّ Tajawal (الفاتورة · دكّان ·
 *   مرفأ) فيقصّ `line-clamp` رأسها في الشبكة والعرض. أعلى السطر ثابتٌ في كل خطّ،
 *   والهامش `(1lh − 1.3em) / 2` يتوسّطه (ومتصفّحٌ بلا `lh` يُسقطه فتلتصق بأعلاه).
 * - **بلا كلمة ظاهرة**: كلمةٌ تأخذ نصف السطر الأوّل من بطاقة الشبكة على ٣٢٠
 *   فيُقصّ الاسم؛ ومعنى الرمز في الذيل. والقارئ الآلي يسمع «عالي الملح».
 */
function SaltMark({ en }: { en: boolean }) {
  const label = en ? L("High in salt") : "عالي الملح";
  return (
    <span
      data-salt-mark=""
      role="img"
      aria-label={label}
      title={label}
      className="m-salt me-[0.3em] mt-[calc((1lh_-_1.3em)/2)] inline-flex size-[1.3em] shrink-0 items-center justify-center rounded-[0.3em] align-top [&>svg]:size-[0.95em]"
      style={{ background: "var(--m-accent)", color: "var(--m-on-accent)" }}
    >
      <Icon name="warn" size={14} strokeWidth={2.2} />
    </span>
  );
}

/**
 * السعر — نصّاً أو شارة.
 *
 * `leader` ليس شكلاً للسعر نفسه بل للمسافة قبله (الخطّ المنقّط)، فيُرسم كـ
 * `plain` هنا ويتكفّل تخطيط القائمة بالخطّ.
 */
export function Price({
  dish,
  big,
  xl,
  style,
  en,
}: {
  dish: Dish;
  big?: boolean;
  /** نافذة الطبق: أكبر من بطاقته — وبالخطاطيف نفسها فيلبس علامة الطابع (`.m-o-price`). */
  xl?: boolean;
  style: PriceStyle;
  en: boolean;
}) {
  // «0 ر.س» يقرؤه الزبون «مجاناً» — صنفٌ بلا سعر (حسب الوزن، أو يُسأل عنه) بلا سعر معروض.
  if (!((dish.price ?? 0) > 0)) return null;
  const text = (
    <>
      {formatPrice(dish.price ?? 0)} <span className="text-[10px] font-bold">{en ? "SAR" : "ر.س"}</span>
    </>
  );
  if (style === "badge") {
    return (
      <span
        className={cn(
          // `m-shine` سطحُ لمعة: يعمل فقط في الطوابع التي تحمل `sheen`،
          // ولا يفعل شيئاً في غيرها ولا مع تقليل الحركة.
          "m-price m-shine whitespace-nowrap rounded-full px-2.5 py-0.5 font-black",
          xl ? "text-base" : big ? "text-sm" : "text-xs"
        )}
        style={{ background: "var(--m-accent)", color: "var(--m-on-accent)" }}
        dir="ltr"
      >
        {text}
      </span>
    );
  }
  return (
    <span
      className={cn("m-price whitespace-nowrap font-black", xl ? "text-lg" : big ? "text-base" : "text-sm")}
      // `--m-accent-ink` لا التمييز نفسه: لون علامةٍ أصفر على طابعٍ أبيض كان
      // يكتب السعر بتباين 2.2:1 (انظر `readableOn`).
      style={{ color: "var(--m-price, var(--m-accent-ink, var(--m-accent)))" }}
      dir="ltr"
    >
      {text}
    </span>
  );
}

function chip(a: { key: string; label: string; emoji: string }, hidden = false) {
  return (
    <span
      key={a.key}
      title={a.label}
      className={cn("shrink-0 rounded-md px-1 text-[11px]", hidden && "invisible")}
      // `order`: ما لا يتّسع يُدفع خلف الشارة والسعرات (انظر `MetaRow`).
      style={{ background: "var(--m-bg-2)", order: hidden ? 3 : 0 }}
    >
      {a.emoji}
    </span>
  );
}

/** رموز الحساسية **ملتفّة** — للقائمة الرأسية حيث لا ارتفاع ثابت. */
function Allergens({ dish, en }: { dish: Dish; en: boolean }) {
  const icons = displayAllergens(dish.allergens, en);
  if (!icons.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1" aria-label={en ? L("Allergens") : "مسببات الحساسية"}>
      {icons.map((a) => chip(a))}
    </div>
  );
}

function Calories({ dish, en, className, style }: { dish: Dish; en: boolean; className?: string; style?: CSSProperties }) {
  if (dish.calories == null) return null;
  return (
    // `inline-flex` لا نصٌّ بجانب SVG: الرمز المضمَّن يجلس على خطّ القاعدة فيعلو
    // سطره، وسطر التفاصيل بارتفاعٍ ثابت (`h-4`) فكان يقصّ رأس اللهب أثراً فوق الرقم.
    <span
      data-cal=""
      className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs", className)}
      style={{ color: "var(--m-muted)", ...style }}
    >
      <Icon name="flame" size={12} /> {dish.calories} {en ? L("cal") : "سعرة"}
    </span>
  );
}

/**
 * مقياس الكافيين — لـ«محمصة» وحدها، **وحين يكتب التاجر `caffeine_mg` فقط**.
 *
 * الحقل حقيقيّ (تكتبه الحاسبة، §26) وكان يُرى في نافذة الطبق وحدها. وصاحب
 * الكافيه المختصّ يبيع الدقّة، فالرقم على السطر نفسه. والشُّرَط **ترسم الرقم لا
 * تحكم عليه**: شرطةٌ لكل ٦٠ ملغم (إسبريسو ≈ ٦٤ ⇒ اثنتان) حتى خمس، والرقم بجانبها
 * دائماً — فلا «قويّ» ولا «خفيف» يخترعه المنيو.
 */
const CAFFEINE_STEP = 60;
function CaffeineGauge({ dish, en }: { dish: Dish; en: boolean }) {
  const mg = dish.caffeine_mg;
  if (mg == null) return null;
  const bars = mg <= 0 ? 0 : Math.min(5, Math.ceil(mg / CAFFEINE_STEP));
  const unit = en ? L("mg") : "ملغم";
  return (
    <span
      role="img"
      aria-label={`${en ? L("Caffeine") : "كافيين"} ${mg} ${unit}`}
      className="m-caf inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold"
      style={{ color: "var(--m-muted)" }}
    >
      <span aria-hidden="true" className="flex items-end gap-[2px]">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="m-caf-bar" data-on={i < bars ? "" : undefined} style={{ height: `${5 + i * 2}px` }} />
        ))}
      </span>
      <span aria-hidden="true" className="m-mono" dir="ltr">
        {mg} {unit}
      </span>
    </span>
  );
}

/**
 * الكافيين **رقماً بحبّة بنّ** — لطوابع القهوة بعد «محمصة» (٢٠٢٦/١١/٠٩: لاتيه · مطحنة · درايف؛
 * و«دلّة» و«باريستا» في الموجة ٤، ٢٠٢٦/١١/١٠).
 * في مكانٍ ثابت: آخر سطر السعر، مقابل السعر — فلا يتنقّل بين بطاقةٍ وأخرى. وبلا `caffeine_mg`
 * لا شيء (الصفر المكتوب يُعرض: «٠ ملغم» معلومةٌ للزبون لا فراغ).
 */
const CAFFEINE_TAG_SKINS: ReadonlySet<MenuDesign["skin"]> = new Set(["latte", "grinder", "drive", "dallah", "barista"]);
function CaffeineTag({ dish, en }: { dish: Dish; en: boolean }) {
  const mg = dish.caffeine_mg;
  if (mg == null) return null;
  const unit = en ? L("mg") : "ملغم";
  return (
    <span
      role="img"
      aria-label={`${en ? L("Caffeine") : "كافيين"} ${mg} ${unit}`}
      className="m-caf-tag inline-flex shrink-0 items-center gap-1 text-[11px] font-bold"
      style={{ color: "var(--m-muted)" }}
    >
      <svg viewBox="0 0 12 12" aria-hidden="true" className="h-3 w-3">
        <ellipse cx="6" cy="6" rx="3.6" ry="5" transform="rotate(30 6 6)" fill="currentColor" />
        <path d="M7.6 1.8C5 3.6 7 8.4 4.4 10.2" fill="none" stroke="var(--m-surface)" strokeWidth="1" strokeLinecap="round" />
      </svg>
      <span aria-hidden="true" className="m-mono" dir="ltr">
        {mg} {unit}
      </span>
    </span>
  );
}

/**
 * **بطاقة التذوّق** لطابع «تقطير» (٢٠٢٦/١١/٠٩) — المنشأ · النكهات · الكافيين في **ثلاثة أعمدةٍ
 * ثابتة**: خانةٌ لا بيانات لها تبقى فارغةً في مكانها، فيقع الكافيين في عموده على كلّ صفّ.
 * والقيم من البيانات الموجودة وحدها (`lib/tasting.ts`): ما لا يُذكر لا يُعرض، ولا يُخترع حقل.
 */
function TastingCard({ t, mg, en, stacked = false }: { t: Tasting; mg: number | null; en: boolean; stacked?: boolean }) {
  // مكدَّسةً (الشبكة والعرض) لا عمود للكافيين: يقع في ذيل البطاقة مقابل السعر.
  if (stacked ? !(t.origin || t.notes.length) : !hasTasting(t, mg)) return null;
  const label = "block text-[10px] font-bold leading-4";
  const value = "block truncate text-[12.5px] font-bold leading-5";
  const cell = (k: string, title: string, v: string | null, dir?: "ltr") => (
    <div key={k} className={cn("m-taste-cell min-w-0", `m-taste-${k}`)}>
      {v && (
        <>
          <dt className={label} style={{ color: "var(--m-muted)" }}>
            {title}
          </dt>
          <dd className={value} style={{ color: "var(--m-text)" }} dir={dir} title={v}>
            {v}
          </dd>
        </>
      )}
    </div>
  );
  const unit = en ? L("mg") : "ملغم";
  return (
    <dl
      className={cn(
        "m-taste mt-2 grid gap-x-3 pt-1.5",
        stacked ? "grid-cols-1 gap-y-1" : "grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto]"
      )}
    >
      {cell("origin", en ? L("Origin") : "المنشأ", t.origin)}
      {cell("notes", en ? L("Notes") : "النكهات", t.notes.length ? t.notes.join(" · ") : null)}
      {!stacked && cell("caf", en ? L("Caffeine") : "الكافيين", mg == null ? null : `${mg} ${unit}`, "ltr")}
    </dl>
  );
}

/**
 * سطر التفاصيل الثانوية — **بارتفاع ثابت لا يتبع محتواه**.
 *
 * كان مع السعر في صفٍّ واحد، فبطاقة تحمل حساسية وسعرات معاً تفيض عن عرض
 * البطاقة على الجوال فيلتفّ نصّ السعرات سطرين — وهذا وحده كان يجعل بطاقات
 * الشبكة تختلف ٢٠ بكسل بلا سبب ظاهر للتاجر. `h-4` مع `overflow-hidden`
 * و`flex-nowrap` تجعل الارتفاع ثابتاً مهما كان المحتوى.
 *
 * ⚠️ **ولا يُقصّ رمز حساسية بصمت.** كانت الرموز تلتفّ داخل هذا الارتفاع الثابت
 * فيقصّ `overflow-hidden` ما التفّ — وعلى ٣٢٠ بالعربي كان الالتفاف يرفع الكتلة
 * فيقصّ **السطرين معاً**: صفر رمز من ثلاثة (روبيان: قشريات · سمسم · جلوتين)
 * في ستّة طوابع (قيس ٢٠٢٦/١٠/٢٥). وحساسيةٌ مخفيّة بلا علامة خطرُ سلامة لا عيب
 * شكل. فالآن سطرٌ واحد يُقاس: ما يتّسع من الرموز، ثم شارة «+N» تسمّي الباقي في
 * `title` و`aria-label`، ثم السعرات — والنافذة تعرضها كلّها.
 *
 * - كل الرموز تبقى في الشجرة: ما لا يتّسع `invisible` ومدفوعٌ بـ`order` إلى
 *   آخر الصفّ المقصوص، فعرضه يبقى مقيساً حين يتّسع المكان ثانيةً.
 * - `w-0 min-w-full` لا `w-full`: صفٌّ لا يلتفّ يرفع **العرض الأدنى** لعمود
 *   الشبكة بمجموع رموزه، فكانت بطاقة بستّ حساسيات تتّسع من ١٣٤px إلى ٢٤٩px
 *   وتختلّ الشبكة. العرض الصفري يُسقط إسهامه، والحدّ الأدنى ١٠٠٪ يردّ عرضه.
 * - **بلا `opacity`**: كان السطر كلّه `opacity-80` فوق `--m-muted`، فنزلت السعرات
 *   تحت AA في خمسة طوابع (أسوؤها «تراثي» 3.52). الخافت محسوبٌ ≥ ٤٫٥ أصلاً
 *   (`invariants.test.ts`)، وأيّ تخفيفٍ فوقه يُسقطه.
 */
function MetaRow({ dish, en, reserve }: { dish: Dish; en: boolean; reserve: boolean }) {
  const icons = displayAllergens(dish.allergens, en);
  const row = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(icons.length);

  useLayoutEffect(() => {
    const el = row.current;
    if (!el || !icons.length) return;
    const measure = () => {
      // ⚠️ عرض التخطيط الكسري — لا `offsetWidth` ولا `getBoundingClientRect`:
      // الأوّل يقرّب فيجمع ٤٨ لمحتوى عرضه ٤٧٫٤ فيُخفي رمزاً ثم يعيده — تذبذبٌ
      // لا يستقرّ. والثاني يقيس الصندوق **بعد** التحويل، وبطاقات `sticker` مائلة
      // فينتفخ كل عرض. و`border-box` من preflight، فالعرض المحسوب يشمل الحاشية.
      const cs = (n: Element) => getComputedStyle(n);
      const width = (n: Element) => parseFloat(cs(n).width) || 0;
      const gap = parseFloat(cs(el).columnGap) || 0;
      const cal = el.querySelector<HTMLElement>("[data-cal]");
      const more = el.querySelector<HTMLElement>("[data-more]");
      const chips = [...el.children].filter((k) => !k.hasAttribute("data-more") && !k.hasAttribute("data-cal"));
      let room = width(el) + 0.5;
      if (cal) room -= width(cal) + gap + (parseFloat(cs(cal).marginInlineStart) || 0);
      // الشارة تُقاس حتى وهي مخفيّة («+9» أعرض رقم غالباً).
      const moreW = (more ? width(more) : 22) + gap;
      let used = 0;
      let k = 0;
      for (; k < chips.length; k++) {
        const w = width(chips[k]) + (k ? gap : 0);
        if (used + w + (k + 1 < chips.length ? moreW : 0) > room) break;
        used += w;
      }
      setFits(k);
    };
    measure();
    // الصفّ نفسه (تغيّر العرض) والسعرات وأوّل رمز (وصول الخطّ يغيّر عرضيهما).
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const cal = el.querySelector("[data-cal]");
    if (cal) ro.observe(cal);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [icons.length, dish.calories, en]);

  const has = !!icons.length || dish.calories != null;
  if (!has && !reserve) return null;
  const k = Math.min(fits, icons.length);
  const hidden = icons.slice(k);
  const hiddenNames = hidden.map((a) => a.label).join(en ? ", " : "، ");
  return (
    <span
      ref={row}
      className="flex h-4 w-0 min-w-full flex-nowrap items-center gap-1 overflow-hidden"
      aria-label={icons.length ? (en ? L("Allergens") : "مسببات الحساسية") : undefined}
    >
      {icons.map((a, i) => chip(a, i >= k))}
      {icons.length > 0 && (
        <span
          data-more=""
          title={hidden.length ? hiddenNames : undefined}
          aria-label={hidden.length ? `${en ? L("and") : "و"} ${hiddenNames}` : undefined}
          aria-hidden={hidden.length ? undefined : true}
          className={cn(
            "inline-flex shrink-0 items-center gap-0.5 rounded-md px-1 text-[10px] font-black leading-4",
            !hidden.length && "invisible"
          )}
          style={{
            order: hidden.length ? 1 : 4,
            background: "var(--m-bg-2)",
            color: "var(--m-text)",
          }}
          dir="ltr"
        >
          {/* لا رمز ظاهر ⇒ «+٣» وحدها لا تُقرأ؛ علامة التحذير تقول «حساسية: ٣». */}
          {k === 0 && hidden.length ? <Icon name="warn" size={10} /> : "+"}
          {hidden.length || 9}
        </span>
      )}
      {/* السعرات بعد آخر رمزٍ ظاهر مباشرةً — وفجوتها ٦px كما كانت. */}
      <Calories dish={dish} en={en} className="ms-0.5" style={{ order: 2 }} />
    </span>
  );
}

/**
 * شارة «نفد اليوم» — **شكلها من الطابع لا من هنا**.
 *
 * لا لون مضمَّن عمداً: المضمَّن يغلب `menu-skins.css`، فكانت ستُرسم حبّةً واحدة
 * في الطوابع التسعة. الأساس (واجهة المتجر) حبّةٌ بلون النصّ معكوساً، والفاتورة
 * ختمُ حبر، والنيون أنبوبٌ مطفأ، والملصقات ملصقٌ مائل… كلّها بأزواج `--m-*` التي
 * يضمن `invariants.test.ts` تباينها (نصّ وخافت فوق الأرضية والسطح ≥ ٤٫٥).
 *
 * `over`: فوق الصورة (الشبكة والعرض والسحب)، وإلا ففي سطر التفاصيل (القائمة —
 * حيث قد لا تكون صورة أصلاً).
 */
function SoldOutTag({ en, over }: { en: boolean; over: boolean }) {
  return (
    <span
      data-soldout-tag=""
      data-over={over ? "" : undefined}
      className={cn(
        "m-soldout inline-flex w-fit shrink-0 items-center whitespace-nowrap px-2 py-0.5 text-[11px] font-black leading-4",
        over && "pointer-events-none absolute start-2 top-2 z-[1]"
      )}
    >
      {soldOutLabel(en)}
    </span>
  );
}

/**
 * ارتفاعات محجوزة — سببها انضباط الشبكة لا التجميل.
 *
 * البطاقات في الصف الواحد تتساوى تلقائياً (grid + `h-full`)، لكن **الصفوف
 * تختلف**: صف أطباقه بلا وصف يقصر عن صف أطباقه بوصف سطرين، فتظهر الأسعار على
 * خطوط مختلفة وتُقرأ الشبكة مهزوزة. حجز سطرين للاسم وسطرين للوصف يجعل كل
 * البطاقات في الصفحة بارتفاع واحد.
 *
 * القيم بـ`em` (نسبة إلى حجم خط العنصر نفسه) = عدد الأسطر × `line-height`:
 * الاسم `text-sm` بـ`leading-snug` (1.375) ⇒ 2.75em · الوصف `text-xs` بـ
 * `leading-relaxed` (1.625) ⇒ 3.25em.
 */
const NAME_2_LINES = "line-clamp-2 min-h-[2.75em]";
const DESC_2_LINES = "line-clamp-2 min-h-[3.25em]";

/**
 * ما يجب حجز مكانه في **كل** بطاقات القسم.
 *
 * تحسبها `MenuPage` مرة لكل قسم: إن حمل أي طبق وصفاً حُجز سطرا الوصف للجميع،
 * وإن حمل أي طبق حساسية أو سعرات حُجز سطرها للجميع. وقسمٌ لا شيء فيه من ذلك
 * (المشروبات غالباً) يبقى مضغوطاً بلا فراغ محجوز لا شيء فيه.
 */
export interface CardReserve {
  desc: boolean;
  meta: boolean;
}

export function DishCard({
  dish,
  en,
  design,
  reserve,
  popular = false,
  addSlot = false,
  onOpen,
}: {
  dish: Dish;
  en: boolean;
  design: MenuDesign;
  reserve?: CardReserve;
  /** ضمن الأكثر طلباً فعلياً — من `popular_dishes` لا من تخمين. */
  popular?: boolean;
  /** زرّ «أضِف» فوق البطاقة — يُحجز له مكانه في القائمة الرأسية كي لا يغطّي نصّاً. */
  addSlot?: boolean;
  onOpen: () => void;
}) {
  const { layout, imageShape, priceStyle, divider } = design;
  /**
   * النافد لا يحمل «الأكثر طلباً»: الشارتان في الركن نفسه، و«اطلبه، الكلّ
   * يطلبه» فوق طبقٍ لا يُطلب دعوةٌ بلا باب. وتسقط معها نجمة «مميّز» للسبب نفسه.
   */
  const soldOut = isSoldOut(dish);
  const star = !!dish.featured && !popular && !soldOut;
  /** على جذر البطاقة: منه تبهت الصورة وحدها في CSS، ويجده الفحص. */
  const outAttr = soldOut ? { "data-soldout": "" } : {};

  /**
   * شارة «الأكثر طلباً».
   *
   * ⚠️ لا تجتمع مع «مميّز» في مكان واحد: «مميّز» اختيارُ التاجر و«الأكثر
   * طلباً» حكمُ الزبائن، وعرضهما معاً على بطاقة واحدة يُفقد الثانية معناها —
   * فالأولى تُصبح ادّعاءً بجانب دليل. فحين يجتمعان يظهر الدليل وحده.
   */
  const badge = popular && !soldOut ? (
    <span
      className="m-badge pointer-events-none absolute z-[1] inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black shadow-sm"
      style={{
        background: "var(--m-accent)",
        color: "var(--m-on-accent)",
        insetInlineStart: layout === "list" ? undefined : "0.5rem",
        insetInlineEnd: layout === "list" ? "0.25rem" : undefined,
        top: layout === "list" ? "0.25rem" : "0.5rem",
      }}
    >
      <Icon name="flame" size={11} /> {en ? L("Popular") : "الأكثر طلباً"}
    </span>
  ) : null;
  const surface: CSSProperties = {
    background: "var(--m-surface)",
    borderColor: "var(--m-border)",
    borderRadius: "var(--m-radius)",
  };
  const radius = imageRadius(imageShape);
  /** «تقطير»: بطاقة التذوّق، والوصف بلا جملة النكهات (تُقرأ في عمودها). */
  const tasting = design.skin === "v60" ? tastingOf(dish, en) : null;
  const caffeine =
    design.skin === "roastery" ? (
      <CaffeineGauge dish={dish} en={en} />
    ) : CAFFEINE_TAG_SKINS.has(design.skin) || (tasting && layout !== "list") ? (
      <CaffeineTag dish={dish} en={en} />
    ) : null;
  const descText = tasting ? tasting.rest : desc(dish, en);
  const salt = isHighSodium(dish.sodium_mg ?? null) ? <SaltMark en={en} /> : null;

  /* ── قائمة رأسية أنيقة ─────────────────────────────────────────────── */
  /*
   * النصّ أوّلاً والصورة في آخر السطر — كما في تطبيقات الطلب التي يعرفها
   * الزبون. وطبقٌ بلا صورة يبقى سطراً طباعياً نظيفاً **بلا مربّع بديل**: منيو
   * المطاعم الراقية بلا صور أصلاً، والمربّع الفارغ هو ما يجعل القائمة تبدو ناقصة.
   */
  if (layout === "list") {
    const hasImage = !!dish.image?.trim();
    const listRadius =
      imageShape === "square" ? "0" : imageShape === "arch" ? ARCH : "calc(var(--m-radius) * .9)";
    return (
      <button
        onClick={onOpen}
        className={cn(
          "m-card m-row flex w-full items-start gap-4 py-4 text-start transition-opacity hover:opacity-80",
          divider === "rule" && "border-b",
          divider === "dots" && "border-b border-dashed"
        )}
        style={{ borderColor: "var(--m-border)", position: "relative" }}
        {...outAttr}
      >
        {badge}
        {/* ‏`@container`: السطر يقيس عموده لا الشاشة. وحين يضيق العمود (صورةٌ في
            آخر السطر على 320، أو ورقة الفاتورة) ينزل السعر وخطّه المنقّط إلى سطرٍ
            تحت الاسم — كان الاسم يُعصر إلى ٢٩ بكسل فيصير كلمةً في كل سطر (١٤ سطراً
            في الفاتورة ولوحة الحروف بطبقٍ اسمه ٨٤ حرفاً، قياس الجودة ٢٠٢٦/١٠/٢٦). */}
        <span className="@container min-w-0 flex-1">
          <span className="flex items-baseline gap-x-2 gap-y-1 @max-[16rem]:flex-wrap">
            <span
              className="m-name min-w-0 text-base font-bold leading-snug @max-[16rem]:basis-full"
              style={{ color: "var(--m-text)", ...nameFont }}
            >
              {salt}
              <NameText dish={dish} en={en} star={star} className="ms-1 inline-block align-[-1px]" />
            </span>
            {/* الخط النقطي يقود العين من الاسم إلى السعر — تقليد المنيوهات الراقية.
                ولونه من `--m-muted` لا `--m-border`: الحدود على الطوابع الداكنة
                شفافة جداً فكان الخطّ يختفي ويضيع الغرض منه. */}
            <span
              aria-hidden="true"
              className={cn(
                "min-w-4 flex-1 translate-y-[-3px]",
                priceStyle === "leader" && "border-b border-dotted opacity-45"
              )}
              style={{ borderColor: "var(--m-muted)" }}
            />
            <Price dish={dish} big style={priceStyle} en={en} />
          </span>
          {tasting && (
            <span className={cn("block", addSlot && !hasImage && "pe-12")}>
              <TastingCard t={tasting} mg={dish.caffeine_mg} en={en} />
            </span>
          )}
          {descText && (
            // الحجز على الوصف أيضاً لا على سطر التفاصيل وحده: وصفٌ من سطرين
            // كان سطره الثاني يمتدّ تحت زرّ الإضافة فتختفي كلماته الأخيرة.
            <span
              className={cn("m-desc mt-1 line-clamp-2 block text-[13px] leading-relaxed", addSlot && !hasImage && "pe-12")}
              style={{ color: "var(--m-muted)" }}
            >
              {descText}
            </span>
          )}
          <span className={cn("mt-2 flex flex-wrap items-center gap-x-2 gap-y-1", addSlot && !hasImage && "pe-12")}>
            {soldOut && <SoldOutTag en={en} over={false} />}
            <Allergens dish={dish} en={en} />
            <Calories dish={dish} en={en} />
            {caffeine}
          </span>
        </span>
        {/* الغلاف `m-thumb` لما لا تحمله `<img>` (إطار الصورة المدسوسة في لوحة الحروف). */}
        {hasImage && (
          <span className="m-thumb relative shrink-0">
            <SafeImage
              src={dish.image}
              alt={name(dish, en)}
              className="m-img h-24 w-24 object-cover"
              wrapperClassName="h-24 w-24"
              style={{ borderRadius: listRadius, background: "var(--m-bg-2)" } as CSSProperties}
              fallback={
                <DishArtwork
                  name={dish.name}
                  emoji={dish.emoji}
                  category={dish.category}
                  glyphSize={22}
                  className="m-img h-24 w-24"
                  style={{ borderRadius: listRadius }}
                />
              }
            />
          </span>
        )}
      </button>
    );
  }

  const showDesc = !!desc(dish, en) || !!reserve?.desc;
  const meta = <MetaRow dish={dish} en={en} reserve={!!reserve?.meta} />;

  /* ── عرض بصورة كبيرة (وبطاقات السحب الأفقي بالشكل نفسه) ──────────── */
  if (layout === "showcase" || layout === "deck") {
    return (
      <button
        onClick={onOpen}
        className="m-card m-surface group relative flex h-full w-full flex-col overflow-hidden border text-start transition-transform hover:-translate-y-0.5"
        style={surface}
        {...outAttr}
      >
        {badge}
        {soldOut && <SoldOutTag en={en} over />}
        {/* الصورة العريضة لا تأخذ `imageShape`: قصّها دائرةً يقطع الطبق نفسه،
            وهذا التخطيط قائم على الصورة الكبيرة. */}
        <SafeImage
          src={dish.image}
          alt={name(dish, en)}
          className="m-img aspect-[16/10] w-full object-cover"
          wrapperClassName="aspect-[16/10] w-full text-6xl"
          style={{ background: "var(--m-bg-2)" } as CSSProperties}
          fallback={
            <DishArtwork
              name={dish.name}
              emoji={dish.emoji}
              category={dish.category}
              glyphSize={44}
              className="m-img aspect-[16/10] w-full"
            />
          }
        />
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          {/* الاسم والسعر ليسا في صفٍّ بمحاذاة خط القاعدة: اسم يلتفّ سطرين
              يزيح خط القاعدة فينزل معه السعر، فتختلف مواضع الأسعار بين
              البطاقات. الاسم كتلة محجوزة، والسعر على سطر أسفل ثابت. */}
          <p
            className={cn(NAME_2_LINES, "m-name text-base font-bold leading-snug")}
            style={{ color: "var(--m-text)", ...nameFont }}
          >
            {salt}
            <NameText dish={dish} en={en} star={star} className="ms-0.5 mb-0.5 inline-block align-middle" />
          </p>
          {tasting && <TastingCard t={tasting} mg={dish.caffeine_mg} en={en} stacked />}
          {showDesc && (
            <p className={cn(DESC_2_LINES, "m-desc text-xs leading-relaxed")} style={{ color: "var(--m-muted)" }}>
              {descText}
            </p>
          )}
          <div className="m-foot mt-auto flex items-center justify-between gap-3 pt-1">
            <span className="min-w-0 flex-1">{meta}</span>
            {caffeine}
            <Price dish={dish} big style={priceStyle} en={en} />
          </div>
        </div>
      </button>
    );
  }

  /* ── الشبكة (الافتراضي) ────────────────────────────────────────────── */
  /* ‏`w-full`: الزرّ عنصرٌ سطريّ في الأصل، فبطاقةٌ بلا صورة ولا وصف كانت تنكمش إلى
     عرض اسمها (٧٠ من ١٧٣ بكسل في «عصري») وزرّ «＋» يطفو خارجها — في كل طابعٍ
     تخطيطه شبكة، ومنها الافتراضي. */
  return (
    <button
      onClick={onOpen}
      className="m-card m-surface group relative flex h-full w-full flex-col overflow-hidden border text-start transition-transform hover:-translate-y-0.5"
      style={surface}
      {...outAttr}
    >
      {badge}
      {soldOut && <SoldOutTag en={en} over />}
      {/* نسبةٌ واحدة لكل الصور (٤:٣): صور التجّار تأتي بأبعاد شتّى، و`object-cover`
          يجعلها كلها بحجم واحد. وكانت مربّعاً فتطول البطاقة على الجوال حتى لا
          يُرى منها في الشاشة إلا صفّان. و`circle` تحتاج حشوةً وإلا لامست الحافّة. */}
      <div className={cn("w-full", (imageShape === "circle" || imageShape === "arch") && "p-3 pb-0")}>
        <SafeImage
          src={dish.image}
          alt={name(dish, en)}
          className={cn("m-img w-full object-cover", gridAspect(imageShape))}
          wrapperClassName={cn("w-full", gridAspect(imageShape))}
          style={{ background: "var(--m-bg-2)", borderRadius: radius } as CSSProperties}
          fallback={
            <DishArtwork
              name={dish.name}
              emoji={dish.emoji}
              category={dish.category}
              glyphSize={30}
              className={cn("m-img w-full", gridAspect(imageShape))}
              style={{ borderRadius: radius } as CSSProperties}
            />
          }
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p
          className={cn(NAME_2_LINES, "m-name text-sm font-bold leading-snug")}
          style={{ color: "var(--m-text)", ...nameFont }}
        >
          {salt}
          <NameText dish={dish} en={en} star={star} className="ms-0.5 mb-0.5 inline-block align-middle" />
        </p>
        {tasting && <TastingCard t={tasting} mg={dish.caffeine_mg} en={en} stacked />}
        {showDesc && (
          <p className={cn(DESC_2_LINES, "m-desc text-xs leading-relaxed")} style={{ color: "var(--m-muted)" }}>
            {descText}
          </p>
        )}
        {/* التفاصيل الثانوية ثم السعر — سطران بارتفاع محسوم لا يتبع المحتوى.
            كانا في صفّ واحد فيفيض عن عرض البطاقة على الجوال ويلتفّ، والسعر
            وحده على سطره أسهل مسحاً بالعين نزولاً في عمود واحد. */}
        <div className="m-foot mt-auto flex flex-col items-start gap-1.5 pt-2">
          {meta}
          {caffeine && dish.caffeine_mg != null ? (
            <span className="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <Price dish={dish} style={priceStyle} en={en} />
              {caffeine}
            </span>
          ) : (
            <Price dish={dish} style={priceStyle} en={en} />
          )}
        </div>
      </div>
    </button>
  );
}
