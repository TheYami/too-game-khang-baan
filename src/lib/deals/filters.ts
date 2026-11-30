import {
  dealsConfig,
  quickFilterThresholds as t,
  steamConfig,
} from "@/config/site";
import type { Deal, DealsQuery } from "@/lib/cheapshark/types";
import type { RegionalPriceMap } from "@/lib/steam/types";
import { getRegionalPrice } from "./pricing";

/* ---------- ตัวกรองด่วน ---------- */

export type QuickFilterId = "bigDiscount" | "goodRating" | "cheap";

export interface QuickFilter {
  id: QuickFilterId;
  label: string;
}

export const QUICK_FILTERS: QuickFilter[] = [
  { id: "bigDiscount", label: `ลดโหด ${t.bigDiscountPercent}%+` },
  { id: "goodRating", label: `คะแนนรีวิวดี ${t.goodRatingPercent}%+` },
  {
    id: "cheap",
    label: `ราคาไม่เกิน ${steamConfig.currencySymbol}${t.cheapPriceThb}`,
  },
];

/* ---------- การเรียงลำดับ ---------- */

export type SortId = "recommended" | "savings" | "reviews" | "price";

export interface SortOption {
  id: SortId;
  label: string;
  /** ค่า sortBy ที่ส่งให้ CheapShark (ใช้เฉพาะตอนดึงจาก CheapShark) */
  apiSortBy: string;
}

export const SORT_OPTIONS: SortOption[] = [
  { id: "recommended", label: "เกมฮิตแนะนำ", apiSortBy: "Metacritic" },
  { id: "savings", label: "ลดเยอะสุด (%)", apiSortBy: "Savings" },
  { id: "reviews", label: "คะแนนรีวิวสูงสุด", apiSortBy: "Reviews" },
  { id: "price", label: "ราคาถูกสุด", apiSortBy: "Price" },
];

export const DEFAULT_SORT: SortId = dealsConfig.defaultSort;

/* ---------- แหล่งข้อมูล ---------- */

/**
 * "featured"   = เกมฮิตลดราคาจากร้าน Steam ไทย ผ่าน /api/deals (รายการหลักของหน้าแรก)
 * "cheapshark" = คลังดีลทั้งหมดของ CheapShark เรียงตามคะแนน Metacritic
 */
export type DealsSource = "featured" | "cheapshark";

/**
 * เลือกแหล่งข้อมูล: ปกติโชว์เกมฮิตจาก Steam
 * พอผู้ใช้ค้นหา หรือกด "ลดโหด" ซึ่งรายการเกมฮิต (มีแค่สิบกว่าเกม) ตอบไม่พอ จึงสลับไปคลังใหญ่ของ CheapShark
 */
export function resolveSource(
  search: string,
  active: ReadonlySet<QuickFilterId>,
): DealsSource {
  return search.trim() || active.has("bigDiscount") ? "cheapshark" : "featured";
}

/**
 * แปลงคำค้น + ปุ่มกรอง + การเรียง เป็นเงื่อนไขของ CheapShark
 * ส่งให้ API เฉพาะเงื่อนไขที่ไม่ขึ้นกับประเทศ (ชื่อเกม, คะแนนรีวิว, การเรียง)
 * ส่วนราคาและส่วนลดกรองฝั่งแอปด้วยตัวเลขของร้านไทย — ดู applyQuickFilters
 */
export function toDealsQuery(
  search: string,
  active: ReadonlySet<QuickFilterId>,
  sort: SortId = DEFAULT_SORT,
): DealsQuery {
  const option = SORT_OPTIONS.find((o) => o.id === sort) ?? SORT_OPTIONS[0];
  const query: DealsQuery = { sortBy: option.apiSortBy };

  const title = search.trim();
  if (title) query.title = title;

  // ค้นด้วยชื่อ = อยากเจอเกมนั้นจริง ๆ จึงไม่กรองคะแนนขั้นต่ำ (ยกเว้นกดปุ่มกรองเอง)
  const ratingFloor = Math.max(
    title ? 0 : dealsConfig.minSteamRating,
    active.has("goodRating") ? t.goodRatingPercent : 0,
  );
  if (ratingFloor > 0) query.steamRating = ratingFloor;

  return query;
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
    return true;
  });
}

/**
 * จัดลำดับสุดท้ายก่อนโชว์
 * - เกมฮิตแนะนำ: คงลำดับจากแหล่งข้อมูล (ลำดับของ Steam หรือคะแนน Metacritic)
 * - ที่เหลือ: เรียงในแอปด้วยตัวเลขร้านไทย ให้ตรงกับที่โชว์บนการ์ด
 *   (รายการเกมฮิตจาก Steam ไม่ได้เรียงมาให้ จึงต้องเรียงเองทุกแบบ)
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
    return effectivePriceThb(deal, prices);
  };

  return deals
    .map((deal, index) => ({ deal, index, key: keyOf(deal) }))
    .sort((a, b) => a.key - b.key || a.index - b.index)
    .map((entry) => entry.deal);
}
