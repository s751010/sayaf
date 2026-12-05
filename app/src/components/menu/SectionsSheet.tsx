/**
 * «كلّ الأقسام» — المنيو كلّه في نظرة واحدة.
 *
 * الشريط اللاصق يُمرَّر أفقياً، وفي منيوٍ بعشرة أقسام لا يرى الزبون منها إلا
 * ثلاثة: لا يعرف أن «الحلويات» موجودة أصلاً حتى يمرّر إليها. هذه الشبكة تعرضها
 * كلّها دفعةً — بغلاف القسم من صور أطباقه (`sectionCover`) أو رمزه، وعدد أصنافه.
 *
 * كلّ الألوان من متغيّرات الطابع (`--m-*`)، فتلبس كلّ طابعٍ بلا سطر CSS له.
 */
import { useState } from "react";
import { MenuSheet } from "@/components/menu/chrome";
import { itemsLabel, sectionCover } from "@/components/menu/SectionHeading";
import { Icon } from "@/lib/icons";
import { categoryIcon } from "@/lib/categories";
import { L } from "@/lib/menuLang";
import { sectionLabel } from "@/lib/menuText";
import type { Dish, Restaurant } from "@/lib/types";

/** من كم قسماً يظهر الزرّ — بثلاثة يراها الزبون كلّها في الشريط نفسه. */
export const SECTIONS_SHEET_MIN = 4;

function Tile({
  name,
  dishes,
  label,
  active,
  en,
  onPick,
}: {
  name: string;
  dishes: Dish[];
  label: string;
  active: boolean;
  en: boolean;
  onPick: (name: string) => void;
}) {
  const cover = sectionCover(dishes, en);
  const [failed, setFailed] = useState(false);
  const photo = cover && !failed ? cover.src : null;
  return (
    <button
      type="button"
      onClick={() => onPick(name)}
      aria-current={active ? "true" : undefined}
      className="m-hit group relative flex min-h-[7.5rem] flex-col overflow-hidden border text-start transition-transform active:scale-[0.98]"
      style={{
        borderColor: active ? "var(--m-accent)" : "var(--m-line, var(--m-border))",
        borderWidth: active ? 2 : 1,
        borderRadius: "var(--m-radius)",
        background: "var(--m-surface, var(--m-bg))",
      }}
    >
      <div className="relative h-20 w-full overflow-hidden" style={{ background: "var(--m-bg-2)" }}>
        {photo ? (
          <img
            src={photo}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span
            className="flex h-full w-full items-center justify-center"
            style={{
              // رقعةٌ من لون التمييز لا لونٌ مكتوب — تلبس لون علامة التاجر.
              background: "color-mix(in srgb, var(--m-accent) 14%, var(--m-bg-2))",
              color: "var(--m-accent)",
            }}
          >
            <Icon name={categoryIcon(name)} size={30} />
          </span>
        )}
      </div>
      <span className="flex flex-1 flex-col justify-center gap-0.5 px-3 py-2">
        <span className="m-o-title line-clamp-1 text-sm font-black" style={{ color: "var(--m-text)" }}>
          {label}
        </span>
        <span className="text-xs" style={{ color: "var(--m-muted)" }}>
          {itemsLabel(dishes.length, en)}
        </span>
      </span>
    </button>
  );
}

export function SectionsSheet({
  restaurant,
  categories,
  active,
  en,
  onPick,
  onClose,
}: {
  restaurant: Restaurant;
  categories: { name: string; dishes: Dish[] }[];
  active: string | null;
  en: boolean;
  onPick: (name: string) => void;
  onClose: () => void;
}) {
  return (
    <MenuSheet title={en ? L("All sections") : "كل الأقسام"} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {categories.map((c) => (
          <Tile
            key={c.name}
            name={c.name}
            dishes={c.dishes}
            label={sectionLabel(restaurant, c.name, en)}
            active={active === c.name}
            en={en}
            onPick={onPick}
          />
        ))}
      </div>
    </MenuSheet>
  );
}
