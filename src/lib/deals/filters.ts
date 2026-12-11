import {
  dealsConfig,
  quickFilterThresholds as t,
  steamConfig,
} from "@/config/site";
import type { DealsRequest } from "@/hooks/useDeals";
import type { Deal } from "@/lib/cheapshark/types";
import type { RegionalPriceMap } from "@/lib/steam/types";
import { isEndingSoon } from "./discountEnd";
import { getRegionalPrice } from "./pricing";

/* ---------- ตัวกรองด่วน ---------- */

export type QuickFilterId = "thai" | "friends" | "bigDiscount" | "goodRating" | "cheap" | "endingSoon";

export interface QuickFilter {
  id: QuickFilterId;
  label: string;
}

export const QUICK_FILTERS: QuickFilter[] = [
  { id: "thai", label: "🇹🇭 มีภาษาไทย" },
  { id: "friends", label: "👥 เล่นกับเพื่อน" },
  { id: "bigDiscount", label: `ลดโหด ${t.bigDiscountPercent}%+` },
  { id: "goodRating", label: `คะแนนรีวิวดี ${t.goodRatingPercent}%+` },
  {
    id: "cheap",
    label: `ราคาไม่เกิน ${steamConfig.currencySymbol}${t.cheapPriceThb}`,
  },
  { id: "endingSoon", label: "⏰ ใกล้หมดโปร" },
];

/* ---------- การเรียงลำดับ ---------- */

export type SortId = "recommended" | "savings" | "reviews" | "price" | "ending";

export interface SortOption {
  id: SortId;
  label: string;
}

export const SORT_OPTIONS: SortOption[] = [
  { id: "recommended", label: "ขายดีสุด" },
  { id: "savings", label: "ลดเยอะสุด (%)" },
  { id: "reviews", label: "คะแนนรีวิวสูงสุด" },
  { id: "price", label: "ราคาถูกสุด" },
  { id: "ending", label: "ใกล้หมดโปรก่อน" },
];

export const DEFAULT_SORT: SortId = dealsConfig.defaultSort;

/* ---------- เงื่อนไขที่ส่งให้เซิร์ฟเวอร์ ---------- */

/**
 * คำค้น + ปุ่ม "ลดโหด" + ภาษาไทย + เล่นกับเพื่อน + แนวเกม ส่งให้ /api/deals กรองที่เซิร์ฟเวอร์ (ได้ทุกหน้าครบ)
 * ส่วนคะแนนรีวิวและราคากรองในแอป — ดู applyQuickFilters
 */
export function toDealsRequest(
  search: string,
  active: ReadonlySet<QuickFilterId>,
  genre: number | null = null,
): DealsRequest {
  const request: DealsRequest = {};
  const q = search.trim();
  if (q) request.q = q;
  if (active.has("bigDiscount")) request.minDiscount = t.bigDiscountPercent;
  if (active.has("thai")) request.thai = true;
  if (active.has("friends")) request.friends = true;
  if (genre) request.genre = genre;
  return request;
}

/** คำขอตั้งต้น (ไม่ค้น ไม่กรองที่เซิร์ฟเวอร์) — ใช้หน้าแรกที่ render มาจากเซิร์ฟเวอร์ได้ */
export function isDefaultRequest(request: DealsRequest): boolean {
  return !request.q && !request.minDiscount && !request.genre && !request.friends && !request.thai;
}

/* ---------- กรอง/เรียงฝั่งแอปด้วยตัวเลขร้านไทย ---------- */

/** ส่วนลดที่ใช้ตัดสิน: ของร้านไทยถ้ามี ไม่มีก็ใช้ของ CheapShark (โซนสหรัฐ) */
function effectiveSavings(deal: Deal, prices: RegionalPriceMap): number {
  return getRegionalPrice(deal, prices)?.discountPercent ?? deal.savings;
}

/** ราคาเป็นบาทสำหรับเทียบกัน (เกมที่ไม่มีราคาบาทใช้ค่าประมาณจาก USD) */
export function effectivePriceThb(deal: Deal, prices: RegionalPriceMap): number {
  return (
    getRegionalPrice(deal, prices)?.sale ??
    deal.salePrice * steamConfig.approxThbPerUsd
  );
}

function isCheap(deal: Deal, prices: RegionalPriceMap): boolean {
  const regional = getRegionalPrice(deal, prices);
  return regional
    ? regional.sale <= t.cheapPriceThb
    : deal.salePrice <= t.cheapPriceUsd;
}

/** กรองด้วยราคา/ส่วนลดของร้านไทย เกมที่ไม่มีราคาบาทจะถอยไปใช้ตัวเลข USD */
export function applyQuickFilters(
  deals: Deal[],
  active: ReadonlySet<QuickFilterId>,
  prices: RegionalPriceMap = {},
): Deal[] {
  if (active.size === 0) return deals;
  const now = Date.now();
  return deals.filter((deal) => {
    if (
      active.has("bigDiscount") &&
      effectiveSavings(deal, prices) < t.bigDiscountPercent
    ) {
      return false;
    }
    if (
      active.has("goodRating") &&
      (deal.steamRatingPercent ?? 0) < t.goodRatingPercent
    ) {
      return false;
    }
    if (active.has("cheap") && !isCheap(deal, prices)) return false;
    if (active.has("endingSoon") && !isEndingSoon(deal.discountEndsAt, now)) return false;
    return true;
  });
}

/**
 * จัดลำดับสุดท้ายก่อนโชว์
 * - ขายดีสุด: คงลำดับจาก Steam (ตอนค้นหาคือลำดับความเกี่ยวข้อง)
 * - ที่เหลือ: เรียงในแอปด้วยตัวเลขร้านไทย เฉพาะเกมที่โหลดมาแล้ว ให้ตรงกับที่โชว์บนการ์ด
 */
export function sortDeals(
  deals: Deal[],
  sort: SortId,
  prices: RegionalPriceMap = {},
): Deal[] {
  if (sort === "recommended") return deals;

  const keyOf = (deal: Deal): number => {
    if (sort === "savings") return -effectiveSavings(deal, prices);
    if (sort === "reviews") return -(deal.steamRatingPercent ?? 0);
    // ดีลที่ไม่รู้วันหมดโปรไปอยู่ท้าย
    if (sort === "ending") return deal.discountEndsAt ?? Number.MAX_SAFE_INTEGER;
    return effectivePriceThb(deal, prices);
  };

  return deals
    .map((deal, index) => ({ deal, index, key: keyOf(deal) }))
    .sort((a, b) => a.key - b.key || a.index - b.index)
    .map((entry) => entry.deal);
}
