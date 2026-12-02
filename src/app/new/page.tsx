import type { Metadata } from "next";
import { NewReleasesScreen } from "@/components/NewReleasesScreen";
import { newReleasesConfig } from "@/config/site";
import { fetchNewReleases } from "@/lib/steam/newReleases";

export const metadata: Metadata = {
  title: "เกมออกใหม่",
  description: "เกม PC ที่เพิ่งวางจำหน่ายบน Steam พร้อมราคาบาท",
};

// สร้างหน้าใหม่เบื้องหลังทุก 30 นาที
export const revalidate = 1800;

export default async function NewReleasesPage() {
  const games = await fetchNewReleases({
    next: { revalidate: newReleasesConfig.revalidateSeconds },
  });
  return <NewReleasesScreen mode="public" initialGames={games} />;
}
