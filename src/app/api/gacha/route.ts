import { featuredConfig, gachaConfig } from "@/config/site";
import { attachPriceLows } from "@/lib/priceHistory/attach";
import { fetchGachaPool } from "@/lib/steam/storeDeals";

/**
 * GET /api/gacha?budget=150 → { deals: Deal[] }
 * กองเกมสำหรับปุ่มสุ่ม: เกมขายดีที่ลดราคาอยู่บน Steam ไทย รีวิวดี ราคาไม่เกินงบ (0 = ไม่จำกัด)
 */
export async function GET(request: Request) {
  const raw = Number(new URL(request.url).searchParams.get("budget")) || 0;
  // รับเฉพาะงบที่มีในปุ่ม จะได้ cache ได้ไม่กี่แบบ
  const budget = (gachaConfig.budgetsThb as readonly number[]).includes(raw) ? raw : 0;

  const deals = await fetchGachaPool(budget, {
    next: { revalidate: featuredConfig.revalidateSeconds },
  });

  return Response.json(
    { deals: await attachPriceLows(deals ?? []) },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${featuredConfig.revalidateSeconds}, stale-while-revalidate=${featuredConfig.revalidateSeconds}`,
      },
    },
  );
}
