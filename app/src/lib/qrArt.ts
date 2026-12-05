/**
 * محرّك رسم كود QR — **مصدر واحد** لصفحة الأكواد والاستوديو والعدّة والمنيو
 * المطبوع، على الشاشة وفي PNG وفي SVG.
 *
 * ═══ لماذا محرّكٌ لا `QRCode.toDataURL` ═══
 *
 * 1. **البكسل**: المكتبة تقسم العرض على عدد الوحدات قسمةً كسرية ثم تُقرّب كلّ
 *    بكسل وحده، فتخرج وحداتٌ أعرض من جاراتها ببكسل، ثم تُعاد عيّنات الصورة كلّها
 *    حين تُرسم في البطاقة بمقاسٍ آخر. هنا الكود يُرسم **مباشرةً بمقاسه النهائي**،
 *    وكلّ وحدة عددٌ صحيح من البكسلات بالضبط (`uniform`) — لا ضباب ولا وحدة شاذّة.
 * 2. **الشكل**: المكتبة مربّعات فقط. هنا ثلاثة أجسام × ثلاث عيون، كلّها تُقرأ
 *    (`tests/qr-art.test.ts` يفكّ كلّ تركيبة بقارئ حقيقي).
 * 3. **الشعار**: كان يُلصق فوق الكود فيقصّ وحداتٍ أنصافاً. هنا تُحفَر له نافذة
 *    بوحداتٍ كاملة، وتصحيح الأخطاء `H` يستردّ ما حُفر.
 *
 * ═══ البنية ═══
 *
 * `qrMatrix` (المصفوفة) ⇐ `qrShapes` (أشكالٌ بوحدات الكود، خالصة بلا DOM) ⇐
 * راسمان: `paintQrArt` (canvas) و`qrSvg` (نصّ SVG). فالشاشة والملفّ والمتّجه
 * يخرجون من الأشكال نفسها — معاينةٌ بمنطقٍ آخر تكذب على التاجر (§١٧).
 */
import QRCode from "qrcode";

/* ── الخيارات ─────────────────────────────────────────────────────────── */

export type QrDot = "square" | "rounded" | "dots";
export type QrEye = "square" | "rounded" | "circle";
export interface QrArt {
  dot: QrDot;
  eye: QrEye;
}

export const DEFAULT_ART: QrArt = { dot: "square", eye: "square" };

export const QR_DOTS: readonly { id: QrDot; name: string }[] = [
  { id: "square", name: "مربّعات" },
  { id: "rounded", name: "ناعم" },
  { id: "dots", name: "نقاط" },
];

export const QR_EYES: readonly { id: QrEye; name: string }[] = [
  { id: "square", name: "مربّعة" },
  { id: "rounded", name: "مدوّرة" },
  { id: "circle", name: "دائرية" },
];

/** منطقة الهدوء التي تطلبها المواصفة (ISO/IEC 18004) — أربع وحدات. */
export const QUIET = 4;

/* ── المصفوفة ─────────────────────────────────────────────────────────── */

export interface QrMatrix {
  n: number;
  version: number;
  /** تصحيح الأخطاء: `H` مع الشعار (يستردّ ~٣٠٪)، و`M` بدونه (كودٌ أقلّ كثافة). */
  ecl: "M" | "H";
  dark(r: number, c: number): boolean;
  /**
   * وحدةٌ وظيفية (توقيت · محاذاة · صيغة · إصدار) لا بيانات. تبقى مربّعةً في
   * شكل «نقاط»: القارئ يقيس بها الشبكة، ونقاطٌ منفصلة على خطّ التوقيت تُضلّه.
   */
  fixed(r: number, c: number): boolean;
}

export function qrMatrix(text: string, opts: { logo?: boolean } = {}): QrMatrix {
  const ecl = opts.logo ? "H" : "M";
  const q = QRCode.create(text, { errorCorrectionLevel: ecl });
  const n = q.modules.size;
  const bits = q.modules;
  // `isReserved` في المكتبة وليست في أنواعها — الوحدات الوظيفية التي تحجزها قبل البيانات.
  const reserved = bits as unknown as { isReserved?: (r: number, c: number) => unknown };
  return {
    n,
    version: q.version,
    ecl,
    dark: (r, c) => r >= 0 && c >= 0 && r < n && c < n && !!bits.get(r, c),
    fixed: (r, c) => r >= 0 && c >= 0 && r < n && c < n && !!reserved.isReserved?.(r, c),
  };
}

/** هل الوحدة من إحدى عيون الكود الثلاث (٧×٧)؟ */
export function inEye(r: number, c: number, n: number): boolean {
  return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
}

/**
 * نافذة الشعار — مربّعٌ فرديّ الضلع في القلب بوحداتٍ كاملة.
 *
 * ٢٢٪ من الضلع ≈ ٥٪ من مساحة الكود، أي نحو عُشر الكلمات المرمّزة — ثلث ما
 * يستردّه `H`. وفرديٌّ كي يتوسّط تماماً (ضلع الكود فرديٌّ دائماً).
 */
export function logoHole(n: number): { start: number; k: number } {
  let k = Math.max(5, Math.round(n * 0.22));
  if (k % 2 === 0) k += 1;
  return { start: (n - k) / 2, k };
}

/* ── الأشكال (بوحدات الكود، الأصل ركن المصفوفة بلا هدوء) ─────────────── */

/** زوايا مستطيل: أعلى-يمين… بترتيب canvas: أعلى-يسار · أعلى-يمين · أسفل-يمين · أسفل-يسار. */
type Radii = [number, number, number, number];

export type QrShape =
  | {
      t: "rect";
      x: number;
      y: number;
      w: number;
      h: number;
      r?: Radii;
      /** جارٌ غامق يمينه/تحته — يمدّه راسم SVG شعرةً فلا يظهر خيطٌ بين وحدتين. */
      joinR?: boolean;
      joinB?: boolean;
    }
  | { t: "circle"; cx: number; cy: number; r: number }
  /** حلقة العين: شكلٌ خارجيّ ٧×٧ ناقص داخليّ ٥×٥. */
  | { t: "ring"; x: number; y: number; eye: QrEye };

/**
 * العين المدوّرة: ثلاثة أنصاف أقطار **مربوطة** لا مختارة بالعين.
 *
 * القارئ يتعرّف العين بنسبة ١:١:٣:١:١ على خطوطٍ تمرّ بمركزها — **والقطر منها**.
 * والتدوير يقصّ الأركان فيغيّر النسبة على القطر وحده. بـ(١٫٥ · ٠٫٦ · ٠٫٩) صارت
 * على القطر ١٫٠٥:١٫٥٣:٣٫٥ فكان القارئ يتيه عن العين وسط زخرفة بوستر أو ستوري
 * (e2e، ٢٠٢٦/١٢/٠٥). والحلّ: الحلقة = الفراغ ⇐ الخارجي ١٫٤×الداخلي والقلب
 * ٠٫٦×الداخلي، فيبقى القطر ١:١:٣ بالضبط (`qr-art.test.ts` يقيسه).
 * والخارجي ≤ ١٫٥ وإلا خرج مركز وحدة الركن من الشكل.
 */
const EYE_INNER_R = 1.0;
const EYE_OUTER_R = 1.4 * EYE_INNER_R;
const EYE_CORE_R = 0.6 * EYE_INNER_R;
const DOT_R = 0.45;

export function qrShapes(m: QrMatrix, art: QrArt = DEFAULT_ART, hole?: { start: number; k: number } | null): QrShape[] {
  const { n } = m;
  const inHole = (r: number, c: number) =>
    !!hole && r >= hole.start && r < hole.start + hole.k && c >= hole.start && c < hole.start + hole.k;
  const on = (r: number, c: number) => m.dark(r, c) && !inHole(r, c) && !inEye(r, c, n);

  const out: QrShape[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!on(r, c)) continue;
      if (art.dot === "dots" && !m.fixed(r, c)) {
        out.push({ t: "circle", cx: c + 0.5, cy: r + 0.5, r: DOT_R });
        continue;
      }
      const shape: QrShape = { t: "rect", x: c, y: r, w: 1, h: 1, joinR: on(r, c + 1), joinB: on(r + 1, c) };
      // ⚠️ الوحدات الوظيفية (التوقيت والمحاذاة) تبقى مربّعة هنا أيضاً، كما في
      // «نقاط»: وحدة التوقيت المنفردة تصير دائرةً كاملة، وعلى بوستر بدقّة ٦٠٠
      // كان القارئ يتيه عن الشبكة وسط الزخرفة (e2e، ٢٠٢٦/١٢/٠٥).
      if (art.dot === "rounded" && !m.fixed(r, c)) {
        const up = on(r - 1, c);
        const down = on(r + 1, c);
        const left = on(r, c - 1);
        const right = on(r, c + 1);
        const q = 0.5;
        const radii: Radii = [!up && !left ? q : 0, !up && !right ? q : 0, !down && !right ? q : 0, !down && !left ? q : 0];
        if (radii.some((x) => x > 0)) shape.r = radii;
      }
      out.push(shape);
    }
  }

  // العيون الثلاث — حلقةٌ وقلب.
  for (const [er, ec] of [[0, 0], [0, n - 7], [n - 7, 0]] as const) {
    if (art.eye === "square") {
      out.push({ t: "ring", x: ec, y: er, eye: "square" });
      out.push({ t: "rect", x: ec + 2, y: er + 2, w: 3, h: 3 });
    } else if (art.eye === "rounded") {
      out.push({ t: "ring", x: ec, y: er, eye: "rounded" });
      const k = EYE_CORE_R;
      out.push({ t: "rect", x: ec + 2, y: er + 2, w: 3, h: 3, r: [k, k, k, k] });
    } else {
      out.push({ t: "ring", x: ec, y: er, eye: "circle" });
      out.push({ t: "circle", cx: ec + 3.5, cy: er + 3.5, r: 1.5 });
    }
  }
  return out;
}

/**
 * هل النقطة (بوحدات الكود) داخل الشكل؟ — خالصة، يرسم بها الفحص صورةً بلا
 * متصفّح ثم يفكّها بقارئٍ حقيقي (`tests/qr-art.test.ts`).
 */
export function shapeContains(s: QrShape, x: number, y: number): boolean {
  if (s.t === "circle") return (x - s.cx) ** 2 + (y - s.cy) ** 2 <= s.r ** 2;
  if (s.t === "rect") return inRoundRect(x, y, s.x, s.y, s.w, s.h, s.r ?? [0, 0, 0, 0]);
  const { outer, inner } = ringGeometry(s.eye);
  const lx = x - s.x;
  const ly = y - s.y;
  if (s.eye === "circle") {
    const d = (lx - 3.5) ** 2 + (ly - 3.5) ** 2;
    return d <= 3.5 ** 2 && d > 2.5 ** 2;
  }
  return (
    inRoundRect(lx, ly, 0, 0, 7, 7, [outer, outer, outer, outer]) &&
    !inRoundRect(lx, ly, 1, 1, 5, 5, [inner, inner, inner, inner])
  );
}

function ringGeometry(eye: QrEye): { outer: number; inner: number } {
  return eye === "rounded" ? { outer: EYE_OUTER_R, inner: EYE_INNER_R } : { outer: 0, inner: 0 };
}

function inRoundRect(px: number, py: number, x: number, y: number, w: number, h: number, r: Radii): boolean {
  if (px < x || py < y || px > x + w || py > y + h) return false;
  // tl · tr · br · bl
  const corners: [number, number, number][] = [
    [x + r[0], y + r[0], r[0]],
    [x + w - r[1], y + r[1], r[1]],
    [x + w - r[2], y + h - r[2], r[2]],
    [x + r[3], y + h - r[3], r[3]],
  ];
  for (const [i, [cx, cy, rr]] of corners.entries()) {
    if (rr <= 0) continue;
    const beyondX = i === 0 || i === 3 ? px < cx : px > cx;
    const beyondY = i === 0 || i === 1 ? py < cy : py > cy;
    if (beyondX && beyondY && (px - cx) ** 2 + (py - cy) ** 2 > rr * rr) return false;
  }
  return true;
}

/* ── canvas ───────────────────────────────────────────────────────────── */

export interface PaintQrOptions {
  dark: string;
  /** أرضية الصندوق كلّه (والهدوء معه). `null` = شفّاف. */
  light?: string | null;
  art?: QrArt;
  /** صورة الشعار محمّلةً — تُحفر لها نافذة ويُرسم داخلها محفوظَ النسبة. */
  logo?: CanvasImageSource | null;
  /** وحدات الهدوء **داخل** الصندوق. الافتراض أربع (المواصفة). */
  margin?: number;
}

/**
 * يرسم الكود في الصندوق `[x, x+side]²`.
 *
 * ⚠️ **وحداتٌ متساوية بالبكسل**: الصندوق يُقرَّب إلى أعداد صحيحة، ثم تُختار
 * الوحدة عدداً صحيحاً (`floor(side/total)`) ويتوسّط الكود في ما بقي — فلا وحدة
 * أعرض من جارتها ولا حافّة رمادية. ويُسمح بالكسر في المعاينات الصغيرة وحدها
 * (أقلّ من بكسلين للوحدة)، وحتى هناك تُقرَّب كلّ حافّة إلى بكسل.
 */
export function paintQrArt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: number,
  m: QrMatrix,
  opts: PaintQrOptions
): void {
  const art = opts.art ?? DEFAULT_ART;
  const margin = opts.margin ?? QUIET;
  const total = m.n + margin * 2;
  const bx = Math.round(x);
  const by = Math.round(y);
  const bs = Math.round(side);

  const whole = Math.floor(bs / total);
  const unit = whole >= 2 ? whole : bs / total;
  const off = whole >= 2 ? Math.floor((bs - whole * total) / 2) : 0;
  const ox = bx + off + margin * unit;
  const oy = by + off + margin * unit;
  const X = (u: number) => Math.round(ox + u * unit);
  const Y = (u: number) => Math.round(oy + u * unit);

  ctx.save();
  if (opts.light) {
    ctx.fillStyle = opts.light;
    ctx.fillRect(bx, by, bs, bs);
  }
  const hole = opts.logo ? logoHole(m.n) : null;
  ctx.fillStyle = opts.dark;

  for (const s of qrShapes(m, art, hole)) {
    if (s.t === "rect") {
      const x0 = X(s.x);
      const y0 = Y(s.y);
      const w = X(s.x + s.w) - x0;
      const h = Y(s.y + s.h) - y0;
      if (!s.r) {
        ctx.fillRect(x0, y0, w, h);
      } else {
        ctx.beginPath();
        ctx.roundRect(x0, y0, w, h, s.r.map((r) => r * unit));
        ctx.fill();
      }
    } else if (s.t === "circle") {
      ctx.beginPath();
      ctx.arc(ox + s.cx * unit, oy + s.cy * unit, s.r * unit, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      if (s.eye === "circle") {
        const cx = ox + (s.x + 3.5) * unit;
        const cy = oy + (s.y + 3.5) * unit;
        ctx.arc(cx, cy, 3.5 * unit, 0, Math.PI * 2);
        ctx.arc(cx, cy, 2.5 * unit, 0, Math.PI * 2, true);
      } else {
        const { outer, inner } = ringGeometry(s.eye);
        const x0 = X(s.x);
        const y0 = Y(s.y);
        ctx.roundRect(x0, y0, X(s.x + 7) - x0, Y(s.y + 7) - y0, outer * unit);
        const x1 = X(s.x + 1);
        const y1 = Y(s.y + 1);
        ctx.roundRect(x1, y1, X(s.x + 6) - x1, Y(s.y + 6) - y1, inner * unit);
      }
      ctx.fill("evenodd");
    }
  }

  if (opts.logo && hole) {
    const p0 = hole.start + 0.25;
    const pk = hole.k - 0.5;
    ctx.fillStyle = opts.light || "#ffffff";
    ctx.beginPath();
    ctx.roundRect(ox + p0 * unit, oy + p0 * unit, pk * unit, pk * unit, unit);
    ctx.fill();
    const l0 = hole.start + 0.75;
    const lk = hole.k - 1.5;
    const box = { x: ox + l0 * unit, y: oy + l0 * unit, s: lk * unit };
    const { w, h } = naturalSize(opts.logo);
    const k = Math.min(box.s / w, box.s / h);
    const dw = w * k;
    const dh = h * k;
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.s, box.s, unit * 0.75);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(opts.logo, box.x + (box.s - dw) / 2, box.y + (box.s - dh) / 2, dw, dh);
  }
  ctx.restore();
}

function naturalSize(img: CanvasImageSource): { w: number; h: number } {
  const i = img as { naturalWidth?: number; naturalHeight?: number; width?: number | SVGAnimatedLength; height?: number | SVGAnimatedLength };
  const w = i.naturalWidth || (typeof i.width === "number" ? i.width : 1) || 1;
  const h = i.naturalHeight || (typeof i.height === "number" ? i.height : 1) || 1;
  return { w, h };
}

/**
 * مقاس PNG بوحداتٍ صحيحة: أقرب ما دون الهدف يقسمه عدد الوحدات (مع الهدوء).
 * «4K» يُطلب ٤٠٩٦ فيخرج مثلاً ٤٠٥٩ (٤١ وحدة × ٩٩ بكسل) — بلا بكسلٍ شاذّ.
 */
export function pngSide(m: QrMatrix, target: number, margin = QUIET): { side: number; unit: number } {
  const total = m.n + margin * 2;
  const unit = Math.max(1, Math.floor(target / total));
  return { side: unit * total, unit };
}

/* ── SVG ──────────────────────────────────────────────────────────────── */

const f = (v: number) => (Math.round(v * 1000) / 1000).toString();

function rectPath(x: number, y: number, w: number, h: number, r: Radii = [0, 0, 0, 0]): string {
  const [tl, tr, br, bl] = r;
  if (!tl && !tr && !br && !bl) return `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;
  return (
    `M${f(x + tl)} ${f(y)}` +
    `H${f(x + w - tr)}` + (tr ? `A${f(tr)} ${f(tr)} 0 0 1 ${f(x + w)} ${f(y + tr)}` : "") +
    `V${f(y + h - br)}` + (br ? `A${f(br)} ${f(br)} 0 0 1 ${f(x + w - br)} ${f(y + h)}` : "") +
    `H${f(x + bl)}` + (bl ? `A${f(bl)} ${f(bl)} 0 0 1 ${f(x)} ${f(y + h - bl)}` : "") +
    `V${f(y + tl)}` + (tl ? `A${f(tl)} ${f(tl)} 0 0 1 ${f(x + tl)} ${f(y)}` : "") +
    "z"
  );
}

function circlePath(cx: number, cy: number, r: number): string {
  return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0z`;
}

/** شعرة تمدّ المستطيل إلى جاره الغامق — بلاها يرسم بعض القرّاء خيطاً أبيض بين وحدتين. */
const SEAM = 0.02;

export interface QrSvgOptions {
  dark: string;
  light?: string | null;
  art?: QrArt;
  /** رابط بيانات الشعار (`data:`) — يُضمَّن في الملفّ فيبقى ملفّاً واحداً. */
  logoHref?: string | null;
  margin?: number;
  /** المقاس الاسمي بالبكسل (`width`/`height`) — المتّجه لا يتأثّر به. */
  px?: number;
}

/**
 * الكود ملفَّ SVG متّجهاً — يُكبَّر إلى لوحة شارع بلا بكسل واحد.
 * والشعار (إن وُجد) مضمَّنٌ فيه، لا ملفّاً جانبياً يضيع.
 */
export function qrSvg(m: QrMatrix, opts: QrSvgOptions): string {
  const art = opts.art ?? DEFAULT_ART;
  const margin = opts.margin ?? QUIET;
  const total = m.n + margin * 2;
  const hole = opts.logoHref ? logoHole(m.n) : null;
  const body: string[] = [];
  const eyes: string[] = [];
  for (const s of qrShapes(m, art, hole)) {
    if (s.t === "rect") {
      const w = s.w + (s.joinR && !s.r ? SEAM : 0);
      const h = s.h + (s.joinB && !s.r ? SEAM : 0);
      body.push(rectPath(s.x + margin, s.y + margin, w, h, s.r));
    } else if (s.t === "circle") {
      body.push(circlePath(s.cx + margin, s.cy + margin, s.r));
    } else {
      const x = s.x + margin;
      const y = s.y + margin;
      if (s.eye === "circle") {
        eyes.push(circlePath(x + 3.5, y + 3.5, 3.5) + circlePath(x + 3.5, y + 3.5, 2.5));
      } else {
        const { outer, inner } = ringGeometry(s.eye);
        eyes.push(rectPath(x, y, 7, 7, [outer, outer, outer, outer]) + rectPath(x + 1, y + 1, 5, 5, [inner, inner, inner, inner]));
      }
    }
  }
  const px = opts.px ?? 1024;
  const esc = (v: string) => v.replace(/[<>&"']/g, "");
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${px}" height="${px}" shape-rendering="geometricPrecision">`,
    opts.light ? `<rect width="${total}" height="${total}" fill="${esc(opts.light)}"/>` : "",
    `<path fill="${esc(opts.dark)}" d="${body.join("")}"/>`,
    `<path fill="${esc(opts.dark)}" fill-rule="evenodd" d="${eyes.join("")}"/>`,
  ];
  if (hole && opts.logoHref) {
    const p0 = hole.start + margin + 0.25;
    const pk = hole.k - 0.5;
    const l0 = hole.start + margin + 0.75;
    const lk = hole.k - 1.5;
    const href = opts.logoHref.startsWith("data:image/") ? opts.logoHref.replace(/"/g, "%22") : "";
    parts.push(
      `<rect x="${f(p0)}" y="${f(p0)}" width="${f(pk)}" height="${f(pk)}" rx="1" fill="${esc(opts.light || "#ffffff")}"/>`,
      href
        ? `<image x="${f(l0)}" y="${f(l0)}" width="${f(lk)}" height="${f(lk)}" preserveAspectRatio="xMidYMid meet" href="${href}"/>`
        : ""
    );
  }
  parts.push("</svg>");
  return parts.join("");
}

/**
 * يرسم الأشكال في مصفوفة بكسلات RGBA بلا canvas — بعيّنةٍ من مركز كلّ بكسل.
 * للفحص (يفكّها قارئٌ حقيقي في Node) ولا يُستعمل في الواجهة.
 */
export function rasterize(m: QrMatrix, art: QrArt, unit: number, withHole = false): { data: Uint8ClampedArray; side: number } {
  const total = m.n + QUIET * 2;
  const side = total * unit;
  const data = new Uint8ClampedArray(side * side * 4).fill(255);
  const shapes = qrShapes(m, art, withHole ? logoHole(m.n) : null);
  for (const s of shapes) {
    // صندوق الشكل بالبكسل — لا داعي لفحص الكود كلّه لكلّ شكل.
    const [x0, y0, x1, y1] =
      s.t === "circle" ? [s.cx - s.r, s.cy - s.r, s.cx + s.r, s.cy + s.r]
      : s.t === "rect" ? [s.x, s.y, s.x + s.w, s.y + s.h]
      : [s.x, s.y, s.x + 7, s.y + 7];
    for (let py = Math.floor((y0 + QUIET) * unit); py < Math.ceil((y1 + QUIET) * unit); py++) {
      for (let px = Math.floor((x0 + QUIET) * unit); px < Math.ceil((x1 + QUIET) * unit); px++) {
        if (shapeContains(s, (px + 0.5) / unit - QUIET, (py + 0.5) / unit - QUIET)) {
          const i = (py * side + px) * 4;
          data[i] = data[i + 1] = data[i + 2] = 0;
        }
      }
    }
  }
  return { data, side };
}
