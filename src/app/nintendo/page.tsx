import type { Metadata } from "next";
import { NintendoScreen } from "@/components/NintendoScreen";
import { nintendoConfig } from "@/config/site";
import { fetchUpcomingNintendo } from "@/lib/nintendo/upcoming";

export const metadata: Metadata = {
  title: "เกม Nintendo ที่กำลังจะมา",
  description: "เกม Nintendo Switch และ Switch 2 ที่กำลังจะวางขาย พร้อมวันวางจำหน่าย",
};

// สร้างหน้าใหม่เบื้องหลังทุก 3 ชั่วโมง
export const revalidate = 10800;

export default async function NintendoPage() {
  const games = await fetchUpcomingNintendo({
    next: { revalidate: nintendoConfig.revalidateSeconds },
  });
  return <NintendoScreen mode="public" initialGames={games} />;
}
