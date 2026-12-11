import type { PriceLow } from "@/lib/priceHistory/types";
import type { RegionalPrice } from "@/lib/steam/types";

/** รูปข้อมูลดิบจาก CheapShark (ทุกค่าเป็น string) */
export interface CheapSharkDealRaw {
  internalName: string;
  title: string;
  metacriticLink: string | null;
  dealID: string;
  storeID: string;
  gameID: string;
  salePrice: string;
  normalPrice: string;
  isOnSale: string;
  savings: string;
  metacriticScore: string;
  steamRatingText: string | null;
  steamRatingPercent: string;
  steamRatingCount: string;
  steamAppID: string | null;
  releaseDate: number;
  lastChange: number;
  dealRating: string;
  thumb: string;
}

/** รูปข้อมูลที่แอปใช้จริง — UI และแอปมือถือในอนาคตอ้างอิงตัวนี้เท่านั้น */
export interface Deal {
  id: string;
  gameId: string;
  steamAppId: string | null;
  title: string;
  thumb: string;
  normalPrice: number;
  salePrice: number;
  /** เปอร์เซ็นต์ส่วนลด 0-100 (ทศนิยมตามที่ API ให้มา) */
  savings: number;
  /** null = ยังไม่มีคะแนนรีวิว */
  steamRatingPercent: number | null;
  steamRatingText: string | null;
  steamRatingCount: number;
  metacriticScore: number | null;
  /**
   * ที่มาของรายการ
   * - "steam"      = หมวดแนะนำ/ขายดีของร้าน Steam ไทย (เกมฮิต มีราคาบาทติดมาเลย)
   * - "cheapshark" = ผลค้นหา/กรองจาก CheapShark (ราคา USD ราคาบาทตามมาทีหลัง)
   */
  source: "steam" | "cheapshark";
  /** ราคาบาทที่ติดมากับรายการ (มีเฉพาะ source = "steam") */
  regional?: RegionalPrice;
  /** ลิงก์หน้าร้านโดยตรง (มีเฉพาะ source = "steam") */
  storeUrl?: string;
  /** true = เกมขายดีอันดับต้น ๆ (ติดป้าย "เกมฮิตลดราคา") */
  hot?: boolean;
  /** รูปปกขนาดใหญ่ที่แหล่งข้อมูลให้มา */
  cover?: string;
  /** เวลาหมดโปร (unix วินาที) — มีเฉพาะ source = "steam" */
  discountEndsAt?: number;
  /** รองรับภาษาไทย (เมนูหรือซับ) — มีเฉพาะ source = "steam" */
  hasThai?: boolean;
  /** เล่นกับเพื่อนได้ (co-op / ผู้เล่นหลายคน) — มีเฉพาะ source = "steam" */
  playWithFriends?: boolean;
  /** แนวเกมที่ตรงกับตัวเลือกในเว็บ (id แท็ก Steam) — มีเฉพาะ source = "steam" */
  genreIds?: number[];
  /** ราคาบาทต่ำสุดที่เว็บเราเคยเก็บได้ — มีเฉพาะเกม Steam ที่เคยติดอันดับ */
  priceLow?: PriceLow;
}

export interface DealsQuery {
  /** ค้นหาตามชื่อเกม */
  title?: string;
  /** ราคาสูงสุด (USD) */
  upperPrice?: number;
  /** คะแนนรีวิว Steam ขั้นต่ำ */
  steamRating?: number;
  /** หน้า เริ่มที่ 0 */
  pageNumber?: number;
  /** ค่า sortBy ของ CheapShark: DealRating | Savings | Reviews | Price */
  sortBy?: string;
  /** จำนวนต่อหน้า (สูงสุด 60) — ไม่ส่ง = dealsConfig.pageSize */
  pageSize?: number;
}
