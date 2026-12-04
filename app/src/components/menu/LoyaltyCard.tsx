/**
 * بطاقة الولاء داخل صفحة المنيو — انضمام الزبون ومتابعة طوابعه.
 *
 * البطاقة تُحفظ **محلياً** بمفتاح `cm2_loyalty_<id>`: الزبون بلا حساب، فلا
 * سبيل لربطه بصفّه في القاعدة إلا بما يبقى على جهازه.
 */
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { mFont } from "@/components/menu/chrome";
import { getLoyaltyCustomer, joinLoyalty, reportSilentFailure } from "@/lib/data";
import { getJSON, setJSON } from "@/lib/storage";
import type { LoyaltyCustomer, Restaurant } from "@/lib/types";
import { L } from "@/lib/menuLang";

type LocalCard = { id: string; name: string };

export function LoyaltyCard({ restaurant, en }: { restaurant: Restaurant; en: boolean }) {
  const storeKey = `cm2_loyalty_${restaurant.id}`;
  const [card, setCard] = useState<LocalCard | null>(() => getJSON<LocalCard>(storeKey));
  const [customer, setCustomer] = useState<LoyaltyCustomer | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    // بطاقة زبونٍ لا تُقرأ = أختامه تختفي من أمامه. صامتٌ له، لا لنا.
    if (card)
      getLoyaltyCustomer(card.id)
        .then(setCustomer)
        .catch((e) => reportSilentFailure("getLoyaltyCustomer", e));
  }, [card]);

  // الهدف يأتي من قاعدة البيانات وقد يكون سالباً أو كسرياً في صفوف قديمة/مستوردة،
  // و`Array(-1)` يرمي RangeError فيُسقط منيو الزبون كاملاً. نحصره في مدى معقول.
  const goal = Math.min(20, Math.max(1, Math.round(restaurant.loyalty_goal ?? 5)));
  const stamps = customer?.stamps ?? 0;

  async function join() {
    if (!name.trim()) return setMsg(en ? L("Enter your name") : "أدخل اسمك");
    if (!phone.trim()) return setMsg(en ? L("Enter your phone") : "أدخل رقم جوالك");
    setBusy(true);
    setMsg("");
    try {
      const c = await joinLoyalty({
        restaurant_id: restaurant.id,
        name: name.trim(),
        phone: phone.trim(),
      });
      const local = { id: c.id, name: c.name ?? name.trim() };
      setJSON(storeKey, local);
      setCard(local);
      setCustomer(c);
    } catch {
      setMsg(en ? L("Couldn't join. Try again.") : "تعذّر الانضمام. حاول مجدداً.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="mx-auto mt-8 w-full max-w-md border p-5"
      style={{
        borderColor: "var(--m-border)",
        background: "var(--m-surface)",
        borderRadius: "calc(var(--m-radius) * 1.2)",
      }}
    >
      <p className="text-center font-black" style={{ color: "var(--m-text)", ...mFont }}>
        💛 {en ? L("Loyalty Card") : "بطاقة الولاء"}
      </p>
      <p className="mt-1 text-center text-xs" style={{ color: "var(--m-muted)" }}>
        {en
          ? L("{n} visits → {reward}", { n: goal, reward: restaurant.loyalty_reward ?? L("a reward") })
          : `${goal} زيارات → ${restaurant.loyalty_reward ?? "مكافأة"}`}
      </p>

      {!card ? (
        <div className="mt-4 flex flex-col gap-2.5">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={en ? L("Your name") : "اسمك"}
            className="min-h-11 rounded-xl border bg-transparent px-3.5 py-2.5 text-sm"
            style={{ borderColor: "var(--m-border)", color: "var(--m-text)" }}
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^\d+]/g, ""))}
            placeholder={en ? L("Phone number") : "رقم الجوال"}
            dir="ltr"
            inputMode="tel"
            className="min-h-11 rounded-xl border bg-transparent px-3.5 py-2.5 text-sm"
            style={{ borderColor: "var(--m-border)", color: "var(--m-text)" }}
          />
          {/* الموافقة صريحة في نصّ الزرّ نفسه: «انضم» بعد هذا السطر هي الموافقة. */}
          <p className="text-[11px] leading-relaxed" style={{ color: "var(--m-muted)" }}>
            {en
              ? L("By joining, you agree this restaurant keeps your name and mobile to track your stamps. Ask the restaurant anytime to delete them. ")
              : "بانضمامك توافق أن يحفظ المطعم اسمك وجوالك لتتبّع أختامك، ولك أن تطلب منه حذفها متى شئت. "}
            <Link to="/privacy" className="underline underline-offset-2">
              {en ? L("Privacy") : "الخصوصية"}
            </Link>
          </p>
          {msg && (
            <p className="text-center text-xs" style={{ color: "var(--m-accent-ink, var(--m-accent))" }}>
              {msg}
            </p>
          )}
          <button
            onClick={join}
            disabled={busy}
            className="min-h-11 rounded-xl py-2.5 text-sm font-black disabled:opacity-50"
            style={{ background: "var(--m-accent)", color: "var(--m-on-accent)" }}
          >
            {busy ? "…" : en ? L("Join now") : "انضم الآن"}
          </button>
        </div>
      ) : (
        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[...Array(goal)].map((_, i) => (
              <span
                key={i}
                className="flex h-9 w-9 items-center justify-center rounded-full border text-sm"
                style={
                  i < stamps
                    ? { background: "var(--m-accent)", color: "var(--m-on-accent)", borderColor: "var(--m-accent)" }
                    : { borderColor: "var(--m-border)", color: "var(--m-muted)" }
                }
              >
                {i < stamps ? "✓" : i + 1}
              </span>
            ))}
          </div>
          <p className="mt-3 text-center text-xs" style={{ color: "var(--m-muted)" }}>
            {stamps >= goal
              ? en
                ? L("🎉 Reward unlocked! Show this to the staff.")
                : "🎉 استحققت المكافأة! أرِ هذه البطاقة لموظف المطعم."
              : en
                ? L("{n} visits left — staff stamps your card on each visit.", { n: goal - stamps })
                : `باقي ${goal - stamps} زيارة — الموظف يختم بطاقتك عند كل زيارة.`}
          </p>
          <p className="mt-2 text-center text-xs" style={{ color: "var(--m-muted)" }}>
            {en ? L("Card holder:") : "صاحب البطاقة:"} {card.name}
          </p>
          {/* رمز البطاقة: صفحة الكاشير تقول «اطلب منه رمز بطاقته من صفحة المنيو»
              — وكانت البطاقة هنا لا تعرضه، فالرمز موجودٌ في القاعدة ولا يراه
              صاحبه. وهو أسرع للكاشير من البحث بالاسم بين متشابهين. */}
          {customer?.card_code && (
            <p className="mt-2 text-center text-xs" style={{ color: "var(--m-muted)" }}>
              {en ? L("Card code:") : "رمز بطاقتك:"}{" "}
              <span
                dir="ltr"
                className="rounded-md border px-2 py-0.5 font-mono text-sm font-black tracking-widest"
                style={{ borderColor: "var(--m-border)", color: "var(--m-text)" }}
              >
                {customer.card_code}
              </span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/* ── الصفحة ───────────────────────────────────────────────────────── */
