/**
 * صورة التاجر تلبس طابعه في نافذة الطبق (قرار المالك ٢٠٢٦/١٢/٠٥ «عمّق الموجود»،
 * docs/design.md §18). فحوصٌ على المصدر: الأرضية مصدرٌ واحد، والإطار طبقةٌ لا ظلّ.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const modal = read("components/menu/DishModal.tsx");
const art = read("components/menu/DishArtwork.tsx");
const sheet = read("components/menu/SectionsSheet.tsx");

describe("الصورة في نافذة الطبق تلبس الطابع", () => {
  it("تقف على أرضية الطابع نفسها التي يقف عليها الرسم (artGround)", () => {
    expect(art).toMatch(/export function artGround/);
    expect(art).toMatch(/background: artGround\(angle\)/);
    expect(modal).toMatch(/className="m-art m-o-hero[^"]*" style=\{\{ background: artGround\(\) \}\}/);
  });

  it("الإطار طبقةٌ بلون الصحن — لا `--m-art-plate` داخل box-shadow (التدرّج يُسقط الظلّ كلّه)", () => {
    expect(modal).toMatch(/background: "var\(--m-art-plate/);
    for (const m of modal.matchAll(/boxShadow:\s*([^\n]+(?:\n\s*"[^\n]*)*)/g)) {
      expect(m[1]).not.toContain("--m-art-plate");
    }
  });

  it("«كل الأقسام» بلا صورة: رسم الطابع برمز الشريط لا رقعةٌ مسطّحة", () => {
    expect(sheet).toMatch(/<DishArtwork[^>]*glyph=\{categoryIcon\(name\)\}/);
  });
});

describe("سعر نافذة الطبق يحمل علامة الطابع", () => {
  const { readdirSync } = require("node:fs") as typeof import("node:fs");
  const dir = new URL("../src/styles/skins/", import.meta.url);
  const sheets: [string, string][] = [
    ["menu-skins.css", read("styles/menu-skins.css")],
    ...readdirSync(dir).map((f): [string, string] => [f, readFileSync(new URL(f, dir), "utf8")]),
  ];

  it.each(sheets)("%s: كلّ قاعدة سعرٍ لـ`.m-feature` لها نظيرٌ لـ`.m-o-price`", (_f, css) => {
    const feature = [...css.matchAll(/([^\s,{}][^,{}]*?) \.m-feature (\.m-price[^,{]*)/g)].map(
      (m) => `${m[1].trim()} .m-o-price ${m[2].trim()}`
    );
    for (const want of feature) expect(css).toContain(want);
  });

  it.each(sheets)("%s: `--m-price` على `.m-feature` يُعاد على `.m-o-price`", (_f, css) => {
    for (const m of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      if (!/\.m-feature\s*(,|$)/m.test(m[1]) || !/--m-price:/.test(m[2])) continue;
      const skin = m[1].match(/\.m-skin-[\w-]+/)?.[0];
      expect(css).toMatch(new RegExp(`\\${skin} \\.m-o-price \\{[^}]*--m-price:`));
    }
  });

  it("النافذة تعرض السعر بمكوّن البطاقة نفسه داخل `.m-o-price`", () => {
    expect(modal).toMatch(/<span className="m-o-price[^"]*">\s*<Price /);
  });
});
