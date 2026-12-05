/**
 * أدوات الحركة على صفحة الهبوط.
 *
 * ═══ لماذا `IntersectionObserver` لا مستمع تمرير ═══
 *
 * مستمع `scroll` يعمل عشرات المرات في الثانية على الخيط الرئيسي ويقيس مواضع
 * العناصر (`getBoundingClientRect` يجبر إعادة تخطيط)، فيتقطّع التمرير على
 * الأجهزة الضعيفة — وهي أغلب من يفتح صفحتنا. المراقب يعمل خارج الخيط الرئيسي
 * ولا يوقظنا إلا عند تغيّر فعلي.
 *
 * ═══ حارس تقليل الحركة ═══
 *
 * `global.css` يوقف حركات CSS عبر `prefers-reduced-motion`، لكنه **لا يوقف
 * حركة تُحسب في JS** (العدّادات). فتُفحص هنا صراحةً: من يطلب تقليل
 * الحركة يراها ساكنة كاملةً لا نصف ساكنة.
 */
import { useEffect, useRef, useState } from "react";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * يكشف العنصر عند دخوله الشاشة — مرة واحدة ثم يتوقّف عن مراقبته.
 *
 * `once` مقصود: عنصر يختفي ويعود كلما مرّ عليه التمرير يشتّت لا يُبهر، ويجعل
 * القراءة عودةً للخلف مزعجة.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(margin = "-10%") {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (prefersReducedMotion()) return setShown(true);
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return setShown(true);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: `0px 0px ${margin} 0px` }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);

  return { ref, shown };
}
