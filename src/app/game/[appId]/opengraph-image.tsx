import { formatDealEndShort } from "@/lib/deals/discountEnd";
import { getDisplayPrice } from "@/lib/deals/pricing";
import { LINK_PREVIEW_SIZE, renderLinkPreview } from "@/lib/postImage/render";
import { fetchSteamGame } from "@/lib/steam/game";

/** รูปที่ Facebook/LINE โชว์ตอนแชร์ลิงก์หน้าเกม */
export const size = LINK_PREVIEW_SIZE;
export const contentType = "image/png";
export const alt = "ราคาเกมบน Steam ไทย";
export const revalidate = 300;

export default async function Image({ params }: { params: Promise<{ appId: string }> }) {
  const { appId } = await params;
  const game = await fetchSteamGame(appId);
  const deal = game?.deal;
  const price = deal ? getDisplayPrice(deal, deal.regional) : null;

  return renderLinkPreview({
    title: game?.title ?? "ตู้เกมข้างบ้าน",
    cover: game?.header ?? "",
    appId: game ? appId : undefined,
    sale: price?.sale ?? (game?.isFree ? "เล่นฟรี" : "ดูราคาที่ร้าน"),
    normal: price?.normal ?? "",
    discountPercent: price?.savingsPercent ?? 0,
    note:
      [
        deal?.steamRatingPercent != null ? `รีวิว ${deal.steamRatingPercent}%` : "",
        deal?.discountEndsAt ? `โปรถึง ${formatDealEndShort(deal.discountEndsAt)}` : "",
      ]
        .filter(Boolean)
        .join(" · ") || undefined,
  });
}
