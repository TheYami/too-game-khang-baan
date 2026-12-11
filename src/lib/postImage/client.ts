import { formatFreeWindowShort, STORE_NAME } from "@/lib/freeGames/format";
import type { FreeGame } from "@/lib/freeGames/types";
import type { Deal } from "@/lib/cheapshark/types";
import { formatDealEndShort } from "@/lib/deals/discountEnd";
import { getPriceLowLabel } from "@/lib/priceHistory/label";
import { getCoverUrl } from "@/lib/deals/format";
import { getDisplayPrice } from "@/lib/deals/pricing";
import { formatDiscountEnd, getNewReleasePrice } from "@/lib/newReleases/format";
import type { NewRelease } from "@/lib/steam/newReleases";
import type { RegionalPrice } from "@/lib/steam/types";
import {
  daysUntilRelease,
  formatCountdown,
  formatUpcomingDate,
  shortSystems,
} from "@/lib/nintendo/format";
import type { UpcomingGame } from "@/lib/nintendo/types";
import type { PostImageItem, PostImageRequest } from "./types";

export function dealToPostItem(deal: Deal, regional?: RegionalPrice): PostImageItem {
  const price = getDisplayPrice(deal, regional);
  const low = getPriceLowLabel(deal.priceLow, (regional ?? deal.regional)?.sale);
  const lowest = low?.kind === "lowest" ? low : null;
  return {
    title: deal.title,
    cover: getCoverUrl(deal),
    appId: deal.steamAppId ?? undefined,
    sale: price.sale,
    normal: price.normal,
    discountPercent: price.savingsPercent,
    note:
      [
        deal.steamRatingPercent !== null ? `รีวิว Steam ${deal.steamRatingPercent}%` : "",
        lowest ? lowest.text : "",
        deal.discountEndsAt ? `โปรถึง ${formatDealEndShort(deal.discountEndsAt)}` : "",
      ]
        .filter(Boolean)
        .join(" · ") || undefined,
  };
}

/** เกมแจกฟรี: แจกอยู่ = "ฟรี" ขีดฆ่าราคาปกติ, ยังไม่เริ่ม = โชว์วันเริ่มแจกแทน */
export function freeGameToPostItem(game: FreeGame): PostImageItem {
  const window = formatFreeWindowShort(game);
  const live = game.status === "now";
  return {
    title: game.title,
    cover: game.cover ?? "",
    appId: game.appId,
    poster: game.poster ?? undefined,
    sale: live ? "ฟรี" : (window ?? "เร็ว ๆ นี้"),
    normal: live ? (game.normalPrice ?? "") : "",
    discountPercent: live && game.normalPrice ? 100 : 0,
    note: [STORE_NAME[game.store], live && window ? `รับได้${window}` : live ? "" : "รอกดรับ"]
      .filter(Boolean)
      .join(" · "),
  };
}

/** เกม Nintendo ที่จะออก: ช่องราคาใช้โชว์วันวางขายแทน */
export function upcomingToPostItem(game: UpcomingGame): PostImageItem {
  const days = daysUntilRelease(game);
  const note = [shortSystems(game).join(" / "), days !== null && days > 0 ? formatCountdown(days) : ""]
    .filter(Boolean)
    .join(" · ");
  return {
    title: game.title,
    cover: game.cover ?? "",
    sale: formatUpcomingDate(game),
    normal: "",
    discountPercent: 0,
    note: note || undefined,
  };
}

export function newReleaseToPostItem(game: NewRelease): PostImageItem {
  const price = getNewReleasePrice(game);
  return {
    title: game.title,
    cover: game.cover,
    appId: game.appId,
    sale: price?.sale ?? "ดูราคาที่ร้าน",
    normal: price?.normal ?? "",
    discountPercent: price?.discountPercent ?? 0,
    note: game.discountEndsAt
      ? `โปรถึง ${formatDiscountEnd(game.discountEndsAt)}`
      : game.genres.slice(0, 3).join(" · ") || undefined,
  };
}

export function toFileName(base: string): string {
  const safe = base
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `${safe || "post"}.png`;
}

/** ขอรูปจากเซิร์ฟเวอร์ — คืน null ถ้าไม่สำเร็จ */
export async function fetchPostImage(request: PostImageRequest): Promise<Blob | null> {
  try {
    const response = await fetch("/api/post-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
    if (!response.ok) return null;
    const blob = await response.blob();
    return blob.type === "image/png" ? blob : null;
  } catch {
    return null;
  }
}

/** สั่งเบราว์เซอร์บันทึกไฟล์ (บางเบราว์เซอร์ในแอปไม่บันทึกให้ จึงมีพรีวิวให้กดค้างบันทึกแทนได้) */
export function saveBlob(url: string, fileName: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** แชร์ไฟล์ผ่านเมนูแชร์ของเครื่อง (มือถือ: บันทึกลงคลังรูป/ส่งเข้า Facebook ได้) */
export function canShareFile(file: File): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  );
}
