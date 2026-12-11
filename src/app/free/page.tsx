import type { Metadata } from "next";
import { FreeGamesScreen } from "@/components/FreeGamesScreen";
import { freeGamesConfig } from "@/config/site";
import { fetchFreeGames } from "@/lib/freeGames/fetch";

export const metadata: Metadata = {
  title: "เกมแจกฟรี",
  description: "เกม PC แจกฟรีให้เก็บถาวรบน Epic Games และ Steam พร้อมวันหมดเขต",
};

// สร้างหน้าใหม่เบื้องหลังทุก 1 ชั่วโมง
export const revalidate = 3600;

export default async function FreeGamesPage() {
  const games = await fetchFreeGames({ next: { revalidate: freeGamesConfig.revalidateSeconds } });
  return <FreeGamesScreen mode="public" initialGames={games} />;
}
