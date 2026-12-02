import { newReleasesConfig } from "@/config/site";
import { fetchNewReleases } from "@/lib/steam/newReleases";

/**
 * GET /api/new-releases → { games: NewRelease[] }
 * เกมออกใหม่จากหน้าร้าน Steam ไทย เรียงตามลำดับของ Steam พร้อมวันวางขายและราคาบาท
 */
export async function GET() {
  const games = await fetchNewReleases({
    next: { revalidate: newReleasesConfig.revalidateSeconds },
  });

  return Response.json(
    { games },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${newReleasesConfig.revalidateSeconds}, stale-while-revalidate=${newReleasesConfig.revalidateSeconds}`,
      },
    },
  );
}
