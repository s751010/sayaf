/**
 * مُنتقي شكل الكود — الجسم (مربّعات · ناعم · نقاط) والعيون (مربّعة · مدوّرة ·
 * دائرية). كلّ خيارٍ يُرسم **بالمحرّك نفسه** (`qrSvg`) على كودٍ صغير ثابت، فما
 * يراه التاجر في الزرّ هو ما يُطبع — لا أيقونةٌ تقريبية.
 *
 * مشتركٌ بين «كود QR» و«صمّم بنفسك» و«جاهز بطابعك».
 */
import { useMemo } from "react";
import { QR_DOTS, QR_EYES, qrMatrix, qrSvg, type QrArt } from "@/lib/qrArt";
import { cn } from "@/lib/utils";

/** كودٌ قصير يكفي لإظهار الشكل — لا يُمسح ولا يُطبع. */
const SAMPLE = "https://cloudmenu.sa/m";

/**
 * **مكبَّراً على ركنٍ واحد** (العين وما يجاورها): الكود كاملاً في ٤٤ بكسل
 * يجعل الأشكال التسعة متشابهة — المربّع والنقطة يتطابقان بهذا الصغر.
 */
function swatch(art: QrArt): string {
  const svg = qrSvg(qrMatrix(SAMPLE), { dark: "#141210", light: "#ffffff", art, margin: 1, px: 72 }).replace(
    /viewBox="[^"]+"/,
    'viewBox="0.4 0.4 12.2 12.2"'
  );
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function QrArtPicker({
  value,
  onChange,
  className,
}: {
  value: QrArt;
  onChange: (next: QrArt) => void;
  className?: string;
}) {
  // تسعة رسوم صغيرة تُبنى مرّةً لكلّ تبديل — رخيصة، لكن لا داعي لإعادتها مع كلّ رسمة.
  const dots = useMemo(() => QR_DOTS.map((d) => ({ ...d, src: swatch({ dot: d.id, eye: value.eye }) })), [value.eye]);
  const eyes = useMemo(() => QR_EYES.map((e) => ({ ...e, src: swatch({ dot: value.dot, eye: e.id }) })), [value.dot]);

  const row = (
    label: string,
    items: { id: string; name: string; src: string }[],
    current: string,
    pick: (id: string) => void
  ) => (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-xs font-bold text-dim">{label}</p>
      <div className="grid grid-cols-3 gap-2">
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            aria-pressed={current === it.id}
            onClick={() => pick(it.id)}
            className={cn(
              "flex min-h-11 flex-col items-center gap-1.5 rounded-xl border p-2 transition-colors",
              current === it.id ? "border-gold bg-gold/10" : "border-line hover:border-line-gold"
            )}
          >
            <img src={it.src} alt="" width={44} height={44} className="h-11 w-11 rounded-md ring-1 ring-line" />
            <span className="text-xs font-bold text-ink">{it.name}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {row("شكل المربّعات", dots, value.dot, (id) => onChange({ ...value, dot: id as QrArt["dot"] }))}
      {row("شكل الزوايا", eyes, value.eye, (id) => onChange({ ...value, eye: id as QrArt["eye"] }))}
      <p className="text-[11px] leading-relaxed text-faint">
        كل الأشكال مفحوصة بقارئ QR حقيقي، بشعار وبدونه. المربّعات أوضح من بعيد، والنقاط ألطف على الطاولة.
      </p>
    </div>
  );
}
