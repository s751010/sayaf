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
