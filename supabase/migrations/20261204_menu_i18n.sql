-- الترجمة التلقائية للمنيو (٢٠٢٦/١٢/٠٤) — بطلب المالك:
-- «كتبتها عربي تتحول على اللغات اللي التاجر يختارها».
--
-- التاجر يكتب بالعربية وحدها. ودالّة الحافة `menu-translate` تترجم ما تغيّر
-- إلى اللغات التي فعّلها (Gemini، المفتاح نفسه الذي تقرأ به `menu-scan`)،
-- وتكتب الناتج هنا. والمنيو يعرض لغة جوال الزبون إن كانت مفعّلة.
--
-- ═══ الشكل ═══
--
--   restaurants.menu_languages  text[]  اللغات الإضافية (العربية ضمنية دائماً)
--   dishes.i18n       jsonb  {"<lang>": {"name","description","options":[...],"src","manual"?}}
--   restaurants.i18n  jsonb  {"<lang>": {"categories": {"<عربي>": "<ترجمة>"},
--                                        "allergens_text", "src"}}
--
-- `src` بصمة النصّ العربي الذي تُرجم منه (`_shared/i18n-src.ts` ونظيرها في
-- الواجهة): تغيّر العربي ⇐ تغيّرت البصمة ⇐ يُعاد الطبق وحده. و`manual` ترجمةٌ
-- عدّلها التاجر بيده — لا يكتب فوقها المترجم ما دام العربي لم يتغيّر.
--
-- ═══ القاعدة (و) بشقّيها في دفعةٍ واحدة ═══
--
-- الأعمدة الثلاثة يراها الزبون، فتُمنح لـanon هنا **ومعها** تُضاف إلى
-- `PUBLIC_*_COLS` في الواجهة. والهجرة تُطبَّق **قبل** دمج الواجهة: قائمةٌ
-- عامّة تطلب عموداً بلا منح تُطفئ منيوهات الجميع.

alter table public.restaurants
  add column if not exists menu_languages text[] not null default '{}',
  add column if not exists i18n jsonb not null default '{}'::jsonb;

alter table public.dishes
  add column if not exists i18n jsonb not null default '{}'::jsonb;

-- قائمة بيضاء للّغات — حرفٌ خاطئ في عمود يقرؤه كل زائر لا يصل القاعدة.
alter table public.restaurants drop constraint if exists restaurants_menu_languages_known;
alter table public.restaurants add constraint restaurants_menu_languages_known
  check (menu_languages <@ array['en','ur','hi','bn','tl','id','tr','fr','zh']::text[]);

grant select (menu_languages, i18n) on public.restaurants to anon;
grant select (i18n) on public.dishes to anon;

-- الإنجليزية اليدوية القديمة (`name_en`/`description_en`) تنتقل ترجمةً يدويةً
-- محفوظة — لا يكتب فوقها المترجم. والمطعم الذي فعّل الإنجليزية تبقى له.
update public.dishes
set i18n = jsonb_build_object('en', jsonb_strip_nulls(jsonb_build_object(
  'name', name_en, 'description', description_en, 'manual', true)))
where coalesce(name_en, '') <> '' and not (i18n ? 'en');

update public.restaurants
set menu_languages = array['en']
where english_enabled = true and menu_languages = '{}';

-- كتابة الترجمات دفعةً واحدة: `{"<dish_id>": {"<lang>": {...}}}` يُدمج فوق
-- الموجود لغةً لغة (اللغة المكتوبة تحلّ محلّ نظيرتها، والباقي يبقى). لمفتاح
-- الخدمة وحده — `menu-translate` تتحقّق من الملكية قبلها.
create or replace function public.apply_dish_i18n(p_restaurant uuid, p jsonb)
returns integer
language sql
security definer
set search_path = ''
as $$
  with upd as (
    update public.dishes d
    set i18n = d.i18n || x.value
    from jsonb_each(p) x
    where d.id = x.key::uuid
      and d.restaurant_id = p_restaurant
      and jsonb_typeof(x.value) = 'object'
    returning 1
  )
  select count(*)::integer from upd
$$;

revoke all on function public.apply_dish_i18n(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.apply_dish_i18n(uuid, jsonb) to service_role;
