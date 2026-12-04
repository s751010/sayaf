/**
 * لغات المنيو المدعومة — نظير `app/src/lib/menuLang.ts` (`parity.test.ts`)
 * وقيد `restaurants_menu_languages_known` في الهجرة. العربية أصلٌ لا تُترجَم.
 */
export const TRANSLATABLE = ["en", "ur", "hi", "bn", "tl", "id", "tr", "fr", "zh"] as const;
export type TargetLang = (typeof TRANSLATABLE)[number];

/** اسم اللغة كما يفهمه النموذج — لا كما يقرؤه الزبون. */
export const MODEL_LANG_NAME: Record<TargetLang, string> = {
  en: "English",
  ur: "Urdu",
  hi: "Hindi",
  bn: "Bengali",
  tl: "Filipino (Tagalog)",
  id: "Indonesian",
  tr: "Turkish",
  fr: "French",
  zh: "Simplified Chinese",
};

export function isTargetLang(x: unknown): x is TargetLang {
  return typeof x === "string" && (TRANSLATABLE as readonly string[]).includes(x);
}
