import { freeGamesConfig } from "@/config/site";
import { fetchFreeGames } from "@/lib/freeGames/fetch";

/**
 * GET /api/free-games → { games: FreeGame[] }
 * เกมแจกฟรีให้เก็บถาวรบน Epic และ Steam ทั้งที่แจกอยู่และที่จะแจก
 */
export async function GET() {
  const games = await fetchFreeGames({ next: { revalidate: freeGamesConfig.revalidateSeconds } });
  return Response.json(
    { games },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${freeGamesConfig.revalidateSeconds}, stale-while-revalidate=${freeGamesConfig.revalidateSeconds}`,
      },
    },
  );
}
