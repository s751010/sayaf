/**
 * `menu-translate` — يترجم ما تغيّر في منيو مطعم إلى اللغات التي فعّلها التاجر.
 *
 * ═══ الفكرة (طلب المالك ٢٠٢٦/١٢/٠٤) ═══
 *
 * التاجر يكتب بالعربية وحدها. بعد كل حفظ تُنادى هذه الدالّة، فتقارن بصمة
 * النصّ العربي لكل طبق (`_shared/i18n-src.ts`) بما تُرجم منه آخر مرّة،
 * وتترجم **المتغيّر وحده** — منيو بخمسين طبقاً وعشر لغات يُترجم مرّة، ثم
 * تعديل سعرٍ لا يكلّف شيئاً، وتعديل اسم طبقٍ يكلّف ذلك الطبق.
 *
 * ═══ النموذج ═══
 *
 * Gemini بالمفتاح نفسه الذي تقرأ به `menu-scan` المنيو من صورة
 * (`GEMINI_API_KEY`)، والمعرّف متغيّر بيئة (`MENU_TRANSLATE_MODEL`) يُبدَّل
 * بلا نشر — النماذج تموت (انظر رأس `menu-scan`). ونداءٌ واحد لكل لغة لكل
 * أربعين طبقاً، بإخراج JSON.
 *
 * ═══ ما لا يُكتب فوقه ═══
 *
 * ترجمةٌ عدّلها التاجر بيده (`manual: true`) تبقى ما دام العربي لم يتغيّر.
 * والإنجليزية القديمة المنقولة من `name_en` (يدويةٌ بلا بصمة) تُختم ببصمة
 * النصّ الحالي أوّل مرّة ولا تُترجم — كتبها التاجر، فهي أصدق من النموذج.
 *
 * ═══ الحراسة ═══
 *
 * جلسة تاجر صالحة · ملكية المطعم · حدّ معدّل للمطعم وللحساب · سقف عمل لكل
 * نداء (الباقي يُعاد بنداءٍ تالٍ: `remaining`) · قصّ أطوال الناتج.
 */
import { corsHeaders } from "../_shared/cors.ts";
import { dishSrc, fnv1a } from "../_shared/i18n-src.ts";
import { parseDishOptions } from "../_shared/options.ts";
import { isTargetLang, MODEL_LANG_NAME, type TargetLang } from "../_shared/menu-langs.ts";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const GEMINI = Deno.env.get("GEMINI_API_KEY") ?? "";
const MODEL = Deno.env.get("MENU_TRANSLATE_MODEL") ?? Deno.env.get("MENU_SCAN_MODEL") ?? "gemini-3.5-flash-lite";

/** أطباق في النداء الواحد للنموذج، وسقف (طبق × لغة) لكل نداء للدالّة. */
const CHUNK = 40;
const MAX_UNITS = 400;

const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "content-type": "application/json" },
  });

const svc = { apikey: SERVICE, authorization: `Bearer ${SERVICE}`, "content-type": "application/json" };

type DishRow = {
  id: string;
  name: string;
  description: string | null;
  options: string | null;
  category: string | null;
  i18n: Record<string, DishI18n> | null;
};
type DishI18n = { name?: string; description?: string | null; options?: string[]; src?: string; manual?: boolean };
type RestI18n = { categories?: Record<string, string>; allergens_text?: string | null; allergens_src?: string };

function prompt(lang: TargetLang): string {
  const L = MODEL_LANG_NAME[lang];
  return `You translate a Saudi restaurant menu from Arabic into ${L}.
Return JSON only, exactly this shape:
{"items":[{"k":"<same k>","name":"...","description":"... or null","options":["..."]}],"categories":{"<arabic title>":"<translation>"},"allergens_text":"... or null"}

Rules:
- Dish names: for traditional Saudi / Arabic / Middle-Eastern dishes (e.g. كبسة، مندي، مطازيز، جريش، شاورما، فول، شكشوكة، كنافة) write the well-known name in ${L} (transliterated in ${L} script when the script is not Latin, e.g. "Kabsa"). If a ${L} reader would not understand it, add a very short explanation in parentheses (at most 4 words). Otherwise translate the meaning naturally (e.g. "دجاج مشوي" → the ${L} for "Grilled chicken").
- Keep brand names, sizes, quantities and numbers exactly. Never add ingredients, health claims or any information that is not in the Arabic.
- "description": translate faithfully and concisely. If it is null, return null.
- "options": translate each option, same order and same count.
- "categories": translate each menu section title naturally.
- "allergens_text": translate faithfully, or null if given null.
- Natural, appetizing menu wording — not word-for-word.`;
}

async function callModel(lang: TargetLang, input: unknown): Promise<Record<string, unknown> | null> {
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt(lang) }, { text: JSON.stringify(input) }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
    },
  );
  if (!r.ok) {
    console.error("menu-translate model", lang, r.status, (await r.text().catch(() => "")).slice(0, 300));
    return null;
  }
  const j = await r.json();
  const raw: string = j?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    return JSON.parse(m[0]);
  } catch {
    return null;
  }
}

const str = (v: unknown, max: number): string | null => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : "";
  return s && s.toLowerCase() !== "null" ? s : null;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "method" }, 405);

  // ── جلسة التاجر ────────────────────────────────────────────────────
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token || token === ANON) return json(req, { error: "unauthorized" }, 401);
  const who = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: ANON, authorization: `Bearer ${token}` } });
  if (!who.ok) return json(req, { error: "unauthorized" }, 401);
  const uid: string | undefined = (await who.json())?.id;
  if (!uid) return json(req, { error: "unauthorized" }, 401);
  if (!GEMINI) return json(req, { error: "not_configured", message: "الترجمة غير مفعّلة بعد." }, 503);

  let body: { restaurant_id?: string };
  try {
    body = await req.json();
  } catch {
    return json(req, { error: "bad_json" }, 400);
  }
  const rid = String(body.restaurant_id ?? "");
  // شكل المعرّف قبل أي استعلام — نفس حارس `menu-scan` (حقن `&` في PostgREST).
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rid)) {
    return json(req, { error: "forbidden" }, 403);
  }

  // ── المطعم وملكيته ─────────────────────────────────────────────────
  const rows = await fetch(
    `${URL_}/rest/v1/restaurants?id=eq.${rid}&select=id,user_id,menu_languages,english_enabled,category_order,allergens_text,i18n`,
    { headers: svc },
  ).then((r) => r.json());
  const rest = Array.isArray(rows) ? rows[0] : null;
  if (!rest || rest.user_id !== uid) return json(req, { error: "forbidden" }, 403);

  const langs = [
    ...new Set<string>([...(rest.menu_languages ?? []), ...(rest.english_enabled ? ["en"] : [])]),
  ].filter(isTargetLang);
  if (!langs.length) return json(req, { ok: true, languages: [], translated: 0, remaining: 0 });

  // ── حدّ المعدّل — فشل العدّاد رفضٌ لا سماح (كما في `menu-scan`) ────
  for (const [scope, key, limit] of [
    ["menu_translate", rid, 30],
    ["menu_translate_user", uid, 60],
  ] as const) {
    const hit = await fetch(`${URL_}/rest/v1/rpc/abuse_hit`, {
      method: "POST",
      headers: svc,
      body: JSON.stringify({ p_scope: scope, p_key: key, p_limit: limit, p_minutes: 60 }),
    });
    if (!hit.ok) return json(req, { error: "rate_unavailable" }, 503);
    if ((await hit.json()) === false) {
      return json(req, { error: "rate_limited", message: "ترجمات كثيرة خلال ساعة — تكمل تلقائياً بعد قليل." }, 429);
    }
  }

  // ── ما تغيّر ───────────────────────────────────────────────────────
  const dishes: DishRow[] = await fetch(
    `${URL_}/rest/v1/dishes?restaurant_id=eq.${rid}&select=id,name,description,options,category,i18n&order=sort_order.asc&limit=1000`,
    { headers: svc },
  ).then((r) => r.json());
  if (!Array.isArray(dishes)) return json(req, { error: "load_failed" }, 502);

  const restI18n: Record<string, RestI18n> = rest.i18n && typeof rest.i18n === "object" ? rest.i18n : {};
  let order: string[] = [];
  try {
    order = Array.isArray(rest.category_order) ? rest.category_order : JSON.parse(rest.category_order ?? "[]");
  } catch { /* نصّ قديم — يُتجاهل */ }
  const cats = [...new Set([...order, ...dishes.map((d) => d.category ?? "")].map((c) => String(c).trim()).filter(Boolean))];
  const allergens = (rest.allergens_text ?? "").trim();
  const allergensSrc = allergens ? fnv1a(allergens) : "";

  const dishPatch: Record<string, Record<string, DishI18n>> = {};
  const restPatch: Record<string, RestI18n> = {};
  let units = 0;
  let remaining = 0;
  let translated = 0;

  await Promise.all(
    langs.map(async (lang) => {
      const todo: DishRow[] = [];
      for (const d of dishes) {
        const cur = d.i18n?.[lang];
        const src = dishSrc(d);
        if (cur?.src === src) continue;
        // يدويةٌ قديمة بلا بصمة (من `name_en`) — تُختم ولا تُترجم.
        if (cur?.manual && !cur.src) {
          (dishPatch[d.id] ??= {})[lang] = { ...cur, src };
          continue;
        }
        todo.push(d);
      }
      const known = restI18n[lang]?.categories ?? {};
      const catTodo = cats.filter((c) => !known[c]);
      const allergensTodo = !!allergens && restI18n[lang]?.allergens_src !== allergensSrc;

      // سقف العمل لكل نداء — والباقي يُبلَّغ فتعيد الواجهة النداء.
      const room = Math.max(0, MAX_UNITS - units);
      const take = todo.slice(0, room);
      units += take.length;
      remaining += todo.length - take.length;

      const chunks: DishRow[][] = [];
      for (let i = 0; i < take.length; i += CHUNK) chunks.push(take.slice(i, i + CHUNK));
      if (!chunks.length && (catTodo.length || allergensTodo)) chunks.push([]);

      const newCats: Record<string, string> = {};
      let newAllergens: string | null | undefined;
      for (const [ci, chunk] of chunks.entries()) {
        const first = ci === 0;
        const input = {
          items: chunk.map((d, i) => ({
            k: String(i),
            name: d.name,
            description: d.description ?? null,
            options: parseDishOptions(d.options).map((o) => o.name),
          })),
          categories: first ? catTodo : [],
          allergens_text: first && allergensTodo ? allergens : null,
        };
        const out = await callModel(lang, input);
        if (!out) {
          remaining += chunk.length;
          continue;
        }
        const items = Array.isArray(out.items) ? (out.items as Record<string, unknown>[]) : [];
        for (const it of items) {
          const idx = Number(it.k);
          const d = chunk[idx];
          const name = str(it.name, 160);
          if (!d || !name) continue;
          const srcOpts = input.items[idx].options;
          const opts = Array.isArray(it.options) ? it.options.map((o) => str(o, 80) ?? "") : [];
          (dishPatch[d.id] ??= {})[lang] = {
            name,
            description: d.description ? str(it.description, 600) : null,
            ...(srcOpts.length && opts.length === srcOpts.length && opts.every(Boolean) ? { options: opts } : {}),
            src: dishSrc(d),
          };
          translated++;
        }
        if (first) {
          const c = out.categories && typeof out.categories === "object" ? (out.categories as Record<string, unknown>) : {};
          for (const k of catTodo) {
            const v = str(c[k], 80);
            if (v) newCats[k] = v;
          }
          if (allergensTodo) newAllergens = str(out.allergens_text, 1200);
        }
      }

      if (Object.keys(newCats).length || newAllergens !== undefined) {
        restPatch[lang] = {
          ...restI18n[lang],
          categories: { ...known, ...newCats },
          ...(newAllergens !== undefined ? { allergens_text: newAllergens, allergens_src: allergensSrc } : {}),
        };
      }
    }),
  );

  // ── الكتابة ────────────────────────────────────────────────────────
  if (Object.keys(dishPatch).length) {
    const w = await fetch(`${URL_}/rest/v1/rpc/apply_dish_i18n`, {
      method: "POST",
      headers: svc,
      body: JSON.stringify({ p_restaurant: rid, p: dishPatch }),
    });
    if (!w.ok) {
      console.error("apply_dish_i18n", w.status, await w.text().catch(() => ""));
      return json(req, { error: "write_failed" }, 502);
    }
  }
  if (Object.keys(restPatch).length) {
    const w = await fetch(`${URL_}/rest/v1/restaurants?id=eq.${rid}`, {
      method: "PATCH",
      headers: { ...svc, Prefer: "return=minimal" },
      body: JSON.stringify({ i18n: { ...restI18n, ...restPatch } }),
    });
    if (!w.ok) console.error("restaurants i18n", w.status, await w.text().catch(() => ""));
  }

  return json(req, { ok: true, languages: langs, translated, remaining, model: MODEL });
});
