import type { Deal } from "@/lib/cheapshark/types";
import { getCoverUrl } from "@/lib/deals/format";
import { getDisplayPrice } from "@/lib/deals/pricing";
import { formatDiscountEnd, getNewReleasePrice } from "@/lib/newReleases/format";
import type { NewRelease } from "@/lib/steam/newReleases";
import type { RegionalPrice } from "@/lib/steam/types";
import type { PostImageItem, PostImageRequest } from "./types";

export function dealToPostItem(deal: Deal, regional?: RegionalPrice): PostImageItem {
  const price = getDisplayPrice(deal, regional);
  return {
    title: deal.title,
    cover: getCoverUrl(deal),
    sale: price.sale,
    normal: price.normal,
    discountPercent: price.savingsPercent,
    note:
      deal.steamRatingPercent !== null
        ? `รีวิว Steam ${deal.steamRatingPercent}%`
        : undefined,
  };
}

export function newReleaseToPostItem(game: NewRelease): PostImageItem {
  const price = getNewReleasePrice(game);
  return {
    title: game.title,
    cover: game.cover,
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
