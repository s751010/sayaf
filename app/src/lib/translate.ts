/**
 * الترجمة التلقائية من اللوحة — تنادي `menu-translate` وتعيد ما بقي.
 *
 * ═══ متى تُنادى ═══
 *
 * بعد كل حفظٍ يمسّ نصاً يراه الزبون (طبق · استيراد · قائمة بداية · قراءة صورة ·
 * أقسام · نصّ الحساسية) وبعد تغيير اللغات — عبر `scheduleTranslation`: تأجيل
 * ثانيتين يجمع حفظاتٍ متتالية في نداءٍ واحد. والدالّة تترجم **المتغيّر وحده**
 * (بصمة النصّ، `lib/i18nSrc.ts`)، فنداءٌ بلا تغيير لا يكلّف نموذجاً.
 *
 * والفشل لا يُزعج التاجر: حفظه تمّ، والمنيو يعرض العربية أو الإنجليزية حتى
 * تنجح المحاولة التالية. يُبلَّغ في `client_errors` فقط.
 */
import { callFunction } from "./api";
import { onMenuTextChanged, reportSilentFailure, updateRestaurantFields } from "./data";
import { dishSrc } from "./i18nSrc";
import { TRANSLATABLE, type TargetLang } from "./menuLang";
import type { Dish } from "./types";

export interface TranslateResult {
  ok?: boolean;
  languages?: string[];
  translated?: number;
  remaining?: number;
  error?: string;
  message?: string;
}

/** نداءٌ واحد، ثم إعادةٌ ما دام هناك باقٍ (سقف ٥ جولات لكل طلب). */
export async function translateNow(restaurantId: string): Promise<TranslateResult> {
  let total = 0;
  let last: TranslateResult = {};
  for (let round = 0; round < 5; round++) {
    last = await callFunction<TranslateResult>("menu-translate", { restaurant_id: restaurantId });
    total += last.translated ?? 0;
    if (!last.remaining) break;
  }
  return { ...last, translated: total };
}

/** المطاعم التي لا لغات إضافية لها — لا داعي لنداءٍ بعد كل حفظ. */
const noLangs = new Set<string>();
/** المطعم المفتوح في اللوحة — لكتاباتٍ لا تحمل معرّفه (`updateDish`). */
let current: string | null = null;
export function setRestaurantLangs(restaurantId: string, langs: readonly string[]): void {
  current = restaurantId;
  if (langs.length) noLangs.delete(restaurantId);
  else noLangs.add(restaurantId);
}

// كل كتابة نصٍّ يراه الزبون في `data.ts` تمرّ من هنا (`onMenuTextChanged`).
onMenuTextChanged((rid) => scheduleTranslation(rid ?? current));

const timers = new Map<string, ReturnType<typeof setTimeout>>();

/** ترجمةٌ مؤجّلة بعد الحفظ — حفظاتٌ متتالية تصير نداءً واحداً. */
export function scheduleTranslation(restaurantId: string | null | undefined, delayMs = 2000): void {
  if (!restaurantId || noLangs.has(restaurantId)) return;
  clearTimeout(timers.get(restaurantId));
  timers.set(
    restaurantId,
    setTimeout(() => {
      timers.delete(restaurantId);
      translateNow(restaurantId).catch((e) => reportSilentFailure("menu-translate", e));
    }, delayMs)
  );
}

/**
 * لحاقٌ عند فتح اللوحة — مرّة لكل مطعم في الجلسة.
 *
 * بلا هذا يبقى طبقٌ أُضيف قبل تفعيل اللغة، أو فشلت ترجمته مرّة، بلا ترجمة
 * حتى يعدّله التاجر أو يجد «ترجم الآن» — وهو لا يعرف أنه ناقص. والنداء رخيص
 * حين لا شيء ناقص: الدالّة تقارن البصمات ولا تنادي النموذج.
 */
const caughtUp = new Set<string>();
export function catchUpTranslation(restaurantId: string): void {
  if (caughtUp.has(restaurantId) || noLangs.has(restaurantId)) return;
  caughtUp.add(restaurantId);
  scheduleTranslation(restaurantId, 5000);
}

/**
 * يحفظ لغات المنيو. و`english_enabled` يُضبط معها للتوافق: نسخٌ قديمة من
 * الواجهة ما زالت مفتوحة عند زبائن تقرؤه.
 */
export async function saveMenuLanguages(restaurantId: string, langs: TargetLang[]): Promise<void> {
  const clean = TRANSLATABLE.filter((l) => langs.includes(l));
  await updateRestaurantFields(restaurantId, {
    menu_languages: clean,
    english_enabled: clean.includes("en"),
  });
  setRestaurantLangs(restaurantId, clean);
}

/** كم طبقاً تُرجم بنصّه الحالي في كل لغة — للوحة (`MenuLanguagesCard`). */
export function translationCoverage(dishes: Dish[], langs: readonly TargetLang[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const l of langs) {
    out[l] = dishes.filter((d) => {
      const t = d.i18n?.[l];
      return !!t?.name && (t.src === dishSrc(d) || (t.manual && !t.src));
    }).length;
  }
  return out;
}
