"use client";

import { useNow } from "@/hooks/useNow";
import { formatDealEnd, formatTimeLeft, isEndingSoon } from "@/lib/deals/discountEnd";

/** "โปรถึง 18 ธ.ค. 01:00 น. · เหลือ 6 วัน" — เหลือน้อยเป็นสีแดง */
export function DealEndLine({ endsAt, className = "" }: { endsAt: number; className?: string }) {
  const now = useNow();
  const soon = now !== null && isEndingSoon(endsAt, now);
  return (
    <p className={`${soon ? "font-semibold text-red-300" : "text-cream-dim"} ${className}`}>
      {soon && "⏰ "}โปรถึง {formatDealEnd(endsAt)}
      {now !== null && ` · ${formatTimeLeft(endsAt, now)}`}
    </p>
  );
}
