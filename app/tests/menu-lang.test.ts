/**
 * الترجمة التلقائية للمنيو (٢٠٢٦/١٢/٠٤): اختيار اللغة، والقواميس، والسقوط،
 * وتطابق نسختَي البصمة واللغات بين الواجهة والحافة.
 */
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  L,
  LANG_INFO,
  MENU_LANGS,
  TRANSLATABLE,
  loadMenuDict,
  menuDir,
  menuLangsOf,
  pickLang,
  setMenuLang,
} from "../src/lib/menuLang";
import { dishName, dishDesc, optionLabel, sectionLabel } from "../src/lib/menuText";
import { dishSrc } from "../src/lib/i18nSrc";
import { dishSrc as edgeDishSrc } from "../../supabase/functions/_shared/i18n-src";
import { TRANSLATABLE as EDGE_LANGS } from "../../supabase/functions/_shared/menu-langs";
import { ALLERGENS } from "../src/lib/allergens";
import { MORE_INFO_STATEMENT, SALT_STATEMENT } from "../src/lib/sfdaStatements";
import type { Dish } from "../src/lib/types";

const SRC = resolve(__dirname, "../src");

describe("أيّ لغة يُفتح بها المنيو", () => {
  const avail = menuLangsOf({ menu_languages: ["ur", "en"] });

  it("العربية أوّلاً دائماً، والإنجليزية القديمة (`english_enabled`) تبقى", () => {
    expect(avail).toEqual(["ar", "en", "ur"]);
    expect(menuLangsOf({ english_enabled: true })).toEqual(["ar", "en"]);
    expect(menuLangsOf(null)).toEqual(["ar"]);
  });

  it("الرابط ثم اختيار الزبون ثم لغة الجوال — بين المفعّل وحده", () => {
    expect(pickLang(avail, { param: "ur", saved: "en", device: ["en-US"] })).toBe("ur");
    expect(pickLang(avail, { saved: "en", device: ["ur-PK"] })).toBe("en");
    expect(pickLang(avail, { device: ["hi-IN", "ur-PK"] })).toBe("ur");
    expect(pickLang(avail, { device: ["hi-IN"] })).toBe("ar");
    expect(pickLang(avail, { param: "zh" })).toBe("ar"); // غير مفعّلة عند المطعم
  });

  it("رموز الأجهزة القديمة للفلبينية والإندونيسية", () => {
    const all = [...MENU_LANGS];
    expect(pickLang(all, { device: ["fil-PH"] })).toBe("tl");
    expect(pickLang(all, { device: ["in-ID"] })).toBe("id");
  });

  it("الأردية من اليمين، والهندية من اليسار", () => {
    expect(menuDir("ur")).toBe("rtl");
    expect(menuDir("hi")).toBe("ltr");
    for (const l of MENU_LANGS) expect(LANG_INFO[l].code).toBe(l);
  });
});

/* ── القواميس ─────────────────────────────────────────────────────── */

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(resolve(dir, e.name)) : /\.tsx?$/.test(e.name) ? [resolve(dir, e.name)] : []
  );
}

/** كل نصّ يمرّ بـ`L("…")` حرفياً في الشيفرة + أسماء المسبّبات والأقسام القياسية. */
function usedKeys(): Set<string> {
  const keys = new Set<string>();
  for (const f of walk(SRC)) {
    if (f.includes("menuLangDict")) continue;
    for (const m of readFileSync(f, "utf8").matchAll(/\bL\("((?:[^"\\]|\\.)*)"/g)) keys.add(JSON.parse(`"${m[1]}"`));
  }
  for (const a of ALLERGENS) keys.add(a.en);
  // نصوصٌ تمرّ بـ`L()` عبر متغيّر (`L(d.en)` · `L(view.hint_en)` · `L(s.en)`) — من ملفّاتها.
  for (const f of ["lib/categories.ts", "lib/hours.ts", "lib/sfdaStatements.ts", "components/menu/PickupTicket.tsx"]) {
    for (const m of readFileSync(resolve(SRC, f), "utf8").matchAll(/\b(?:en|hint_en): "((?:[^"\\]|\\.)+)"/g)) keys.add(JSON.parse(`"${m[1]}"`));
  }
  // عبارتا الهيئة نصّان مركّبان (`+`) لا يلتقطهما التعبير — تُضافان صراحةً.
  keys.add(SALT_STATEMENT.en);
  keys.add(MORE_INFO_STATEMENT.en);
  return keys;
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("قاموس كل لغة كامل", () => {
  const keys = usedKeys();

  it("وُجدت النصوص فعلاً (المسح لم يمرّ فارغاً)", () => {
    expect(keys.size).toBeGreaterThan(150);
  });

  for (const lang of TRANSLATABLE.filter((l) => l !== "en")) {
    it(`${LANG_INFO[lang].ar}: لكل نصٍّ ترجمة، وبنفس المتغيّرات`, async () => {
      const dict: Record<string, string> = (await import(`../src/lib/menuLangDict/${lang}.ts`)).default;
      const missing = [...keys].filter((k) => !dict[k]?.trim());
      expect(missing, `ينقص ${lang}`).toEqual([]);
      for (const [k, v] of Object.entries(dict)) {
        expect(placeholders(v), `${lang}: «${k}»`).toEqual(placeholders(k));
      }
    });
  }

  it("`L()` تعيد لغة الزبون بعد تحميل قاموسها، وتملأ المتغيّرات", async () => {
    await loadMenuDict("ur");
    setMenuLang("ur");
    expect(L("Add {name}", { name: "Kabsa" })).toBe("Kabsa شامل کریں");
    setMenuLang("en");
    expect(L("Add {name}", { name: "Kabsa" })).toBe("Add Kabsa");
    setMenuLang("ar");
  });
});

/* ── السقوط ───────────────────────────────────────────────────────── */

const dish = (o: Partial<Dish>): Dish =>
  ({ id: "d", name: "كبسة لحم", description: "أرز ولحم", options: '[{"name":"حار"},{"name":"بدون بصل"}]', name_en: null, description_en: null, i18n: {}, ...o }) as Dish;

describe("اسم الطبق بلغة الزبون — وإلا الإنجليزية وإلا العربية", () => {
  it("الترجمة بلغته أوّلاً", () => {
    setMenuLang("ur");
    const d = dish({ i18n: { ur: { name: "مٹن کبسہ", description: "چاول اور گوشت", options: ["مسالہ دار", "پیاز کے بغیر"] } } });
    expect(dishName(d, true)).toBe("مٹن کبسہ");
    expect(dishDesc(d, true)).toBe("چاول اور گوشت");
    expect(optionLabel(d, 1, true)).toBe("پیاز کے بغیر");
    setMenuLang("ar");
  });

  it("بلا ترجمة بلغته: الإنجليزية (الجديدة ثم القديمة) ثم العربية", () => {
    setMenuLang("hi");
    expect(dishName(dish({ i18n: { en: { name: "Lamb Kabsa" } } }), true)).toBe("Lamb Kabsa");
    expect(dishName(dish({ name_en: "Kabsa" }), true)).toBe("Kabsa");
    expect(dishName(dish({}), true)).toBe("كبسة لحم");
    setMenuLang("ar");
  });

  it("إضافاتٌ مترجمة بعددٍ مختلف لا تُستعمل — لا يُعرض اسمٌ لإضافةٍ أخرى", () => {
    setMenuLang("ur");
    expect(optionLabel(dish({ i18n: { ur: { name: "x", options: ["فقط واحد"] } } }), 1, true)).toBe("بدون بصل");
    setMenuLang("ar");
  });

  it("العربية لا تُمسّ", () => {
    expect(dishName(dish({ i18n: { en: { name: "Lamb Kabsa" } } }), false)).toBe("كبسة لحم");
  });

  it("القسم: ترجمة المطعم ثم الاسم القياسي", () => {
    setMenuLang("ur");
    expect(sectionLabel({ i18n: { ur: { categories: { "أطباقنا": "ہماری ڈشیں" } } } }, "أطباقنا", true)).toBe("ہماری ڈشیں");
    expect(sectionLabel({}, "أطباقنا", true)).toBe("أطباقنا");
    setMenuLang("ar");
  });
});

/* ── التطابق مع الحافة ────────────────────────────────────────────── */

describe("نسختا البصمة واللغات متطابقتان (الواجهة ⟷ `menu-translate`)", () => {
  it("اللغات", () => {
    expect([...TRANSLATABLE]).toEqual([...EDGE_LANGS]);
  });

  it("البصمة — نفس الناتج لنفس الطبق، وتتغيّر بتغيّر الاسم أو الوصف أو الإضافات", () => {
    const samples = [
      { name: "كبسة", description: null, options: null },
      { name: " شاورما ", description: "خبز صاج", options: '[{"name":"حار","price":2}]' },
      { name: "عصير", description: "", options: "برتقال، تفاح" },
    ];
    for (const s of samples) expect(dishSrc(s)).toBe(edgeDishSrc(s));
    const base = { name: "كبسة", description: "أرز", options: null };
    expect(dishSrc(base)).not.toBe(dishSrc({ ...base, name: "كبسة لحم" }));
    expect(dishSrc(base)).not.toBe(dishSrc({ ...base, description: "أرز ولحم" }));
    expect(dishSrc(base)).not.toBe(dishSrc({ ...base, options: '["حار"]' }));
  });
});
