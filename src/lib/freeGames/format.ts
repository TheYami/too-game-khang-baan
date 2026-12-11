import { formatDealEnd, formatDealEndShort, formatTimeLeft } from "@/lib/deals/discountEnd";
import type { FreeGame, FreeGameStore } from "./types";

export const STORE_NAME: Record<FreeGameStore, string> = { epic: "Epic Games", steam: "Steam" };

/** "รับฟรีถึง 18 ธ.ค. 23:00 น." / "เริ่มแจก 18 ธ.ค. 23:00 น." */
export function formatFreeWindow(game: FreeGame): string | null {
  if (game.status === "upcoming") {
    return game.startsAt ? `เริ่มแจก ${formatDealEnd(game.startsAt)}` : "เร็ว ๆ นี้";
  }
  return game.endsAt ? `รับฟรีถึง ${formatDealEnd(game.endsAt)}` : null;
}

/** ข้อความสั้นสำหรับรูปโพสต์ เช่น "ถึง 18 ธ.ค." / "เริ่ม 18 ธ.ค." */
export function formatFreeWindowShort(game: FreeGame): string | null {
  if (game.status === "upcoming") return game.startsAt ? `เริ่ม ${formatDealEndShort(game.startsAt)}` : null;
  return game.endsAt ? `ถึง ${formatDealEndShort(game.endsAt)}` : null;
}

/** "เหลือ 3 วัน" (แจกอยู่) หรือ "อีก 3 วัน" (ยังไม่เริ่ม) */
export function formatFreeCountdown(game: FreeGame, now: number): string | null {
  if (game.status === "now") return game.endsAt ? formatTimeLeft(game.endsAt, now) : null;
  if (!game.startsAt) return null;
  return formatTimeLeft(game.startsAt, now).replace("เหลือ", "อีก").replace("หมดโปรแล้ว", "เริ่มแล้ว");
}
