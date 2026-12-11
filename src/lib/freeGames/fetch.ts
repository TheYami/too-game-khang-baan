import { fetchEpicFreeGames } from "./epic";
import { fetchSteamFreeGames } from "./steam";
import type { FreeGame } from "./types";

/** เกมแจกฟรีทุกร้าน: แจกอยู่ก่อน (ใกล้หมดเขตก่อน) แล้วตามด้วยที่จะแจก (ใกล้เริ่มก่อน) */
export async function fetchFreeGames(init: RequestInit): Promise<FreeGame[]> {
  const [epic, steam] = await Promise.all([fetchEpicFreeGames(init), fetchSteamFreeGames(init)]);
  const far = Number.MAX_SAFE_INTEGER;
  return [...epic, ...steam].sort((a, b) => {
    if (a.status !== b.status) return a.status === "now" ? -1 : 1;
    return a.status === "now"
      ? (a.endsAt ?? far) - (b.endsAt ?? far)
      : (a.startsAt ?? far) - (b.startsAt ?? far);
  });
}
