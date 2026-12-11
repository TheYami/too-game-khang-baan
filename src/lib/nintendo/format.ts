import { nintendoConfig } from "@/config/site";
import type { UpcomingGame } from "./types";

const dayFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const monthFormatter = new Intl.DateTimeFormat("th-TH", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const yearFormatter = new Intl.DateTimeFormat("th-TH", { year: "numeric", timeZone: "UTC" });

/** "4 มี.ค. 2570" / "พฤษภาคม 2570" / "ปี 2570" / "ยังไม่ประกาศวัน" */
export function formatUpcomingDate(game: UpcomingGame): string {
  if (!game.releaseDate || game.precision === "tbd") return "ยังไม่ประกาศวัน";
  const date = new Date(`${game.releaseDate}T00:00:00Z`);
  if (game.precision === "day") return dayFormatter.format(date);
  if (game.precision === "month") return monthFormatter.format(date);
  return yearFormatter.format(date).replace(/^(พ\.ศ\.\s*)?/, "ปี ");
}

const todayKey = new Intl.DateTimeFormat("en-CA", { timeZone: nintendoConfig.timeZone });

/** จำนวนวันจนวางขาย — เฉพาะเกมที่ประกาศวันเต็มแล้ว */
export function daysUntilRelease(game: UpcomingGame, now: Date = new Date()): number | null {
  if (game.precision !== "day" || !game.releaseDate) return null;
  const today = Date.parse(`${todayKey.format(now)}T00:00:00Z`);
  const release = Date.parse(`${game.releaseDate}T00:00:00Z`);
  return Math.round((release - today) / 86_400_000);
}

export function formatCountdown(days: number): string {
  if (days <= 0) return "วางขายวันนี้";
  if (days === 1) return "พรุ่งนี้";
  return `อีก ${days} วัน`;
}

/** "Switch 2" / "Switch" — ตัดคำว่า Nintendo ออกให้ป้ายสั้น */
export function shortSystems(game: UpcomingGame): string[] {
  return game.systems.map((name) => name.replace(/^Nintendo\s+/, ""));
}
