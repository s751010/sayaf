/**
 * تنزيل ملفّ من المتصفّح — مصدرٌ واحد لصفحات الطباعة.
 *
 * عبر `Blob` لا `toDataURL`: صورة 4K أو ستاندٌ بدقّة ٦٠٠ ملفٌّ بعشرات الميغابايت،
 * ونصٌّ base64 بحجمه يثقل الذاكرة ويُبطئ النقر. والرابط يُحرَّر بعد مهلة — بدونها
 * يبقى الملفّ في الذاكرة حتى يُغلق التبويب.
 */
function save(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 15_000);
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error("toBlob"));
      save(blob, filename);
      resolve();
    }, "image/png");
  });
}

export function downloadText(text: string, type: string, filename: string): void {
  save(new Blob([text], { type }), filename);
}
