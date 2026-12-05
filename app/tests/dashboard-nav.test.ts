/**
 * شريط اللوحة — **لا شاشة تختفي حين يُفعّل التاجر ميزة**.
 *
 * ═══ لماذا وُجد هذا الفحص ═══
 *
 * كانت «الطلبات» تحلّ **محلّ** «التحليلات» عند ربط بوّابة دفع، بحجّة أن ستّة
 * عناصر تسع ٣٩٠px وسابعها يفيض. وكلفة ذلك ظهرت عند المالك نفسه:
 *
 *  ١. شاشة الأرقام تختفي بلا أن يطلب أحد إخفاءها.
 *  ٢. **وشاشة الولاء معها** — وهي لا تُبلَغ إلا من تبويبات التحليلات
 *     (`InsightTabs`)، فمسارها `/dashboard/loyalty` يبقى يعمل ولا يقود إليه
 *     رابطٌ واحد.
 *
 * أي أن ربط بوّابة الدفع كان يُطفئ شاشتين، إحداهما هي التي تُعيد الزبون.
 * والفيض نفسه معالَجٌ أصلاً في `ScrollRow`.
 *
 * فالقاعدة المحروسة هنا: **تفعيل ميزة يزيد ولا ينقص**.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DASHBOARD_NAV,
  FOUNDER_ITEM,
  ORDERS_ITEM,
  buildDashboardNav,
  isNavActive,
  MOBILE_SLOTS,
  splitMobileNav,
} from "@/lib/nav";

const paths = (ordersOn: boolean, founder: boolean | null = false) =>
  buildDashboardNav({ ordersOn, founder }).map((n) => n.to);

describe("التحليلات لا تختفي بحال", () => {
  it("موجودة بلا بوّابة دفع", () => {
    expect(paths(false)).toContain("/dashboard/analytics");
  });

  it("وموجودة **مع** بوّابة الدفع — وهذا ما كان مكسوراً", () => {
    expect(paths(true)).toContain("/dashboard/analytics");
  });

  it("والولاء يبقى مبلوغاً: بابه هو التحليلات", () => {
    // `InsightTabs` تعرض «الأرقام» و«الولاء» داخل قسم التحليلات؛ فبقاء الباب
    // هو بقاء الشاشتين. ولو صار للولاء عنصرٌ مستقلّ فلْيُضَف هنا صراحةً.
    for (const on of [false, true]) {
      expect(paths(on)).toContain("/dashboard/analytics");
    }
  });
});

describe("الطلبات تُضاف لمن ربط بوّابة — ولا تُبدّل شيئاً", () => {
  it("لا تظهر بلا بوّابة", () => {
    expect(paths(false)).not.toContain(ORDERS_ITEM.to);
  });

  it("تظهر مع البوّابة، وبعد التحليلات مباشرةً", () => {
    const p = paths(true);
    expect(p).toContain(ORDERS_ITEM.to);
    expect(p.indexOf(ORDERS_ITEM.to)).toBe(p.indexOf("/dashboard/analytics") + 1);
  });

  it("تفعيل البوّابة **يزيد** عنصراً ولا يحذف واحداً", () => {
    const off = paths(false);
    const on = paths(true);
    expect(on).toHaveLength(off.length + 1);
    for (const item of off) expect(on).toContain(item);
  });
});

describe("لوحة المؤسّس", () => {
  it("لا تظهر قبل أن يُحسم القرار (null) ولا لغير المؤسّس", () => {
    expect(paths(false, null)).not.toContain(FOUNDER_ITEM.to);
    expect(paths(false, false)).not.toContain(FOUNDER_ITEM.to);
  });

  it("تُلحق آخر الشريط للمؤسّس — وسبعة عناصر حالةٌ قائمة لا افتراض", () => {
    const p = paths(true, true);
    expect(p[p.length - 1]).toBe(FOUNDER_ITEM.to);
    expect(p.length).toBe(DASHBOARD_NAV.length + 2);
  });
});

describe("شارة الطلبات الجديدة", () => {
  const ordersItem = (ordersOn: boolean, newOrders?: number) =>
    buildDashboardNav({ ordersOn, founder: false, newOrders }).find(
      (n) => n.to === ORDERS_ITEM.to
    );

  it("تظهر على «الطلبات» بعدد ما لم يُرَ — وعليها وحدها", () => {
    const items = buildDashboardNav({ ordersOn: true, founder: false, newOrders: 3 });
    expect(items.find((n) => n.to === ORDERS_ITEM.to)?.badge).toBe("3");
    expect(items.filter((n) => n.badge)).toHaveLength(1);
  });

  it("لا شارة للصفر ولا قبل أن يُحسب العدد", () => {
    expect(ordersItem(true, 0)?.badge).toBeUndefined();
    expect(ordersItem(true)?.badge).toBeUndefined();
  });

  it("«9+» فوق التسعة — الشارة تُلمح ولا تمدّ الشريط", () => {
    expect(ordersItem(true, 40)?.badge).toBe("9+");
  });

  it("طلبٌ جديد لم يُرَ يُظهر «الطلبات» ولو أُطفئت البوّابة — وبلا طلب تبقى مخفيّة", () => {
    expect(ordersItem(false, 2)?.badge).toBe("2");
    expect(ordersItem(false, 0)).toBeUndefined();
    expect(ordersItem(false)).toBeUndefined();
  });

  it("لا تُعدّل العنصر المشترك نفسه (نسخةٌ لا تحوير)", () => {
    ordersItem(true, 5);
    expect(ORDERS_ITEM.badge).toBeUndefined();
  });
});

/**
 * أبواب الأقسام تُضاء في تبويباتها كلّها — كان «الأسبوع» و«الولاء» و«أكواد QR»
 * و«عدّة الطباعة» تُفتح والشريط بلا عنصرٍ مُضاء. والقائمة تُقرأ من تبويبات
 * `Tabs.tsx` نفسها: تبويبٌ جديد بلا باب يُسقط هذا الفحص.
 */
describe("isNavActive — أبواب الأقسام", () => {
  const item = (to: string) => DASHBOARD_NAV.find((n) => n.to === to)!;
  const tabs = readFileSync(new URL("../src/pages/dashboard/Tabs.tsx", import.meta.url), "utf8");
  const tabPaths = [...tabs.matchAll(/to: "(\/dashboard\/[a-z-]+)"/g)].map((m) => m[1]);

  it("كل تبويب يُضيء عنصراً واحداً بالضبط في الشريط", () => {
    expect(tabPaths.length).toBeGreaterThan(5);
    for (const p of tabPaths) {
      const lit = DASHBOARD_NAV.filter((n) => isNavActive(n, p)).map((n) => n.label);
      expect(lit, p).toHaveLength(1);
    }
  });

  it("الطباعة والتحليلات في تبويباتهما", () => {
    for (const p of ["/dashboard/qr", "/dashboard/print", "/dashboard/kit", "/dashboard/cards"]) {
      expect(isNavActive(item("/dashboard/kit"), p), p).toBe(true);
    }
    for (const p of ["/dashboard/report", "/dashboard/loyalty", "/dashboard/analytics"]) {
      expect(isNavActive(item("/dashboard/analytics"), p), p).toBe(true);
    }
  });

  it("الرئيسية تامّة المطابقة، ولا بادئة تتسرّب (`/dashboard/printer` ليس `print`)", () => {
    expect(isNavActive(item("/dashboard"), "/dashboard")).toBe(true);
    expect(isNavActive(item("/dashboard"), "/dashboard/dishes")).toBe(false);
    expect(isNavActive(item("/dashboard/kit"), "/dashboard/printer")).toBe(false);
    expect(isNavActive(item("/dashboard/kit"), "/dashboard/kitchen")).toBe(false);
  });
});

describe("الجوال: أربعة في الأسفل + «المزيد»", () => {
  const all = (ordersOn: boolean, founder = false, newOrders = 0) =>
    buildDashboardNav({ ordersOn, founder, newOrders });

  it("لا يضيع عنصر: الأسفل + «المزيد» = الشريط كلّه", () => {
    for (const on of [false, true]) {
      for (const f of [false, true]) {
        const nav = all(on, f);
        const { primary, more } = splitMobileNav(nav);
        expect(primary).toHaveLength(MOBILE_SLOTS);
        expect([...primary, ...more].map((n) => n.to).sort()).toEqual(nav.map((n) => n.to).sort());
      }
    }
  });

  it("الرئيسية ومنيوي دائماً في الأسفل، والطلبات معهما حين تظهر", () => {
    expect(splitMobileNav(all(false)).primary.map((n) => n.to)).toEqual([
      "/dashboard",
      "/dashboard/dishes",
      "/dashboard/design",
      "/dashboard/kit",
    ]);
    expect(splitMobileNav(all(true)).primary.map((n) => n.to)).toEqual([
      "/dashboard",
      "/dashboard/dishes",
      "/dashboard/orders",
      "/dashboard/design",
    ]);
  });

  it("شارة عنصرٍ في «المزيد» تظهر على زرّه", () => {
    // الطلبات في الأسفل حين تظهر — فلا شارة على «المزيد»
    expect(splitMobileNav(all(true, false, 3)).moreBadge).toBeUndefined();
    const fake = [...all(false), { to: "/x", label: "س", icon: "home" as const, badge: "2" }];
    expect(splitMobileNav(fake).moreBadge).toBe("2");
  });
});
