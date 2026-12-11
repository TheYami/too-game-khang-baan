import { priceHistoryConfig } from "@/config/site";
import { formatRegionalAmount } from "@/lib/deals/pricing";
import type { PriceLow } from "./types";

export type PriceLowLabel = { kind: "lowest" | "was"; text: string };

const DAY = 24 * 60 * 60;

const dateFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "2-digit",
  timeZone: "Asia/Bangkok",
});

/** "45 วัน" / "3 เดือน" / "1 ปี" */
function formatSpan(days: number): string {
  if (days >= 365) return `${Math.floor(days / 365)} ปี`;
  if (days >= 60) return `${Math.floor(days / 30)} เดือน`;
  return `${Math.floor(days)} วัน`;
}

/**
 * - ราคาตอนนี้เท่ากับ/ต่ำกว่าที่เคยเห็น → "ถูกสุดในรอบ 3 เดือน" (เฉพาะเมื่อเก็บมานานพอ)
 * - เคยถูกกว่านี้ → "เคยถูกสุด ฿99 (12 ต.ค. 69)"
 */
export function getPriceLowLabel(
  low: PriceLow | undefined,
  currentSale: number | undefined,
  nowSeconds: number = Date.now() / 1000,
): PriceLowLabel | null {
  if (!low || currentSale === undefined || currentSale <= 0) return null;

  if (currentSale <= low.sale + 0.005) {
    const days = (nowSeconds - low.since) / DAY;
    if (days < priceHistoryConfig.minTrackedDays) return null;
    return { kind: "lowest", text: `ถูกสุดในรอบ ${formatSpan(days)}` };
  }
  return {
    kind: "was",
    text: `เคยถูกสุด ${formatRegionalAmount(low.sale)} (${dateFormatter.format(new Date(low.at * 1000))})`,
  };
}
