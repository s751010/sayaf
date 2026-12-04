/**
 * «طبق اليوم» — بطاقة واحدة بارزة للطبق المميّز الأول.
 *
 * كان مكانها شريط أفقي من بطاقات صغيرة، وبطاقته الأخيرة تظهر **مقطوعة** عند
 * حافة الشاشة فتبدو خللاً لا تمريراً — أوضح مصدر للإحساس بأن المنيو «غير
 * مرتّب». بطاقة واحدة كاملة أنظف بصرياً وأقوى تسويقياً: عنصر واحد يقول
 * «ابدأ من هنا» بدل ستة تتزاحم.
 *
 * يقرأ `dishes.featured` الموجود — لا عمود جديد.
 */
import type { CSSProperties } from "react";
import { SafeImage } from "@/components/ui";
import type { Dish } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { Icon } from "@/lib/icons";
import { DishArtwork } from "./DishArtwork";
import { L } from "@/lib/menuLang";
import { dishName, dishDesc } from "@/lib/menuText";

const mFont: CSSProperties = { fontFamily: "var(--m-name-font, var(--m-font))" };

export function DishOfTheDay({
  dish,
  en,
  onOpen,
}: {
  dish: Dish;
  en: boolean;
  onOpen: () => void;
}) {
  const name = dishName(dish, en);
  const desc = dishDesc(dish, en);

  return (
    <button
      onClick={onOpen}
      className="m-feature m-surface flex w-full items-stretch overflow-hidden border text-start transition-transform hover:-translate-y-0.5"
      style={{
        background: "var(--m-surface)",
        borderColor: "var(--m-feature-border, var(--m-accent))",
        borderRadius: "var(--m-radius)",
      }}
    >
      {/* الصورة بطول البطاقة لا مربّعٌ ثابت: البطاقة يطولها الوصف والسعر، فكان
          المربّع يقف في أعلاها ويترك تحته شريطاً فارغاً في كل طابع (تدقيق
          ٢٠٢٦/١١/٠٧). `self-stretch` يمدّها، و`min-h` يحفظ المربّع إن قصر النصّ. */}
      <SafeImage
        src={dish.image}
        alt={name}
        className="m-img min-h-28 w-28 shrink-0 self-stretch object-cover sm:min-h-40 sm:w-40"
        wrapperClassName="min-h-28 w-28 shrink-0 self-stretch text-4xl sm:min-h-40 sm:w-40"
        style={{ background: "var(--m-bg-2)" } as CSSProperties}
        fallback={
          <DishArtwork
            name={dish.name}
            emoji={dish.emoji}
            category={dish.category}
            glyphSize={26}
            className="m-img h-full w-full"
          />
        }
      />

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-3.5">
        <span
          className="m-badge inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-black"
          style={{ background: "var(--m-accent)", color: "var(--m-on-accent)" }}
        >
          <Icon name="star" size={13} /> {en ? L("Today's pick") : "طبق اليوم"}
        </span>
        <p
          className="mt-0.5 line-clamp-2 text-lg font-black leading-snug"
          style={{ color: "var(--m-text)", ...mFont }}
        >
          {name}
        </p>
        {desc && (
          <p className="line-clamp-2 text-xs leading-relaxed" style={{ color: "var(--m-muted)" }}>
            {desc}
          </p>
        )}
        {/* `dir` على السعر وحده لا على السطر: على السطر كان يدفع السعر إلى الطرف
            الآخر من البطاقة بعيداً عن الاسم فوقه. */}
        {(dish.price ?? 0) > 0 && (
          <p className="m-price mt-1 text-base font-black" style={{ color: "var(--m-price, var(--m-accent-ink, var(--m-accent)))" }}>
            <span dir="ltr">
              {formatPrice(dish.price ?? 0)} <span className="text-[10px] font-bold">{en ? "SAR" : "ر.س"}</span>
            </span>
          </p>
        )}
      </div>
    </button>
  );
}
