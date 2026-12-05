/**
 * إطار الكود (`lib/qrFrame.ts`): الإطار لا يمسّ منطقة الهدوء، والكود بإطاره
 * يُقرأ بقارئٍ حقيقي (`jsQR`) — حدٌّ غامقٌ قريبٌ من الكود قد يُضلّ القارئ عن
 * حدوده، فنفحصه بالقارئ لا بالعين.
 */
import { describe, expect, it } from "vitest";
import jsQR from "jsqr";
import { QR_DOTS, QR_EYES, QUIET, qrMatrix, rasterize, type QrArt } from "@/lib/qrArt";
import { QR_CTAS, QR_FRAMES, frameLayout, framedSize, framedSvg, type QrFrame } from "@/lib/qrFrame";

const URL = "https://cloudmenu.sa/matam-mishraq?table=12";

type Box = { x: number; y: number; w: number; h: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** يركّب الكود المرسوم داخل لوحة الإطار (المستطيلات بلا تدوير — أسوأ حالة للقارئ). */
function compose(text: string, art: QrArt, frame: QrFrame, unit: number, hole: boolean) {
  const m = qrMatrix(text, { logo: hole });
  const L = frameLayout(m.n, frame);
  const W = L.cols * unit;
  const H = L.rows * unit;
  const out = new Uint8ClampedArray(W * H * 4).fill(255);
  const fill = (b: Box, v: number) => {
    for (let y = Math.round(b.y * unit); y < Math.round((b.y + b.h) * unit); y++)
      for (let x = Math.round(b.x * unit); x < Math.round((b.x + b.w) * unit); x++) {
        const i = (y * W + x) * 4;
        out[i] = out[i + 1] = out[i + 2] = v;
      }
  };
  if (L.outer) fill(L.outer, 0);
  fill(L.inner, 255);
  if (L.pill) fill(L.pill, 0);
  const q = rasterize(m, art, unit, hole);
  const ox = L.qr.x * unit;
  const oy = L.qr.y * unit;
  for (let y = 0; y < q.side; y++)
    for (let x = 0; x < q.side; x++) {
      const s = (y * q.side + x) * 4;
      const d = ((oy + y) * W + ox + x) * 4;
      out[d] = q.data[s];
      out[d + 1] = q.data[s + 1];
      out[d + 2] = q.data[s + 2];
    }
  return { data: out, W, H };
}

describe("الإطار خارج منطقة الهدوء", () => {
  it.each(QR_FRAMES.map((f) => [f.id] as const))("%s", (frame) => {
    for (const n of [21, 29, 41, 57]) {
      const L = frameLayout(n, frame);
      expect(L.qr.side).toBe(n + QUIET * 2);
      // الكود بهامشه داخل الأرضية الفاتحة كاملاً.
      expect(L.inner.x).toBeLessThanOrEqual(L.qr.x);
      expect(L.inner.y).toBeLessThanOrEqual(L.qr.y);
      expect(L.inner.x + L.inner.w).toBeGreaterThanOrEqual(L.qr.x + L.qr.side);
      expect(L.inner.y + L.inner.h).toBeGreaterThanOrEqual(L.qr.y + L.qr.side);
      // والشريط لا يدخل مربّع الكود.
      const box = { x: L.qr.x, y: L.qr.y, w: L.qr.side, h: L.qr.side };
      if (L.pill) expect(overlaps(L.pill, box)).toBe(false);
      // والنصّ داخل لوحته.
      if (L.text) {
        expect(L.text.cy).toBeGreaterThan(L.qr.y + L.qr.side);
        expect(L.text.cy).toBeLessThan(L.rows);
      }
    }
  });

  it("المقاس عددٌ صحيح من الوحدات ولا يتجاوز الهدف", () => {
    for (const frame of ["none", "band", "pill"] as const) {
      for (const target of [1024, 2048, 4096]) {
        const { unit, w, h } = framedSize(33, frame, target);
        expect(Number.isInteger(unit)).toBe(true);
        expect(Math.max(w, h)).toBeLessThanOrEqual(target);
        expect(Math.max(w, h)).toBeGreaterThan(target * 0.85);
      }
    }
  });
});

describe("الكود بإطاره يُقرأ", () => {
  it("كلّ إطار × كلّ شكل، بشعار وبدونه، من ٣ إلى ٨ بكسل للوحدة", () => {
    const arts: QrArt[] = QR_DOTS.flatMap((d) => QR_EYES.map((e) => ({ dot: d.id, eye: e.id })));
    const fails: string[] = [];
    for (const f of QR_FRAMES)
      for (const art of arts)
        for (const hole of [false, true])
          for (const unit of [3, 5, 8]) {
            const { data, W, H } = compose(URL, art, f.id, unit, hole);
            if (jsQR(data, W, H)?.data !== URL) fails.push(`${f.id} ${art.dot}/${art.eye} hole=${hole} u=${unit}`);
          }
    expect(fails).toEqual([]);
  }, 60_000);
});

describe("SVG بإطاره", () => {
  it("الدعوة نصٌّ مُهرَّب، والكود متداخلٌ بوحداته", () => {
    const m = qrMatrix(URL);
    const svg = framedSvg(m, { dark: "#111111", light: "#ffffff", frame: "band", cta: QR_CTAS[0] });
    expect(svg).toContain(`>${QR_CTAS[0]}</text>`);
    expect(svg).toContain('direction="rtl"');
    expect(svg).toContain(`viewBox="0 0 ${m.n + 8} ${m.n + 8}"`);
    const evil = framedSvg(m, { dark: "#111", light: "#fff", frame: "pill", cta: '<script>"x"</script>' });
    expect(evil).not.toContain("<script>");
    expect(framedSvg(m, { dark: "#111", light: "#fff", frame: "none", cta: "x" })).not.toContain("<text");
  });
});
