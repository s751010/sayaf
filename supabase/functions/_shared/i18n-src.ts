/**
 * بصمة النصّ العربي الذي تُرجم منه الطبق — **نسختان متطابقتان**: هذه للحافة
 * (`menu-translate`) و`app/src/lib/i18nSrc.ts` للوحة (تعرض «يحتاج ترجمة»).
 * `parity.test.ts` يحرس تطابقهما: لو تباعدتا لرأى التاجر «مترجم» على طبقٍ
 * لن يُترجم، أو أُعيدت ترجمة منيو كامل بلا سبب على فاتورة النموذج.
 *
 * FNV-1a ‏٣٢ بت على الاسم والوصف وأسماء الإضافات — يكفي لكشف التغيّر، وليس
 * تشفيراً ولا يحتاجه.
 */
import { parseDishOptions } from "./options.ts";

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
  const opts = parseDishOptions(d.options ?? null).map((o) => o.name);
  return [d.name.trim(), (d.description ?? "").trim(), opts.join("\u0002")].join("\u0001");
}

export function dishSrc(d: { name: string; description?: string | null; options?: string | null }): string {
  return fnv1a(dishSourceText(d));
}
