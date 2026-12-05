/**
 * «كود QR» — الكود وحده، بشكله ولونه وشعاره، ملفّاً لأيّ استعمال: PNG حتى
 * 4K بوحداتٍ متساوية البكسل، وSVG متّجهٌ بالشعار مضمَّناً. وبطاقات الطاولات
 * دفعةً واحدة. الرسم كلّه من `lib/qrArt.ts` — الشاشة والملفّ من الأشكال نفسها.
 */
import { useEffect, useMemo, useState } from "react";
import { imageAsDataUrl, loadImage, qrDataUrl } from "@/lib/qr";
import { DEFAULT_ART, qrMatrix, type QrArt } from "@/lib/qrArt";
import { QR_CTAS, QR_FRAMES, framedSize, framedSvg, paintFramed, type QrFrame } from "@/lib/qrFrame";
import { downloadCanvas, downloadText } from "@/lib/download";
import { qrSafeColor } from "@/lib/themes";
import { Button, Card, ErrorNote, Field, Input, Switch, useToast } from "@/components/ui";
import { PreviewMenuButton } from "@/components/site";
import { QrArtPicker } from "@/components/QrArtPicker";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { useDashboard } from "./Dashboard";
import { PrintTabs } from "./Tabs";
import { Icon } from "@/lib/icons";
import { MENU_DOMAIN, menuUrl } from "@/lib/menuUrl";
import { printGate } from "@/lib/printKit";
import { PRINT_GATE_NOTE_ID, PrintGateNote } from "@/components/PrintGateNote";
import { GoogleMapsTip } from "@/components/GoogleMapsTip";

/**
 * مقاسات PNG. الرقم هدفٌ لا وعد: الضلع الفعلي أقرب مضاعفٍ لعدد الوحدات دونه
 * (`pngSide`)، فتخرج كلّ وحدة عدداً صحيحاً من البكسلات — صفر بكسلٍ رماديّ.
 */
const EXPORTS = [
  { px: 1024, name: "شاشة وسوشال", tag: "1K" },
  { px: 2048, name: "طباعة عادية", tag: "2K" },
  { px: 4096, name: "بنر ولوحة", tag: "4K" },
] as const;

/**
 * اسم المطعم نص حر يكتبه التاجر ويُدرَج في مستند طباعة جديد؛ بدون تهريب، اسم
 * يحتوي < أو " يفسد الصفحة (أو أسوأ). ضرر ذاتي فقط، لكن لا سبب لتركه.
 */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** رسمٌ صغير لكلّ إطار — يُرى الفرق قبل الضغط. */
function FrameGlyph({ frame }: { frame: QrFrame }) {
  return (
    <svg viewBox="0 0 20 24" width="16" height="19" aria-hidden="true" className="shrink-0">
      {frame === "band" && <rect x="1" y="1" width="18" height="22" rx="3" fill="currentColor" />}
      <rect x="3" y="3" width="14" height="14" rx="1.5" fill={frame === "band" ? "#fff" : "none"} stroke="currentColor" strokeWidth={frame === "band" ? 0 : 1.4} />
      <rect x="6" y="6" width="3" height="3" fill="currentColor" />
      <rect x="11" y="11" width="3" height="3" fill="currentColor" />
      {frame === "pill" && <rect x="4" y="19" width="12" height="4" rx="2" fill="currentColor" />}
    </svg>
  );
}

export default function Qr() {
  const { restaurant } = useDashboard();
  const toast = useToast();
  const [table, setTable] = useState("");
  const [preview, setPreview] = useState("");
  const [batchBusy, setBatchBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tablesCount, setTablesCount] = useState("10");
  const [withLogo, setWithLogo] = useState(true);
  const [art, setArt] = useState<QrArt>(DEFAULT_ART);
  const [target, setTarget] = useState<number>(2048);
  // الإطار بدعوة افتراضاً: كودٌ عارٍ على طاولة يُقرأ زينة لا دعوة.
  const [frame, setFrame] = useState<QrFrame>("band");
  const [cta, setCta] = useState<string>(QR_CTAS[0]);

  // slug قد يكون null نظرياً؛ توليد كود يشير إلى «/null» أسوأ من عدم توليده.
  const slug = restaurant.slug?.trim() || null;
  const url = useMemo(() => {
    if (!slug) return null;
    const t = table.trim();
    return menuUrl(slug, t ? `?table=${encodeURIComponent(t)}` : "");
  }, [slug, table]);

  useEffect(() => {
    document.title = "كود QR — كلاود منيو";
  }, []);

  // الكود يُرى ويُجرَّب على الشاشة، ولا يُنزَّل ولا يُطبع قبل النطاق — الشرط
  // نفسه في عدّة الطباعة (أمن ٢٠٢٦/١١/٠٩، البند ٧؛ قرار المالك).
  const gate = printGate(MENU_DOMAIN, url);
  const locked = !gate.ready;
  const lockedProps = locked ? { disabled: true, "aria-describedby": PRINT_GATE_NOTE_ID } : {};

  const logo = withLogo ? (restaurant.logo_image?.trim() || null) : null;

  /**
   * لون الكود من لون علامة التاجر — بعد أن يمرّ بحارس التباين.
   *
   * ⚠️ `qrSafeColor` ليست تجميلاً: الماسح يقرأ التباين لا اللون، وذهبيٌّ فاتح
   * يُنتج كوداً أنيقاً **لا يُمسح** — يكتشفه التاجر بعد أن يطبع خمسين بطاقة.
   * فاللون يُغمَّق حتى يبلغ ٧:١، وإن استحال سقط إلى الغامق الافتراضي.
   */
  const [brandQr, setBrandQr] = useState(true);
  const dark = brandQr && restaurant.cover_color ? qrSafeColor(restaurant.cover_color) : "#141210";

  /** لوحةٌ بالكود وإطاره — المعاينة والملفّ من الدالّة نفسها، والمقاس وحده يختلف. */
  async function renderFramed(px: number): Promise<HTMLCanvasElement> {
    let img: HTMLImageElement | null = null;
    if (logo) img = await loadImage(logo, true).catch(() => null);
    const m = qrMatrix(url!, { logo: !!img });
    const { unit, w, h } = framedSize(m.n, frame, px);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    await paintFramed(ctx, m, unit, { dark, light: "#ffffff", art, logo: img, frame, cta });
    return canvas;
  }

  // المعاينة بالمحرّك نفسه وبهدوء المواصفة كاملاً — كما سيُنزَّل.
  useEffect(() => {
    if (!url) return setPreview("");
    let active = true;
    renderFramed(720)
      .then((c) => active && setPreview(c.toDataURL("image/png")))
      .catch(() => {
        // شعارٌ من نطاقٍ يمنع القراءة يلوّث اللوحة — فالمعاينة بلا شعار لا فارغة.
        qrDataUrl(url, null, 720, { dark, light: "#ffffff" }, { art, margin: 4 })
          .then((d) => active && setPreview(d))
          .catch(() => active && setPreview(""));
      });
    return () => {
      active = false;
    };
  }, [url, logo, dark, art.dot, art.eye, frame, cta]);

  const spec = useMemo(() => {
    if (!url) return null;
    const m = qrMatrix(url, { logo: !!logo });
    return framedSize(m.n, frame, target);
  }, [url, logo, target, frame]);

  const fileBase = `qr-${slug}${table ? `-table-${table}` : ""}`;

  async function downloadPng() {
    if (locked || !url) return;
    setBusy(true);
    try {
      const canvas = await renderFramed(target);
      await downloadCanvas(canvas, `${fileBase}-${canvas.width}x${canvas.height}.png`);
      // نزّل كوداً ⇒ نيّة وضعه على طاولة. أقرب إشارة عندنا إلى «سيُستعمَل فعلاً».
      track("qr_downloaded");
    } catch {
      toast("تعذّر التوليد. حاول مجدداً.", "err");
    } finally {
      setBusy(false);
    }
  }

  async function downloadSvg() {
    if (locked || !url) return;
    setBusy(true);
    try {
      // الشعار مضمَّنٌ في الملفّ (`data:`) — ملفٌّ واحد يُرسل للمطبعة كما هو.
      const logoHref = logo ? await imageAsDataUrl(logo) : null;
      const m = qrMatrix(url, { logo: !!logoHref });
      downloadText(framedSvg(m, { dark, light: "#ffffff", art, logoHref, frame, cta }), "image/svg+xml", `${fileBase}.svg`);
      track("qr_downloaded");
    } catch {
      toast("تعذّر التوليد.", "err");
    } finally {
      setBusy(false);
    }
  }

  /** يولّد كود كل طاولة في صفحة طباعة واحدة (اطبعها وقصّها). */
  async function printBatch() {
    if (locked) return;
    if (!url) return;
    const n = Math.min(Math.max(parseInt(tablesCount) || 0, 1), 100);
    setBatchBusy(true);
    try {
      const name = escapeHtml(restaurant.name);
      const ink = escapeHtml(dark);
      const cards = await Promise.all(
        [...Array(n)].map(async (_, i) => {
          const t = i + 1;
          // ٦٠٠ بكسل لـ٤٦مم ≈ ٣٣٠ DPI — بشكل الكود ولونه المختارين هنا.
          const d = await qrDataUrl(menuUrl(slug, `?table=${t}`)!, logo, 600, { dark, light: "#ffffff" }, { art, margin: 2 });
          return `<div class="card">
  <p class="brand">${name}</p>
  <img src="${d}" alt="">
  <p class="cta">امسح الكود لعرض المنيو</p>
  <p class="table">طاولة <b>${t}</b></p>
</div>`;
        })
      );
      const w = window.open("", "_blank");
      if (!w) throw new Error("popup blocked");
      /* بطاقة طاولة تُوضع أمام الزبون لا شبكةُ أكواد عارية: الاسم فوق ليعرف
         أنه في المكان الصحيح، وجملة تقول له ماذا يفعل (كثير من الزبائن لا
         يعرفون أن الكاميرا وحدها تكفي)، ورقم الطاولة أسفل ليقرأه الموظف.
         عمودان لا ثلاثة: البطاقة تُقصّ وتُوقَف على الطاولة فتحتاج حجماً. */
      w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>بطاقات الطاولات — ${name}</title>
<style>
  @page{margin:10mm}
  body{font-family:Tahoma,Arial,sans-serif;margin:0;display:grid;grid-template-columns:repeat(2,1fr);gap:8mm}
  .card{border:1.5px dashed #b9b2a4;border-radius:18px;padding:8mm 6mm;text-align:center;
        break-inside:avoid;display:flex;flex-direction:column;align-items:center;gap:3mm}
  .brand{font-size:17px;font-weight:900;margin:0;color:${ink};letter-spacing:.2px}
  .card img{width:100%;max-width:46mm;display:block}
  .cta{font-size:12px;margin:0;color:#5b5347}
  .table{font-size:13px;margin:0;color:#141210;border-top:1px solid #e6e1d8;padding-top:2.5mm;width:100%}
  .table b{font-size:20px;font-weight:900;color:${ink}}
  @media print{.card{border-color:#ddd}}
</style></head><body>${cards.join("")}</body></html>`);
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 400);
    } catch {
      toast("تعذّر فتح صفحة الطباعة — اسمح بالنوافذ المنبثقة.", "err");
    } finally {
      setBatchBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black text-ink">أكواد QR</h1>
          <p className="mt-1 text-sm text-dim">كود منيوك بشكلك ولونك وشعارك — ملفّ حادّ حتى 4K، أو بطاقة لكل طاولة.</p>
        </div>
        {/* عاين قبل الطباعة لا بعدها — الطباعة خطوة لا رجعة فيها عملياً. */}
        <PreviewMenuButton slug={slug} label="عاين قبل الطباعة" />
      </div>

      <PrintTabs />
      <PrintGateNote gate={gate} />

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="flex flex-col gap-4">
            <h2 className="font-display text-base font-extrabold text-ink">١. الرابط</h2>
            <Field label="رقم الطاولة (اختياري)" hint="يفتح المنيو مع تحديد رقم الطاولة تلقائياً">
              <Input
                value={table}
                onChange={(e) => setTable(e.target.value.replace(/\D/g, "").slice(0, 3))}
                inputMode="numeric"
                placeholder="مثال: 5"
              />
            </Field>
            <Field label="الرابط">
              <Input
                value={url ?? ""}
                readOnly
                dir="ltr"
                placeholder="اضبط رابط المنيو من الإعدادات أولاً"
                onFocus={(e) => e.currentTarget.select()}
              />
            </Field>
            {!slug && (
              <ErrorNote>منيوك بلا رابط بعد — اضبطه من صفحة الإعدادات ليصبح توليد كود QR ممكناً.</ErrorNote>
            )}
          </Card>

          <Card className="flex flex-col gap-4">
            <h2 className="font-display text-base font-extrabold text-ink">٢. الشكل</h2>
            <QrArtPicker value={art} onChange={setArt} />
          </Card>

          <Card className="flex flex-col gap-4">
            <div>
              <h2 className="font-display text-base font-extrabold text-ink">٣. الإطار والدعوة</h2>
              <p className="mt-1 text-xs leading-relaxed text-faint">
                جملة قصيرة ملاصقة للكود تقول للزبون ماذا يفعل — الإطار خارج هامش الكود دائماً فلا يمسّ قراءته.
              </p>
            </div>
            <div role="radiogroup" aria-label="شكل الإطار" className="grid grid-cols-3 gap-2">
              {QR_FRAMES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={frame === f.id}
                  onClick={() => setFrame(f.id)}
                  className={cn(
                    "flex min-h-11 items-center justify-center gap-2 rounded-xl border px-2 py-2 text-sm font-bold transition-colors",
                    frame === f.id ? "border-gold bg-gold/10 text-ink" : "border-line text-dim hover:border-line-gold"
                  )}
                >
                  <FrameGlyph frame={f.id} />
                  {f.name}
                </button>
              ))}
            </div>
            {frame !== "none" && (
              <div role="radiogroup" aria-label="جملة الدعوة" className="flex flex-wrap gap-2">
                {QR_CTAS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={cta === c}
                    onClick={() => setCta(c)}
                    dir={/[a-z]/i.test(c) ? "ltr" : "rtl"}
                    className={cn(
                      "min-h-11 rounded-full border px-4 text-sm font-bold transition-colors",
                      cta === c ? "border-gold bg-gold text-on-gold" : "border-line text-dim hover:border-line-gold"
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </Card>

          {(restaurant.logo_image?.trim() || restaurant.cover_color) && (
            <Card className="flex flex-col gap-3">
              <h2 className="font-display text-base font-extrabold text-ink">٤. الهوية</h2>
              {restaurant.logo_image?.trim() && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel2 px-4 py-3">
                  <div>
                    <p className="inline-flex items-center gap-2 text-sm font-bold text-ink">
                      <Icon name="tag" size={17} className="shrink-0 text-gold" /> شعارك داخل الكود
                    </p>
                    <p className="text-xs text-faint">يميّز كودك ويطمئن الزبون أنه كود مطعمك.</p>
                  </div>
                  <Switch checked={withLogo} onChange={setWithLogo} label="الشعار في الكود" />
                </div>
              )}
              {/* لون الكود — يظهر فقط لمن اختار لون علامة، فلا خيار بلا أثر. */}
              {restaurant.cover_color && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-line p-3.5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-bold text-ink">
                      <span
                        aria-hidden="true"
                        className="inline-block h-3.5 w-3.5 rounded-full ring-1 ring-line"
                        style={{ background: qrSafeColor(restaurant.cover_color) }}
                      />
                      كودك بلون علامتك
                    </p>
                    <p className="text-xs leading-relaxed text-faint">
                      نُغمّق اللون تلقائياً إن لزم — الماسح يقرأ التباين لا اللون، وكودٌ فاتح يبدو أنيقاً ولا يُمسح.
                    </p>
                  </div>
                  <Switch checked={brandQr} onChange={setBrandQr} label="لون العلامة في الكود" />
                </div>
              )}
            </Card>
          )}
        </div>

        {/* المعاينة والتنزيل — ثابتةٌ بجانب الخيارات على الشاشة العريضة. */}
        <div className="min-w-0">
          <div className="flex flex-col gap-4 lg:sticky lg:top-4">
            <Card className="flex flex-col items-center gap-3 bg-white p-6">
              {preview ? (
                <img src={preview} alt="QR" className="h-auto max-h-96 w-full max-w-72 object-contain" />
              ) : (
                <p className="py-20 text-sm text-faint">جارٍ التوليد…</p>
              )}
            </Card>

            <Card className="flex flex-col gap-3">
              <p className="text-xs font-bold text-dim">مقاس الصورة</p>
              <div role="radiogroup" aria-label="مقاس الصورة" className="grid grid-cols-3 gap-2">
                {EXPORTS.map((e) => (
                  <button
                    key={e.px}
                    type="button"
                    role="radio"
                    aria-checked={target === e.px}
                    onClick={() => setTarget(e.px)}
                    className={cn(
                      "flex min-h-11 flex-col items-center rounded-xl border px-2 py-2 transition-colors",
                      target === e.px ? "border-gold bg-gold/10" : "border-line hover:border-line-gold"
                    )}
                  >
                    <span className="text-sm font-black text-ink" dir="ltr">{e.tag}</span>
                    <span className="text-[11px] text-faint">{e.name}</span>
                  </button>
                ))}
              </div>
              {spec && (
                <p className="text-[11px] leading-relaxed text-faint">
                  <span dir="ltr">{spec.w}×{spec.h} px</span> — كل مربّع{" "}
                  <span dir="ltr">{spec.unit}×{spec.unit}</span> بكسل بالضبط، بلا تنعيم ولا حوافّ رمادية.
                </p>
              )}
              <div className="flex gap-2">
                <Button className="flex-1" busy={busy} busyText="…" {...lockedProps} onClick={downloadPng}>
                  <Icon name="download" size={15} /> PNG
                </Button>
                <Button variant="outline" className="flex-1" {...lockedProps} disabled={locked || busy} onClick={downloadSvg}>
                  <Icon name="download" size={15} /> SVG
                </Button>
              </div>
              <p className="text-[11px] leading-relaxed text-faint">
                <b className="text-dim">SVG</b> متّجه بلا بكسل أصلاً — يُكبَّر للوحة شارع، والشعار داخله. أرسله للمطبعة.
                {frame !== "none" && " (جملة الدعوة فيه بخطّ جهاز المطبعة — وPNG بخطّنا نفسه.)"}
              </p>
            </Card>
          </div>
        </div>
      </div>

      {/* الرابط العام لا رابط الطاولة المعروض فوق — `slug` لا `url`. */}
      <GoogleMapsTip slug={slug} />

      <Card className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <Field
          label="بطاقة لكل طاولة دفعة واحدة"
          hint="صفحة طباعة جاهزة بالشكل واللون المختارين — اطبعها وقصّها"
          className="flex-1"
        >
          <Input
            value={tablesCount}
            onChange={(e) => setTablesCount(e.target.value.replace(/\D/g, "").slice(0, 3))}
            inputMode="numeric"
            placeholder="عدد الطاولات"
            className="max-w-40"
          />
        </Field>
        <Button busy={batchBusy} busyText="جارٍ التجهيز…" onClick={printBatch} disabled={batchBusy || locked} aria-describedby={locked ? PRINT_GATE_NOTE_ID : undefined}>
          طباعة الكل
        </Button>
      </Card>
    </div>
  );
}
