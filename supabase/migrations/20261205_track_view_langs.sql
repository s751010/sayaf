-- عدّاد المشاهدة يحفظ لغة الزبون كما هي — لا «عربي أو إنجليزي» فقط.
--
-- منذ الترجمة التلقائية (٢٠٢٦/١٢/٠٤) يفتح الزبون المنيو بعشر لغات، وكانت
-- `track_view` تكتب كلّ ما ليس `en` عربياً: زبونٌ يقرأ بالأردية يُعدّ عربياً،
-- فيقرأ التاجر في «لغة العرض» أن لا أحد يحتاج لغةً غير الإنجليزية.
-- القائمة نفسها في قيد `restaurants_menu_languages_known` + العربية.
create or replace function public.track_view(
  p_menu_id uuid,
  p_dish_id uuid default null,
  p_table text default null,
  p_lang text default 'ar'
) returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_owner uuid;
  v_now timestamp := now() at time zone 'Asia/Riyadh';
  v_date date := v_now::date;
  v_hour int := extract(hour from v_now)::int;
  v_table text := nullif(left(coalesce(p_table, ''), 20), '');
  v_lang text := case
    when p_lang in ('ar','en','ur','hi','bn','tl','id','tr','fr','zh') then p_lang
    else 'ar'
  end;
begin
  select m.user_id into v_owner from public.menus m where m.id = p_menu_id;
  if not found then return; end if;

  -- الطبق يجب أن يكون في هذه القائمة: وإلا صار العدّاد قابلاً للحقن.
  if p_dish_id is not null
     and not exists (select 1 from public.dishes d
                     where d.id = p_dish_id and d.menu_id = p_menu_id) then
    return;
  end if;

  if p_dish_id is null then
    insert into public.analytics (menu_id, user_id, date, hour, views, table_no, lang)
    values (p_menu_id, v_owner, v_date, v_hour, 1, v_table, v_lang)
    on conflict (menu_id, date, hour) where dish_id is null
    do update set views = coalesce(public.analytics.views, 0) + 1;
  else
    insert into public.analytics (menu_id, user_id, date, hour, views, table_no, lang, dish_id)
    values (p_menu_id, v_owner, v_date, v_hour, 1, v_table, v_lang, p_dish_id)
    on conflict (menu_id, date, hour, dish_id) where dish_id is not null
    do update set views = coalesce(public.analytics.views, 0) + 1;
  end if;
end;
$function$;
