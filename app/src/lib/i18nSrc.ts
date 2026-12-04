/**
 * بصمة النصّ العربي للطبق — نظير `supabase/functions/_shared/i18n-src.ts`
 * حرفاً بحرف (`parity.test.ts`). اللوحة تقارنها بـ`i18n[lang].src` لتقول
 * «مترجم» أو «يحتاج ترجمة» دون نداء خادم.
 */
import { parseOptions } from "./options";

export function fnv1a(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function dishSourceText(d: {
  name: string;
  description?: string | null;
  options?: string | null;
}): string {
  const opts = parseOptions(d.options ?? null).map((o) => o.name);
  return [d.name.trim(), (d.description ?? "").trim(), opts.join("\u0002")].join("\u0001");
}

export function dishSrc(d: { name: string; description?: string | null; options?: string | null }): string {
  return fnv1a(dishSourceText(d));
}
