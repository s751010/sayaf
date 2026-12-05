/**
 * محرّك الكود (`lib/qrArt.ts`) — **كلّ شكلٍ يُقرأ بقارئٍ حقيقي**.
 *
 * الأشكال تُرسم بلا متصفّح (`rasterize`: عيّنةٌ من مركز كلّ بكسل بنفس دالّة
 * الاحتواء التي يقرؤها الراسمان) ثم يفكّها `jsQR` — مكتبةٌ مستقلّة لا تعرف
 * شيئاً عن محرّكنا. فنقطةٌ أصغر مما يجب، أو عينٌ دائرية لا يعرفها القارئ،
 * تُسقط الفحص هنا لا على مئة طاولة.
 */
import { describe, expect, it } from "vitest";
import jsQR from "jsqr";
import {
  QR_DOTS,
  QR_EYES,
  QUIET,
  inEye,
  logoHole,
  pngSide,
  qrMatrix,
  qrShapes,
  qrSvg,
  rasterize,
  shapeContains,
  type QrArt,
} from "@/lib/qrArt";

const SHORT = "https://cloudmenu.sa/mishraq";
const LONG = "https://cloudmenu.sa/matam-mishraq-lilmakoulat-alshaabiya?table=128";

const ARTS: QrArt[] = QR_DOTS.flatMap((d) => QR_EYES.map((e) => ({ dot: d.id, eye: e.id })));

function decode(text: string, art: QrArt, withHole: boolean, unit = 6): string | null {
  const m = qrMatrix(text, { logo: withHole });
  const { data, side } = rasterize(m, art, unit, withHole);
  return jsQR(data, side, side)?.data ?? null;
}

describe("كلّ تركيبة شكلٍ تُقرأ", () => {
  it("تسع تركيبات (ثلاثة أجسام × ثلاث عيون)", () => {
    expect(ARTS).toHaveLength(9);
  });

  it.each(ARTS.map((a) => [`${a.dot}/${a.eye}`, a] as const))("%s — قصير وطويل، بشعار وبدونه", (_k, art) => {
    for (const text of [SHORT, LONG]) {
      expect(decode(text, art, false), `${text} بلا شعار`).toBe(text);
      expect(decode(text, art, true), `${text} بنافذة الشعار`).toBe(text);
    }
  });

  it("ويُقرأ بمقاس وحدة من ٣ إلى ١٢ بكسل — من المعاينة إلى الطباعة", () => {
    // كان «نقاط» يسقط عند ٤–٦ بكسل: خطّ التوقيت نقاطاً منفصلة يُضلّ القارئ عن
    // الشبكة. فالوحدات الوظيفية تبقى مربّعة (`fixed`) — وهذا يحرسها.
    const fails: string[] = [];
    for (const art of ARTS)
      for (const text of [SHORT, LONG])
        for (const hole of [false, true])
          for (const unit of [3, 4, 5, 6, 8, 12])
            if (decode(text, art, hole, unit) !== text) fails.push(`${art.dot}/${art.eye} ${text.length} hole=${hole} u=${unit}`);
    expect(fails).toEqual([]);
  }, 60_000);
});

describe("الأشكال", () => {
  it("مركز كلّ وحدة غامقة خارج العيون داخل شكلها، والفاتحة خارج كلّ شكل (المربّع والناعم)", () => {
    for (const dot of ["square", "rounded"] as const) {
      const m = qrMatrix(SHORT);
      const shapes = qrShapes(m, { dot, eye: "rounded" });
      for (let r = 0; r < m.n; r++) {
        for (let c = 0; c < m.n; c++) {
          const hit = shapes.some((s) => shapeContains(s, c + 0.5, r + 0.5));
          expect(hit, `${dot} ${r},${c}`).toBe(m.dark(r, c));
        }
      }
    }
  });

  it("العين المدوّرة لا تقلب وحدةً واحدة — مركز وحدة الركن داخل القوس", () => {
    const m = qrMatrix(SHORT);
    const shapes = qrShapes(m, { dot: "square", eye: "rounded" });
    for (let r = 0; r < m.n; r++)
      for (let c = 0; c < m.n; c++)
        if (inEye(r, c, m.n)) expect(shapes.some((s) => shapeContains(s, c + 0.5, r + 0.5)), `${r},${c}`).toBe(m.dark(r, c));
  });

  it("العين المدوّرة تحفظ نسبة ١:١:٣:١:١ على قطرها — كما على أفقها", () => {
    // القارئ يفحص القطر أيضاً؛ والتدوير يقصّ الأركان فيغيّره وحده.
    const m = qrMatrix(SHORT);
    for (const eye of ["square", "rounded", "circle"] as const) {
      const ring = qrShapes(m, { dot: "square", eye }).filter((s) => (s.t === "ring" || s.t === "rect" || s.t === "circle") && (s.t === "ring" ? s.x === 0 && s.y === 0 : true));
      const dark = (t: number) => ring.some((s) => shapeContains(s, t, t));
      const runs: number[] = [];
      let cur = dark(0.001);
      let len = 0;
      const step = 0.001;
      for (let t = 0.001; t < 7; t += step) {
        const d = dark(t);
        if (d !== cur) {
          runs.push(len);
          len = 0;
          cur = d;
        }
        len += step;
      }
      runs.push(len);
      // يبدأ القطر من الركن: للمدوّرة والدائرية فراغٌ قبل الحلقة يُسقط.
      const r = dark(0.001) ? runs : runs.slice(1);
      const [a, b, c, d, e] = r;
      const u = (a + b + d + e) / 4;
      for (const x of [a, b, d, e]) expect(x / u, `${eye} ${r.map((v) => v.toFixed(2))}`).toBeGreaterThan(0.85);
      for (const x of [a, b, d, e]) expect(x / u, `${eye} ${r.map((v) => v.toFixed(2))}`).toBeLessThan(1.15);
      expect(c / u, `${eye} القلب`).toBeGreaterThan(2.7);
      expect(c / u, `${eye} القلب`).toBeLessThan(3.3);
    }
  });

  it("نافذة الشعار فرديّة في القلب تماماً، ولا تمسّ عيناً", () => {
    for (const text of [SHORT, LONG]) {
      const m = qrMatrix(text, { logo: true });
      expect(m.ecl).toBe("H");
      const h = logoHole(m.n);
      expect(h.k % 2).toBe(1);
      expect(h.start * 2 + h.k).toBe(m.n);
      expect(h.start).toBeGreaterThan(7);
      const shapes = qrShapes(m, { dot: "square", eye: "square" }, h);
      const inside = shapes.filter((s) => s.t === "rect" && s.x >= h.start && s.x < h.start + h.k && s.y >= h.start && s.y < h.start + h.k);
      expect(inside).toEqual([]);
    }
    expect(qrMatrix(SHORT).ecl).toBe("M");
  });
});

describe("المقاسات بلا بكسلٍ شاذّ", () => {
  it("PNG: الضلع مضاعفٌ صحيح لعدد الوحدات، ولا يتجاوز الهدف", () => {
    for (const text of [SHORT, LONG]) {
      const m = qrMatrix(text, { logo: true });
      for (const target of [1024, 2048, 4096]) {
        const { side, unit } = pngSide(m, target);
        expect(side % (m.n + QUIET * 2)).toBe(0);
        expect(side / (m.n + QUIET * 2)).toBe(unit);
        expect(side).toBeLessThanOrEqual(target);
        expect(side).toBeGreaterThan(target * 0.9);
      }
    }
  });
});

describe("SVG", () => {
  it("متّجه بأرضيةٍ وحبرٍ، والشعار مضمَّنٌ من رابط بيانات وحده", () => {
    const m = qrMatrix(SHORT, { logo: true });
    const svg = qrSvg(m, { dark: "#123456", light: "#ffffff", art: { dot: "dots", eye: "circle" }, logoHref: "data:image/png;base64,AAAA" });
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain(`viewBox="0 0 ${m.n + 8} ${m.n + 8}"`);
    expect(svg).toContain('fill="#123456"');
    expect(svg).toContain('href="data:image/png;base64,AAAA"');
    // رابطٌ خارجيّ لا يُضمَّن — ملفٌّ يعتمد على شبكة يُطبع ناقصاً.
    const ext = qrSvg(m, { dark: "#000", light: "#fff", logoHref: "https://evil.example/x.png" });
    expect(ext).not.toContain("evil.example");
    expect(ext).not.toContain("<image");
  });

  it("لا يحقن نصّاً في السمات", () => {
    const m = qrMatrix(SHORT);
    const svg = qrSvg(m, { dark: '#000"/><script>', light: "#fff" });
    expect(svg).not.toContain("<script>");
  });
});
