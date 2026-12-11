import { nintendoConfig } from "@/config/site";
import { fetchUpcomingNintendo } from "@/lib/nintendo/upcoming";

/**
 * GET /api/nintendo → { games: UpcomingGame[] }
 * เกม Nintendo Switch / Switch 2 ที่กำลังจะวางขาย เรียงตามวันวางขาย
 */
export async function GET() {
  const games = await fetchUpcomingNintendo({
    next: { revalidate: nintendoConfig.revalidateSeconds },
  });

  return Response.json(
    { games },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${nintendoConfig.revalidateSeconds}, stale-while-revalidate=${nintendoConfig.revalidateSeconds}`,
      },
    },
  );
}
