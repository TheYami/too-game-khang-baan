import { featuredConfig } from "@/config/site";
import { getDeals } from "@/lib/deals/home";

/**
 * GET /api/deals?page=0&q=&minDiscount= → { deals: Deal[], hasMore: boolean }
 * เกมลดราคาจากร้าน Steam ไทย เรียงตามยอดขาย พร้อมราคาบาทจริง
 * q = ค้นด้วยชื่อทั้งร้าน, minDiscount = ส่วนลดขั้นต่ำ (%)
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const page = Math.max(0, Math.min(200, Number(params.get("page")) || 0));
  const minDiscount = Math.max(0, Math.min(99, Number(params.get("minDiscount")) || 0));
  const q = (params.get("q") ?? "").trim().slice(0, 100);

  const result = await getDeals({ page, q, minDiscount: minDiscount || undefined });

  return Response.json(result, {
    headers: {
      "Cache-Control": `public, s-maxage=${featuredConfig.revalidateSeconds}, stale-while-revalidate=${featuredConfig.revalidateSeconds}`,
    },
  });
}
