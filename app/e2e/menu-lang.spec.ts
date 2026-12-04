/**
 * الترجمة التلقائية في منيو الزبون (٢٠٢٦/١٢/٠٤): جوالٌ بالأردية يفتح المنيو
 * بالأردية ومن اليمين، والمبدّل يعرض كل لغةٍ باسمها، والإنجليزية تأخذ اتجاهها.
 */
import { expect, test, type Page } from "@playwright/test";
import { watch } from "./watch";

const SLUG = "e2e-lang";
const RID = "00000000-0000-4000-8000-0000000000c1";
const MID = "00000000-0000-4000-8000-0000000000c2";
const day = { open: true, from: "00:00", to: "23:59" };

const restaurant = {
  id: RID, name: "مطعم اللغات", slug: SLUG, type: "مطعم", logo: "🍽️",
  english_enabled: true, menu_languages: ["en", "ur"], accepting_orders: false, online_payment_enabled: false,
  working_hours: JSON.stringify({ sat: day, sun: day, mon: day, tue: day, wed: day, thu: day, fri: day }),
  i18n: { ur: { categories: { "أطباق رئيسية": "مین کورس" } }, en: { categories: { "أطباق رئيسية": "Mains" } } },
};
const menus = [{ id: MID, restaurant_id: RID, name: "القائمة", theme: "dark-gold", active: true, created_at: "2026-10-01T00:00:00Z" }];
const dishes = [
  {
    id: "k1", menu_id: MID, restaurant_id: RID, name: "كبسة لحم", category: "أطباق رئيسية", price: 45, available: true, sort_order: 0,
    i18n: { ur: { name: "مٹن کبسہ", src: "x" }, en: { name: "Lamb Kabsa", src: "x" } },
  },
];

async function mock(page: Page) {
  await page.route(/supabase\.co/, async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;
    const table = p.split("/rest/v1/")[1] ?? "";
    let body: unknown = [];
    if (p.includes("/rpc/")) body = null;
    else if (req.method() === "GET") {
      if (table.startsWith("restaurants")) body = [restaurant];
      else if (table.startsWith("menus")) body = menus;
      else if (table.startsWith("dishes")) body = dishes;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
}

test.describe("جوالٌ بالأردية", () => {
  test.use({ locale: "ur-PK" });

  test("يفتح المنيو بالأردية ومن اليمين، والمبدّل يبدّل إلى الإنجليزية", async ({ page }) => {
    const { crashes } = watch(page);
    await mock(page);
    await page.goto(`/${SLUG}`);

    await expect(page.getByText("مٹن کبسہ").first()).toBeVisible();
    await expect(page.getByText("مین کورس").first()).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "ur");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

    // ثلاث لغات ⇒ زرٌّ واحد يفتح القائمة، وكل لغةٍ باسمها.
    await page.getByRole("button", { name: /Language/ }).click();
    const list = page.getByRole("listbox");
    for (const name of ["العربية", "English", "اردو"]) {
      await expect(list.getByRole("option", { name: new RegExp(name) })).toBeVisible();
    }
    await list.getByRole("option", { name: /English/ }).click();

    await expect(page.getByText("Lamb Kabsa").first()).toBeVisible();
    await expect(page.getByText("Mains").first()).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    // الاختيار يبقى للزيارة التالية.
    expect(await page.evaluate(() => localStorage.getItem("cm2_menu_lang"))).toBe("en");

    expect(crashes, crashes.join("\n")).toEqual([]);
  });
});

test.describe("جوالٌ بلغةٍ لم يفعّلها المطعم", () => {
  test.use({ locale: "hi-IN" });

  test("يبقى بالعربية", async ({ page }) => {
    await mock(page);
    await page.goto(`/${SLUG}`);
    await expect(page.getByText("كبسة لحم").first()).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });
});

test("رابطٌ بـ`?lang=ur` يفتح الأردية مهما كانت لغة الجهاز", async ({ page }) => {
  await mock(page);
  await page.goto(`/${SLUG}?lang=ur`);
  await expect(page.getByText("مٹن کبسہ").first()).toBeVisible();
});
