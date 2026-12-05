/**
 * أكواد QR صوراً — فوق محرّك الرسم الواحد (`lib/qrArt.ts`).
 *
 * كانت هذه الدوال داخل `pages/dashboard/Qr.tsx`، فلمّا احتاجها الاستوديو صار
 * أمامنا نسخُها أو نقلُها. نُقلت: كودان يُولَّدان بمنطقين مختلفين يعنيان أن
 * البطاقة قد تحمل كوداً لا يُقرأ بينما الصفحة تعرض واحداً يُقرأ.
 */
import { paintQrArt, qrMatrix, type QrArt } from "./qrArt";

export function loadImage(src: string, cors = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // بدون `crossOrigin` تُلوَّث اللوحة فيرمي `toDataURL` خطأ أمني — وSupabase
    // Storage يرسل ترويسات CORS فيمرّ الطلب.
    if (cors) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = src;
  });
}

/**
 * كود QR صورةً (`data:` PNG) بالمقاس المطلوب **بالضبط** — فوق محرّك `qrArt`.
 *
 * الشعار يُحفر له مكانٌ بوحداتٍ كاملة ويرتفع التصحيح إلى `H` **حين يُحمَّل
 * الشعار فعلاً** — رفعه دائماً يزيد كثافة الوحدات بلا سبب فيصعب مسحه من بعيد.
 * وأي فشل (شعار لا يُحمَّل، أو CORS يلوّث اللوحة) **يعود بالكود بلا شعار**:
 * كود بلا شعار خير من زرّ تنزيل لا يعمل.
 *
 * `margin`: وحدات الهدوء داخل الصورة — ٤ للكود المستقلّ (المواصفة)، و٢ حين
 * يجلس على لوحٍ أبيض يكمل الباقي (المنيو المطبوع).
 */
export async function qrDataUrl(
  url: string,
  logo: string | null,
  size = 640,
  colors: { dark?: string; light?: string } = {},
  opts: { art?: QrArt; margin?: number } = {}
): Promise<string> {
  const dark = colors.dark ?? "#141210";
  const light = colors.light ?? "#ffffff";
  let img: HTMLImageElement | null = null;
  if (logo) {
    try {
      img = await loadImage(logo, true);
    } catch {
      img = null;
    }
  }
  const draw = (withLogo: HTMLImageElement | null) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    const m = qrMatrix(url, { logo: !!withLogo });
    paintQrArt(ctx, 0, 0, size, m, { dark, light, art: opts.art, logo: withLogo, margin: opts.margin ?? 2 });
    return canvas.toDataURL("image/png");
  };
  try {
    return draw(img);
  } catch {
    return draw(null);
  }
}

/**
 * الشعار رابطَ بيانات (`data:` PNG) — ليُضمَّن في ملفّ SVG فيبقى ملفّاً واحداً.
 * عبر canvas لا `fetch`: الصورة تمرّ بسياسة `img-src` التي يمرّ بها الشعار في
 * كل مكان. ويُصغَّر إلى ٥١٢ — الشعار في قلب الكود لا يحتاج أكثر.
 */
export async function imageAsDataUrl(src: string): Promise<string | null> {
  try {
    const img = await loadImage(src, true);
    const k = Math.min(1, 512 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * k));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * k));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}
