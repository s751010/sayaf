/**
 * «لغات المنيو» — التاجر يختار اللغات، والترجمة تعمل وحدها.
 *
 * يكتب بالعربية وحدها في كل مكان. هنا يختار اللغات الإضافية، فتُترجم أطباقه
 * وأقسامه ونصّ الحساسية إليها (`menu-translate`)، والزبون يفتح المنيو بلغة
 * جواله. والبطاقة تقول له بالأرقام كم طبقاً تُرجم في كل لغة (`translationCoverage`)،
 * و«ترجم الآن» إن بقي شيء.
 */
import { useEffect, useState } from "react";
import { Button, useToast } from "@/components/ui";
import { getMyDishes } from "@/lib/data";
import { LANG_INFO, TRANSLATABLE, menuLangsOf, type TargetLang } from "@/lib/menuLang";
import { saveMenuLanguages, setRestaurantLangs, translateNow, translationCoverage } from "@/lib/translate";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { Dish, Restaurant } from "@/lib/types";

export function MenuLanguagesCard({
  restaurant,
  onSaved,
}: {
  restaurant: Restaurant;
  onSaved: (patch: Partial<Restaurant>) => void;
}) {
  const toast = useToast();
  const initial = menuLangsOf(restaurant).filter((l) => l !== "ar") as TargetLang[];
  const [picked, setPicked] = useState<TargetLang[]>(initial);
  const [dishes, setDishes] = useState<Dish[] | null>(null);
  const [busy, setBusy] = useState<"save" | "translate" | null>(null);

  const dirty = picked.slice().sort().join() !== initial.slice().sort().join();

  const reload = () =>
    getMyDishes(restaurant.id)
      .then(setDishes)
      .catch(() => setDishes([]));

  useEffect(() => {
    setRestaurantLangs(restaurant.id, initial);
    void reload();
    // يُعاد حين يتغيّر المطعم وحده — لا مع كل تبديل لغة قبل الحفظ.
  }, [restaurant.id]);

  async function runTranslation(): Promise<void> {
    setBusy("translate");
    try {
      const r = await translateNow(restaurant.id);
      if (r.error) toast(r.message ?? "تعذّرت الترجمة الآن — نحاول تلقائياً بعد قليل.", "err");
      else toast(r.translated ? `تُرجم ${r.translated} ✓` : "كل شي مترجم ✓");
      await reload();
    } catch {
      toast("تعذّرت الترجمة الآن — نحاول تلقائياً بعد قليل.", "err");
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    setBusy("save");
    try {
      await saveMenuLanguages(restaurant.id, picked);
      onSaved({ menu_languages: picked, english_enabled: picked.includes("en") });
      toast("حُفظت اللغات ✓ — نترجم منيوك الحين");
    } catch {
      toast("تعذّر الحفظ.", "err");
      setBusy(null);
      return;
    }
    if (picked.length) await runTranslation();
    else setBusy(null);
  }

  const active = initial;
  const coverage = dishes ? translationCoverage(dishes, active) : null;
  const total = dishes?.length ?? 0;
  const missing = coverage ? active.some((l) => (coverage[l] ?? 0) < total) : false;

  return (
    <div>
      <p className="text-sm text-dim">
        اكتب منيوك بالعربي بس. نترجم أطباقك وأقسامك وإضافاتها تلقائياً للّغات اللي تختارها، والزبون يفتح المنيو
        بلغة جواله — ويقدر يغيّرها من زرّ 🌐.
      </p>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {TRANSLATABLE.map((l) => {
          const on = picked.includes(l);
          const info = LANG_INFO[l];
          return (
            <button
              key={l}
              type="button"
              aria-pressed={on}
              onClick={() => setPicked((p) => (on ? p.filter((x) => x !== l) : [...p, l]))}
              className={cn(
                "flex min-h-14 items-center gap-3 rounded-xl border px-3 py-2 text-start transition-colors",
                on ? "border-gold bg-gold/[.08]" : "border-line hover:border-ink/30"
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2",
                  on ? "border-gold bg-gold text-on-gold" : "border-line"
                )}
              >
                {on && <Icon name="check" size={14} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-ink">
                  {info.ar}{" "}
                  <span lang={l} dir={info.dir} className="font-normal text-dim">
                    · {info.native}
                  </span>
                </span>
                <span className="block text-[11px] text-faint">{info.who}</span>
              </span>
              {coverage && active.includes(l) && (
                <span className={cn("shrink-0 text-[11px] font-bold", (coverage[l] ?? 0) < total ? "text-gold" : "text-good")}>
                  {coverage[l]}/{total}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={save} disabled={!dirty || busy !== null} busy={busy === "save"} busyText="يحفظ…">
          احفظ اللغات
        </Button>
        {active.length > 0 && (missing || busy === "translate") && (
          <Button variant="outline" onClick={runTranslation} disabled={busy !== null} busy={busy === "translate"} busyText="نترجم…">
            <Icon name="sparkle" size={15} /> ترجم الآن
          </Button>
        )}
        {active.length > 0 && !missing && coverage && total > 0 && (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-good">
            <Icon name="check" size={14} /> كل أطباقك مترجمة
          </span>
        )}
      </div>
      <p className="mt-3 text-[11px] text-faint">
        الترجمة تتحدّث وحدها بعد كل تعديل. وتقدر تصحّح أي ترجمة من «الترجمات» داخل الطبق — وتصحيحك يبقى.
      </p>
    </div>
  );
}
