/** إدارة القوائم: إنشاء · تفعيل · توقيت العرض. شكل المنيو في «التصميم» (`Design.tsx`). */
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  Modal,
  Skeleton,
  Switch,
  useToast,
} from "@/components/ui";
import { PreviewMenuButton } from "@/components/site";
import { inTimeWindow, normalizeTime } from "@/lib/hours";
import { countMenus, createMenu, deleteMenu, updateMenu } from "@/lib/data";
import type { Menu } from "@/lib/types";
import { useDashboard } from "./Dashboard";
import { MenuTabs } from "./Tabs";
import { Icon } from "@/lib/icons";

export default function Menus() {
  const { user, restaurant, menus, menusFailed, refreshMenus, retryMenus, ent } = useDashboard();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [scheduling, setScheduling] = useState<Menu | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "القوائم — كلاود منيو";
  }, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("أدخل اسم القائمة.");
    setBusy(true);
    setError("");
    try {
      if (ent.maxMenus !== null) {
        const count = await countMenus(restaurant.id);
        if (count >= ent.maxMenus) {
          setError(`بلغت الحد المسموح (${ent.maxMenus} قائمة).`);
          setBusy(false);
          return;
        }
      }
      await createMenu({ name: name.trim(), restaurant_id: restaurant.id, user_id: user.id });
      await refreshMenus();
      setAdding(false);
      setName("");
      toast("أُنشئت القائمة ✓");
    } catch {
      setError("تعذّر إنشاء القائمة.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(m: Menu) {
    try {
      await updateMenu(m.id, { active: !(m.active ?? true) });
      await refreshMenus();
    } catch {
      toast("تعذّر التحديث.", "err");
    }
  }

  /** يفعّل قائمة واحدة ويطفئ شقيقاتها — «أبدّل بين قوائم بضغطة». */
  async function showOnly(m: Menu) {
    try {
      await Promise.all(
        (menus ?? []).map((x) =>
          (x.active !== false) === (x.id === m.id)
            ? Promise.resolve()
            : updateMenu(x.id, { active: x.id === m.id })
        )
      );
      await refreshMenus();
      toast(`يُعرض «${m.name}» وحده الآن ✓`);
    } catch {
      toast("تعذّر التبديل.", "err");
    }
  }

  /** نافذة العرض: تُحفظ HH:MM أو تُمسح بالكامل (لا نصف نافذة). */
  async function setWindow(m: Menu, from: string | null, to: string | null) {
    const clear = !from || !to;
    try {
      await updateMenu(m.id, {
        window_from: clear ? null : normalizeTime(from),
        window_to: clear ? null : normalizeTime(to),
      });
      await refreshMenus();
      toast(clear ? "أُلغي توقيت العرض — تظهر دائماً." : "حُفظ توقيت العرض ✓");
    } catch {
      toast("تعذّر حفظ التوقيت.", "err");
    }
  }

  /** إعادة تسمية قائمة — `updateMenu` يقبل الاسم لكن لم تكن هناك واجهة لإرساله. */
  async function rename(m: Menu) {
    const next = window.prompt("الاسم الجديد للقائمة:", m.name)?.trim();
    if (!next || next === m.name) return;
    try {
      await updateMenu(m.id, { name: next });
      await refreshMenus();
      toast("حُدّث اسم القائمة ✓");
    } catch {
      toast("تعذّر تغيير الاسم.", "err");
    }
  }

  async function remove(m: Menu) {
    if (!window.confirm(`حذف قائمة «${m.name}» وكل أطباقها نهائياً؟`)) return;
    try {
      await deleteMenu(m.id);
      await refreshMenus();
      toast("حُذفت القائمة.");
    } catch {
      toast("تعذّر الحذف.", "err");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-black text-ink">القوائم</h1>
          <p className="mt-1 text-sm text-dim">
            {menus === null ? "…" : menus.length} قائمة
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PreviewMenuButton slug={restaurant.slug} />
          <Button onClick={() => setAdding(true)}>＋ قائمة جديدة</Button>
        </div>
      </div>

      <MenuTabs />

      <div className="mt-6 flex flex-col gap-3">
        {/* الفشل ليس «لا قوائم» (الدرس ٣٢): «أنشئ القائمة الأولى» هنا كانت
            تُنشئ ثانيةً لتاجرٍ له قائمة. */}
        {menus === null && menusFailed && (
          <EmptyState
            icon="warn"
            title="تعذّر تحميل قوائمك"
            desc="غالباً انقطاعٌ في الاتصال — قوائمك ومنيوك بخير، ولم يتغيّر شيء."
            action={<Button onClick={retryMenus}>أعد المحاولة</Button>}
          />
        )}
        {menus === null && !menusFailed &&
          [...Array(2)].map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        {(menus ?? []).map((m) => (
          <Card key={m.id} className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/12 text-xl">📋</span>
              <div className="min-w-0">
                <p className="font-bold text-ink">{m.name}</p>
                {m.window_from && m.window_to && (
                  <p className="flex items-center gap-1.5 text-xs text-dim">
                    <Icon name="clock" size={12} />
                    <span dir="ltr">{m.window_from} – {m.window_to}</span>{" "}
                    {inTimeWindow(m.window_from, m.window_to) ? (
                      <span className="text-good">· تظهر الآن</span>
                    ) : (
                      <span className="text-faint">· خارج وقتها الآن</span>
                    )}
                  </p>
                )}
                {/* عمود menus.views لا يكتبه أي مسار في التطبيق (التتبّع يذهب
                    إلى جدول analytics)، فكان يعرض «٠ مشاهدة» دائماً ويوهم
                    التاجر أن منيوه لا يُزار. الأرقام الحقيقية في «التحليلات». */}
                <Link
                  to="/dashboard/analytics"
                  className="text-xs text-faint hover:text-gold hover:underline"
                >
                  📊 شاهد المشاهدات في التحليلات
                </Link>
              </div>
            </div>
            {/* `flex-wrap`: سبعة أزرار في سطر واحد كانت تمدّ الصفحة إلى ٤٧٣ بكسل
                على جوال عرضه ٣٩٠ فتُقصّ «إعادة تسمية» والحذف من الطرف. */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={m.active !== false ? "green" : "neutral"}>
                {m.active !== false ? "منشورة" : "مخفية"}
              </Badge>
              <Switch checked={m.active !== false} onChange={() => toggleActive(m)} label="نشر" />
              <PreviewMenuButton slug={restaurant.slug} label="معاينة" className="min-h-9 px-2.5 py-1.5 text-xs" />
              <button
                onClick={() => setScheduling(m)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-bold text-dim hover:bg-ink/6 hover:text-ink"
              >
                <Icon name="clock" size={14} /> وقت العرض
              </button>
              {(menus?.length ?? 0) > 1 && (
                <button
                  onClick={() => showOnly(m)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-bold text-dim hover:bg-ink/6 hover:text-ink"
                >
                  اعرض هذه فقط
                </button>
              )}
              <button
                onClick={() => rename(m)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-bold text-dim hover:bg-ink/6 hover:text-ink"
              >
                إعادة تسمية
              </button>
              <button
                onClick={() => remove(m)}
                aria-label="حذف"
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg px-2 py-1.5 text-bad hover:bg-bad/10"
              >
                <Icon name="trash" size={15} />
              </button>
            </div>
          </Card>
        ))}
        {menus !== null && menus.length === 0 && (
          <EmptyState
            icon="plate"
            title="لا توجد قوائم بعد"
            desc="أنشئ قائمتك الأولى (مثل: القائمة الرئيسية) ثم أضف إليها أطباقك."
            action={<Button onClick={() => setAdding(true)}>＋ أنشئ القائمة الأولى</Button>}
          />
        )}
      </div>

      {/* الطابع وشكل العرض ولون العلامة في «التصميم» وحده — كانت نسخةٌ كاملة
          منها هنا أيضاً (١٤٠ سطراً)، فصار التاجر لا يعرف أين يُضبط شكل منيوه. */}
      <Link
        to="/dashboard/design"
        className="mt-8 flex items-center justify-between gap-3 rounded-2xl border border-line bg-panel px-4 py-3.5 transition-colors hover:border-gold/50"
      >
        <span className="inline-flex items-center gap-2.5">
          <Icon name="palette" size={18} className="shrink-0 text-gold" />
          <span>
            <span className="block text-sm font-bold text-ink">شكل منيوك</span>
            <span className="block text-xs text-dim">الطابع ولون علامتك وشكل عرض الأطباق — في «التصميم»</span>
          </span>
        </span>
        <span aria-hidden className="text-gold">←</span>
      </Link>

      <Modal open={adding} onClose={() => setAdding(false)} title="قائمة جديدة">
        <form onSubmit={add} className="flex flex-col gap-4">
          <Field label="اسم القائمة" hint="مثال: قائمة الإفطار، قائمة رمضان">
            <Input value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
          </Field>
          {error && <ErrorNote>{error}</ErrorNote>}
          <Button busy={busy} busyText="جارٍ الإنشاء…" type="submit" disabled={busy}>
            إنشاء
          </Button>
        </form>
      </Modal>

      {scheduling && (
        <ScheduleModal
          menu={scheduling}
          onClose={() => setScheduling(null)}
          onSave={async (from, to) => {
            await setWindow(scheduling, from, to);
            setScheduling(null);
          }}
        />
      )}
    </div>
  );
}

/* ── نافذة عرض القائمة ────────────────────────────────────────────── */

/** إعدادات جاهزة — التاجر يريد «فطور رمضان» لا أن يحسب الساعات. */
const WINDOW_PRESETS = [
  { label: "🌙 فطور رمضان", from: "18:00", to: "23:59" },
  { label: "🌃 سحور", from: "23:00", to: "03:30" },
  { label: "🍳 فطور الصباح", from: "06:00", to: "11:30" },
  { label: "🌞 غداء", from: "12:00", to: "17:00" },
];

function ScheduleModal({
  menu,
  onClose,
  onSave,
}: {
  menu: Menu;
  onClose: () => void;
  onSave: (from: string | null, to: string | null) => Promise<void>;
}) {
  const [from, setFrom] = useState(menu.window_from ?? "");
  const [to, setTo] = useState(menu.window_to ?? "");
  const [busy, setBusy] = useState(false);

  const half = Boolean(from) !== Boolean(to);

  async function save(clear = false) {
    setBusy(true);
    try {
      await onSave(clear ? null : from || null, clear ? null : to || null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`وقت عرض «${menu.name}»`}>
      <div className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-dim">
          خارج هذا الوقت تختفي القائمة من المنيو تلقائياً — بتوقيت الرياض. اتركه
          فارغاً لتظهر دائماً.
        </p>

        <div className="flex flex-wrap gap-2">
          {WINDOW_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setFrom(p.from);
                setTo(p.to);
              }}
              className="rounded-xl border border-line-gold px-3 py-1.5 text-xs font-bold text-ink hover:bg-gold/10"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="من">
            <Input type="time" dir="ltr" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="إلى">
            <Input type="time" dir="ltr" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>

        {half && (
          <ErrorNote>اضبط الوقتين معاً — نافذة بطرف واحد لا معنى لها.</ErrorNote>
        )}
        {from && to && from > to && (
          <p className="text-xs text-dim">
            ℹ️ فترة تعبر منتصف الليل — ستظهر من <span dir="ltr">{from}</span> حتى{" "}
            <span dir="ltr">{to}</span> من اليوم التالي.
          </p>
        )}

        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="ghost" onClick={() => save(true)} disabled={busy}>
            اعرضها دائماً
          </Button>
          <Button busy={busy} onClick={() => save()} disabled={busy || half}>
            حفظ التوقيت
          </Button>
        </div>
      </div>
    </Modal>
  );
}
