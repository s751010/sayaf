/**
 * إطار الكود بدعوة — «امسح للمنيو» حول الكود نفسه.
 *
 * كودٌ عارٍ على طاولة يُقرأ زينة: كثيرٌ من الزبائن لا يعرفون أن الكاميرا وحدها
 * تكفي، ولا ماذا سيفتح. جملةٌ قصيرة ملتصقة بالكود تقول له ماذا يفعل.
 *
 * ⚠️ **الإطار خارج منطقة الهدوء دائماً**: الكود يُرسم بهامشه الكامل (`QUIET`
 * وحدات بيضاء)، والحدّ والشريط يبدآن بعده. فالإطار لا يقرّب حبراً من العيون —
 * `frameLayout` خالصة ويحرسها `qr-frame.test.ts`.
 *
 * الهندسة بوحدات الكود، والراسم يضربها في عددٍ صحيح من البكسلات — فالإطار
 * حادٌّ مثل الكود نفسه، بلا حوافّ رمادية.
 */
import { DEFAULT_ART, QUIET, paintQrArt, qrSvg, type QrArt, type QrMatrix } from "./qrArt";

export type QrFrame = "none" | "band" | "pill";

export const QR_FRAMES: readonly { id: QrFrame; name: string }[] = [
  { id: "none", name: "بلا إطار" },
  { id: "band", name: "إطار وشريط" },
  { id: "pill", name: "دعوة تحته" },
];

/** جملٌ مجرَّبة قصيرة — أقصر جملةٍ تقول «افعل هذا» تُقرأ من بعيد. */
export const QR_CTAS: readonly string[] = ["امسح للمنيو", "امسح واطلب", "المنيو هنا", "Scan for menu"];

export interface FrameLayout {
  /** عرض اللوحة وارتفاعها بالوحدات. */
  cols: number;
  rows: number;
  /** مربّع الكود **بهامشه** (n + 2·QUIET) — يبدأ عند (x, y). */
  qr: { x: number; y: number; side: number };
  /** الشكل الخارجي الغامق (إطار) — أو null. */
  outer: { x: number; y: number; w: number; h: number; r: number } | null;
  /** الأرضية الفاتحة تحت الكود داخل الإطار. */
  inner: { x: number; y: number; w: number; h: number; r: number };
  /** شريط الدعوة: مستطيلٌ غامق (للحبّة) أو null (للإطار: الشريط جزء من الخارجي). */
  pill: { x: number; y: number; w: number; h: number; r: number } | null;
  /** مركز النصّ وارتفاعه الأقصى وعرضه الأقصى. */
  text: { cx: number; cy: number; size: number; maxW: number } | null;
}

export function frameLayout(n: number, frame: QrFrame): FrameLayout {
  const T = n + QUIET * 2;
  if (frame === "band") {
    // حدٌّ بوحدة واحدة حول الكود بهامشه، وشريطٌ تحته من الحدّ نفسه.
    const b = 1;
    const H = Math.max(6, Math.round(T * 0.22));
    const cols = T + b * 2;
    const rows = T + b + H;
    return {
      cols,
      rows,
      qr: { x: b, y: b, side: T },
      outer: { x: 0, y: 0, w: cols, h: rows, r: 2.4 },
      inner: { x: b, y: b, w: T, h: T, r: 1.4 },
      pill: null,
      text: { cx: cols / 2, cy: T + b + H / 2, size: H * 0.5, maxW: cols * 0.84 },
    };
  }
  if (frame === "pill") {
    const H = Math.max(5, Math.round(T * 0.17));
    const w = Math.round(T * 0.78);
    const rows = T + H + 2;
    return {
      cols: T,
      rows,
      qr: { x: 0, y: 0, side: T },
      outer: null,
      inner: { x: 0, y: 0, w: T, h: rows, r: 0 },
      pill: { x: (T - w) / 2, y: T, w, h: H, r: H / 2 },
      text: { cx: T / 2, cy: T + H / 2, size: H * 0.52, maxW: w * 0.84 },
    };
  }
  return {
    cols: T,
    rows: T,
    qr: { x: 0, y: 0, side: T },
    outer: null,
    inner: { x: 0, y: 0, w: T, h: T, r: 0 },
    pill: null,
    text: null,
  };
}

/** الوحدة بالبكسل لهدفٍ أعرض ضلعٍ — عددٌ صحيح، والمقاس أقرب ما دونه. */
export function framedSize(n: number, frame: QrFrame, target: number): { unit: number; w: number; h: number } {
  const L = frameLayout(n, frame);
  const unit = Math.max(1, Math.floor(target / Math.max(L.cols, L.rows)));
  return { unit, w: unit * L.cols, h: unit * L.rows };
}

/** خطّ الدعوة — خطّ المنصّة العريض، وما بعده احتياطٌ إن لم يُحمَّل. */
export const CTA_FONT = "Almarai, Tajawal, Tahoma, sans-serif";

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (r > 0 && typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

export interface FramedOptions {
  dark: string;
  light: string;
  art?: QrArt;
  logo?: CanvasImageSource | null;
  frame: QrFrame;
  cta: string;
}

/** يرسم الكود بإطاره على اللوحة كلّها — اللوحة بمقاس `framedSize` بالضبط. */
export async function paintFramed(
  ctx: CanvasRenderingContext2D,
  m: QrMatrix,
  unit: number,
  opts: FramedOptions
): Promise<void> {
  const L = frameLayout(m.n, opts.frame);
  const u = unit;
  ctx.clearRect(0, 0, L.cols * u, L.rows * u);
  if (L.outer) {
    ctx.fillStyle = opts.dark;
    roundRect(ctx, L.outer.x * u, L.outer.y * u, L.outer.w * u, L.outer.h * u, L.outer.r * u);
    ctx.fill();
  }
  ctx.fillStyle = opts.light;
  roundRect(ctx, L.inner.x * u, L.inner.y * u, L.inner.w * u, L.inner.h * u, L.inner.r * u);
  ctx.fill();
  if (L.pill) {
    ctx.fillStyle = opts.dark;
    roundRect(ctx, L.pill.x * u, L.pill.y * u, L.pill.w * u, L.pill.h * u, L.pill.r * u);
    ctx.fill();
  }
  paintQrArt(ctx, L.qr.x * u, L.qr.y * u, L.qr.side * u, m, {
    dark: opts.dark,
    light: opts.light,
    art: opts.art ?? DEFAULT_ART,
    logo: opts.logo ?? null,
  });
  if (L.text && opts.cta.trim()) {
    let size = L.text.size * u;
    const font = (s: number) => `800 ${s}px ${CTA_FONT}`;
    // الخطّ قبل القياس: قياسٌ بخطّ احتياطيّ ثم رسمٌ بالحقيقي يخرج النصّ عن شريطه.
    try {
      await document.fonts?.load(font(size), opts.cta);
    } catch {
      /* يُرسم بالاحتياطيّ */
    }
    ctx.font = font(size);
    const w = ctx.measureText(opts.cta).width;
    if (w > L.text.maxW * u) {
      size *= (L.text.maxW * u) / w;
      ctx.font = font(size);
    }
    ctx.fillStyle = opts.light;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = /[؀-ۿ]/.test(opts.cta) ? "rtl" : "ltr";
    ctx.fillText(opts.cta, L.text.cx * u, L.text.cy * u);
  }
}

function xmlText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
const f = (v: number) => (Math.round(v * 1000) / 1000).toString();
const attr = (v: string) => v.replace(/[<>&"']/g, "");

/**
 * SVG بإطاره: الكود متّجهٌ داخل `<svg>` متداخل بوحداته نفسها.
 * ⚠️ النصّ `<text>` بخطّ جهاز من يفتح الملفّ — المطبعة بلا «المراعي» تطبعه
 * بخطٍّ احتياطيّ عريض. الكود نفسه لا يتأثّر.
 */
export function framedSvg(m: QrMatrix, opts: Omit<FramedOptions, "logo"> & { logoHref?: string | null; px?: number }): string {
  const L = frameLayout(m.n, opts.frame);
  const px = opts.px ?? 1024;
  const scale = px / Math.max(L.cols, L.rows);
  const inner = qrSvg(m, { dark: opts.dark, light: opts.light, art: opts.art, logoHref: opts.logoHref ?? null }).replace(
    /^<svg [^>]*>/,
    `<svg x="${f(L.qr.x)}" y="${f(L.qr.y)}" width="${f(L.qr.side)}" height="${f(L.qr.side)}" viewBox="0 0 ${L.qr.side} ${L.qr.side}" shape-rendering="geometricPrecision">`
  );
  const rect = (r: { x: number; y: number; w: number; h: number; r: number }, fill: string) =>
    `<rect x="${f(r.x)}" y="${f(r.y)}" width="${f(r.w)}" height="${f(r.h)}" rx="${f(r.r)}" fill="${attr(fill)}"/>`;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.cols} ${L.rows}" width="${Math.round(L.cols * scale)}" height="${Math.round(L.rows * scale)}">`,
    L.outer ? rect(L.outer, opts.dark) : "",
    rect(L.inner, opts.light),
    L.pill ? rect(L.pill, opts.dark) : "",
    inner,
  ];
  if (L.text && opts.cta.trim()) {
    const rtl = /[؀-ۿ]/.test(opts.cta);
    // لا قياس بلا خطّ: تقديرٌ محافظ (٠٫٦ من الارتفاع لكلّ حرف) يُصغّر الجملة
    // الطويلة كي لا تخرج من شريطها بأيّ خطٍّ احتياطيّ. ولا `textLength`: يمطّ الحروف.
    const size = Math.min(L.text.size, L.text.maxW / Math.max(1, opts.cta.length * 0.6));
    parts.push(
      `<text x="${f(L.text.cx)}" y="${f(L.text.cy)}" font-family="${CTA_FONT}" font-weight="800" font-size="${f(size)}" fill="${attr(opts.light)}" text-anchor="middle" dominant-baseline="central"${rtl ? ' direction="rtl"' : ""}>${xmlText(opts.cta)}</text>`
    );
  }
  parts.push("</svg>");
  return parts.join("");
}
