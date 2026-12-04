/**
 * سلة الزبون داخل المنيو + الدفع الإلكتروني لحساب المطعم.
 *
 * ⚠️ **المبدأ الحاكم: السلة لا تعرف مبلغاً مُلزِماً.** ما تراه هنا عرض للزبون
 * فقط؛ الطلب المُرسَل يحمل نيّةً لا مالاً — `{dish_id, qty, option_ids}` — و
 * `paylink-order-create` تعيد قراءة الأسعار من جدول `dishes` وتُسعّر الإضافات
 * من خيارات الطبق المخزَّنة. لولا ذلك لاستطاع أي زائر يعبث بجسم الطلب أن يدفع
 * ريالاً مقابل طلب بمئات.
 *
 * و`option_ids` هي **مواضع** الإضافات في `parseOptions(dish.options)` — الطرفان
 * (هذا الملف ودالة الحافة) يحلّلان العمود بنفس المنطق، فالموضع يعني الشيء نفسه
 * عندهما. أي تغيير في `lib/options.ts` يوجب تغييراً مطابقاً في الدالة.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseOptions } from "@/lib/options";
import { getOrderStatus, type PublicOrder } from "@/lib/data";
import { K, getJSON, removeItem, setJSON } from "@/lib/storage";
import { Icon } from "@/lib/icons";
import { formatPrice } from "@/lib/utils";
import type { Dish } from "@/lib/types";

// ثابت الخطّ مشترك مع بقيّة قطع المنيو — نسخةٌ ثانية هنا تعني طابعاً
// يتغيّر في البطاقة ولا يتغيّر في السلّة.
import { mFont } from "@/components/menu/chrome";
import { L } from "@/lib/menuLang";

export type CartLine = { dish_id: string; option_ids: string[]; qty: number };

/** طبق واحد بإضافات مختلفة = سطران مستقلّان، فالمفتاح يجمع الاثنين. */
function keyOf(dishId: string, optionIds: string[]): string {
  return `${dishId}|${[...optionIds].sort((a, b) => Number(a) - Number(b)).join(",")}`;
}

/** سعر الوحدة للعرض — الخادم يحسب الحقيقي، وهذا لطمأنة الزبون قبل التحويل. */
export function unitPrice(dish: Dish, optionIds: string[]): number {
  const options = parseOptions(dish.options);
  const extra = optionIds.reduce((sum, id) => sum + (options[Number(id)]?.price ?? 0), 0);
  return Number(dish.price ?? 0) + extra;
}

export type Cart = ReturnType<typeof useCart>;

export function useCart(restaurantId: string, enabled: boolean) {
  const storeKey = `${K.CART}_${restaurantId}`;
  const [lines, setLines] = useState<CartLine[]>([]);

  // التحميل من الجلسة عند معرفة المطعم — الصفحة تُركَّب قبل وصول بياناته.
  useEffect(() => {
    if (!restaurantId || !enabled) return;
    setLines(getJSON<CartLine[]>(storeKey, true) ?? []);
  }, [restaurantId, storeKey, enabled]);

  /**
   * الحفظ داخل المُحدِّث لا في `useEffect`: تأثير حفظ يعمل على أول تركيب كان
   * سيكتب سلة فارغة **فوق** المحفوظ قبل أن يصل تأثير التحميل.
   */
  const update = useCallback(
    (next: (prev: CartLine[]) => CartLine[]) => {
      setLines((prev) => {
        const value = next(prev);
        if (restaurantId) setJSON(storeKey, value, true);
        return value;
      });
    },
    [restaurantId, storeKey]
  );

  const add = useCallback(
    (dishId: string, optionIds: string[] = [], qty = 1) => {
      const key = keyOf(dishId, optionIds);
      update((prev) => {
        const at = prev.findIndex((l) => keyOf(l.dish_id, l.option_ids) === key);
        if (at === -1) {
          return [...prev, { dish_id: dishId, option_ids: [...optionIds], qty }];
        }
        // ٩٩ حدّ دالة الحافة أيضاً — نتوقّف هنا بدل أن يُرفض الطلب عند الدفع.
        const copy = [...prev];
        copy[at] = { ...copy[at], qty: Math.min(99, copy[at].qty + qty) };
        return copy;
      });
    },
    [update]
  );

  const setQty = useCallback(
    (index: number, qty: number) => {
      update((prev) =>
        qty <= 0
          ? prev.filter((_, i) => i !== index)
          : prev.map((l, i) => (i === index ? { ...l, qty: Math.min(99, qty) } : l))
      );
    },
    [update]
  );

  const clear = useCallback(() => {
    if (restaurantId) removeItem(storeKey, true);
    setLines([]);
  }, [restaurantId, storeKey]);

  const count = useMemo(() => lines.reduce((n, l) => n + l.qty, 0), [lines]);

  return { lines, add, setQty, clear, count, enabled: enabled && !!restaurantId };
}

/* ── زر الإضافة على بطاقة الطبق ───────────────────────────────────── */

/**
 * يُركَّب **فوق** البطاقة لا داخلها: جذر `DishCard` عنصر `<button>`، وزرّ داخل
 * زرّ HTML غير صالح ويُسقط تفاعل الطبق كله في بعض المتصفحات.
 */
export function AddToCartButton({
  onAdd,
  label,
  className,
}: {
  /** يُمرَّر الزرّ نفسه: منه يجد الطابع بطاقته (`lib/skinMotion.ts`). */
  onAdd: (from: HTMLElement) => void;
  label: string;
  className: string;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onAdd(e.currentTarget);
      }}
      aria-label={label}
      title={label}
      className={`m-add absolute z-10 flex h-11 w-11 items-center justify-center rounded-full text-lg font-black shadow-md transition-transform hover:scale-110 active:scale-95 ${className}`}
      style={{ background: "var(--m-accent)", color: "var(--m-on-accent)" }}
    >
      <Icon name="plus" size={20} />
    </button>
  );
}

/* ── الشريط السفلي ────────────────────────────────────────────────── */

/**
 * الشريط السفلي للطلب.
 *
 * ⚠️ **كان يختفي كلياً حين تفرغ السلة** (`if (count === 0) return null`) — أي
 * أن من يفتح منيو مطعمٍ يستقبل طلبات لا يرى **أي إشارة** أن الطلب ممكن
 * أصلاً، ويُفترض به أن يخمّن. وهذه أغلى فجوة في المسار كلّه: ميزةٌ مبنيّة
 * بالكامل ولا أحد يعلم بوجودها.
 *
 * فالشريط الآن حالتان: دعوةٌ حين تفرغ السلة، ومراجعةٌ حين تمتلئ. وحين يكون
 * المطعم مغلقاً يقول ذلك بوضوح بدل أن يقبل طلباً لن يُحضَّر.
 */
export function CartBar({
  count,
  total,
  en,
  onOpen,
  open = true,
  prepMinutes = null,
  closedLabel = null,
}: {
  count: number;
  total: number;
  en: boolean;
  onOpen: () => void;
  /**
   * هل يستقبل المطعم طلبات الآن؟ **شرطان معاً**: مفتاح التاجر
   * (`accepting_orders`) وساعات عمله. كان يقرأ الأول وحده، فيقبل مطعمٌ
   * يفتح ١:٠٠ ظهراً دفعةً في الثالثة فجراً — والوعد المكتوب فوقها
   * «يجهز خلال ٢٠ دقيقة» ولا أحد في الفرع.
   */
  open?: boolean;
  /** وقت التحضير المعلَن — يُحوّل الدعوة من مبهمة إلى وعد. */
  prepMinutes?: number | null;
  /**
   * سبب الإغلاق بلغة الزبون — **من `openState().label` نفسها** التي تعرضها
   * الترويسة («يفتح ١٣:٠٠»). صياغة نصّ ثانٍ هنا كانت تعني ترويسةً تقول
   * «يفتح ١:٠٠» وشريطاً يقول «مغلق» بلا موعد.
   */
  closedLabel?: string | null;
}) {
  const empty = count === 0;

  /**
   * نبضة عند تغيّر العدد.
   *
   * الزبون يضيف الطبق من أعلى الصفحة والشريط في أسفلها — خارج بؤرة نظره.
   * النبضة هي إيصال الاستلام: «وصلت إضافتك». تُعاد بإزالة الصنف ثم إعادة
   * الصنف الفوري (`requestAnimationFrame`) كي يعيد المتصفح تشغيل الحركة،
   * وتُتجاهَل أول قيمة كي لا ينبض الشريط لمجرّد فتح الصفحة بسلة محفوظة.
   */
  const [pop, setPop] = useState(false);
  const prevCount = useRef(count);
  useEffect(() => {
    if (prevCount.current !== count && count > 0) {
      setPop(false);
      requestAnimationFrame(() => setPop(true));
    }
    prevCount.current = count;
  }, [count]);

  if (!open) {
    return (
      <div className="fixed inset-x-0 bottom-0 z-40 p-3">
        <div
          className="m-cart mx-auto flex w-full max-w-md items-center justify-center gap-2 px-5 py-3 text-xs font-bold shadow-xl"
          style={{
            // ⚠️ مُصمتٌ دائماً: `--m-surface` شفّافٌ في الطوابع الداكنة (٤٫٥٪)، فكان
            // عنوان القسم خلف الشريط يُقرأ فوق نصّه.
            background: "linear-gradient(var(--m-surface), var(--m-surface)), var(--m-bg)",
            color: "var(--m-muted)",
            border: "1px solid var(--m-line, var(--m-border))",
            borderRadius: "calc(var(--m-radius) * 1.2)",
          }}
        >
          {closedLabel ?? (en ? L("Not accepting orders right now") : "المطعم لا يستقبل طلبات حالياً")}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-3">
      <button
        onClick={onOpen}
        disabled={empty}
        className={`m-cart anim-fade-up mx-auto flex w-full max-w-md items-center justify-between gap-3 px-5 py-3.5 text-sm font-black shadow-2xl transition-transform enabled:hover:scale-[1.01] ${pop ? "anim-cart-pop" : ""}`}
        style={{
          background: empty ? "linear-gradient(var(--m-surface), var(--m-surface)), var(--m-bg)" : "var(--m-accent)",
          color: empty ? "var(--m-text)" : "var(--m-on-accent)",
          // فارغاً دعوةٌ لا زرّ إتمام: حدٌّ من حبر الطابع لا لون العلامة —
          // العلامة لما يُضغط ليُتمّ (الشريط الممتلئ، وزرّ الدفع في السلّة).
          border: empty ? "1px solid var(--m-line-strong, var(--m-border))" : "1px solid transparent",
          borderRadius: "calc(var(--m-radius) * 1.2)",
        }}
      >
        {empty ? (
          <>
            <span className="flex items-center gap-2">
              <Icon name="store" size={16} /> {en ? L("Order for pickup") : "اطلب واستلم من الفرع"}
            </span>
            {prepMinutes ? (
              <span className="text-xs font-bold" style={{ opacity: 0.7 }}>
                {en ? L("~{n} min", { n: prepMinutes }) : `~${prepMinutes} دقيقة`}
              </span>
            ) : null}
          </>
        ) : (
          <>
            <span className="flex items-center gap-2">
              <span
                className="flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs"
                style={{ background: "var(--m-on-accent)", color: "var(--m-accent)" }}
              >
                {count}
              </span>
              {en ? L("View order") : "مراجعة الطلب"}
            </span>
            <span dir="ltr" className="m-o-num">
              {formatPrice(total)} {en ? "SAR" : "ر.س"}
            </span>
          </>
        )}
      </button>
    </div>
  );
}

/**
 * شريط «استلام من الفرع» أعلى المنيو.
 *
 * الزبون في تطبيقات الطلب يبحث أولاً عن سؤالين: **أستلم أم يُوصَّل؟** و**متى
 * يجهز؟** فيُجابان قبل أن يسأل، ومرّةً واحدة أعلى الصفحة — لا استلامٌ مخبوء
 * في شاشة الدفع بعد أن يبني الزبون سلّته كلّها.
 */
export function PickupBanner({
  open,
  prepMinutes,
  minOrder,
  en,
}: {
  open: boolean;
  prepMinutes: number | null;
  minOrder: number;
  en: boolean;
}) {
  // سطرٌ واحد بعرض المحتوى نفسه لا بطاقةٌ في الوسط: معلومةٌ تُقرأ ثم يُتجاوز
  // عنها إلى الأكل — لا كتلةٌ تنافس «طبق اليوم» على العين.
  const muted = { color: "var(--m-muted)" };
  return (
    <div className="mx-auto mt-4 max-w-3xl px-4">
      <div
        className="m-pickup flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3 text-[13px] font-bold"
        style={{
          background: "var(--m-surface)",
          boxShadow: "inset 0 0 0 1px var(--m-line, var(--m-border))",
          borderRadius: "var(--m-radius)",
          color: "var(--m-text)",
        }}
      >
        <span className="inline-flex items-center gap-1.5" style={{ color: open ? "var(--m-accent-ink, var(--m-accent))" : "var(--m-muted)" }}>
          <Icon name="store" size={15} /> {en ? L("Pickup only") : "استلام من الفرع"}
        </span>
        {open ? (
          <>
            {prepMinutes ? (
              <span className="inline-flex items-center gap-1.5" style={muted}>
                <Icon name="clock" size={14} />
                {en ? L("Ready in ~{n} min", { n: prepMinutes }) : `يجهز خلال ~${prepMinutes} دقيقة`}
              </span>
            ) : null}
            {minOrder > 0 ? (
              <span style={muted}>
                {en ? L("Min {amount} SAR", { amount: formatPrice(minOrder) }) : `أقل طلب ${formatPrice(minOrder)} ر.س`}
              </span>
            ) : null}
          </>
        ) : (
          <span style={muted}>{en ? L("Closed for orders now") : "مغلق للطلبات الآن"}</span>
        )}
      </div>
    </div>
  );
}

/* ── شريط الطلب الجاري ─────────────────────────────────────────────── */

/**
 * الزبون الذي طلب ثم عاد للمنيو.
 *
 * بعد الدفع يغلق الزبون جواله وينتظر، ثم يفتح المنيو مرّة أخرى ليتصفّح أو
 * ليطمئنّ — فيجد الصفحة كما لو أنه لم يطلب شيئاً قطّ. هذا الشريط يتذكّر له:
 * يقرأ آخر طلب من التخزين المحلّي، ويختفي وحده حين يُسلَّم أو يُلغى.
 */
export function ActiveOrderStrip({ en }: { en: boolean }) {
  /** ‏`view: null` = تعذّر سؤال الخادم الآن — الطلب محفوظ ولا نعرف حالته. */
  const [order, setOrder] = useState<{ id: string; view: PublicOrder | null } | null>(null);

  useEffect(() => {
    const id = getJSON<string>(K.LAST_ORDER);
    if (!id) return;
    let alive = true;
    getOrderStatus(id)
      .then((view) => {
        if (!alive || !view) return;
        // طلبٌ انتهى ليس «جارياً» — ونُنسي المتصفّح إيّاه كي لا يعود غداً.
        if (view.status === "picked_up" || view.status === "cancelled") {
          removeItem(K.LAST_ORDER);
          return;
        }
        setOrder({ id, view });
      })
      // ⚠️ **لا تُبلَّغ** إلى `client_errors`: الطلب المحذوف أو المنتهي يصل
      // `null` لا خطأً، فالفشل هنا شبكةٌ أو خادم — حالةٌ عابرة تملأ السجلّ.
      // لكنها **لا تُبتلع**: الزبون الذي طلب لتوّه ثم ضعفت الشبكة كان يفقد
      // طريقه إلى طلبه. فيبقى الشريط بلا حالة، وصفحة المتابعة تعيد المحاولة.
      .catch(() => {
        if (alive) setOrder({ id, view: null });
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!order) return null;
  const ready = order.view?.status === "ready";

  return (
    <a
      href={`/o/${order.id}`}
      className="anim-fade-up mx-auto mt-4 flex max-w-md items-center gap-3 px-4 py-3"
      style={{
        background: ready ? "var(--m-accent)" : "var(--m-surface)",
        color: ready ? "var(--m-on-accent)" : "var(--m-text)",
        // جاهزٌ ⇒ بلون العلامة (هو «المختار» الآن)، وقبلها خيطٌ محايد.
        border: ready ? "1px solid transparent" : "1px solid var(--m-line, var(--m-border))",
        borderRadius: "var(--m-radius)",
      }}
    >
      <span
        className="m-o-num flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl text-lg font-black"
        style={{
          background: ready ? "var(--m-on-accent)" : "color-mix(in srgb, var(--m-text) 7%, transparent)",
          color: ready ? "var(--m-accent)" : "var(--m-text)",
        }}
      >
        {order.view ? order.view.code : <Icon name="ticket" size={18} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-black" style={mFont}>
          {!order.view
            ? en
              ? L("You have an order")
              : "لديك طلب"
            : ready
              ? en
                ? L("Your order is ready!")
                : "طلبك جاهز للاستلام!"
              : en
                ? L("Your order is on the way")
                : "طلبك قيد التنفيذ"}
        </span>
        <span className="block text-xs" style={{ opacity: 0.75 }}>
          {en ? L("Tap to track") : "اضغط للمتابعة"}
        </span>
      </span>
      {/* ‏`chevron` «رجوع» بطبعه (ينعكس مع العربية)؛ مقلوباً هو «إلى الأمام». */}
      <span className="shrink-0" aria-hidden="true" style={{ rotate: "180deg" }}>
        <Icon name="chevron" size={18} />
      </span>
    </a>
  );
}
