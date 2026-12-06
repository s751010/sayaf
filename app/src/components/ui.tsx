/** مكوّنات الواجهة الأساسية — نظام تصميم واحد لكل التطبيق. */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ImgHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";
import { useDialog } from "@/lib/useDialog";
import { K, getItem, setItem } from "@/lib/storage";
import { Icon, type IconName } from "@/lib/icons";

/* ── زر ────────────────────────────────────────────────────────────── */
type ButtonVariant = "gold" | "outline" | "ghost" | "danger";
/**
 * محور المقاس — صريح لا بتجاوزات `className` متفرّقة.
 *
 * كان الأساس `py-2.5 text-sm` ⇒ **٤٠px**، دون حدّ ٤٤×٤٤ الذي تفرضه إرشادات
 * اللمس، وكانت المواضع الكثيفة تُصغّره بـ`px-3 py-1.5 text-xs` ⇒ **٢٨px**.
 * فصار المقاس محوراً معلناً: `md` هو ٤٤ ولا يُخترق، و`sm` هو ٣٦ — فوق حدّ
 * WCAG 2.2 AA (٢٤px) — ولا يُستعمل إلا في أسطح داخلية كثيفة (لوحة المؤسّس)
 * لا يمسّها زبون واقف بجواله في مطعم.
 */
type ButtonSize = "md" | "sm";

export function Button({
  variant = "gold",
  size = "md",
  className,
  busy = false,
  busyText = "يحفظ…",
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * الطلب جارٍ: الزرّ معطّل و`aria-busy` ونصّه «يحفظ…» (أو `busyText`).
   * **نمطٌ واحد لكل أزرار الحفظ** — كان كل زرٍّ يكتب ثلاثيّته بيده، وبعضها
   * بلا تعطيل فيُرسَل الحفظ مرّتين بنقرٍ مزدوج (تدقيق ٢٠٢٦/١١/٠٩، البند ٦).
   */
  busy?: boolean;
  busyText?: string;
}) {
  // «ملصقٌ وسدو»: الذهب فعلٌ، والحدّ حبرٌ رفيع، والضغط انكماشٌ قصير (`.press`،
  // يُطفأ لمن طلب تقليل الحركة). ولا `transition-all`: كانت تحرّك كل خاصية
  // تتغيّر، ومنها العرض حين يتبدّل نصّ الزرّ إلى «جارٍ…».
  const styles: Record<ButtonVariant, string> = {
    gold: "bg-gold text-on-gold hover:bg-gold2 shadow-[0_1px_0_rgba(0,0,0,0.08),0_10px_24px_-14px_var(--c-gold)]",
    outline: "border border-line bg-panel text-ink hover:border-ink/35 hover:bg-panel2",
    ghost: "text-dim hover:text-ink hover:bg-ink/5",
    danger: "border border-bad/40 text-bad hover:bg-bad/10",
  };
  const sizes: Record<ButtonSize, string> = {
    md: "min-h-11 px-4 py-2.5 text-sm",
    sm: "min-h-9 px-3 py-1.5 text-xs",
  };
  return (
    <button
      className={cn(
        "press inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold",
        "disabled:pointer-events-none disabled:opacity-50",
        sizes[size],
        styles[variant],
        className
      )}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    >
      {busy ? busyText : children}
    </button>
  );
}

/* ── بطاقة ─────────────────────────────────────────────────────────── */
/**
 * بطاقة قابلة للطيّ — `<details>` أصلي لا حالة React.
 *
 * السبب عملي لا أسلوبي: العنصر الأصلي يحمل الفتح/الإغلاق بلوحة المفاتيح وبقارئ
 * الشاشة مجاناً، ويبقى **قابلاً للبحث بـCtrl+F داخل الصفحة** حتى وهو مطويّ في
 * المتصفحات الحديثة — وحالة React كانت ستُزيل المحتوى من DOM فيختفي من البحث.
 * ويعمل داخل `<fieldset disabled>` (وضع الانتحال، §12) بلا استثناء خاص.
 */
export function CollapsibleCard({
  title,
  subtitle,
  defaultOpen = false,
  className,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <details
      open={defaultOpen}
      className={cn(
        "group rounded-2xl border border-line bg-panel shadow-[0_1px_0_rgba(255,255,255,0.03)_inset]",
        className
      )}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 p-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-extrabold text-ink">{title}</span>
          {subtitle && <span className="mt-0.5 block text-xs text-faint">{subtitle}</span>}
        </span>
        <span
          aria-hidden="true"
          className="shrink-0 text-dim transition-transform group-open:rotate-180"
        >
          ▾
        </span>
      </summary>
      <div className="border-t border-line p-5">{children}</div>
    </details>
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-[14px] border border-line bg-panel p-5",
        className
      )}
    >
      {children}
    </div>
  );
}

/* ── شارة ──────────────────────────────────────────────────────────── */
type BadgeVariant = "gold" | "green" | "red" | "neutral";

export function Badge({
  variant = "gold",
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}) {
  const styles: Record<BadgeVariant, string> = {
    gold: "bg-gold/12 text-gold border-gold/25",
    green: "bg-good/12 text-good border-good/25",
    red: "bg-bad/12 text-bad border-bad/25",
    neutral: "bg-ink/6 text-dim border-line",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

/* ── حقول النماذج ──────────────────────────────────────────────────── */
/** `min-h-11` = ٤٤px — الحقل هدف لمس كالزرّ تماماً، وكان ٤٠. */
export const fieldClass =
  "w-full min-h-11 rounded-[10px] border border-line bg-panel2/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-faint transition-colors focus:border-ink/40 focus:bg-panel";

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-bold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-faint">{hint}</span>}
    </label>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, "min-h-24", className)} {...props} />;
}

export function Select({
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(fieldClass, "appearance-none", className)} {...props} />;
}

/**
 * حالة الحفظ بجوار زرّ القسم.
 *
 * الحفظ الجزئي يحلّ مشكلة «زرّ واحد لثلاثين حقلاً»، لكنه يفتح سؤالاً جديداً:
 * «هل حُفظ قسمي أم القسم الآخر؟». فكل قسم يقول حالته صراحةً بدل أن تُستنتج من
 * ظهور رسالة عابرة قد تفوت التاجر.
 */
export function SavedBadge({ dirty }: { dirty: boolean }) {
  return (
    <span className={cn("text-xs font-bold", dirty ? "text-gold" : "text-faint")}>
      {dirty ? "● تغييرات غير محفوظة" : "✓ محفوظ"}
    </span>
  );
}

export function Switch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex h-9 w-11 shrink-0 items-center disabled:opacity-40"
    >
      {/* المسار يبقى ٢٤px بصرياً والزرّ حوله ٣٦: المفتاح كان هدف لمس بارتفاع
          ٢٤ فقط، دون أرضية المحور الكثيف. */}
      <span
        className={cn(
          "relative block h-6 w-full rounded-full transition-colors",
          checked ? "bg-gold" : "bg-ink/15"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
            checked ? "right-0.5" : "right-[22px]"
          )}
        />
      </span>
    </button>
  );
}

/* ── حالات العرض ───────────────────────────────────────────────────── */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-5 w-5 animate-spin rounded-full border-2 border-gold border-t-transparent",
        className
      )}
      role="status"
      aria-label="جارٍ التحميل"
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function EmptyState({
  icon,
  title,
  desc,
  action,
}: {
  icon: IconName;
  title: string;
  desc?: string;
  action?: ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center gap-2.5 py-12 text-center">
      {/* رمز بحدّ رفيع ولون خافت — شاشة الفراغ لا يجب أن تصرخ. */}
      <Icon name={icon} size={38} className="text-faint" strokeWidth={1.4} />
      <p className="font-bold text-ink">{title}</p>
      {desc && <p className="max-w-sm text-sm text-dim">{desc}</p>}
      {action && <div className="mt-3">{action}</div>}
    </Card>
  );
}

/**
 * صورة بمسار بديل عند الفشل.
 * روابط الصور يكتبها صاحب المطعم، وأي رابط مكسور كان يترك أيقونة صورة مكسورة
 * دائمة في منيو الزبون. هنا نسقط إلى `fallback` (إيموجي الطبق عادةً) بدلاً منها.
 */
export function SafeImage({
  src,
  fallback,
  className,
  wrapperClassName,
  ...props
}: Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string | null | undefined;
  fallback: ReactNode;
  wrapperClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  // رابط جديد ⇒ أعطه فرصة جديدة قبل الحكم عليه بالفشل.
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return <div className={cn("flex items-center justify-center", wrapperClassName)}>{fallback}</div>;
  }
  return (
    <img
      src={src}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
      {...props}
    />
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-bad">
      {children}
    </p>
  );
}

/* ── مودال ─────────────────────────────────────────────────────────── */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
  xl,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  wide?: boolean;
  /** أعرض من `wide` — لشاشة بعمودين (حاسبة الوصفة). */
  xl?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  // التركيز يدخل ويُحبس ويعود — كان «Tab» يتجوّل خلف النافذة (`lib/useDialog.ts`).
  useDialog(panelRef, onClose, { active: open });

  if (!open) return null;
  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={panelRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "modal-panel outline-none max-h-[92dvh] w-full overflow-y-auto rounded-t-[20px] border border-line bg-panel p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.45)] sm:rounded-[18px]",
          xl ? "sm:max-w-5xl" : wide ? "sm:max-w-2xl" : "sm:max-w-md"
        )}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          {title ? (
            <h2 className="font-display text-lg font-extrabold text-ink">{title}</h2>
          ) : (
            <span />
          )}
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-11 w-11 items-center justify-center rounded-full text-dim hover:bg-ink/8 hover:text-ink"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ── توست ──────────────────────────────────────────────────────────── */
type Toast = { id: number; text: string; kind: "ok" | "err" };
const ToastContext = createContext<(text: string, kind?: Toast["kind"]) => void>(
  () => {}
);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  // المؤقتات تُتتبَّع كي تُلغى عند التفكيك — بدونها يبقى setState معلّقاً على
  // مكوّن مُفكَّك بعد آخر توست.
  const timers = useRef<number[]>([]);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    },
    []
  );
  const show = useCallback((text: string, kind: Toast["kind"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    const timer = window.setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
      timers.current = timers.current.filter((x) => x !== timer);
    }, 3500);
    timers.current.push(timer);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "anim-fade-up w-full rounded-xl border px-4 py-3 text-center text-sm font-bold shadow-xl backdrop-blur",
              t.kind === "ok"
                ? "border-good/30 bg-panel/95 text-good"
                : "border-bad/30 bg-panel/95 text-bad"
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

/* ── صفّ يتمرّر أفقياً ──────────────────────────────────────────────── */

/**
 * صفٌّ قابل للتمرير الأفقي، وعلى حافة نهايته تدرّجٌ يقول «خلفي المزيد»
 * **عند وجوده فعلاً**.
 *
 * ═══ ⚠️ العطلان اللذان وُجد من أجلهما ═══
 *
 * كان في المنتج شريطان بنفس الشكل وبعطلين متقابلين:
 *
 * **شريط لوحة التاجر** حمل تدرّجاً ثابتاً بلا شرط وعلى حافة **البداية**.
 * وفي RTL البداية هي اليمين — حيث المحتوى ظاهر؛ والفائض يختبئ في اليسار.
 * فكان يطمس التبويب الأوّل («الرئيسية»، وهو النشط افتراضياً) بعشرين بكسلاً،
 * ويَعِد بمحتوًى خلف حافةٍ فائضها **صفر** عند التاجر العادي. مقيسٌ كلاهما.
 *
 * **وشريط لوحة المؤسّس** بلا تدرّج إطلاقاً: يفيض ١٦٨px على ٣٩٠px، فيختفي
 * تبويب «الصحة» كاملاً بلا أي إشارة تدلّ عليه.
 *
 * فالعلاج واحد، وهو هنا **مرّة واحدة**: نسختان مكتوبتان بيد تتباعدان —
 * وللمستودع تاريخ في ذلك (انظر `parity.test.ts`).
 *
 * ⚠️ ولا يُفترض الفائض بل يُقاس: `scrollWidth` و`clientWidth` و`scrollLeft`.
 * والأخير في RTL يبدأ صفراً ويسير **سالباً** نحو النهاية في المتصفّحات
 * الحديثة، فيُؤخذ بمطلقه.
 */
export function ScrollRow({
  children,
  className,
  /**
   * ⚠️ عدد العناصر في تبعيات الأثر عمداً: إضافة عنصر تغيّر `scrollWidth`
   * ولا تغيّر مقاس الصفّ نفسه، فلا يوقظ `ResizeObserver` شيئاً. وهذا يقع
   * فعلاً — «الطلبات» تظهر بربط بوّابة، و«لوحة المؤسّس» بعد التحقّق.
   */
  itemCount,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  itemCount: number;
} & Omit<HTMLAttributes<HTMLElement>, "children" | "className">) {
  const ref = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () =>
      setMore(el.scrollWidth - el.clientWidth - Math.abs(el.scrollLeft) > 1);
    check();
    el.addEventListener("scroll", check, { passive: true });
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", check);
      ro.disconnect();
    };
  }, [itemCount]);

  return (
    <div className="relative">
      <nav
        ref={ref}
        className={cn(
          "flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          className
        )}
        {...rest}
      >
        {children}
      </nav>
      <span
        aria-hidden="true"
        className={cn(
          // حافة **النهاية** — حيث يختبئ المحتوى فعلاً.
          "pointer-events-none absolute inset-y-0 end-0 w-8 bg-gradient-to-l from-transparent to-page transition-opacity duration-200",
          more ? "opacity-100" : "opacity-0"
        )}
      />
    </div>
  );
}

/* ── مبدّل الوضع (فاتح/داكن) ───────────────────────────────────────── */
/**
 * ⚠️ **الفاتح هو الأساس** — الغياب يعني فاتحاً، و`data-theme="dark"` هو
 * الاستثناء المطلوب صراحةً. كان العكس، فقُلب.
 *
 * وقيمة `"light"` المخزَّنة من قبلُ تبقى مقروءة بلا هجرة: كل ما ليس `"dark"`
 * فاتح. من ضغط الزرّ قديماً ليرى الأبيض يرى الأبيض، ومن لم يضغط قطّ يراه
 * الآن كذلك — وهذا هو المقصود.
 */
export function applyStoredTheme() {
  if (getItem(K.THEME) === "dark") document.documentElement.dataset.theme = "dark";
}

/**
 * الوضع من الصفحة نفسها لا من حالةٍ محلّية: صار للمفتاح موضعان في اللوحة على
 * الجوال (أسفل الصفحة و«المزيد» — قرار المالك ٢٠٢٦/١٢/٠٦ «بكل مكان»)، وحالةٌ
 * في كلٍّ منهما كانت تترك الآخر بأيقونةٍ قديمة.
 */
function subscribeTheme(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}
const isDarkNow = () => document.documentElement.dataset.theme === "dark";

export function ThemeToggle({ className }: { className?: string }) {
  const dark = useSyncExternalStore(subscribeTheme, isDarkNow, () => false);
  const toggle = () => {
    const next = !dark;
    if (next) document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    setItem(K.THEME, next ? "dark" : "light");
  };
  const light = !dark;
  return (
    <button
      onClick={toggle}
      aria-label={light ? "الوضع الداكن" : "الوضع الفاتح"}
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-full border border-line text-base hover:bg-ink/6",
        className
      )}
    >
      <Icon name={light ? "moon" : "sun"} size={17} />
    </button>
  );
}
