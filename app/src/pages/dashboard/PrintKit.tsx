/**
 * «جاهز بطابعك» (عدّة الطباعة) — ستاند الطاولة · ملصقات مربّعة ودائرية · بطاقة الكاونتر.
 *
 * أربع قطع جاهزة تلبس طابع المنيو كاملاً (ألوانه محلولةَ التباين، وخطّ عرضه،
 * وزخرفته، وحافّته المطبوعة) فوق محرّك الاستوديو نفسه (`renderCard`) — فما
 * يُعايَن هو ما يُطبع (§١٧). المنطق الخالص في `lib/printKit.ts`.
 *
 * ⚠️ **لا طباعة قبل النطاق** (قرار المالك ٢٠٢٦/١٠/٢٥): تُبنى القطع وتُعايَن
 * الآن، وزرّا التنزيل والطباعة مطفآن حتى يصير مضيف المنيو نطاقاً نهائياً
 * (`printGate`). الكود المطبوع لا يُحدَّث.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, ErrorNote, useToast } from "@/components/ui";
import { PreviewMenuButton } from "@/components/site";
import { isRound, mmToPx, renderCard, sizeOf, type CardInput } from "@/lib/cards";
import { DEFAULT_ART, type QrArt } from "@/lib/qrArt";
import { downloadCanvas } from "@/lib/download";
import { QrArtPicker } from "@/components/QrArtPicker";
import { KIT_PIECES, kitFileName, printGate, sheetHtml, type KitPiece } from "@/lib/printKit";
import { getTheme } from "@/lib/themes";
import { SEASONS, getSeason, type SeasonId } from "@/lib/seasons";
import { getMyMenus } from "@/lib/data";
import { MENU_DOMAIN, menuUrl } from "@/lib/menuUrl";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { useDashboard, FeatureGate } from "./Dashboard";
import { PrintTabs } from "./Tabs";
import { PRINT_GATE_NOTE_ID, PrintGateNote } from "@/components/PrintGateNote";

/** الجدار في غلاف — كما في `Cards.tsx` (`hook-order.test.ts`). */
export default function PrintKit() {
  return (
    <FeatureGate
      feature="cards"
      title="الطباعة الجاهزة تُفتح بالاشتراك"
      desc="ستاند الطاولة وملصقات QR مربّعة ودائرية وبطاقة الكاونتر وبوستر A4 وستوري بطابع منيوك — جاهزة حتى 600 DPI. فعّل اشتراكك لتجهّزها."
    >
      <PrintKitInner />
    </FeatureGate>
  );
}

function PrintKitInner() {
  const { restaurant } = useDashboard();
  /**
   * طابع المنيو **كاملاً** بلونه (`طابع:#لون`) لا أساسه وحده: المنيو يلبس لون
   * العلامة من هنا، فالقطعة تلبسه من هنا أيضاً. `undefined` = يُحمَّل بعد.
   */
  const [theme, setTheme] = useState<string | null | undefined>(undefined);
  const [bleed, setBleed] = useState(false);
  const [hiRes, setHiRes] = useState(false);
  const [art, setArt] = useState<QrArt>(DEFAULT_ART);
  // المناسبة افتراضاً من زينة المنيو نفسها — ما اختاره التاجر للمنيو يلبسه الورق.
  const [season, setSeason] = useState<SeasonId | null>(getSeason(restaurant.season)?.id ?? null);

  const slug = restaurant.slug?.trim() || null;
  // ⚠️ رابط الكود من مصدره وحده — `location.origin` مضيف اللوحة لا المنيو.
  const url = menuUrl(slug);
  const gate = printGate(MENU_DOMAIN, url);

  useEffect(() => {
    document.title = "جاهز بطابعك — كلاود منيو";
    getMyMenus(restaurant.id)
      .then((ms) => setTheme(ms.find((m) => m.theme)?.theme ?? null))
      .catch(() => setTheme(null));
  }, [restaurant.id]);

  const themeName = theme === undefined ? null : getTheme(theme).name;

  const base = useMemo<Omit<CardInput, "size" | "layout"> | null>(
    () =>
      url && theme !== undefined
        ? {
            style: "brand",
            kit: true,
            name: restaurant.name,
            logo: restaurant.logo_image?.trim() || null,
            emoji: restaurant.logo?.trim() || null,
            themeId: theme,
            brandHex: null,
            url,
            qrArt: art,
            // تهنئة المناسبة مكان الدعوة العامّة — والكود والاسم كما هما.
            headline: season ? `${getSeason(season)!.greeting} · امسح المنيو` : undefined,
          }
        : null,
    [url, theme, restaurant.name, restaurant.logo_image, restaurant.logo, art, season]
  );

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-black text-ink">جاهز بطابعك</h1>
          <p className="mt-1 text-sm text-dim">
            ستاند الطاولة وملصقات QR والكاونتر وبوستر وستوري — بطابع منيوك
            {themeName ? <> «{themeName}»</> : null} وشعارك، بلا مصمّم.
          </p>
        </div>
        <PreviewMenuButton slug={slug} label="عاين منيوك" />
      </div>

      <PrintTabs />

      {!slug ? (
        <div className="mt-6">
          <ErrorNote>منيوك بلا رابط بعد — اضبطه من صفحة الإعدادات لتتمكّن من تجهيز العدّة.</ErrorNote>
        </div>
      ) : (
        <>
          <PrintGateNote gate={gate} />

          <Card className="mt-5 grid gap-5 md:grid-cols-[1fr_auto]">
            <div className="min-w-0">
              <h2 className="mb-2 font-display text-base font-extrabold text-ink">شكل الكود في كل القطع</h2>
              <QrArtPicker value={art} onChange={setArt} />
            </div>
            <div className="flex flex-col gap-3 md:w-72">
              <Toggle
                checked={hiRes}
                onChange={setHiRes}
                title="دقّة فائقة (600 DPI)"
                hint="ضعف الكثافة — للستاند الكبير ومطبعة الأوفست. الملفّ أكبر بأربع مرّات."
              />
              <Toggle
                checked={bleed}
                onChange={setBleed}
                title="حدود قصّ للمطبعة (3mm)"
                hint="للملفّ الذي ترسله لمطبعة تقصّ بسكّين. ورقة «اطبع» على طابعة المكتب بلا حدود دائماً."
              />
            </div>
            <div className="md:col-span-2">
              <p className="mb-1.5 text-xs font-bold text-dim">المناسبة</p>
              <div role="radiogroup" aria-label="المناسبة" className="flex flex-wrap gap-2">
                {[{ id: null, name: "بلا مناسبة" }, ...SEASONS.map((s) => ({ id: s.id, name: s.name }))].map((s) => (
                  <button
                    key={s.id ?? "none"}
                    type="button"
                    role="radio"
                    aria-checked={season === s.id}
                    onClick={() => setSeason(s.id)}
                    className={cn(
                      "min-h-11 rounded-full border px-4 text-sm font-bold transition-colors",
                      season === s.id ? "border-gold bg-gold text-on-gold" : "border-line text-dim hover:border-line-gold"
                    )}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-faint">تهنئة المناسبة تحلّ محلّ جملة الدعوة على كل القطع — والكود كما هو.</p>
            </div>
          </Card>

          <div className="mt-5 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {KIT_PIECES.map((piece) => (
              <PieceCard key={piece.id} piece={piece} base={base} bleed={bleed} hiRes={hiRes} ready={gate.ready} slug={slug} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function PieceCard({
  piece,
  base,
  bleed,
  hiRes,
  ready,
  slug,
}: {
  piece: KitPiece;
  base: Omit<CardInput, "size" | "layout"> | null;
  bleed: boolean;
  hiRes: boolean;
  ready: boolean;
  slug: string;
}) {
  const toast = useToast();
  const ref = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(true);
  const [busy, setBusy] = useState(false);
  const meta = sizeOf(piece.size);
  const input: CardInput | null = base ? { ...base, size: piece.size, layout: piece.layout } : null;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !input) return;
    let live = true;
    setDrawing(true);
    // نفس الدالّة بعامل تصغير — المعاينة لا تكذب على التاجر (§١٧).
    renderCard(canvas, input, 0.3)
      .catch(() => undefined)
      .finally(() => live && setDrawing(false));
    return () => {
      live = false;
    };
    // `input` يُبنى كلّ رسمة؛ ما يغيّر الرسم هو `base` (ومعه شكل الكود) والقطعة.
  }, [base, piece.id]);

  async function full(withBleed: boolean, scale = 1): Promise<HTMLCanvasElement> {
    const canvas = document.createElement("canvas");
    await renderCard(canvas, { ...input!, bleed: withBleed }, scale);
    return canvas;
  }

  async function download() {
    if (!input || !ready) return;
    setBusy(true);
    try {
      // العامل ٢ = ٦٠٠ DPI بالدالّة نفسها — كلّ القياسات نِسبٌ من الضلع.
      // الستوري ملفٌّ للشاشة: بلا حدود قصّ، وبمقاسه ١٠٨٠×١٩٢٠ لا ضعفه.
      const canvas = piece.screen ? await full(false, 1) : await full(bleed, hiRes ? 2 : 1);
      await downloadCanvas(
        canvas,
        kitFileName(slug, piece.id, bleed && !piece.screen).replace(/\.png$/, hiRes && !piece.screen ? "-600dpi.png" : ".png")
      );
    } catch {
      toast("تعذّر التوليد. حاول مجدداً.", "err");
    } finally {
      setBusy(false);
    }
  }

  async function print() {
    if (!input || !ready) return;
    setBusy(true);
    try {
      // طابعة المكتب لا تقصّ بسكّين — فلا حدود قصّ هنا (§١٧ النقطة ٩).
      const png = (await full(false)).toDataURL("image/png");
      const w = window.open("", "_blank");
      if (!w) throw new Error("popup");
      w.document.write(sheetHtml(png, meta.mm, piece.sheet ? meta.perSheet : 1, piece.name, isRound(piece.size)));
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 500);
    } catch {
      toast("تعذّر فتح صفحة الطباعة — اسمح بالنوافذ المنبثقة.", "err");
    } finally {
      setBusy(false);
    }
  }

  const sheetNote = piece.screen
    ? "للنشر لا للطباعة"
    : piece.sheet
      ? `${meta.perSheet} في ورقة A4`
      : piece.size === "tent-a5"
        ? "يُطوى من المنتصف"
        : piece.size === "a4"
          ? "ورقة A4 كاملة"
          : "واحدة في A4";
  const dpi = hiRes && !piece.screen ? 600 : 300;

  return (
    <section data-kit-piece={piece.id} aria-label={piece.name}>
    <Card className="flex h-full flex-col gap-3">
      <div>
        <h2 className="font-display text-base font-extrabold text-ink">{piece.name}</h2>
        <p className="mt-0.5 text-xs text-faint">{piece.desc}</p>
        <p className="mt-1 text-[11px] text-faint">
          <span dir="ltr">
            {piece.screen
              ? `${mmToPx(meta.mm[0])}×${mmToPx(meta.mm[1])} px`
              : `${meta.mm[0]}×${meta.mm[1]} mm · ${mmToPx(meta.mm[0], dpi)}×${mmToPx(meta.mm[1], dpi)} px · ${dpi} DPI`}
          </span>{" "}
          · {sheetNote}
        </p>
      </div>

      <div className="relative flex justify-center rounded-xl bg-panel2 p-3">
        <canvas
          ref={ref}
          aria-label={`معاينة ${piece.name}`}
          className={cn(
            "h-auto max-h-[52vh] w-auto max-w-full shadow-xl transition-opacity",
            // الدائري شفّافُ الأركان: ظلٌّ مربّع خلفه يفضح صندوقاً لا يُطبع.
            isRound(piece.size) ? "rounded-full" : "rounded-md",
            drawing && "opacity-60"
          )}
        />
        {!ready && (
          <span className="pointer-events-none absolute end-4 top-4 rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-page">
            معاينة
          </span>
        )}
      </div>

      <div className="flex gap-2">
        <Button
          className="flex-1"
          onClick={download}
          disabled={!ready || busy || !input}
          aria-describedby={ready ? undefined : PRINT_GATE_NOTE_ID}
        >
          <Icon name="download" size={15} /> نزّل PNG
        </Button>
        {!piece.screen && (
          <Button
            variant="outline"
            className="flex-1"
            onClick={print}
            disabled={!ready || busy || !input}
            aria-describedby={ready ? undefined : PRINT_GATE_NOTE_ID}
          >
            <Icon name="printer" size={15} /> اطبع
          </Button>
        )}
      </div>
    </Card>
    </section>
  );
}

function Toggle({
  checked,
  onChange,
  title,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  hint: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line p-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-[var(--c-gold)]"
      />
      <span>
        <span className="block text-sm font-bold text-ink">{title}</span>
        <span className="mt-0.5 block text-xs text-faint">{hint}</span>
      </span>
    </label>
  );
}
