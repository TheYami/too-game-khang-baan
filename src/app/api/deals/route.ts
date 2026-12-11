import { dealTagsConfig, featuredConfig } from "@/config/site";
import { getDeals } from "@/lib/deals/home";

/**
 * GET /api/deals?page=0&q=&minDiscount=&genre=&friends=1&thai=1 → { deals: Deal[], hasMore: boolean }
 * เกมลดราคาจากร้าน Steam ไทย เรียงตามยอดขาย พร้อมราคาบาทจริง
 * q = ค้นด้วยชื่อทั้งร้าน, minDiscount = ส่วนลดขั้นต่ำ (%)
 * genre = แนวเกม (id แท็ก Steam ที่มีในตัวเลือก), friends = เล่นกับเพื่อนได้, thai = มีภาษาไทย
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const page = Math.max(0, Math.min(200, Number(params.get("page")) || 0));
  const minDiscount = Math.max(0, Math.min(99, Number(params.get("minDiscount")) || 0));
  const q = (params.get("q") ?? "").trim().slice(0, 100);

  const rawGenre = Number(params.get("genre"));
  const genre = dealTagsConfig.genres.some((item) => item.id === rawGenre) ? rawGenre : undefined;

  const result = await getDeals({
    page,
    q,
    minDiscount: minDiscount || undefined,
    genre,
    friends: params.get("friends") === "1",
    thai: params.get("thai") === "1",
  });

  return Response.json(result, {
    headers: {
      "Cache-Control": `public, s-maxage=${featuredConfig.revalidateSeconds}, stale-while-revalidate=${featuredConfig.revalidateSeconds}`,
    },
  });
}
