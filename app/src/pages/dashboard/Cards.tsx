/**
 * «صمّم بنفسك» — استوديو الستاندات والملصقات: الشكل × النمط × التخطيط × شكل
 * الكود، بهوية المطعم بدل أن يصمّمها التاجر. (كان اسمه «بطاقات الكاشير» —
 * يخلطه التاجر ببطاقة الولاء، ولم يكن للكاشير وحده.)
 *
 * المشكلة التي يحلّها: صفحة الأكواد تعطي التاجر كوداً عارياً، ثم عليه أن يفتح
 * Canva أو يذهب لمصمّم ليضعه في ستاند يليق بمطعمه. كثيرون لا يقطعون تلك الخطوة
 * فيبقى الكود على ورقة A4 بيضاء على الطاولة — وهذا يضرّ صورة المطعم وصورتنا معاً.
 *
 * ⚠️ لا شيء يُخزَّن: البطاقة تُشتق كلياً من بيانات المطعم القائمة (الاسم،
 * الشعار، لون العلامة، طابع المنيو). فتغيير الشعار ينعكس على البطاقة فوراً بلا
 * إعادة توليد — ولا عمود جديد ولا ترحيل.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Card, ErrorNote, Field, Input, useToast } from "@/components/ui";
import { PreviewMenuButton } from "@/components/site";
import {
  BLEED_MM,
  CARD_SIZES,
  CARD_STYLES,
  cardFileName,
  defaultLayout,
  isRound,
  layoutsFor,
  mmToPx,
  renderCard,
  sizeOf,
  type CardInput,
  type CardLayoutId,
  type CardSizeId,
  type CardStyleId,
} from "@/lib/cards";
import { splitThemeId } from "@/lib/themes";
import { DEFAULT_ART, type QrArt } from "@/lib/qrArt";
import { downloadCanvas } from "@/lib/download";
import { QrArtPicker } from "@/components/QrArtPicker";
import { printGate, sheetHtml } from "@/lib/printKit";
import { getMyMenus } from "@/lib/data";
import { cn } from "@/lib/utils";
import { useDashboard, FeatureGate } from "./Dashboard";
import { PrintTabs } from "./Tabs";
import { Icon } from "@/lib/icons";
import { MENU_DOMAIN, menuUrl } from "@/lib/menuUrl";
import { PRINT_GATE_NOTE_ID, PrintGateNote } from "@/components/PrintGateNote";

/**
 * ⚠️ **الجدار في مكوّن غلاف لا داخل المكوّن نفسه.**
 *
 * لو كان الشرط داخل `CardsInner` لوجب أن يسبق خطّافاته — أو لَقُفزت خطّافات
 * بين رسمة وأخرى، وهو ما يحرسه `hook-order.test.ts`. والغلاف يجعل الأمر
 * طبيعياً: إمّا يُركَّب الابن بخطّافاته كاملةً، أو لا يُركَّب أصلاً.
 */
export default function Cards() {
  return (
    <FeatureGate
      feature="cards"
      title="استوديو البطاقات يُفتح بالاشتراك"
      desc="بطاقات كاشير بهوية مطعمك جاهزة للطباعة بدقّة 300 DPI — بلا مصمّم وبلا Canva. فعّل اشتراكك لتصمّمها."
    >
      <CardsInner />
    </FeatureGate>
  );
}

function CardsInner() {
  const { restaurant } = useDashboard();
  const toast = useToast();
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<CardSizeId>("counter");
  const [style, setStyle] = useState<CardStyleId>("dark");
  const [layout, setLayout] = useState<CardLayoutId>(() => defaultLayout("counter"));
  const [table, setTable] = useState("");
  const [promo, setPromo] = useState("");
  const [headline, setHeadline] = useState("");
  const [useBrand, setUseBrand] = useState(false);
  const [bleed, setBleed] = useState(false);
  /** ٦٠٠ DPI: ضعف الكثافة — لمطبعة أوفست أو ستاندٍ يُرى من قرب. */
  const [hiRes, setHiRes] = useState(false);
  const [art, setArt] = useState<QrArt>(DEFAULT_ART);
  const [busy, setBusy] = useState(false);
  const [drawing, setDrawing] = useState(true);
  /** طابع منيو التاجر — لنمط «ألوان منيوك». */
  const [themeId, setThemeId] = useState<string | null>(null);

  const slug = restaurant.slug?.trim() || null;
  // ⚠️ **الأخطر**: هذا الرابط يدخل كود QR يُصدَّر ٣٠٠ DPI ويُطبع على طاولات.
  // `location.origin` كان يعني «أياً كان النطاق الذي فُتحت منه اللوحة».
  const url = menuUrl(slug);
  // البطاقة تُعايَن، ولا تُنزَّل ولا تُطبع قبل النطاق — الشرط نفسه في عدّة
  // الطباعة وأكواد QR (أمن ٢٠٢٦/١١/٠٩، البند ٧؛ قرار المالك).
  const gate = printGate(MENU_DOMAIN, url);
  const locked = !gate.ready;

  useEffect(() => {
    document.title = "صمّم بنفسك — كلاود منيو";
    // الطابع يعيش في `menus.theme` لا في المطعم، فنقرأ أول قائمة تحمل طابعاً.
    getMyMenus(restaurant.id)
      .then((ms) => setThemeId(splitThemeId(ms.find((m) => m.theme)?.theme ?? null).base))
      .catch(() => setThemeId(null));
  }, [restaurant.id]);

  /**
   * تبديل القياس قد يُبطل التخطيط المختار (الشريط السفلي لا يليق بالستاند
   * المثلث مثلاً). الضبط هنا لا في `onClick`: التخطيط قد يصير غير مسموح من أي
   * مسار يغيّر القياس، وحارسٌ واحد أضمن من تذكّره في كل مكان.
   */
  const allowed = layoutsFor(size);
  const activeLayout = allowed.some((l) => l.id === layout) ? layout : defaultLayout(size);

  const input: CardInput | null = url
    ? {
        size,
        style,
        layout: activeLayout,
        useBrand,
        bleed,
        name: restaurant.name,
        logo: restaurant.logo_image?.trim() || null,
        emoji: restaurant.logo?.trim() || null,
        themeId,
        brandHex: restaurant.cover_color,
        url,
        table: table.trim() || null,
        promo: promo.trim() || null,
        headline: headline.trim() || undefined,
        qrArt: art,
      }
    : null;

  /** المعاينة والملف يُرسمان بنفس الدالة — معاينة بمنطق آخر تكذب على التاجر. */
  const draw = useCallback(async () => {
    const canvas = previewRef.current;
    if (!canvas || !input) return;
    setDrawing(true);
    try {
      // عامل تصغير يبقي المعاينة حادّة على الشاشة بلا رسم 1181×1772 لكل تغيير.
      await renderCard(canvas, input, 0.34);
    } finally {
      setDrawing(false);
    }
  }, [
    input?.size, input?.style, input?.layout, input?.useBrand, input?.bleed,
    input?.name, input?.logo, input?.emoji,
    input?.themeId, input?.brandHex, input?.url, input?.table, input?.promo,
    input?.headline, art.dot, art.eye,
  ]);

  useEffect(() => {
    void draw();
  }, [draw]);

  async function downloadPng() {
    if (!input || locked) return;
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      // بدقة الطباعة الكاملة — والعامل ٢ يعطي ٦٠٠ DPI بالدالّة نفسها (المعاينة
      // عاملٌ أصغر منها؛ كلّ القياسات نِسبٌ من الضلع فلا يتغيّر التخطيط).
      await renderCard(canvas, input, hiRes ? 2 : 1);
      const name = cardFileName(slug, size, style, activeLayout).replace(/\.png$/, hiRes ? "-600dpi.png" : ".png");
      await downloadCanvas(canvas, name);
      toast(`نُزّلت البطاقة بدقة ${hiRes ? 600 : 300} DPI ✓`);
    } catch {
      toast("تعذّر التوليد. حاول مجدداً.", "err");
    } finally {
      setBusy(false);
    }
  }

  /** ورقة A4 جاهزة للقصّ — لمن يطبع بنفسه بدل الذهاب لمطبعة. */
  async function printSheet() {
    if (!input || locked) return;
    setBusy(true);
    try {
      const meta = sizeOf(size);
      const canvas = document.createElement("canvas");
      // بلا حدود قصّ هنا مهما اختار التاجر: الـbleed للمطبعة التي تقصّ بسكّين،
      // وطابعة المكتب لا تقصّ — فتُطبع ٣مم زائدة على كل جهة وتضيع المحاذاة.
      await renderCard(canvas, { ...input, bleed: false });
      const png = canvas.toDataURL("image/png");
      const w = window.open("", "_blank");
      if (!w) throw new Error("popup");
      // الصفحة نفسها لعدّة الطباعة — `sheetHtml` مصدرٌ واحد لقياس الورقة.
      w.document.write(sheetHtml(png, meta.mm, meta.perSheet, "بطاقات للطباعة", isRound(size)));
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 500);
    } catch {
      toast("تعذّر فتح صفحة الطباعة — اسمح بالنوافذ المنبثقة.", "err");
    } finally {
      setBusy(false);
    }
  }

  const meta = sizeOf(size);
  const dpi = hiRes ? 600 : 300;
  const printPx = `${mmToPx(meta.mm[0], dpi)}×${mmToPx(meta.mm[1], dpi)}`;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black text-ink">صمّم بنفسك</h1>
          <p className="mt-1 text-sm text-dim">
            ستاند أو ملصق أو بوستر بهوية مطعمك — اختر الشكل والنمط وشكل الكود، ونزّله جاهزاً للمطبعة.
          </p>
        </div>
        <PreviewMenuButton slug={slug} label="عاين منيوك" />
      </div>

      <PrintTabs />
      {/* تحت التبويبات كما في «كود QR» — لا داخل عمود المعاينة الثابت، حيث
          كان يدفع زرّي التنزيل والطباعة خارج الشاشة. */}
      {slug && <PrintGateNote gate={gate} />}

      {!slug ? (
        <div className="mt-6">
          <ErrorNote>
            منيوك بلا رابط بعد — اضبطه من صفحة الإعدادات لتتمكّن من توليد بطاقتك.
          </ErrorNote>
        </div>
      ) : (
        <div className="mt-6 lg:grid lg:grid-cols-[1fr_340px] lg:gap-5">
          {/* المعاينة — **أولاً في الترتيب** وثابتةٌ أعلى الشاشة على الجوال: كانت
              في آخر الصفحة، فيغيّر التاجر الشكل والنمط ولا يرى أثرهما إلا بالتمرير
              إلى القاع. وعلى الحاسوب عمودٌ ثابت بجانب الخيارات كما كانت. */}
          <div className="sticky top-14 z-20 -mx-4 mb-5 bg-page/95 px-4 pb-3 pt-2 backdrop-blur-lg sm:-mx-6 sm:px-6 lg:top-4 lg:z-auto lg:order-2 lg:mx-0 lg:mb-0 lg:self-start lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            <div>
              <Card className="flex items-center gap-3 lg:flex-col lg:gap-4">
                <div className="relative shrink-0">
                  <canvas
                    ref={previewRef}
                    className={cn(
                      "max-h-[22vh] w-auto max-w-[45vw] shadow-2xl transition-opacity lg:max-h-[56vh] lg:max-w-full",
                      isRound(size) ? "rounded-full" : "rounded-xl",
                      drawing && "opacity-60"
                    )}
                    aria-label="معاينة البطاقة"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2 lg:w-full lg:flex-none">
                  <Button
                    busy={busy}
                    busyText="جارٍ التجهيز…"
                    onClick={downloadPng}
                    disabled={busy || locked}
                    aria-describedby={locked ? PRINT_GATE_NOTE_ID : undefined}
                    className="w-full py-3"
                  >
                    ⬇️ نزّل البطاقة
                  </Button>
                  <Button
                    variant="outline"
                    onClick={printSheet}
                    disabled={busy || locked}
                    aria-describedby={locked ? PRINT_GATE_NOTE_ID : undefined}
                    className="w-full"
                  >
                    <Icon name="printer" size={15} /> اطبع ورقة ({meta.perSheet} في A4)
                  </Button>
                </div>

                {/* المطبعة تسأل عن الدقة، فنكتبها بدل أن يخمّنها التاجر. */}
                <p className="hidden text-center text-xs leading-relaxed text-faint lg:block">
                  ملف PNG بدقة <b className="text-dim">{dpi} DPI</b> (<span dir="ltr">{printPx}</span> بكسل) —
                  يقبله أي مطبعة. اطلب طباعته على ورق مقوّى أو ستاند أكريليك.
                </p>
              </Card>
            </div>
          </div>

          {/* عناصر التحكّم */}
          <div className="flex min-w-0 flex-col gap-5 lg:order-1">
            <Card className="flex flex-col gap-3">
              <h2 className="font-display text-base font-extrabold text-ink">١. الشكل</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {CARD_SIZES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSize(s.id)}
                    aria-pressed={size === s.id}
                    className={cn(
                      "rounded-xl border px-3.5 py-3 text-start transition-colors",
                      size === s.id
                        ? "border-gold bg-gold/10"
                        : "border-line hover:border-line-gold"
                    )}
                  >
                    <span className="block text-sm font-bold text-ink">{s.name}</span>
                    <span className="mt-0.5 block text-xs text-faint">{s.desc}</span>
                    <span className="mt-1 block text-[11px] text-faint" dir="ltr">
                      {s.mm[0]}×{s.mm[1]} mm
                    </span>
                  </button>
                ))}
              </div>
            </Card>

            <Card className="flex flex-col gap-3">
              <h2 className="font-display text-base font-extrabold text-ink">٢. النمط</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {CARD_STYLES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStyle(s.id)}
                    aria-pressed={style === s.id}
                    className={cn(
                      "rounded-xl border px-3.5 py-3 text-start transition-colors",
                      style === s.id
                        ? "border-gold bg-gold/10"
                        : "border-line hover:border-line-gold"
                    )}
                  >
                    <span className="block text-sm font-bold text-ink">{s.name}</span>
                    <span className="mt-0.5 block text-xs text-faint">{s.desc}</span>
                  </button>
                ))}
              </div>
              {/* لون العلامة لم يعد يدهس الأنماط الثابتة — صار اختياراً صريحاً. */}
              {style !== "brand" && style !== "mono" && restaurant.cover_color && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line p-3">
                  <input
                    type="checkbox"
                    checked={useBrand}
                    onChange={(e) => setUseBrand(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--c-gold)]"
                  />
                  <span>
                    <span className="flex items-center gap-2 text-sm font-bold text-ink">
                      استخدم لون علامتي
                      <span
                        className="inline-block h-3.5 w-3.5 rounded-full border border-line"
                        style={{ background: restaurant.cover_color }}
                      />
                    </span>
                    <span className="mt-0.5 block text-xs text-faint">
                      يستبدل لون النمط بلون علامتك. اتركه مطفأً لتحصل على النمط كما صُمّم.
                    </span>
                  </span>
                </label>
              )}
              {!restaurant.logo_image?.trim() && (
                <p className="inline-flex items-center gap-2 text-xs text-faint">
          <Icon name="sparkle" size={17} className="shrink-0 text-gold" />{" "}
          ارفع شعار مطعمك من الإعدادات ليظهر على البطاقة وداخل الكود.
                </p>
              )}
            </Card>

            <Card className="flex flex-col gap-3">
              <div>
                <h2 className="font-display text-base font-extrabold text-ink">٣. التخطيط</h2>
                <p className="mt-0.5 text-xs text-faint">
                  ترتيب العناصر على البطاقة — يتغيّر بتغيّر الشكل.
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {allowed.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLayout(l.id)}
                    aria-pressed={activeLayout === l.id}
                    className={cn(
                      "rounded-xl border px-3.5 py-3 text-start transition-colors",
                      activeLayout === l.id
                        ? "border-gold bg-gold/10"
                        : "border-line hover:border-line-gold"
                    )}
                  >
                    <span className="block text-sm font-bold text-ink">{l.name}</span>
                    <span className="mt-0.5 block text-xs text-faint">{l.desc}</span>
                  </button>
                ))}
              </div>
              {size === "tent" && (
                <p className="rounded-xl bg-panel2 p-3 text-xs leading-relaxed text-dim">
                  🪧 <b className="text-ink">كيف تُطوى:</b> اطبعها على وجه واحد، ثم اثنِها من
                  الخطّ المتقطّع في المنتصف فتقف على الطاولة بوجهين — كلاهما معتدل، ويُقرأ
                  من الجهتين.
                </p>
              )}
            </Card>

            <Card className="flex flex-col gap-3">
              <div>
                <h2 className="font-display text-base font-extrabold text-ink">٤. شكل الكود</h2>
                <p className="mt-0.5 text-xs text-faint">يُرسم بمقاسه النهائي مباشرةً — حادٌّ في الطباعة مهما كبر.</p>
              </div>
              <QrArtPicker value={art} onChange={setArt} />
            </Card>

            <Card className="grid gap-4 sm:grid-cols-2">
              <h2 className="font-display text-base font-extrabold text-ink sm:col-span-2">
                ٥. لمسات اختيارية
              </h2>
              <Field label="رقم الطاولة" hint="يفتح المنيو على هذه الطاولة">
                <Input
                  value={table}
                  onChange={(e) => setTable(e.target.value.replace(/\D/g, "").slice(0, 3))}
                  inputMode="numeric"
                  placeholder="مثال: 5"
                />
              </Field>
              <Field label="سطر الدعوة" hint="يظهر فوق الكود">
                <Input
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value.slice(0, 34))}
                  placeholder="امسح وتصفّح المنيو"
                />
              </Field>
              <Field label="عرض ترويجي" hint="اتركه فارغاً إن لم يكن لديك عرض" className="sm:col-span-2">
                <Input
                  value={promo}
                  onChange={(e) => setPromo(e.target.value.slice(0, 40))}
                  placeholder="قهوتك الثانية مجاناً ☕"
                />
              </Field>
            </Card>
            {/* خيارات الملفّ في عمود الخيارات لا تحت المعاينة: العمود الثابت كان
                يطول عن الشاشة فيختفي زرّ التنزيل أسفله (رصده e2e — «خارج الشاشة»). */}
            <Card className="flex flex-col gap-3">
              <h2 className="font-display text-base font-extrabold text-ink">٦. الملفّ</h2>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line p-3">
                <input
                  type="checkbox"
                  checked={bleed}
                  onChange={(e) => setBleed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--c-gold)]"
                />
                <span>
                  <span className="block text-sm font-bold text-ink">
                    حدود قصّ للمطبعة ({BLEED_MM}mm)
                  </span>
                  <span className="mt-0.5 block text-xs text-faint">
                    تمدّ الخلفية خارج حدّ القصّ وتضع علاماته. فعّلها إن أرسلتها لمطبعة —
                    بدونها قد يظهر خطّ أبيض على الحافة عند أي انحراف في السكّين.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line p-3">
                <input
                  type="checkbox"
                  checked={hiRes}
                  onChange={(e) => setHiRes(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--c-gold)]"
                />
                <span>
                  <span className="block text-sm font-bold text-ink">دقّة فائقة (600 DPI)</span>
                  <span className="mt-0.5 block text-xs text-faint">
                    ضعف الكثافة — للستاند الكبير والبوستر ومطبعة الأوفست. الملفّ أكبر بأربع مرّات.
                  </span>
                </span>
              </label>
              <p className="text-xs leading-relaxed text-faint lg:hidden">
                ملف PNG بدقة <b className="text-dim">{dpi} DPI</b> (<span dir="ltr">{printPx}</span> بكسل) — يقبله أي مطبعة.
              </p>
            </Card>
          </div>

        </div>
      )}
    </div>
  );
}
