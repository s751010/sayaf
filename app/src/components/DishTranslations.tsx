/**
 * «الترجمات» داخل محرّر الطبق — يرى التاجر طبقه بكل لغة، ويصحّح ما شاء.
 *
 * الترجمة تكتبها `menu-translate` وحدها بعد الحفظ. فهذا ليس حقلاً يُملأ بل
 * مراجعة: كل لغة بحالتها («تلقائية» · «عدّلتها أنت» · «تُترجم بعد الحفظ»).
 * والتصحيح يُحفظ `manual: true` ببصمة العربي الحالي — فلا يكتب فوقه المترجم
 * ما دام العربي لم يتغيّر (`Dishes.tsx` يحفظه مع الطبق عبر `updateDishI18n`).
 */
import { Input, Textarea } from "@/components/ui";
import { LANG_INFO, type TargetLang } from "@/lib/menuLang";
import { cn } from "@/lib/utils";
import type { Dish } from "@/lib/types";

export type TranslationDraft = Partial<Record<TargetLang, { name: string; description: string }>>;

export function draftFrom(d: Dish | null, langs: readonly TargetLang[]): TranslationDraft {
  const out: TranslationDraft = {};
  for (const l of langs) {
    const t = d?.i18n?.[l];
    out[l] = {
      name: t?.name ?? (l === "en" ? (d?.name_en ?? "") : ""),
      description: t?.description ?? (l === "en" ? (d?.description_en ?? "") : ""),
    };
  }
  return out;
}

export function DishTranslations({
  dish,
  langs,
  draft,
  dirty,
  onChange,
}: {
  /** `null` = طبق جديد — يُترجم بعد حفظه. */
  dish: Dish | null;
  langs: readonly TargetLang[];
  draft: TranslationDraft;
  dirty: ReadonlySet<TargetLang>;
  onChange: (lang: TargetLang, field: "name" | "description", value: string) => void;
}) {
  if (!langs.length) {
    return (
      <p className="text-xs text-faint">
        منيوك بالعربي وحده. فعّل لغات من «الإعدادات ⇐ لغات المنيو» ونترجم أطباقك تلقائياً.
      </p>
    );
  }
  if (!dish) {
    return <p className="text-xs text-faint">يُترجم الطبق تلقائياً لـ{langs.map((l) => LANG_INFO[l].ar).join("، ")} بعد ما تحفظه.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {langs.map((l) => {
        const info = LANG_INFO[l];
        const t = dish.i18n?.[l];
        const status = dirty.has(l)
          ? { text: "تصحيحك — يُحفظ مع الطبق", cls: "text-gold" }
          : t?.manual
            ? { text: "عدّلتها أنت", cls: "text-good" }
            : t?.name
              ? { text: "تلقائية", cls: "text-dim" }
              : { text: "تُترجم بعد الحفظ بثوانٍ", cls: "text-faint" };
        return (
          <div key={l} className="rounded-xl border border-line p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-black text-ink">
                {info.ar} <span className="font-normal text-faint">· {info.native}</span>
              </span>
              <span className={cn("text-[11px] font-bold", status.cls)}>{status.text}</span>
            </div>
            <Input
              lang={l}
              dir={info.dir}
              value={draft[l]?.name ?? ""}
              onChange={(e) => onChange(l, "name", e.target.value)}
              placeholder="الاسم بهذه اللغة"
              aria-label={`الاسم — ${info.ar}`}
            />
            {(dish.description || draft[l]?.description) && (
              <Textarea
                className="mt-2"
                rows={2}
                lang={l}
                dir={info.dir}
                value={draft[l]?.description ?? ""}
                onChange={(e) => onChange(l, "description", e.target.value)}
                placeholder="الوصف بهذه اللغة"
                aria-label={`الوصف — ${info.ar}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
