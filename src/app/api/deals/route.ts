import { featuredConfig } from "@/config/site";
import { getHomeDeals } from "@/lib/deals/home";

/**
 * GET /api/deals → { deals: Deal[] }
 * เกมฮิตที่กำลังลดราคาจากร้าน Steam ไทย (หมวดข้อเสนอพิเศษ + ขายดี) พร้อมราคาบาทจริง
 */
export async function GET() {
  const deals = await getHomeDeals();

  return Response.json(
    { deals },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${featuredConfig.revalidateSeconds}, stale-while-revalidate=${featuredConfig.revalidateSeconds}`,
      },
    },
  );
}
