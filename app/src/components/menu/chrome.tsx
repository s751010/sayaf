/**
 * قِطَع صفحة المنيو الصغيرة — رقاقة، لوح منسدل، عنوان قسم، وثوابت الخطّ.
 *
 * ═══ لماذا مستقلّة عن `MenuPage.tsx` ═══
 *
 * ليست تقسيماً بالعدّ: هذه القطع **بلا حالة ولا شبكة**، تأخذ خصائصها وتعيد
 * عرضاً. وبقاؤها داخل صفحة من ألفي سطر كان يخلطها بمنطق التحميل والتتبّع
 * والسلّة، فيصعب أن يرى القارئ أيّها يمسّ البيانات وأيّها لا يمسّها.
 *
 * كلّها تُلوَّن بمتغيّرات `--m-*` (ثيم القائمة) لا بألوان اللوحة.
 */
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { type CardReserve } from "@/components/menu/DishCard";
import type { DishLayout } from "@/lib/themes";
import { useDialog } from "@/lib/useDialog";
import { Icon } from "@/lib/icons";
import type { Dish } from "@/lib/types";
import { LANG_INFO, type MenuLang } from "@/lib/menuLang";
import { dishDesc } from "@/lib/menuText";

export const mFont: CSSProperties = { fontFamily: "var(--m-font)" };

/**
 * خطّ اسم الطبق — خطّ القراءة، إلا أن يطلب الطابع غيره بـ`--m-name-font`
 * (المجلّة تكتب أسماء أطباقها بالأميري كعناوين مقالاتها). متغيّرٌ لا صنف:
 * الاسم يحمل خطّه في `style`، والمضمَّن يغلب أي قاعدة.
 */
export const nameFont: CSSProperties = { fontFamily: "var(--m-name-font, var(--m-font))" };

// خطّ العناوين (`--m-display`) انتقل مع عناوين الأقسام إلى `SectionHeading.tsx`.


export function Chip({ children, onClick, href }: { children: ReactNode; onClick?: () => void; href?: string }) {
  const cls =
    "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold transition-transform hover:scale-[1.03]";
  const style = {
    borderColor: "var(--m-border)",
    background: "var(--m-surface)",
    color: "var(--m-text)",
  };
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls} style={style}>
      {children}
    </a>
  ) : (
    <button onClick={onClick} className={cls} style={style}>
      {children}
    </button>
  );
}

/**
 * مبدّل اللغة — **في زاوية الترويسة العليا** لا بين شرائح الاسم.
 *
 * كان شريحةً وسط الحالة والتقييم والموقع، فيُقرأ معلومةً عن المطعم لا أداةً
 * للزبون. والزاوية حيث يبحث عنه الزبون في كل تطبيق. وأرضيّته شبه معتمة مع
 * ضبابٍ خلفه: يجلس فوق غلافٍ بلون العلامة أو صورةٍ أو طوبٍ ويبقى مقروءاً.
 *
 * ‏٤٤px للمس لا للشكل: كلّ زرٍّ عرضه ٤٤ وارتفاعه المرئي ٣٦، و`m-hit` يمدّ ما
 * يُلمس فوقه وتحته (`menu-skins.css`). ولا `overflow-hidden` على الإطار — كان
 * سيقصّ ذلك الامتداد؛ فالزرّان يستديران عند طرفيهما بأنفسهما بدلاً منه.
 */
/** الاسم القصير على زرّ اللغة — حرفان أو كلمة قصيرة بلغتها. */
const SHORT: Record<MenuLang, string> = {
  ar: "ع", en: "EN", ur: "اردو", hi: "हिं", bn: "বাং", tl: "FIL", id: "ID", tr: "TR", fr: "FR", zh: "中文",
};

/**
 * مبدّل لغة المنيو.
 *
 * لغتان: زرّان متجاوران كما كان («ع | EN»). أكثر: زرٌّ واحد بلغة الزبون الحالية
 * يفتح قائمة — كلّ لغةٍ مكتوبةٌ **بلغتها** (اردو · हिन्दी · বাংলা): من لا يقرأ
 * العربية ولا الإنجليزية يجد اسم لغته كما يعرفه.
 */
export function LangToggle({
  langs,
  lang,
  onChange,
}: {
  langs: readonly MenuLang[];
  lang: MenuLang;
  onChange: (l: MenuLang) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = {
    background: "color-mix(in srgb, var(--m-bg) 86%, transparent)",
    boxShadow: "0 0 0 1px var(--m-border), 0 8px 18px -10px rgba(0,0,0,.45)",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
  } as const;

  if (langs.length <= 2) {
    return (
      <div role="group" aria-label="اللغة / Language" className="m-lang inline-flex h-9 rounded-full text-[13px] font-bold" style={box}>
        {langs.map((l) => (
          <button
            key={l}
            onClick={() => onChange(l)}
            aria-pressed={lang === l}
            aria-label={LANG_INFO[l].native}
            className="m-hit min-w-11 px-3 transition-colors first:rounded-s-full last:rounded-e-full"
            style={lang === l ? { background: "var(--m-accent)", color: "var(--m-on-accent)" } : { color: "var(--m-text)" }}
          >
            {SHORT[l]}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="m-lang relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`اللغة / Language: ${LANG_INFO[lang].native}`}
        className="m-hit inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold"
        style={{ ...box, color: "var(--m-text)" }}
      >
        <span aria-hidden="true">🌐</span>
        {SHORT[lang]}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <ul
            role="listbox"
            aria-label="اللغة / Language"
            className="absolute end-0 top-11 z-50 max-h-[70vh] min-w-44 overflow-y-auto rounded-2xl p-1.5"
            // سطحٌ معتم كلوح `MenuSheet` (`--m-bg-2`): `--m-surface` شفّافٌ في
            // طوابع كثيرة فيظهر الشعار من تحت القائمة.
            style={{ backgroundColor: "var(--m-bg-2, var(--m-bg))", boxShadow: "0 0 0 1px var(--m-border), 0 18px 40px -18px rgba(0,0,0,.55)" }}
          >
            {langs.map((l) => (
              <li key={l}>
                <button
                  role="option"
                  aria-selected={lang === l}
                  dir={LANG_INFO[l].dir}
                  lang={l}
                  onClick={() => {
                    onChange(l);
                    setOpen(false);
                  }}
                  className="m-hit flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-sm font-bold"
                  style={lang === l ? { background: "var(--m-accent)", color: "var(--m-on-accent)" } : { color: "var(--m-text)" }}
                >
                  {LANG_INFO[l].native}
                  {lang === l && <span aria-hidden="true">✓</span>}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/**
 * لوح منسدل بثيم المنيو (`--m-*`).
 * `ui.tsx`'s Modal مربوط بألوان اللوحة لا بثيم المنيو، فنحتاج نسخة مستقلة —
 * لكن منطق Escape وقفل التمرير وحبس التركيز موحّد هنا بدل تكراره في كل لوح.
 *
 * التركيز يدخل اللوح ويُحبس فيه ويعود إلى الزرّ الذي فتحه (`lib/focusTrap.ts`):
 * كان «Tab» يتجوّل خلف الغطاء، وقارئ الشاشة يقرأ المنيو المحجوب لا اللوح.
 */
export function MenuSheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  // التركيز و«Esc» والتمرير و«رجوع» الجهاز — نسخة واحدة للنوافذ كلّها.
  useDialog(sheetRef, onClose, { backButton: true });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={sheetRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="m-sheet anim-fade-up max-h-[88dvh] w-full max-w-lg overflow-y-auto border p-5 outline-none"
        style={{
          // ‏`backgroundColor` لا `background`: الاختصار المضمَّن يُعيد
          // `background-image` إلى لا شيء فيغلب خامة الطابع (كرافت المحمصة).
          // والحدّ من حبر الطابع لا من لون العلامة (`--m-line`، menu-skins.css).
          backgroundColor: "var(--m-bg-2)",
          borderColor: "var(--m-line, var(--m-border))",
          borderRadius: "calc(var(--m-radius) * 1.4)",
        }}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          {/* بخطّ عناوين الطابع — عنوان النافذة صوت المنيو لا خطّ القراءة. */}
          <h3 className="m-o-title text-lg font-black" style={{ color: "var(--m-text)" }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-11 w-11 items-center justify-center rounded-full"
            style={{ color: "var(--m-muted)", background: "var(--m-surface)" }}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}


/* ── عنوان القسم حسب الطابع ───────────────────────────────────────── */
/** التباعد يأتي من `RHYTHM` لا من هنا — سلّم واحد لكل الصفحة. */
/**
 * ما يُحجز مكانه في كل بطاقات القسم — يُحسب مرة للقسم لا لكل بطاقة.
 *
 * البطاقات في الصف الواحد تتساوى تلقائياً، لكن **الصفوف تختلف**: صف أطباقه بلا
 * وصف يقصر عن صف أطباقه بوصف سطرين، فتقع الأسعار على خطوط مختلفة وتُقرأ الشبكة
 * مهزوزة. الحجز على مستوى القسم يوحّد الارتفاع دون أن يفرض فراغاً على قسم لا
 * وصف فيه أصلاً.
 */
export function sectionReserve(dishes: Dish[], en: boolean): CardReserve {
  return {
    desc: dishes.some((d) =>
      dishDesc(d, en)?.trim()
    ),
    meta: dishes.some((d) => d.calories != null || !!d.allergens?.length),
  };
}

export const LAYOUT_CLASS: Record<DishLayout, string> = {
  grid: "m-dishes grid grid-cols-2 sm:grid-cols-3",
  list: "m-dishes m-list flex flex-col",
  showcase: "m-dishes grid grid-cols-1 sm:grid-cols-2",
  // العرض والتمرير والتمركز كلّها في `menu-skins.css` (`.m-deck`).
  deck: "m-dishes m-deck",
};
